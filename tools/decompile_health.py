"""decompile_health.py - how well did the decompile go? (PLAN.md, Phase 1 step 3)

    python -I -u tools/decompile_health.py <project_root> <extracted_dir> <report_dir>

For each of the 16 game SWFs it answers three questions:

1. Is the P-code right and complete?  Every method body of the original bytecode is disassembled here
   by tools/swfread.py, independently of the decompiler, and compared with the decompiler's P-code text:
   stack and scope numbers, every instruction, every operand (names, strings, numbers), every jump target,
   every exception range. Bodies the P-code export leaves out are listed, and their P-code is written by
   this tool instead.
2. Did any method fail to decompile?  The .as files are searched for everything the decompiler writes
   when it gives up on a method (error, timeout), for the "§§" instructions it uses when it cannot
   express the code as ActionScript, and for any comment at all: the compiler never keeps comments,
   so every comment in decompiled code was put there by the decompiler.
3. Is anything missing from the source?  Every string constant the bytecode of a script pushes has to
   appear in that script's .as file, as a string or inside a regular expression literal.

Writes <report_dir>/health.md, health.json and anonymous-functions.pcode.txt.
Exit code 0 when no method failed, timed out or is unstructured and checks 1 and 3 hold; 1 otherwise.
The decompiler's output is parsed as text, never executed.
"""
import collections
import json
import os
import re
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import swfread  # noqa: E402

GAME_DIR = 'games/robo-rampage/es/'
LOADER = 'gameloader.swf'
MAX_READ = 64 * 1024 * 1024

# What JPEXS 26.6.0 writes into a method it could not decompile (its message file AppResources.properties:
# decompilationError*, decompilation.skipped, decompilation.unsupported, decompilationWarning.*).
FAILED_MARKERS = ['Decompilation error', 'Not decompiled due to error', 'Code may be obfuscated',
                  'Error type', 'Decompilation skipped', 'Unsupported by decompiler',
                  'The original code has obfuscated identifiers']
TIMEOUT_MARKERS = ['Not decompiled due to timeout', 'was reached']
UNSTRUCTURED = '§§'          # prefix of goto, push, pop, dup ... that have no ActionScript form
MADE_UP_NAME = re.compile(r'[A-Za-z_$][\w$]*#\d+')

NAME_FORMAT = {name: fmt for name, fmt in swfread.OPCODES.values()}


def read_text(path):
    with open(path, 'rb') as f:
        data = f.read(MAX_READ + 1)
    if len(data) > MAX_READ:
        raise ValueError('%s is larger than %d bytes' % (path, MAX_READ))
    return data.decode('utf-8').replace('\r\n', '\n')


# ---------------------------------------------------------------------------------------------------
# canonical form of operands, from the bytecode

def namespace_numbers(abc):
    """{namespace index: the number the decompiler writes to tell apart namespaces of equal kind and name},
    as in PrivateNamespace(null,"12"). Found by comparison: it is the position, counted from 0, among the
    namespaces of the constant pool that have that kind and that name; the first of them (position 0) is
    written without a number, as PrivateNamespace(null)."""
    cached = getattr(abc, 'namespace_numbers_cache', None)
    if cached is None:
        groups = collections.defaultdict(list)
        for i, (kind, name) in enumerate(abc.namespaces):
            if i:
                groups[(kind, abc.strings[name] if name else None)].append(i)
        cached = {}
        for members in groups.values():
            for position, i in enumerate(members):
                cached[i] = str(position) if position else None
        abc.namespace_numbers_cache = cached
    return cached


def canon_namespace(abc, index):
    if not 0 < index < len(abc.namespaces):
        return None
    kind, name = abc.namespaces[index]
    return (swfread.NS_KINDS.get(kind, 'Ns%02x' % kind), abc.strings[name] if name else None,
            namespace_numbers(abc)[index])


def canon_multiname(abc, index):
    if not 0 < index < len(abc.multinames):
        return None
    m = abc.multinames[index]
    kind = m[0]
    if kind in ('QName', 'QNameA'):
        return (kind, canon_namespace(abc, m[1]), abc.strings[m[2]] if m[2] else None)
    if kind in ('RTQName', 'RTQNameA'):
        return (kind, abc.strings[m[1]] if m[1] else None)
    if kind in ('RTQNameL', 'RTQNameLA'):
        return (kind,)
    if kind in ('Multiname', 'MultinameA'):
        return (kind, abc.strings[m[1]] if m[1] else None, tuple(canon_namespace(abc, n) for n in abc.ns_sets[m[2]]))
    if kind in ('MultinameL', 'MultinameLA'):
        return (kind, tuple(canon_namespace(abc, n) for n in abc.ns_sets[m[1]]))
    if kind == 'TypeName':
        return (kind, canon_multiname(abc, m[1]), tuple(canon_multiname(abc, x) for x in m[2]))
    raise ValueError('multiname kind %s' % kind)


def canon_double(value):
    return 'nan' if value != value else struct.pack('>d', value).hex()


VALUE_KINDS = {0x03: 'Integer', 0x04: 'UInteger', 0x06: 'Double', 0x01: 'Utf8', 0x0B: 'True', 0x0A: 'False',
               0x0C: 'Null', 0x00: 'Undefined'}


def canon_value(abc, kind, index):
    """A default value of a variable, as ('value', kind name, value)."""
    name = VALUE_KINDS.get(kind)
    if name == 'Integer':
        return ('value', name, abc.ints[index])
    if name == 'UInteger':
        return ('value', name, abc.uints[index])
    if name == 'Double':
        return ('value', name, canon_double(abc.doubles[index]))
    if name == 'Utf8':
        return ('value', name, abc.strings[index])
    if name is not None:
        return ('value', name, None)
    if kind in swfread.NS_KINDS:
        return ('value', 'Namespace', canon_namespace(abc, index))
    return ('value', 'kind 0x%02x' % kind, index)


def operand_kinds(name):
    """One letter per operand: j jump, S switch table, m multiname, s string, i int, U uint, d double,
    n namespace, - plain number."""
    meaning = swfread.OPERAND_MEANING.get(name, '')
    kinds = []
    plain = 0
    for f in NAME_FORMAT[name]:
        if f in 'jS':
            kinds.append(f)
        else:
            k = meaning[plain] if plain < len(meaning) else '-'
            kinds.append(k if k in 'msiUdn' else '-')
            plain += 1
    return kinds


def canon_instruction(abc, ins):
    out = []
    plain = 0
    for k in operand_kinds(ins.name):
        if k == 'j':
            out.append(('j', ins.targets[0]))
        elif k == 'S':
            out.append(('S', ins.targets[0], tuple(ins.targets[1:])))
            plain += 1
        else:
            v = ins.operands[plain]
            plain += 1
            if k == 'm':
                out.append(('m', canon_multiname(abc, v)))
            elif k == 's':
                out.append(('s', abc.strings[v] if 0 < v < len(abc.strings) else None))
            elif k == 'i':
                out.append(('num', abc.ints[v]))
            elif k == 'U':
                out.append(('num', abc.uints[v]))
            elif k == 'd':
                out.append(('d', canon_double(abc.doubles[v])))
            elif k == 'n':
                out.append(('n', canon_namespace(abc, v)))
            else:
                out.append(('num', v))
    return ins.name, tuple(out)


EXITS = ('returnvoid', 'returnvalue', 'throw')


def reachable_offsets(instructions, exceptions):
    """Offsets of the instructions that can run: reached from the first instruction or from a catch
    target by falling through and by following jumps, branches and switch tables."""
    index = {ins.offset: n for n, ins in enumerate(instructions)}
    seen = set()
    work = [0] + [e[2] for e in exceptions]
    while work:
        offset = work.pop()
        while offset in index and offset not in seen:
            seen.add(offset)
            ins = instructions[index[offset]]
            work.extend(ins.targets)
            if ins.name in EXITS or ins.name in ('jump', 'lookupswitch'):
                break
            offset = ins.offset + ins.size
    return seen


NEGATIVE_ZERO = struct.pack('>d', -0.0).hex()
POSITIVE_ZERO = struct.pack('>d', 0.0).hex()


def canon_body(abc, body, as_shown=False):
    """Everything the P-code text shows of a method body, in a form that can be compared.

    as_shown: apply the two ways in which this decompiler's text is known to differ from the bytes
    (both found by this comparison, see the report): a jump instruction that can never run is shown as
    jumping to the instruction that follows it, and the number negative zero is shown as 0."""
    instructions = swfread.disassemble(body['code'])
    end = len(body['code'])
    offsets = {ins.offset for ins in instructions} | {end}
    reachable = reachable_offsets(instructions, body['exceptions'])
    dead_jumps = []           # (offset, target in the bytes, offset of the next instruction)
    negative_zeros = []       # offsets of the instructions that push negative zero
    shown = {}
    for ins in instructions:
        if ins.name == 'jump' and ins.offset not in reachable and ins.targets[0] != ins.offset + ins.size:
            dead_jumps.append((ins.offset, ins.targets[0], ins.offset + ins.size))
            if as_shown:
                shown[ins.offset] = ins.offset + ins.size
    targets = set()
    for ins in instructions:
        targets.update([shown[ins.offset]] if ins.offset in shown else ins.targets)
    for e in body['exceptions']:
        targets.update(e[:3])
    listing = []
    for ins in instructions:
        name, operands = canon_instruction(abc, ins)
        if ins.offset in shown:
            operands = (('j', shown[ins.offset]),)
        if name == 'pushdouble' and operands[0][1] == NEGATIVE_ZERO:
            negative_zeros.append(ins.offset)
            if as_shown:
                operands = (('d', POSITIVE_ZERO),)
        listing.append((ins.offset if ins.offset in targets else None, name, operands))
    tries = tuple((e[0], e[1], e[2], canon_multiname(abc, e[3]), canon_multiname(abc, e[4]))
                  for e in body['exceptions'])
    stray = []                # (offset of the instruction, target, can the instruction run)
    for ins in instructions:
        for t in ins.targets:
            if t not in offsets:
                stray.append((ins.offset, t, ins.offset in reachable))
    for e in body['exceptions']:
        for t in e[:3]:
            if t not in offsets:
                stray.append((None, t, True))
    traits = []               # the variables of the activation object: kind, name, slot number, type, value
    for t in body['traits']:
        entry = (t['kind'], canon_multiname(abc, t['name']), t.get('slot_id'), canon_multiname(abc, t.get('type', 0)))
        if t.get('value'):
            entry += (canon_value(abc, t['value_kind'], t['value']),)
        traits.append(entry)
    return {'head': (body['max_stack'], body['local_count'], body['init_scope_depth'], body['max_scope_depth'],
                     tuple(traits)),
            'code': tuple(listing), 'end_label': end if end in targets else None, 'tries': tries,
            'stray_targets': stray, 'dead_jumps': dead_jumps, 'negative_zeros': negative_zeros,
            'unreachable': len(instructions) - len(reachable & {ins.offset for ins in instructions})}


def body_key(c):
    return (c['head'], c['code'], c['end_label'], c['tries'])


# ---------------------------------------------------------------------------------------------------
# the decompiler's P-code text

class Cursor:
    """Reads the decompiler's notation for names, namespaces and strings."""

    def __init__(self, text, pos=0):
        self.s = text
        self.i = pos
        self.ns_indexes = []            # (kind, name, number) for namespaces written with a number

    def peek(self, literal):
        return self.s.startswith(literal, self.i)

    def eat(self, literal):
        if not self.peek(literal):
            raise ValueError('expected %r at %d in %r' % (literal, self.i, self.s[:200]))
        self.i += len(literal)

    def spaces(self):
        while self.i < len(self.s) and self.s[self.i] == ' ':
            self.i += 1

    def word(self):
        m = re.compile(r'[A-Za-z0-9_]+').match(self.s, self.i)
        if not m:
            raise ValueError('expected a word at %d in %r' % (self.i, self.s[:200]))
        self.i = m.end()
        return m.group(0)

    def one_char(self):
        """One character of a quoted string, escapes resolved."""
        s = self.s
        ch = s[self.i]
        if ch != '\\':
            self.i += 1
            return ch
        nxt = s[self.i + 1]
        simple = {'n': '\n', 'r': '\r', 't': '\t', 'b': '\b', 'f': '\f', '"': '"', "'": "'", '\\': '\\', '0': '\0'}
        if nxt in simple:
            self.i += 2
            return simple[nxt]
        if nxt == 'x':
            self.i += 4
            return chr(int(s[self.i - 2:self.i], 16))
        if nxt == 'u':
            self.i += 6
            return chr(int(s[self.i - 4:self.i], 16))
        if nxt == '{':                               # \{12}c : the character c twelve times
            close = s.index('}', self.i)
            count = int(s[self.i + 2:close])
            self.i = close + 1
            return self.one_char() * count
        raise ValueError('unknown escape \\%s in %r' % (nxt, s[:200]))

    def string(self):
        self.eat('"')
        out = []
        while self.s[self.i] != '"':
            out.append(self.one_char())
        self.i += 1
        return ''.join(out)

    def string_or_null(self):
        if self.peek('null'):
            self.i += 4
            return None
        return self.string()

    def namespace(self):
        if self.peek('null'):
            self.i += 4
            return None
        kind = self.word()
        self.eat('(')
        name = self.string_or_null()
        number = None
        if self.peek(','):
            self.eat(',')
            self.spaces()
            number = self.string()
            self.ns_indexes.append(number)
        self.eat(')')
        return (kind, name, number)

    def ns_set(self):
        self.eat('[')
        items = []
        while not self.peek(']'):
            items.append(self.namespace())
            if self.peek(','):
                self.eat(',')
                self.spaces()
        self.eat(']')
        return tuple(items)

    def multiname(self):
        if self.peek('null'):
            self.i += 4
            return None
        kind = self.word()
        self.eat('(')
        if kind in ('QName', 'QNameA'):
            ns = self.namespace()
            self.eat(',')
            self.spaces()
            out = (kind, ns, self.string_or_null())
        elif kind in ('RTQName', 'RTQNameA'):
            out = (kind, self.string_or_null())
        elif kind in ('RTQNameL', 'RTQNameLA'):
            out = (kind,)
        elif kind in ('Multiname', 'MultinameA'):
            name = self.string_or_null()
            self.eat(',')
            self.spaces()
            out = (kind, name, self.ns_set())
        elif kind in ('MultinameL', 'MultinameLA'):
            out = (kind, self.ns_set())
        elif kind == 'TypeName':
            base = self.multiname()
            self.eat('<')
            params = [self.multiname()]
            while self.peek(','):
                self.eat(',')
                self.spaces()
                params.append(self.multiname())
            self.eat('>')
            out = (kind, base, tuple(params))
        else:
            raise ValueError('unknown name kind %s in %r' % (kind, self.s[:200]))
        self.eat(')')
        return out

    def offset(self):
        self.eat('ofs')
        m = re.compile(r'[0-9a-f]+').match(self.s, self.i)
        self.i = m.end()
        return int(m.group(0), 16)

    def integer(self):
        m = re.compile(r'-?\d+').match(self.s, self.i)
        if not m:
            raise ValueError('expected a whole number at %d in %r' % (self.i, self.s[:200]))
        self.i = m.end()
        return int(m.group(0))

    def number_text(self):
        m = re.compile(r'[^,\s]+').match(self.s, self.i)
        self.i = m.end()
        return m.group(0)

    def until(self, literal):
        end = self.s.index(literal, self.i)
        text = self.s[self.i:end]
        self.i = end
        return text

    def comma(self):
        self.eat(',')
        self.spaces()

    def at_end(self):
        return self.i == len(self.s)


def text_instruction(line, ns_seen):
    m = re.match(r'^(\S+)(?: (.*))?$', line)
    name = m.group(1)
    if name not in NAME_FORMAT:
        raise ValueError('unknown instruction %r' % line[:120])
    c = Cursor(m.group(2) or '')
    out = []
    for n, k in enumerate(operand_kinds(name)):
        if n:
            c.comma()
        if k == 'j':
            out.append(('j', c.offset()))
        elif k == 'S':
            default = c.offset()
            c.comma()
            c.eat('[')
            cases = []
            while not c.peek(']'):
                cases.append(c.offset())
                if c.peek(','):
                    c.comma()
            c.eat(']')
            out.append(('S', default, tuple(cases)))
        elif k == 'm':
            out.append(('m', c.multiname()))
        elif k == 's':
            out.append(('s', c.string_or_null()))
        elif k == 'd':
            out.append(('d', canon_double(float(c.number_text()))))
        elif k == 'n':
            out.append(('n', c.namespace()))
        else:
            out.append(('num', c.integer()))
    if not c.at_end():
        raise ValueError('text left after the operands: %r' % line[:200])
    ns_seen.extend(c.ns_indexes)
    return name, tuple(out)


LABEL = re.compile(r'^ofs([0-9a-f]+):$')
HEAD = re.compile(r'^(maxstack|localcount|initscopedepth|maxscopedepth) (\d+)$')


def parse_pcode(text, ns_seen):
    """The method bodies in one .pcode file, in the same form canon_body() produces."""
    bodies = []
    state = None
    cur = None
    pending = None
    for raw in text.split('\n'):
        line = raw.strip()
        if state is None:
            if line == 'body':
                cur = {'head': {}, 'traits': [], 'code': [], 'end_label': None, 'tries': []}
                state = 'head'
            continue
        if state == 'head':
            m = HEAD.match(line)
            if m:
                cur['head'][m.group(1)] = int(m.group(2))
            elif line.startswith('trait '):                 # a variable of the activation object
                c = Cursor(line)
                c.eat('trait ')
                kind = c.word()
                c.eat(' ')
                trait = [kind, c.multiname(), None, None]
                if not c.at_end():
                    raise ValueError('text left after the trait name: %r' % line[:200])
                state = 'trait'
            elif line == 'code':
                state = 'code'
                pending = None
            elif line:
                raise ValueError('unexpected line before the code: %r' % line[:120])
            continue
        if state == 'trait':
            if line == 'end ; trait':
                cur['traits'].append(tuple(trait))
                state = 'head'
            elif line.startswith('slotid '):
                trait[2] = int(line[len('slotid '):])
            elif line.startswith('type '):
                c = Cursor(line, len('type '))
                trait[3] = c.multiname()
                if not c.at_end():
                    raise ValueError('text left after the trait type: %r' % line[:200])
            elif line.startswith('value '):
                c = Cursor(line, len('value '))
                kind = c.word()
                c.eat('(')
                if kind in ('Integer', 'UInteger'):
                    value = c.integer()
                elif kind == 'Double':
                    value = canon_double(float(c.until(')')))
                elif kind == 'Utf8':
                    value = c.string_or_null()
                elif kind == 'Namespace':
                    value = c.namespace()
                elif kind in ('True', 'False', 'Null', 'Undefined'):
                    value = None
                else:
                    raise ValueError('unknown kind of value: %r' % line[:200])
                c.eat(')')
                if not c.at_end():
                    raise ValueError('text left after the value: %r' % line[:200])
                trait.append(('value', kind, value))
            elif line:
                trait.append(('text', line))                # anything else makes the body differ, on purpose
            continue
        if state == 'code':
            if line == 'end ; code':
                cur['end_label'] = pending          # a label after the last instruction, or None
                state = 'tail'
                continue
            if not line:
                continue
            m = LABEL.match(line)
            if m:
                if pending is not None:
                    raise ValueError('two labels before one instruction')
                pending = int(m.group(1), 16)
                continue
            name, operands = text_instruction(line, ns_seen)
            cur['code'].append((pending, name, operands))
            pending = None
            continue
        if state == 'tail':
            if line.startswith('try '):
                c = Cursor(line)
                c.eat('try from ')
                start = c.offset()
                c.eat(' to ')
                end = c.offset()
                c.eat(' target ')
                target = c.offset()
                c.eat(' type ')
                kind = c.multiname()
                c.eat(' name ')
                var = c.multiname()
                c.eat(' end')
                cur['tries'].append((start, end, target, kind, var))
            elif line == 'end ; body':
                h = cur['head']
                bodies.append({'head': (h.get('maxstack'), h.get('localcount'), h.get('initscopedepth'),
                                        h.get('maxscopedepth'), tuple(cur['traits'])),
                               'code': tuple(cur['code']), 'end_label': cur['end_label'],
                               'tries': tuple(cur['tries'])})
                state = None
            elif line:
                raise ValueError('unexpected line after the code: %r' % line[:120])
    if state is not None:
        raise ValueError('file ends inside a method body')
    return bodies


# ---------------------------------------------------------------------------------------------------
# listing of the bodies the export leaves out, in the decompiler's notation

def show_string(s):
    if s is None:
        return 'null'
    out = []
    for ch in s:
        if ch in '"\\':
            out.append('\\' + ch)
        elif ch == '\n':
            out.append('\\n')
        elif ch == '\r':
            out.append('\\r')
        elif ch == '\t':
            out.append('\\t')
        elif ord(ch) < 32:
            out.append('\\x%02x' % ord(ch))
        else:
            out.append(ch)
    return '"' + ''.join(out) + '"'


def show_namespace(ns):
    if ns is None:
        return 'null'
    return '%s(%s%s)' % (ns[0], show_string(ns[1]), '' if ns[2] is None else ',"%s"' % ns[2])


def show_multiname(m):
    if m is None:
        return 'null'
    kind = m[0]
    if kind in ('QName', 'QNameA'):
        return '%s(%s,%s)' % (kind, show_namespace(m[1]), show_string(m[2]))
    if kind in ('RTQName', 'RTQNameA'):
        return '%s(%s)' % (kind, show_string(m[1]))
    if kind in ('RTQNameL', 'RTQNameLA'):
        return '%s()' % kind
    if kind in ('Multiname', 'MultinameA'):
        return '%s(%s,[%s])' % (kind, show_string(m[1]), ','.join(show_namespace(n) for n in m[2]))
    if kind in ('MultinameL', 'MultinameLA'):
        return '%s([%s])' % (kind, ','.join(show_namespace(n) for n in m[1]))
    return 'TypeName(%s<%s>)' % (show_multiname(m[1]), ','.join(show_multiname(x) for x in m[2]))


def show_operand(abc, op, raw_double=None):
    kind = op[0]
    if kind == 'j':
        return 'ofs%04x' % op[1]
    if kind == 'S':
        return 'ofs%04x, [%s]' % (op[1], ', '.join('ofs%04x' % t for t in op[2]))
    if kind == 'm':
        return show_multiname(op[1])
    if kind == 's':
        return show_string(op[1])
    if kind == 'n':
        return show_namespace(op[1])
    if kind == 'd':
        return 'NaN' if op[1] == 'nan' else repr(struct.unpack('>d', bytes.fromhex(op[1]))[0])
    return str(op[1])


def listing(abc, method, title):
    body = abc.body_of[method]
    info = abc.methods[method]
    c = canon_body(abc, body)
    lines = ['; %s' % t for t in title]
    lines += ['method %d' % method,
              '   params (%s) returns %s' % (', '.join(show_multiname(canon_multiname(abc, p))
                                                       for p in info['param_types']),
                                             show_multiname(canon_multiname(abc, info['return_type']))),
              '   body',
              '      maxstack %d' % body['max_stack'], '      localcount %d' % body['local_count'],
              '      initscopedepth %d' % body['init_scope_depth'],
              '      maxscopedepth %d' % body['max_scope_depth']]
    for entry in c['head'][4]:
        lines += ['      trait %s %s' % (entry[0], show_multiname(entry[1])),
                  '         slotid %s' % entry[2], '         type %s' % show_multiname(entry[3])]
        for _word, kind, value in entry[4:]:
            if kind in ('Integer', 'UInteger'):
                shown = str(value)
            elif kind == 'Double':
                shown = show_operand(abc, ('d', value))
            elif kind == 'Utf8':
                shown = show_string(value)
            elif kind == 'Namespace':
                shown = show_namespace(value)
            else:
                shown = '' if value is None else str(value)
            lines.append('         value %s(%s)' % (kind, shown))
        lines.append('      end ; trait')
    lines.append('      code')
    for label, name, operands in c['code']:
        if label is not None:
            lines.append('   ofs%04x:' % label)
        text = ', '.join(show_operand(abc, op) for op in operands)
        lines.append('         %s%s' % (name, ' ' + text if text else ''))
    if c['end_label'] is not None:
        lines.append('   ofs%04x:' % c['end_label'])
    lines.append('      end ; code')
    for start, end, target, kind, var in c['tries']:
        lines.append('      try from ofs%04x to ofs%04x target ofs%04x type %s name %s end'
                     % (start, end, target, show_multiname(kind), show_multiname(var)))
    lines += ['   end ; body', 'end ; method', '']
    return lines


# ---------------------------------------------------------------------------------------------------
# the decompiled ActionScript

REGEX_BEFORE = set('(,=:[!&|?{};+-*%<>~^')
KEYWORDS_BEFORE_REGEX = ('return', 'typeof', 'case', 'in', 'of', 'new', 'delete', 'void', 'throw')
AS_ESCAPES = {'n': '\n', 'r': '\r', 't': '\t', 'b': '\b', 'f': '\f', '0': '\0', 'v': '\v'}


CDATA_OPEN = '<![CDATA['
CDATA_CLOSE = ']]>'


def lex_line(line, inside=None):
    """Split one line of ActionScript into code, string literals, regular expressions and comments.
    inside says what an earlier line left open: 'comment' (a /* comment */) or 'cdata' (the text of an
    XML literal, <![CDATA[ ... ]]>, which the decompiler writes out over several lines).
    Returns (code with literals blanked out, [string values], [regex sources and flags], [comments],
    what is still open at the end of the line)."""
    code = []
    strings = []
    regexes = []
    comments = []
    i = 0
    n = len(line)
    if inside == 'comment':
        end = line.find('*/')
        if end < 0:
            return '', strings, regexes, [line], 'comment'
        comments.append(line[:end + 2])
        i = end + 2
    elif inside == 'cdata':
        end = line.find(CDATA_CLOSE)
        if end < 0:
            return '', strings, regexes, comments, 'cdata'
        i = end + len(CDATA_CLOSE)
    while i < n:
        ch = line[i]
        if ch == '<' and line.startswith(CDATA_OPEN, i):
            end = line.find(CDATA_CLOSE, i)
            code.append('<cdata>')
            if end < 0:
                return ''.join(code), strings, regexes, comments, 'cdata'
            i = end + len(CDATA_CLOSE)
            continue
        if ch in '"\'':
            quote = ch
            i += 1
            out = []
            while i < n and line[i] != quote:
                if line[i] == '\\' and i + 1 < n:
                    nxt = line[i + 1]
                    if nxt == 'x' and i + 3 < n:
                        out.append(chr(int(line[i + 2:i + 4], 16)))
                        i += 4
                    elif nxt == 'u' and i + 5 < n:
                        out.append(chr(int(line[i + 2:i + 6], 16)))
                        i += 6
                    else:
                        out.append(AS_ESCAPES.get(nxt, nxt))
                        i += 2
                else:
                    out.append(line[i])
                    i += 1
            i += 1
            strings.append(''.join(out))
            code.append('""')
            continue
        if ch == '/':
            nxt = line[i + 1] if i + 1 < n else ''
            before = ''.join(code).rstrip()
            regex_context = (not before or before[-1] in REGEX_BEFORE
                             or re.search(r'(?:^|[^\w$])(?:%s)$' % '|'.join(KEYWORDS_BEFORE_REGEX), before))
            if nxt == '/':
                comments.append(line[i:])
                break
            if nxt == '*':
                end = line.find('*/', i + 2)
                if end < 0:
                    comments.append(line[i:])
                    return ''.join(code), strings, regexes, comments, 'comment'
                comments.append(line[i:end + 2])
                i = end + 2
                continue
            if regex_context:
                j = i + 1
                in_class = False
                while j < n and (line[j] != '/' or in_class):
                    if line[j] == '\\':
                        j += 1
                    elif line[j] == '[':
                        in_class = True
                    elif line[j] == ']':
                        in_class = False
                    j += 1
                if j < n:
                    regexes.append(line[i + 1:j])
                    j += 1
                    flags_start = j
                    while j < n and line[j].isalpha():
                        j += 1
                    if j > flags_start:
                        regexes.append(line[flags_start:j])
                    code.append('/re/')
                    i = j
                    continue
        code.append(ch)
        i += 1
    return ''.join(code), strings, regexes, comments, None


CLASS_LINE = re.compile(r'^(?P<indent> *)(?:(?:public|internal|private|final|dynamic)\s+)*'
                        r'(?:class|interface)\s+(?P<name>[\w$]+)')
MEMBER_LINE = re.compile(r'^(?:[A-Za-z_$][\w$]*\s+)*?(?:function\s+(?:(?:get|set)\s+)?[\w$#]+\s*\(|'
                         r'(?:var|const|namespace)\s+[\w$]+)')


LABEL_LINE = re.compile(r'^[A-Za-z_$][\w$]*:$')
LABELLED_JUMP = re.compile(r'\b(?:break|continue)\s+[A-Za-z_$][\w$]*\s*;')
NUMBER = re.compile(r'(?<![\w$.])(?:0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)')
NUMBER_NAMES = re.compile(r'\b(?:NaN|Infinity)\b')


def scan_as(text):
    """Findings in one .as file, each with the class and the member declaration it sits in.
    Also returns the string literals, the regular expression literals and the numbers of the file."""
    findings = collections.defaultdict(list)
    strings = set()
    regexes = set()
    numbers = set()
    current_class = None
    class_indent = None
    member = None
    inside = None                                       # an open /* comment or <![CDATA[ text
    for number, line in enumerate(text.split('\n'), 1):
        indent = len(line) - len(line.lstrip(' '))
        stripped = line.strip()
        m = CLASS_LINE.match(line) if inside is None else None
        if inside is not None:
            pass
        elif m and current_class is None:
            current_class = m.group('name')
            class_indent = len(m.group('indent'))
            member = None
        elif current_class is not None and stripped == '}' and indent == class_indent:
            current_class = None
            member = None
        elif current_class is not None and indent == class_indent + 3 and MEMBER_LINE.match(stripped):
            member = stripped
        elif current_class is None and indent == 3 and MEMBER_LINE.match(stripped):
            member = stripped                           # a package-level function, variable or constant
        code, line_strings, line_regexes, comments, inside = lex_line(line, inside)
        strings.update(line_strings)
        regexes.update(line_regexes)
        for literal in NUMBER.findall(code):
            numbers.add(float(int(literal, 16)) if literal[:2] in ('0x', '0X') else float(literal))
        numbers.update(NUMBER_NAMES.findall(code))
        where = {'line': number, 'class': current_class or '(package level)', 'member': member or '',
                 'text': stripped[:160]}
        if UNSTRUCTURED in line:
            findings['unstructured'].append(where)
        if LABEL_LINE.match(code.strip()) and code.strip() != 'default:':
            findings['label'].append(where)
        if LABELLED_JUMP.search(code):
            findings['labelled jump'].append(where)
        for marker in FAILED_MARKERS:
            if marker in line:
                findings['failed'].append(dict(where, marker=marker))
        if any(marker in line for marker in TIMEOUT_MARKERS) and ('Timeout' in line or 'timeout' in line):
            findings['timed out'].append(where)
        for comment in comments:
            findings['comment'].append(dict(where, comment=comment[:160]))
        for name in MADE_UP_NAME.findall(code):
            findings['made-up name'].append(dict(where, name=name))
    return findings, strings, regexes, numbers


# ---------------------------------------------------------------------------------------------------

def closure_chain(abc, owners):
    """{method: (creating method, description)} for every body no trait owns."""
    created_in = {}
    for body in abc.bodies:
        for ins in swfread.disassemble(body['code']):
            if ins.name == 'newfunction':
                created_in.setdefault(ins.operands[0], []).append(body['method'])
    out = {}
    for body in abc.bodies:
        m = body['method']
        if m in owners:
            continue
        chain = []
        cur = m
        seen = set()
        while cur not in owners and cur in created_in and cur not in seen:
            seen.add(cur)
            cur = created_in[cur][0]
            chain.append(cur)
        out[m] = {'creators': created_in.get(m, []), 'chain': chain, 'root': cur if cur in owners else None}
    return out


def describe_owner(abc, owners, method, script_paths):
    kind, index, cname, what = owners[method][0]
    if kind == 'class':
        return 'class %s, %s' % (cname, what)
    return 'script %s, %s' % ((script_paths.get(index) or '?').replace('/', '.'), what)


def constants_pushed(abc, methods):
    """The string constants and the numbers from the constant pool (pushstring, pushdouble, pushint,
    pushuint) that the instructions of these methods push. Instructions that can never run are left out:
    a decompiler does not show them. Small whole numbers (pushbyte, pushshort) are left out as well:
    most of them are case numbers and loop counters the compiler made up, which are not in any source.
    Returns (strings, numbers); a number is a float, or the name 'NaN' or 'Infinity'."""
    strings = set()
    numbers = set()
    for m in methods:
        body = abc.body_of.get(m)
        if body is None:
            continue
        instructions = swfread.disassemble(body['code'])
        reachable = reachable_offsets(instructions, body['exceptions'])
        for ins in instructions:
            if ins.offset not in reachable:
                continue
            if ins.name == 'pushstring':
                strings.add(abc.strings[ins.operands[0]])
            elif ins.name in ('pushdouble', 'pushint', 'pushuint'):
                pool = {'pushdouble': abc.doubles, 'pushint': abc.ints, 'pushuint': abc.uints}[ins.name]
                value = float(pool[ins.operands[0]])
                if value != value:
                    numbers.add('NaN')
                elif value in (float('inf'), float('-inf')):
                    numbers.add('Infinity')
                else:
                    numbers.add(abs(value))
    return strings, numbers


def negative_zero_defaults(abc, owners, script_paths):
    """Places outside the instructions where the constant negative zero is used: default values of
    fields and of parameters."""
    zero = {i for i, v in enumerate(abc.doubles) if i and canon_double(v) == NEGATIVE_ZERO}
    out = []
    if not zero:
        return out
    groups = [('class %s, field ' % abc.dotted(inst['name']), inst['traits']) for inst in abc.instances]
    groups += [('class %s, static field ' % abc.dotted(inst['name']), cls['traits'])
               for inst, cls in zip(abc.instances, abc.classes)]
    groups += [('script %s, ' % (script_paths.get(i) or '?'), s['traits']) for i, s in enumerate(abc.scripts)]
    groups += [('method %d, activation variable ' % b['method'], b['traits']) for b in abc.bodies]
    for prefix, traits in groups:
        for t in traits:
            if t.get('value_kind') == 0x06 and t.get('value') in zero:
                out.append(prefix + abc.local_name(t['name']))
    for index, method in enumerate(abc.methods):
        for position, (value, kind) in enumerate(method['optional']):
            if kind == 0x06 and value in zero:
                where = describe_owner(abc, owners, index, script_paths) if index in owners else 'method %d' % index
                out.append('%s: default value of optional parameter %d' % (where, position + 1))
    return out


def check_swf(name, swf_path, out_dir, result, closures_text):
    swf = swfread.load_swf(swf_path)
    tags = swfread.walk_tags(swf)
    blocks = swfread.abc_blocks(swf, tags)
    r = {'swf': name, 'scripts': 0, 'classes': 0, 'bodies': 0, 'pcode_bodies': 0, 'identical': 0,
         'instructions': 0, 'unreachable_instructions': 0, 'pcode_problems': [], 'closures': [],
         'shown_differently': [], 'dead_jumps': 0, 'dead_jumps_shown_as_in_bytes': 0, 'stray_dead_jumps': [],
         'negative_zeros': 0, 'negative_zeros_shown_as_in_bytes': 0, 'negative_zero_defaults': [],
         'negative_zeros_in_left_out_bodies': [],
         'ns_numbers': 0, 'numbers': 0, 'numbers_found': 0, 'numbers_missing': [],
         'as_files': 0, 'failed': [], 'timed out': [], 'unstructured': [], 'comments': [], 'made_up': [],
         'labels': [], 'labelled_jumps': [],
         'strings': 0, 'strings_found': 0, 'strings_in_regex': 0, 'strings_in_xml': 0, 'strings_missing': []}
    result.append(r)
    for _block_name, start, end in blocks:
        abc = swfread.Abc(swf.data, start, end)
        owners = swfread.method_owners(abc)
        files = swfread.script_files(abc)
        script_paths = {i: p for i, p, _k in files}
        r['scripts'] += len(abc.scripts)
        r['classes'] += len(abc.instances)
        r['bodies'] += len(abc.bodies)
        closures = closure_chain(abc, owners)
        # which script a closure belongs to: the script of the method it was created in
        script_of_method = {}
        for index in range(len(abc.scripts)):
            for m in swfread.script_methods(abc, index):
                script_of_method[m] = index
        extra_methods = collections.defaultdict(list)
        for m, info in closures.items():
            if info['root'] is not None and info['root'] in script_of_method:
                extra_methods[script_of_method[info['root']]].append(m)
        for index, path, _kind in files:
            methods = swfread.script_methods(abc, index)
            bodies = []
            for m in methods:
                body = abc.body_of.get(m)
                if body is None:
                    continue
                c = canon_body(abc, body)
                bodies.append((m, c))
                r['instructions'] += len(c['code'])
                r['unreachable_instructions'] += c['unreachable']
                r['dead_jumps'] += len(c['dead_jumps'])
                r['negative_zeros'] += len(c['negative_zeros'])
                for offset, target, can_run in c['stray_targets']:
                    if can_run:
                        r['pcode_problems'].append(
                            '%s: method %d (%s): offset %d is used as a jump target or try range but is not '
                            'the start of an instruction' % (path, m, describe_owner(abc, owners, m, script_paths),
                                                             target))
                    else:
                        r['stray_dead_jumps'].append({'file': path, 'method': m, 'offset': offset,
                                                      'target': target, 'code_length': len(body['code']),
                                                      'owner': describe_owner(abc, owners, m, script_paths)})
            # -- P-code text
            pcode_path = os.path.join(out_dir, 'pcode', 'scripts', *(path or '?').split('/')) + '.pcode'
            found = collections.Counter()
            if path is None or not os.path.isfile(pcode_path):
                r['pcode_problems'].append('%s: no .pcode file' % path)
            else:
                ns_seen = []
                try:
                    for b in parse_pcode(read_text(pcode_path), ns_seen):
                        found[body_key(b)] += 1
                except (ValueError, IndexError) as e:
                    found.clear()
                    r['pcode_problems'].append('%s.pcode: cannot be read: %s' % (path, e))
                r['ns_numbers'] += len(ns_seen)
            r['pcode_bodies'] += sum(found.values())
            unmatched = []
            for m, c in bodies:
                key = body_key(c)
                if found[key] > 0:
                    found[key] -= 1
                    r['identical'] += 1
                    r['dead_jumps_shown_as_in_bytes'] += len(c['dead_jumps'])
                    r['negative_zeros_shown_as_in_bytes'] += len(c['negative_zeros'])
                else:
                    unmatched.append((m, c))
            for m, c in unmatched:
                # second try: the same body with the two known deviations of the decompiler's text applied
                differs = c['dead_jumps'] or c['negative_zeros']
                key = body_key(canon_body(abc, abc.body_of[m], as_shown=True)) if differs else None
                if key is not None and found[key] > 0:
                    found[key] -= 1
                    r['shown_differently'].append({
                        'file': path, 'method': m, 'owner': describe_owner(abc, owners, m, script_paths),
                        'code_length': len(abc.body_of[m]['code']),
                        'jumps': [{'offset': o, 'target': t, 'shown': s} for o, t, s in c['dead_jumps']],
                        'negative_zeros': c['negative_zeros']})
                else:
                    r['pcode_problems'].append('%s: method %d (%s) has no identical body in the P-code file'
                                               % (path, m, describe_owner(abc, owners, m, script_paths)))
            extra = sum(v for v in found.values() if v > 0)
            if extra:
                r['pcode_problems'].append('%s.pcode: %d bodies that match nothing in the bytecode' % (path, extra))
            # -- ActionScript text
            as_path = os.path.join(out_dir, 'as', 'scripts', *(path or '?').split('/')) + '.as'
            if path is None or not os.path.isfile(as_path):
                r['pcode_problems'].append('%s: no .as file' % path)
                continue
            r['as_files'] += 1
            text = read_text(as_path)
            findings, literals, regexes, source_numbers = scan_as(text)
            for kind, target in (('failed', 'failed'), ('timed out', 'timed out'), ('unstructured', 'unstructured'),
                                 ('comment', 'comments'), ('made-up name', 'made_up'), ('label', 'labels'),
                                 ('labelled jump', 'labelled_jumps')):
                for f in findings.get(kind, []):
                    r[target].append(dict(f, file=path))
            pushed, pushed_numbers = constants_pushed(abc, methods + extra_methods.get(index, []))
            r['numbers'] += len(pushed_numbers)
            for value in sorted(pushed_numbers, key=str):
                if value in source_numbers:
                    r['numbers_found'] += 1
                else:
                    r['numbers_missing'].append({'file': path, 'number': repr(value)})
            r['strings'] += len(pushed)
            unescaped_regexes = {x.replace('\\/', '/') for x in regexes} | regexes
            for s in sorted(pushed):
                if s in literals:
                    r['strings_found'] += 1
                elif s in unescaped_regexes:
                    r['strings_in_regex'] += 1
                elif s.startswith('<') and s.endswith('>') and s in text:
                    r['strings_in_xml'] += 1            # an XML literal, written out character for character
                else:
                    r['strings_missing'].append({'file': path, 'string': s[:120]})

        r['negative_zero_defaults'] += negative_zero_defaults(abc, owners, script_paths)

        # -- bodies the export leaves out
        for m in sorted(closures):
            info = closures[m]
            root = info['root']
            title = ['%s, method %d: a function body that is not in the P-code export' % (name, m)]
            if root is None:
                title.append('nothing creates this body: dead code')
                place = 'not referenced'
            else:
                place = describe_owner(abc, owners, root, script_paths)
                via = ' (inside anonymous function %s)' % ', '.join('method %d' % c for c in info['chain'][:-1]) \
                    if len(info['chain']) > 1 else ''
                title.append('created with newfunction in: %s%s' % (place, via))
            closures_text.extend(listing(abc, m, title))
            for offset in canon_body(abc, abc.body_of[m])['negative_zeros']:
                r['negative_zeros_in_left_out_bodies'].append('method %d (created in %s), byte offset %d'
                                                              % (m, place, offset))
            r['closures'].append({'method': m, 'created_in': place, 'nested': len(info['chain']) > 1,
                                  'file': script_paths.get(script_of_method.get(root)) if root is not None else None,
                                  'instructions': len(swfread.disassemble(abc.body_of[m]['code']))})
    return r


def main():
    if len(sys.argv) != 4:
        print(__doc__, flush=True)
        return 2
    root, extracted, report_dir = (os.path.abspath(a) for a in sys.argv[1:])
    os.makedirs(report_dir, exist_ok=True)
    for stale in ('health.md', 'health.json', 'anonymous-functions.pcode.txt'):
        if os.path.exists(os.path.join(report_dir, stale)):
            os.remove(os.path.join(report_dir, stale))
    with open(os.path.join(root, 'reports', 'inventory', 'inventory.json'), encoding='utf-8') as f:
        inv = json.load(f)
    game = [s for s in inv['swfs'] if s['path'].startswith(GAME_DIR) and not s['path'].endswith(LOADER)]
    result = []
    closures_text = ['; Function bodies that the decompiler\'s P-code export does not contain.',
                     '; Written by tools/decompile_health.py from the original SWF bytes, in the decompiler\'s',
                     '; notation. The disassembler that wrote this is the one whose output was compared, body',
                     '; by body, with the decompiler\'s own P-code for every other method (see health.md).', '']
    for s in game:
        name = s['path'][len(GAME_DIR):-len('.swf')]
        r = check_swf(name, os.path.join(root, 'original', 'site', *s['path'].split('/')),
                      os.path.join(extracted, *name.split('/')), result, closures_text)
        print('%-30s bodies %5d, in P-code export %5d, identical %5d, known deviations only %2d, '
              'left out %2d, problems %d, failed %d, timed out %d, unstructured %d'
              % (name, r['bodies'], r['pcode_bodies'], r['identical'], len(r['shown_differently']),
                 len(r['closures']), len(r['pcode_problems']), len(r['failed']), len(r['timed out']),
                 len(r['unstructured'])), flush=True)
    with open(os.path.join(report_dir, 'anonymous-functions.pcode.txt'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(closures_text) + '\n')

    total = collections.Counter()
    for r in result:
        for k, v in r.items():
            total[k] += len(v) if isinstance(v, list) else (v if isinstance(v, int) else 0)
    bad = bool(total['failed'] or total['timed out'] or total['unstructured'] or total['pcode_problems']
               or total['strings_missing'] or total['numbers_missing']
               or total['identical'] + total['shown_differently'] + total['closures'] != total['bodies'])
    write_report(report_dir, result, total, os.path.relpath(extracted, root).replace(os.sep, '/'), bad)
    with open(os.path.join(report_dir, 'health.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'result': 'problems found' if bad else 'clean', 'totals': dict(total), 'swfs': result}, f,
                  indent=1)
        f.write('\n')
    print('result: %s; report: %s' % ('PROBLEMS FOUND' if bad else 'clean', os.path.join(report_dir, 'health.md')),
          flush=True)
    return 1 if bad else 0


def number(n):
    return '{:,}'.format(n)


def write_report(report_dir, result, total, extracted, bad):
    shown = [(r['swf'], b) for r in result for b in r['shown_differently']]
    with_jumps = [(swf, b) for swf, b in shown if b['jumps']]
    with_zero = [(swf, b) for swf, b in shown if b['negative_zeros']]
    zero_defaults = [(r['swf'], d) for r in result for d in r['negative_zero_defaults']]
    lines = ['# Decompile health report', '',
             'Generated by `tools/decompile_health.py` from `%s`. Do not edit; run the tool again.' % extracted,
             'The details behind every number are in `health.json` next to this file.', '',
             '## Result', '',
             '**%s**' % ('PROBLEMS FOUND. See "Problems" below.' if bad else
                         'No method failed to decompile, timed out or came out unstructured. '
                         'The decompiler\'s output differs from the original bytes in four known ways, '
                         'listed under "What the port has to know"; one of them (negative zero) changes a value.'),
             '',
             '| The decompiled ActionScript (.as) | |', '|---|---:|',
             '| Script files searched | %s |' % number(total['as_files']),
             '| Methods that failed to decompile | **%d** |' % total['failed'],
             '| Methods that timed out | **%d** |' % total['timed out'],
             '| Lines with instructions that have no ActionScript form (§§goto, §§push ...) | **%d** |'
             % total['unstructured'],
             '| Labels, and `break` or `continue` to a label | %d, %d |' % (total['labels'], total['labelled_jumps']),
             '| Comments (a compiler keeps none, so each one would be a remark of the decompiler) | %d |'
             % total['comments'],
             '| Places with a name the decompiler made up (`name#123`) | %d |' % total['made_up'],
             '| String constants the bytecode pushes, counted per script | %s |' % number(total['strings']),
             '| ... present in the script\'s source as a string / in a regular expression / as an XML literal '
             '| %s / %d / %d |' % (number(total['strings_found']), total['strings_in_regex'],
                                   total['strings_in_xml']),
             '| ... **not** in the source | **%d** |' % total['strings_missing'],
             '| Numbers from the constant pool the bytecode pushes, counted per script | %s |'
             % number(total['numbers']),
             '| ... **not** in the source | **%d** |' % total['numbers_missing'], '',
             '| The P-code (.pcode) against the original bytes | |', '|---|---:|',
             '| Method bodies in the bytecode | %s |' % number(total['bodies']),
             '| ... in the P-code export and identical to an independent disassembly | %s |'
             % number(total['identical']),
             '| ... in the P-code export, identical except for unreachable jumps or negative zero | %d |'
             % total['shown_differently'],
             '| ... not in the P-code export (anonymous and package-level functions) | %d |' % total['closures'],
             '| ... anything else (a body that matches nothing, a file that cannot be read) | **%d** |'
             % total['pcode_problems'],
             '| Instructions compared | %s |' % number(total['instructions']), '',
             '## Per SWF', '',
             '| SWF | Scripts | Classes | Method bodies | Identical P-code | Known deviations only | '
             'Not in the export | Failed | Timed out | Unstructured |',
             '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    for r in result:
        lines.append('| %s | %d | %d | %d | %d | %d | %d | %d | %d | %d |' % (
            r['swf'], r['scripts'], r['classes'], r['bodies'], r['identical'], len(r['shown_differently']),
            len(r['closures']), len(r['failed']), len(r['timed out']), len(r['unstructured'])))
    lines.append('| **all** | %d | %d | %d | %d | %d | %d | %d | %d | %d |' % (
        total['scripts'], total['classes'], total['bodies'], total['identical'], total['shown_differently'],
        total['closures'], total['failed'], total['timed out'], total['unstructured']))

    lines += ['', '## Methods that failed, timed out or are unstructured, per class', '']
    any_bad = False
    for kind in ('failed', 'timed out', 'unstructured'):
        by_class = collections.defaultdict(list)
        for r in result:
            for f in r[kind]:
                by_class[(r['swf'], f['file'], f['class'])].append(f)
        for (swf, path, cls), items in sorted(by_class.items()):
            any_bad = True
            lines.append('- **%s**: `%s`, `%s.as`, class `%s`' % (kind, swf, path, cls))
            for f in items:
                lines.append('  - line %d, in `%s`: `%s`' % (f['line'], f['member'], f['text']))
    if not any_bad:
        lines.append('None. No .as file contains a text the decompiler writes when it gives up on a method '
                     '(%s), a timeout note, or a §§ instruction.'
                     % ', '.join('"%s"' % m for m in FAILED_MARKERS))

    problems = [(r['swf'], p) for r in result for p in r['pcode_problems']]
    problems += [(r['swf'], '%s.as: the string constant %r is not in the source' % (m['file'], m['string']))
                 for r in result for m in r['strings_missing']]
    problems += [(r['swf'], '%s.as: the number %s is not in the source' % (m['file'], m['number']))
                 for r in result for m in r['numbers_missing']]
    count_ok = total['identical'] + total['shown_differently'] + total['closures'] == total['bodies']
    if problems or not count_ok:
        lines += ['', '## Problems', '']
        lines += ['- `%s`: %s' % sp for sp in problems]
        if not count_ok:
            lines.append('- The method bodies do not add up: %d identical + %d with known deviations + %d not in '
                         'the export is not %d.' % (total['identical'], total['shown_differently'],
                                                    total['closures'], total['bodies']))

    lines += ['', '## What the port has to know', '',
              '### 1. Negative zero is shown as 0 (instructions: %d, methods: %d)'
              % (sum(len(b['negative_zeros']) for _s, b in with_zero), len(with_zero)), '',
              'The bytes push the number negative zero (`-0`). The decompiler shows `0`, in the P-code and in '
              'the ActionScript. `-0` and `0` compare as equal, but they are different values: `1 / -0` is '
              '`-Infinity`, and `Math.atan2`, `Math.min` and `Math.max` tell them apart. **Port these places '
              'as `-0`.**', '']
    if with_zero:
        lines += ['| SWF | File | Method | Byte offsets of the `pushdouble` instructions |', '|---|---|---|---|']
        for swf, b in with_zero:
            lines.append('| %s | %s.as | %s | %s |' % (swf, b['file'], b['owner'],
                                                       ', '.join(str(o) for o in b['negative_zeros'])))
    else:
        lines.append('No instruction pushes negative zero.')
    lines += ['', 'Negative zero as the default value of a field or of a parameter (shown the same way; these '
              'are not instructions, so they are listed from the bytecode): %s'
              % ('; '.join('`%s`: %s' % d for d in zero_defaults) if zero_defaults else 'none.'),
              'Instructions that push negative zero and are shown correctly: %d.'
              % total['negative_zeros_shown_as_in_bytes'],
              'The function bodies that the P-code export leaves out (section 2) were searched as well: %s'
              % ('; '.join('`%s`: %s' % (r['swf'], place) for r in result
                           for place in r['negative_zeros_in_left_out_bodies'])
                 if total['negative_zeros_in_left_out_bodies'] else 'none of them pushes negative zero.'), '',
              '### 2. Function bodies without P-code in the export (%d)' % total['closures'], '',
              'The P-code export shows an anonymous function only as `newfunction <number>` in the method '
              'that creates it; the body of the function is not written. A package-level function is compiled '
              'the same way (its script creates it with `newfunction`), so its .pcode file holds only the '
              'script initialiser. The **ActionScript of these functions is present** in the .as files. Their '
              'P-code is in `anonymous-functions.pcode.txt` next to this report, written by this tool from the '
              'original bytes.', '',
              '| SWF | File | Created in | Method number | Instructions | Inside another anonymous function |',
              '|---|---|---|---:|---:|---|']
    for r in result:
        for c in r['closures']:
            lines.append('| %s | %s | %s | %d | %d | %s |' % (r['swf'], (c['file'] or '?') + '.as', c['created_in'],
                                                             c['method'], c['instructions'],
                                                             'yes' if c['nested'] else ''))
    made = collections.defaultdict(collections.Counter)
    for r in result:
        for f in r['made_up']:
            made[(r['swf'], f['file'])][f['name']] += 1
    lines += ['', '### 3. Names the decompiler made up: `name#number` (%d places in %d files)'
              % (total['made_up'], len(made)), '',
              'Where a class can see several members with the same name in different namespaces, the '
              'decompiler tells them apart by adding `#` and a number. That is not ActionScript. The name is '
              'the part before the `#`; which member is meant follows from the namespace, which the P-code '
              'shows.', '', '| SWF | File | Names | Places |', '|---|---|---|---:|']
    for (swf, path), names in sorted(made.items()):
        lines.append('| %s | %s.as | %s | %d |' % (swf, path, ', '.join('`%s`' % n for n in sorted(names)),
                                                 sum(names.values())))
    stray = sum(len(r['stray_dead_jumps']) for r in result)
    lines += ['', '### 4. Unreachable jumps are shown with another target (jumps: %d, methods: %d)'
              % (sum(len(b['jumps']) for _s, b in with_jumps), len(with_jumps)), '',
              'The compiler left `jump` instructions that can never run, for example after a `return` and in '
              'the code it generates for a `switch`. The P-code export shows each of them as a jump to the '
              'instruction that follows it. In the bytes they point elsewhere; %d of them point past the end '
              'of their method. **Nothing changes for the port**: these instructions cannot run, and the '
              'ActionScript does not contain them. Whoever needs the exact bytes finds them in the XML dump '
              '(`codeBytes`), which the reconciliation compares with the SWF. Unreachable instructions in all: '
              '%s of %s. Unreachable jumps that the export shows as they are in the bytes: %d.'
              % (stray, number(total['unreachable_instructions']), number(total['instructions']),
                 total['dead_jumps_shown_as_in_bytes']), '',
              '| SWF | File | Method | Jumps: byte offset, target in the bytes, target shown |', '|---|---|---|---|']
    for swf, b in with_jumps:
        lines.append('| %s | %s.pcode | %s | %s |' % (
            swf, b['file'], b['owner'],
            '; '.join('%d: %d%s, shown %d' % (j['offset'], j['target'],
                                             ' (past the end, %d)' % b['code_length']
                                             if j['target'] > b['code_length'] else '', j['shown'])
                      for j in b['jumps'])))

    lines += ['', '## How this was checked', '',
              '**P-code.** For each script, the method bodies it owns (script initialiser, package-level '
              'methods, and per class the static initialiser, the constructor and every method, getter and '
              'setter) are disassembled from the original SWF by `tools/swfread.py`, which shares no code with '
              'the decompiler. Each body is compared with the bodies in the script\'s .pcode file: maxstack, '
              'localcount, initscopedepth, maxscopedepth, the variables of the activation object (kind, name, '
              'slot number, type, default value), every '
              'instruction with its operands (names with their namespaces, strings, numbers bit for bit, '
              'argument counts), the position of every label, every jump and switch target, and every try '
              'range with its type and variable name. A body counts as identical only when all of that is '
              'equal. A body that is not identical is compared once more with the two deviations of sections '
              '1 and 4 applied; if it then matches, it is listed there, otherwise it is a problem.', '',
              'The decompiler writes a number after a namespace, as in `PrivateNamespace(null,"258")`, when '
              'the constant pool has several namespaces of that kind and name. The number is the position '
              'among them, counted from 0, and the first one is written without a number. That rule was found '
              'by this comparison and is part of it: %s such references were compared.'
              % number(total['ns_numbers']), '',
              '**ActionScript.** Every .as file is searched line by line. The decompiler\'s failure texts and '
              'the §§ sign are looked for in the whole line, so one inside a string of the game would '
              'be reported too, and looked at. Labels, made-up names, comments and numbers are looked for in '
              'the code only: strings, regular expressions, comments and XML text (`<![CDATA[ ... ]]>`) are '
              'told apart from code. The class and the member a finding sits in are taken from the '
              'indentation the decompiler uses.', '',
              '**Constants.** For each script, every string constant and every number of the constant pool '
              'that an instruction pushes (`pushstring`, `pushdouble`, `pushint`, `pushuint`) has to appear in '
              'the script\'s .as file. Instructions that cannot run are left out, and so are `pushbyte` and '
              '`pushshort`: most of those are case numbers and loop counters the compiler made up. A number '
              'counts as present when its magnitude appears anywhere in the file; sign and place are not '
              'checked here (the P-code comparison checks every instruction).', '',
              '## What this does not show', '',
              '- That the ActionScript means the same as the bytecode. The checks above find methods the '
              'decompiler gave up on, constants it lost, and P-code that differs from the bytes. They do not '
              'prove that every statement was reconstructed correctly. The P-code is the reference when a '
              'method looks wrong, and the comparison against the original game in later phases is the test.',
              '- Default values of fields and of parameters, and the types in declarations and signatures: '
              'they are not instructions and are not compared here. The reconciliation compares the names '
              'and kinds of all members with the bytecode.', '']
    with open(os.path.join(report_dir, 'health.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines) + '\n')


if __name__ == '__main__':
    sys.exit(main())
