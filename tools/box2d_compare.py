"""box2d_compare.py - is the Box2D inside the game the published Box2DFlash 2.1a, or a changed copy?

    python -I -u tools/box2d_compare.py <project_root> <upstream_Source_dir> <report_dir>
    python -I -u tools/box2d_compare.py <project_root> <upstream_Source_dir> <report_dir> --plant-faults <scratch_dir>

PLAN.md, Phase 1 step 5 (section 4.6). <upstream_Source_dir> is the folder "Source" of the unpacked
Box2DFlashAS3 2.1a archive. <scratch_dir> is a new folder below a folder named "scratch" inside the
project; the tool makes it and removes it again.

Three comparisons, for every class of the package Box2D that the game contains:
  1. Classes and members, against the bytes of the main SWF (tools/swfread.py, not the decompiler output):
     base class, interfaces, and for every member its name, kind, static or not, namespace, declared type,
     parameter types, default values, return type, and the constant a field starts with.
  2. Method bodies and field initialisers, statement by statement, against the decompiled source in
     extracted/: both texts are reduced to one form (canonical() below says how) and compared in order.
  3. Method bodies by fingerprint, against the bytes of the SWF: names, strings, numbers and counts of
     operations. Independent of the decompiler; does not see order. RULES names what the compiler does
     that the fingerprint has to allow for.

A body that differs in comparison 2 needs an entry in tools/box2d_game_changes.json: either "changed",
with the edits that turn the upstream file into the game's code (the tool applies them to a copy and
checks that the body is then the same), or "read", for a body that is the same code written differently
by the decompiler (read by eye, valid only for the exact differences recorded).

The tool also tests itself: it copies the upstream source, changes it in known places (FAULTS) and
checks that each change is reported.

Writes <report_dir>/box2d-vs-upstream.md and .json. Reads original/, extracted/ and the upstream folder.
Exit code 0 when every difference is accounted for and every planted fault was reported.
The upstream files are untrusted text: they are read, never run.
"""
import collections
import difflib
import hashlib
import json
import math
import os
import re
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import swfread  # noqa: E402

MAIN_SWF = ('original', 'site', 'games', 'robo-rampage', 'es', 'roborampage_original.swf')
PACKAGE = 'Box2D'
DECOMPILED = ('extracted', 'roborampage_original', 'as', 'scripts')
TYPE_DEFAULT = {'int': ('number', 0.0), 'uint': ('number', 0.0), 'Boolean': ('false', None)}
INTERFACE = 0x04
MAX_SOURCE = 2 * 1024 * 1024
MARK = chr(1)            # in front of a local variable's name while a body is being reduced


def say(*a):
    print(*a, flush=True)


# ---------------------------------------------------------------------------------------------------
# ActionScript 3 source: tokens

TOKEN = re.compile(r'''
  (?P<ws>\s+)
 |(?P<lc>//[^\n]*)
 |(?P<bc>/\*.*?\*/)
 |(?P<num>0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)
 |(?P<id>[A-Za-z_$][A-Za-z0-9_$]*)
 |(?P<str>"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')
 |(?P<op>>>>=|\.\.\.|===|!==|>>>|<<=|>>=|&&=|\|\|=|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|/=|%=|&=|\|=|\^=|<<|>>|::|\.<|[{}()\[\];,.:?~!<>=+\-*/%&|^@])
''', re.X | re.S)

Tok = collections.namedtuple('Tok', 'kind text line nl')


class SourceError(Exception):
    pass


def lex(text, where):
    out = []
    pos = 0
    line = 1
    nl = True
    n = len(text)
    while pos < n:
        m = TOKEN.match(text, pos)
        if not m:
            raise SourceError('%s, line %d: cannot read %r' % (where, line, text[pos:pos + 20]))
        kind = m.lastgroup
        s = m.group()
        if kind in ('ws', 'lc', 'bc'):
            if '\n' in s:
                nl = True
        else:
            out.append(Tok(kind, s, line, nl))
            nl = False
        line += s.count('\n')
        pos = m.end()
    return out


MODS = {'public', 'private', 'protected', 'internal', 'static', 'override', 'final', 'native', 'dynamic', 'virtual'}
DECL = {'var', 'const', 'function'}
OPEN = {'(': ')', '[': ']', '{': '}'}
CLOSE = {')', ']', '}'}


def match(T, i):
    """Index of the bracket that closes the one at T[i]."""
    depth = 0
    for j in range(i, len(T)):
        s = T[j].text
        if T[j].kind == 'op':
            if s in OPEN:
                depth += 1
            elif s in CLOSE:
                depth -= 1
                if depth == 0:
                    return j
    raise SourceError('line %d: bracket %s is never closed' % (T[i].line, T[i].text))


def parse_type(T, i):
    """A type after ':' -> (name, next index). Qualified names keep their last part."""
    if T[i].text == '*':
        return '*', i + 1
    if T[i].kind != 'id':
        raise SourceError('line %d: a type was expected, found %r' % (T[i].line, T[i].text))
    name = T[i].text
    i += 1
    while i + 1 < len(T) and T[i].text == '.' and T[i + 1].kind == 'id':
        name = T[i + 1].text
        i += 2
    if i < len(T) and T[i].text == '.<':
        inner, i = parse_type(T, i + 1)
        if T[i].text in ('>>', '>>>'):
            T[i] = T[i]._replace(text=T[i].text[1:])      # one > closes this parameter, the rest stays
        elif T[i].text == '>':
            i += 1
        else:
            raise SourceError('line %d: > was expected after a type parameter' % T[i].line)
        name = '%s.<%s>' % (name, inner)
    return name, i


def starts_declaration(T, j, end):
    x = T[j]
    if x.kind != 'id':
        return False
    if x.text in MODS or x.text in DECL:
        return True
    return j + 1 < end and T[j + 1].kind == 'id' and (T[j + 1].text in MODS or T[j + 1].text in DECL)


def parse_params(T, i):
    """T[i] is '('. -> (list of {name, type, default tokens or None, rest}, index after ')')."""
    close = match(T, i)
    params = []
    j = i + 1
    while j < close:
        rest = False
        if T[j].text == '...':
            rest = True
            j += 1
        if T[j].kind != 'id':
            raise SourceError('line %d: a parameter name was expected, found %r' % (T[j].line, T[j].text))
        name = T[j].text
        j += 1
        typ = '*'
        if j < close and T[j].text == ':':
            typ, j = parse_type(T, j + 1)
        default = None
        if j < close and T[j].text == '=':
            j += 1
            start = j
            depth = 0
            while j < close and not (depth == 0 and T[j].text == ','):
                if T[j].kind == 'op' and T[j].text in OPEN:
                    depth += 1
                elif T[j].kind == 'op' and T[j].text in CLOSE:
                    depth -= 1
                j += 1
            default = T[start:j]
        params.append({'name': name, 'type': typ, 'default': default, 'rest': rest})
        if j < close:
            if T[j].text != ',':
                raise SourceError('line %d: , was expected between parameters, found %r' % (T[j].line, T[j].text))
            j += 1
    return params, close + 1


def parse_members(T, start, end, where):
    members = []
    mods = []
    j = start
    while j < end:
        t = T[j]
        if t.kind == 'op' and t.text == ';':
            mods = []
            j += 1
        elif t.kind == 'op' and t.text == '[':
            j = match(T, j) + 1
        elif t.kind == 'id' and t.text in ('var', 'const'):
            kind = t.text
            j += 1
            while True:
                if T[j].kind != 'id':
                    raise SourceError('%s, line %d: a name was expected after %s' % (where, T[j].line, kind))
                name, line = T[j].text, T[j].line
                j += 1
                typ = '*'
                if j < end and T[j].text == ':':
                    typ, j = parse_type(T, j + 1)
                init = None
                if j < end and T[j].kind == 'op' and T[j].text == '=':
                    j += 1
                    first = j
                    depth = 0
                    while j < end:
                        x = T[j]
                        if depth == 0 and ((x.kind == 'op' and x.text in (',', ';'))
                                           or (x.nl and j > first and starts_declaration(T, j, end))):
                            break
                        if x.kind == 'op' and x.text in OPEN:
                            depth += 1
                        elif x.kind == 'op' and x.text in CLOSE:
                            depth -= 1
                        j += 1
                    init = T[first:j]
                members.append({'kind': kind, 'name': name, 'mods': list(mods), 'type': typ, 'init': init,
                                'line': line})
                if j < end and T[j].kind == 'op' and T[j].text == ',':
                    j += 1
                    continue
                break
            mods = []
        elif t.kind == 'id' and t.text == 'function':
            j += 1
            kind = 'method'
            if T[j].text in ('get', 'set') and T[j + 1].kind == 'id':
                kind = 'getter' if T[j].text == 'get' else 'setter'
                j += 1
            name, line = T[j].text, T[j].line
            j += 1
            if T[j].text != '(':
                raise SourceError('%s, line %d: ( was expected after function %s' % (where, T[j].line, name))
            params, j = parse_params(T, j)
            ret = '*'
            if j < end and T[j].text == ':':
                ret, j = parse_type(T, j + 1)
            body = None
            if j < end and T[j].kind == 'op' and T[j].text == '{':
                k = match(T, j)
                body = T[j + 1:k]
                j = k + 1
            members.append({'kind': kind, 'name': name, 'mods': list(mods), 'params': params, 'ret': ret,
                            'body': body, 'line': line})
            mods = []
        elif t.kind == 'id' and t.text in ('import', 'use', 'include'):
            while j < end and not (T[j].kind == 'op' and T[j].text == ';'):
                j += 1
        elif t.kind == 'id':
            mods.append(t.text)
            j += 1
        else:
            raise SourceError('%s, line %d: unexpected %r between the members of a class' % (where, t.line, t.text))
    return members


def parse_source(path, where):
    """-> (classes, namespaces) declared in one .as file."""
    size = os.path.getsize(path)
    if size > MAX_SOURCE:
        raise SourceError('%s: %d bytes is too large for a source file' % (where, size))
    with open(path, 'rb') as f:
        raw = f.read()
    text = raw.decode('utf-8-sig', 'replace')
    T = lex(text, where)
    classes = []
    namespaces = []
    package = ''
    i = 0
    n = len(T)
    while i < n:
        t = T[i]
        if t.kind == 'id' and t.text == 'package':
            i += 1
            parts = []
            while T[i].text != '{':
                parts.append(T[i].text)
                i += 1
            package = ''.join(parts)
            i += 1
        elif t.kind == 'id' and t.text in ('class', 'interface') and (i == 0 or T[i - 1].text != '.'):
            name = T[i + 1].text
            j = i + 2
            extends = None
            implements = []
            while T[j].text != '{':
                if T[j].text == 'extends':
                    if t.text == 'class':
                        extends, j = parse_type(T, j + 1)
                    else:
                        j += 1                              # an interface extends interfaces
                elif T[j].kind == 'id' and T[j].text != 'implements':
                    typ, j = parse_type(T, j)
                    implements.append(typ)
                else:
                    j += 1
            close = match(T, j)
            classes.append({'package': package, 'name': name, 'interface': t.text == 'interface',
                            'extends': extends, 'implements': implements, 'line': t.line, 'file': where,
                            'members': parse_members(T, j + 1, close, where)})
            i = close + 1
        elif (t.kind == 'id' and t.text == 'namespace' and i + 1 < n and T[i + 1].kind == 'id'
              and (i == 0 or T[i - 1].text != 'use')):
            value = None
            if T[i + 2].text == '=' and T[i + 3].kind == 'str':
                value = T[i + 3].text[1:-1]
            namespaces.append({'package': package, 'name': T[i + 1].text, 'value': value, 'file': where})
            i += 2
        else:
            i += 1
    return classes, namespaces, text


# ---------------------------------------------------------------------------------------------------
# Fingerprints

KEYWORDS = {'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'delete', 'do', 'else', 'extends',
            'false', 'finally', 'for', 'function', 'if', 'implements', 'import', 'in', 'instanceof', 'interface',
            'internal', 'is', 'native', 'new', 'null', 'package', 'private', 'protected', 'public', 'return',
            'super', 'switch', 'this', 'throw', 'true', 'try', 'typeof', 'use', 'var', 'void', 'while', 'with',
            'as', 'each'}
BEFORE_EXPRESSION = {'return', 'case', 'in', 'typeof', 'delete', 'throw', 'else', 'do', 'void', 'new', 'is', 'as'}
NOT_NAMES = {'NaN', 'undefined', 'Infinity'}
SOURCE_OPS = {'+': 'add', '+=': 'add', '*': 'multiply', '*=': 'multiply', '/': 'divide', '/=': 'divide',
              '%': 'modulo', '%=': 'modulo', '-=': 'subtract', '++': 'count up', '--': 'count down',
              '<<': 'shift left', '<<=': 'shift left', '>>': 'shift right', '>>=': 'shift right',
              '>>>': 'unsigned shift right', '>>>=': 'unsigned shift right', '&': 'bit and', '&=': 'bit and',
              '|': 'bit or', '|=': 'bit or', '^': 'bit xor', '^=': 'bit xor', '~': 'bit not',
              '<': 'less than', '<=': 'less or equal', '>': 'greater than', '>=': 'greater or equal',
              '==': 'equal', '!=': 'equal', '===': 'strictly equal', '!==': 'strictly equal'}
BYTE_OPS = {'add': 'add', 'add_i': 'add', 'subtract': 'subtract', 'subtract_i': 'subtract',
            'multiply': 'multiply', 'multiply_i': 'multiply', 'divide': 'divide', 'modulo': 'modulo',
            'negate': 'negate', 'negate_i': 'negate',
            'increment': 'count up', 'increment_i': 'count up', 'inclocal': 'count up', 'inclocal_i': 'count up',
            'decrement': 'count down', 'decrement_i': 'count down', 'declocal': 'count down',
            'declocal_i': 'count down',
            'lshift': 'shift left', 'rshift': 'shift right', 'urshift': 'unsigned shift right',
            'bitand': 'bit and', 'bitor': 'bit or', 'bitxor': 'bit xor', 'bitnot': 'bit not',
            'iflt': 'less than', 'ifnlt': 'less than', 'lessthan': 'less than',
            'ifle': 'less or equal', 'ifnle': 'less or equal', 'lessequals': 'less or equal',
            'ifgt': 'greater than', 'ifngt': 'greater than', 'greaterthan': 'greater than',
            'ifge': 'greater or equal', 'ifnge': 'greater or equal', 'greaterequals': 'greater or equal',
            'ifeq': 'equal', 'ifne': 'equal', 'equals': 'equal',
            'ifstricteq': 'strictly equal', 'ifstrictne': 'strictly equal', 'strictequals': 'strictly equal'}
NAME_INSTRUCTIONS = {'getproperty', 'setproperty', 'initproperty', 'callproperty', 'callpropvoid', 'callproplex',
                     'constructprop', 'findpropstrict', 'findproperty', 'getlex', 'getsuper', 'setsuper',
                     'callsuper', 'callsupervoid', 'deleteproperty', 'finddef', 'getdescendants'}
ESCAPES = {'n': '\n', 't': '\t', 'r': '\r', '0': '\0', 'b': '\b', 'f': '\f', 'v': '\v'}


def new_fp():
    return {'names': set(), 'numbers': collections.Counter(), 'strings': collections.Counter(),
            'operations': collections.Counter(), 'switches': 0, 'loops_over_keys': 0, 'type_tests': set(),
            'locals': set(), 'inner_function': False, 'cases': 0}


def merge_fp(a, b):
    a['names'] |= b['names']
    a['numbers'] += b['numbers']
    a['strings'] += b['strings']
    a['operations'] += b['operations']
    a['switches'] += b['switches']
    a['loops_over_keys'] += b['loops_over_keys']
    a['type_tests'] |= b['type_tests']
    a['locals'] |= b['locals']
    a['inner_function'] = a['inner_function'] or b['inner_function']
    a['cases'] += b['cases']
    return a


def number_key(v):
    v = float(v)
    if v != v:
        return 'NaN'
    if v == 0:
        return '-0' if math.copysign(1.0, v) < 0 else '0'
    return repr(v)


def number_of(text):
    return float(int(text, 16)) if text[:2] in ('0x', '0X') else float(text)


def unescape(body):
    out = []
    i = 0
    while i < len(body):
        c = body[i]
        if c == '\\' and i + 1 < len(body):
            d = body[i + 1]
            if d == 'u' and i + 5 < len(body) + 0 and re.match(r'[0-9a-fA-F]{4}', body[i + 2:i + 6]):
                out.append(chr(int(body[i + 2:i + 6], 16)))
                i += 6
                continue
            if d == 'x' and re.match(r'[0-9a-fA-F]{2}', body[i + 2:i + 4]):
                out.append(chr(int(body[i + 2:i + 4], 16)))
                i += 4
                continue
            out.append(ESCAPES.get(d, d))
            i += 2
            continue
        out.append(c)
        i += 1
    return ''.join(out)


def is_unary_position(prev):
    if prev is None:
        return True
    if prev.kind == 'op':
        return prev.text not in (')', ']', '}', '++', '--')
    if prev.kind == 'id':
        return prev.text in BEFORE_EXPRESSION
    return False


def declarations(T, local_names=()):
    """What a stretch of source tokens declares.
    -> {'order': local names in the order they are declared (the given names first),
        'declared': token indexes that are a declared name, 'types': token indexes that belong to a type,
        'type_tests': types named after as/is, 'inner_function': True if a function is written inside}"""
    order = list(local_names)
    known = set(order)
    declared = set()
    skip_type = set()
    type_tests = set()
    inner = False
    n = len(T)
    i = 0
    var_depths = []                      # bracket depth at which a var statement is open
    depth = 0

    def add(name):
        if name not in known:
            known.add(name)
            order.append(name)

    while i < n:
        t = T[i]
        if t.kind == 'op' and t.text in OPEN:
            depth += 1
        elif t.kind == 'op' and t.text in CLOSE:
            depth -= 1
            while var_depths and var_depths[-1] > depth:
                var_depths.pop()
        elif t.kind == 'op' and t.text == ';':
            while var_depths and var_depths[-1] >= depth:
                var_depths.pop()
        declarator = False
        if t.kind == 'id' and t.text in ('var', 'const') and (i == 0 or T[i - 1].text != '.'):
            var_depths.append(depth)
            declarator = True
            i += 1
        elif t.kind == 'op' and t.text == ',' and var_depths and var_depths[-1] == depth:
            declarator = True
            i += 1
        if declarator:
            if i < n and T[i].kind == 'id':
                add(T[i].text)
                declared.add(i)
                i += 1
                if i < n and T[i].text == ':':
                    typ, j = parse_type(T, i + 1)
                    skip_type.update(range(i, j))
                    i = j
            continue
        if t.kind == 'id' and t.text == 'function' and (i == 0 or T[i - 1].text != '.'):
            inner = True
            j = i + 1
            if j < n and T[j].kind == 'id':
                add(T[j].text)
                declared.add(j)
                j += 1
            if j < n and T[j].text == '(':
                params, k = parse_params(T, j)
                for p in params:
                    add(p['name'])
                close = k - 1
                x = j + 1
                while x < close:                       # names and types of the parameters are not references
                    if T[x].kind == 'id' and T[x].text in known and T[x - 1].text in ('(', ',', '...'):
                        declared.add(x)
                        if T[x + 1].text == ':':
                            typ, y = parse_type(T, x + 2)
                            skip_type.update(range(x + 1, y))
                            x = y
                            continue
                    x += 1
                if k < n and T[k].text == ':':
                    typ, y = parse_type(T, k + 1)
                    skip_type.update(range(k, y))
        elif t.kind == 'id' and t.text == 'catch' and i + 2 < n and T[i + 1].text == '(' and T[i + 2].kind == 'id':
            add(T[i + 2].text)
            declared.add(i + 2)
            if T[i + 3].text == ':':
                typ, j = parse_type(T, i + 4)
                skip_type.update(range(i + 3, j))
        elif t.kind == 'id' and t.text in ('as', 'is') and i + 1 < n and (T[i + 1].kind == 'id' or T[i + 1].text == '*'):
            typ, j = parse_type(T, i + 1)
            type_tests.add(typ)
            skip_type.update(range(i + 1, j))
        i += 1
    return {'order': order, 'declared': declared, 'types': skip_type, 'type_tests': type_tests,
            'inner_function': inner}


def source_fp(T, local_names):
    """Fingerprint of a stretch of source tokens. local_names: names that are parameters."""
    fp = new_fp()
    d = declarations(T, local_names)
    locals_ = set(d['order'])
    declared = d['declared']
    skip_type = d['types']
    fp['type_tests'] |= d['type_tests']
    fp['locals'] = set(locals_)
    fp['inner_function'] = d['inner_function']
    n = len(T)
    # pass 2: names, numbers, strings, operations
    prev = None
    negative_next = False
    i = 0
    while i < n:
        t = T[i]
        if i in skip_type or i in declared:
            prev = t
            i += 1
            continue
        if t.kind == 'id':
            after_dot = prev is not None and prev.kind == 'op' and prev.text == '.'
            if after_dot:
                fp['names'].add(t.text)
            elif t.text == 'switch':
                fp['switches'] += 1
            elif t.text in ('case', 'default'):
                fp['cases'] += 1
            elif t.text == 'in' or (t.text == 'each'):
                if t.text == 'in' and _inside_for_header(T, i):
                    fp['loops_over_keys'] += 1
            elif t.text in KEYWORDS or t.text in locals_ or t.text in NOT_NAMES:
                pass
            else:
                fp['names'].add(t.text)
        elif t.kind == 'num':
            v = number_of(t.text)
            if negative_next:
                v = -v
                negative_next = False
            fp['numbers'][number_key(v)] += 1
        elif t.kind == 'str':
            fp['strings'][unescape(t.text[1:-1])] += 1
        else:
            s = t.text
            if s == '.<':
                j = i + 1
                depth = 1
                while j < n and depth:
                    if T[j].text == '.<':
                        depth += 1
                    elif T[j].text == '>':
                        depth -= 1
                    elif T[j].text == '>>':
                        depth -= 2
                    elif T[j].kind == 'id':
                        fp['names'].add(T[j].text)
                    j += 1
                prev = T[j - 1]
                i = j
                continue
            if s == '-':
                if is_unary_position(prev):
                    if i + 1 < n and T[i + 1].kind == 'num':
                        negative_next = True
                    else:
                        fp['operations']['negate'] += 1
                else:
                    fp['operations']['subtract'] += 1
            elif s == '+':
                if not is_unary_position(prev):
                    fp['operations']['add'] += 1
            elif s in SOURCE_OPS:
                fp['operations'][SOURCE_OPS[s]] += 1
        prev = t
        i += 1
    return fp


def _inside_for_header(T, i):
    """True when the 'in' at T[i] belongs to for (x in y) or for each (x in y)."""
    depth = 0
    j = i - 1
    while j >= 0:
        s = T[j].text
        if T[j].kind == 'op' and s in CLOSE:
            depth += 1
        elif T[j].kind == 'op' and s in OPEN:
            if depth == 0:
                return s == '(' and j >= 1 and T[j - 1].text in ('for', 'each')
            depth -= 1
        elif T[j].kind == 'op' and s == ';' and depth == 0:
            return False
        j -= 1
    return False


def byte_fp(abc, method, seen=None):
    """Fingerprint of a method body from its bytecode, the functions it creates included."""
    fp = new_fp()
    seen = seen if seen is not None else set()
    if method in seen or method not in abc.body_of:
        return fp
    seen.add(method)
    for ins in swfread.disassemble(abc.body_of[method]['code']):
        name = ins.name
        if name in NAME_INSTRUCTIONS:
            local = abc.local_name(ins.operands[0])
            if local != '*' and local not in NOT_NAMES:
                fp['names'].add(local.split('.<')[0])
                if '.<' in local:
                    fp['names'].update(x for x in re.findall(r'[A-Za-z_$][\w$]*', local))
        elif name in ('astype', 'istype', 'coerce'):
            if name != 'coerce':
                fp['type_tests'].add(abc.local_name(ins.operands[0]))
        elif name in ('pushbyte', 'pushshort'):
            fp['numbers'][number_key(ins.operands[0])] += 1
        elif name == 'pushint':
            fp['numbers'][number_key(abc.ints[ins.operands[0]])] += 1
        elif name == 'pushuint':
            fp['numbers'][number_key(abc.uints[ins.operands[0]])] += 1
        elif name == 'pushdouble':
            fp['numbers'][number_key(abc.doubles[ins.operands[0]])] += 1
        elif name == 'pushstring':
            fp['strings'][abc.strings[ins.operands[0]]] += 1
        elif name == 'lookupswitch':
            fp['switches'] += 1
        elif name == 'hasnext2':
            fp['loops_over_keys'] += 1
        elif name == 'newfunction':
            merge_fp(fp, byte_fp(abc, ins.operands[0], seen))
        if name in BYTE_OPS:
            fp['operations'][BYTE_OPS[name]] += 1
    return fp


# What the compiler does that makes the two fingerprints differ without the code being different.
# The fingerprint is compared in a form these effects cannot disturb:
#   - numbers as a set, without 0, 1 and -1: the compiler pushes a value once and duplicates it when it is
#     used twice in a row, starts some local variables with an extra 0, numbers the cases of a switch,
#     and turns "x - 1" into a count-down instruction;
#   - "add" together with "count up", "subtract" together with "count down" (x + 1, x - 1, x++, x--);
#   - strict comparisons are not counted where both sides have a switch statement.
# Each rule below is applied only where its own test holds, and every use is counted in the report.
RULES = {
    'type test': 'x as T and x is T: the compiler looks the type up by name where it does not know the type',
    'own class': 'a class that names itself (new b2Vec2() inside b2Vec2): the compiler reaches the class '
                 'without looking its name up',
    'captured variable': 'a local variable or parameter that an inner function uses is kept under its name',
    'switch': 'a switch statement: the compiler numbers the cases, 0 up to the number of cases, and pushes '
              'these numbers',
}
LOOSE_NUMBERS = ('0', '1.0', '-1.0', '-0')


def compare_fp(src, byt, own_class=None, local_names=(), has_inner_function=False):
    """-> (differences, rules used). differences is a list of readable lines; empty when equal."""
    used = []
    names_src = set(src['names'])
    names_byt = set(byt['names'])
    extra_types = (names_byt - names_src) & src['type_tests']
    if extra_types:
        names_src |= extra_types
        used.append('type test')
    if own_class and own_class in names_src and own_class not in names_byt:
        names_src.discard(own_class)
        used.append('own class')
    if has_inner_function:
        captured = (names_byt - names_src) & set(local_names)
        if captured:
            names_byt -= captured
            used.append('captured variable')
    diff = []
    if names_src - names_byt:
        diff.append('names only upstream: ' + ', '.join(sorted(names_src - names_byt)))
    if names_byt - names_src:
        diff.append('names only in the game: ' + ', '.join(sorted(names_byt - names_src)))
    num_src = {k for k in src['numbers'] if k not in LOOSE_NUMBERS}
    num_byt = {k for k in byt['numbers'] if k not in LOOSE_NUMBERS}
    if src['switches'] and src['switches'] == byt['switches']:
        numbering = {k for k in num_byt - num_src
                     if float(k) == int(float(k)) and 0 <= float(k) <= src['cases']}
        if numbering:
            num_byt -= numbering
            used.append('switch')
    if num_src - num_byt:
        diff.append('numbers only upstream: ' + ', '.join(sorted(num_src - num_byt)))
    if num_byt - num_src:
        diff.append('numbers only in the game: ' + ', '.join(sorted(num_byt - num_src)))
    str_src = set(src['strings'])
    str_byt = set(byt['strings'])
    if str_src != str_byt:
        diff.append('strings: %s upstream, %s in the game' % (json.dumps(sorted(str_src - str_byt)),
                                                             json.dumps(sorted(str_byt - str_src))))
    ops_src = collections.Counter(src['operations'])
    ops_byt = collections.Counter(byt['operations'])
    for c in (ops_src, ops_byt):
        c['add or count up'] = c.pop('add', 0) + c.pop('count up', 0)
        c['subtract or count down'] = c.pop('subtract', 0) + c.pop('count down', 0)
    if src['switches'] and src['switches'] == byt['switches']:
        ops_src.pop('strictly equal', None)
        ops_byt.pop('strictly equal', None)
    for op in sorted(set(ops_src) | set(ops_byt)):
        if ops_src[op] != ops_byt[op]:
            diff.append('%s: %d upstream, %d in the game' % (op, ops_src[op], ops_byt[op]))
    if src['switches'] != byt['switches']:
        diff.append('switch statements: %d upstream, %d in the game' % (src['switches'], byt['switches']))
    return diff, used


# ---------------------------------------------------------------------------------------------------
# The game side: classes and members from the bytecode

NS_WORDS = {'PackageNamespace': 'public', 'PrivateNamespace': 'private', 'ProtectedNamespace': 'protected',
            'StaticProtectedNs': 'protected', 'PackageInternalNs': 'internal'}


def constant(abc, kind, index):
    """A constant of the pool as a Python value, tagged with its kind."""
    if kind == 0x03:
        return ('number', float(abc.ints[index]))
    if kind == 0x04:
        return ('number', float(abc.uints[index]))
    if kind == 0x06:
        return ('number', abc.doubles[index])
    if kind == 0x01:
        return ('string', abc.strings[index])
    if kind == 0x0B:
        return ('true', None)
    if kind == 0x0A:
        return ('false', None)
    if kind == 0x0C:
        return ('null', None)
    if kind == 0x00:
        return ('undefined', None)
    return ('kind 0x%02x' % kind, index)


def literal(tokens):
    """The value of an initialiser that is one literal, tagged like constant(); None if it is not."""
    if tokens is None:
        return None
    texts = [t.text for t in tokens]
    kinds = [t.kind for t in tokens]
    if kinds == ['num']:
        return ('number', number_of(texts[0]))
    if kinds == ['op', 'num'] and texts[0] == '-':
        return ('number', -number_of(texts[1]))
    if kinds == ['str']:
        return ('string', unescape(texts[0][1:-1]))
    if kinds == ['id'] and texts[0] in ('true', 'false', 'null', 'undefined'):
        return (texts[0], None)
    return None


def same_constant(a, b):
    if a is None or b is None:
        return a is b
    if a[0] == 'number' and b[0] == 'number':
        return number_key(a[1]) == number_key(b[1])
    return a == b


def show_constant(c):
    if c is None:
        return 'none'
    if c[0] == 'number':
        v = c[1]
        return number_key(v) if v != int(v) or abs(v) > 1e15 else str(int(v)) if number_key(v) != '-0' else '-0'
    if c[0] == 'string':
        return json.dumps(c[1])
    return c[0]


def game_classes(abc):
    """{qualified name: class record} for the classes of the package Box2D."""
    out = {}
    for index, (inst, cls) in enumerate(zip(abc.instances, abc.classes)):
        q = abc.qname(inst['name'])
        if not q or not (q[1] == PACKAGE or q[1].startswith(PACKAGE + '.')):
            continue
        members = {}
        for static, traits in ((False, inst['traits']), (True, cls['traits'])):
            for t in traits:
                tq = abc.qname(t['name'])
                kind = {'slot': 'var', 'const': 'const'}.get(t['kind'], t['kind'])
                ns = NS_WORDS.get(tq[0], 'namespace') if tq else '?'
                m = {'kind': kind, 'name': tq[2] if tq else abc.local_name(t['name']), 'static': static,
                     'ns': ns, 'ns_name': tq[1] if tq else ''}
                if kind in ('var', 'const'):
                    m['type'] = abc.local_name(t['type']) if t['type'] else '*'
                    m['value'] = constant(abc, t['value_kind'], t['value']) if t['value'] else None
                else:
                    info = abc.methods[t['method']]
                    m['method'] = t['method']
                    m['params'] = [abc.local_name(p) if p else '*' for p in info['param_types']]
                    m['defaults'] = [constant(abc, k, v) for v, k in info['optional']]
                    m['ret'] = abc.local_name(info['return_type']) if info['return_type'] else '*'
                    m['rest'] = bool(info['flags'] & 0x04)
                    m['has_body'] = t['method'] in abc.body_of
                members[(static, kind, m['name'])] = m
        info = abc.methods[inst['iinit']]
        out[q[1] + '.' + q[2]] = {
            'index': index, 'name': q[2], 'package': q[1], 'interface': bool(inst['flags'] & INTERFACE),
            'extends': abc.local_name(inst['super']) if inst['super'] else None,
            'implements': sorted(abc.local_name(x) for x in inst['interfaces']),
            'members': members, 'iinit': inst['iinit'], 'cinit': cls['cinit'],
            'ctor_params': [abc.local_name(p) if p else '*' for p in info['param_types']],
            'ctor_defaults': [constant(abc, k, v) for v, k in info['optional']],
        }
    return out


def source_ns(mods, interface):
    if interface:
        return 'public'
    for m in mods:
        if m in ('public', 'private', 'protected', 'internal'):
            return m
    for m in mods:
        if m not in MODS:
            return 'namespace'
    return 'internal'


# ---------------------------------------------------------------------------------------------------
# Statement by statement: the upstream source against the decompiled source of the game

KEPT_KEYWORDS = {'new', 'break', 'throw', 'delete', 'typeof', 'is', 'as', 'in', 'instanceof',
                 'case', 'default'}
DROPPED_OPS = {'(', ')', '{', '}', '[', ']', ';', ',', '.', ':', '?', '...', '@'}
DECOMPILED_LOCAL = re.compile(r'^(?:_loc(\d+)_|param(\d+))$')


def split_top(T, sep):
    parts = [[]]
    depth = 0
    for t in T:
        if t.kind == 'op' and t.text in OPEN:
            depth += 1
        elif t.kind == 'op' and t.text in CLOSE:
            depth -= 1
        if depth == 0 and t.kind == 'op' and t.text == sep:
            parts.append([])
        else:
            parts[-1].append(t)
    return parts


def statement_end(T, j):
    """Index just after the statement that starts at T[j] (a block, or up to its semicolon)."""
    n = len(T)
    if j < n and T[j].kind == 'op' and T[j].text == '{':
        return match(T, j) + 1
    if j < n and T[j].kind == 'id' and T[j].text in ('if', 'for', 'while') and j + 1 < n and T[j + 1].text == '(':
        k = statement_end(T, match(T, j + 1) + 1)
        if T[j].text == 'if' and k < n and T[k].kind == 'id' and T[k].text == 'else':
            k = statement_end(T, k + 1)
        return k
    depth = 0
    while j < n:
        t = T[j]
        if t.kind == 'op' and t.text in OPEN:
            depth += 1
        elif t.kind == 'op' and t.text in CLOSE:
            if depth == 0:
                return j
            depth -= 1
        elif t.kind == 'op' and t.text == ';' and depth == 0:
            return j + 1
        j += 1
    return n


def loops_as_while(T):
    """for (a; b; c) body  ->  a; b; body; c;   so that a for loop and the while loop the decompiler
    writes for it give the same order."""
    out = []
    i = 0
    n = len(T)
    while i < n:
        t = T[i]
        if (t.kind == 'id' and t.text == 'for' and i + 1 < n and T[i + 1].text == '('
                and (i == 0 or T[i - 1].text != '.')):
            close = match(T, i + 1)
            parts = split_top(T[i + 2:close], ';')
            if len(parts) == 3:
                j = close + 1
                k = statement_end(T, j)
                body = T[j:k]
                if body and body[0].text == '{':
                    body = body[1:-1]
                semi = Tok('op', ';', t.line, False)
                out += loops_as_while(parts[0]) + [semi] + parts[1] + [semi]
                out += loops_as_while(body) + [semi] + parts[2] + [semi]
                i = k
                continue
        out.append(t)
        i += 1
    return out


def switch_without_last_break(T):
    """switch (x) { ... break; }  ->  the same without that last break, and without a "default:" that
    has nothing behind it. Neither changes anything, and the decompiler writes neither."""
    out = list(T)
    i = 0
    while i < len(out):
        t = out[i]
        if (t.kind == 'id' and t.text == 'switch' and i + 1 < len(out) and out[i + 1].text == '('
                and (i == 0 or out[i - 1].text != '.')):
            j = match(out, i + 1) + 1
            if j < len(out) and out[j].text == '{':
                while True:
                    close = match(out, j)
                    k = close - 1
                    while k > j and out[k].kind == 'op' and out[k].text in (';', '}', '{'):
                        k -= 1
                    if out[k].kind == 'id' and out[k].text == 'break':
                        del out[k]
                    elif (out[k].kind == 'op' and out[k].text == ':' and out[k - 1].kind == 'id'
                          and out[k - 1].text == 'default'):
                        del out[k - 1:k + 1]
                    else:
                        break
        i += 1
    return out


DEFAULT_VALUES = ('null', 'NaN', 'false', 'undefined')
COMPARISONS = {'==': '!=', '!=': '==', '<': '>=', '>=': '<', '>': '<=', '<=': '>', '===': '!==', '!==': '==='}
COMPOUND = {'+=': '+', '-=': '-', '*=': '*', '/=': '/', '%=': '%', '&=': '&', '|=': '|', '^=': '^',
            '<<=': '<<', '>>=': '>>', '>>>=': '>>>', '&&=': '&&', '||=': '||'}
CONVERSIONS = {'int', 'uint', 'Number', 'Boolean', 'String'}
HEADER_WORDS = {'if', 'while', 'for', 'switch', 'catch', 'with', 'each'}


def is_default_literal(tokens):
    if len(tokens) != 1:
        return False
    t = tokens[0]
    if t.kind == 'num':
        return number_of(t.text) == 0
    return t.kind == 'id' and t.text in DEFAULT_VALUES


def drop_leading_defaults(T, local_names, decompiled):
    """The statements at the very start of a method that only give a local variable the value it has
    anyway say nothing, and the two texts place them differently: the compiler starts every local
    variable that is declared without a value or inside a block, and the decompiler shows declarations of
    its own at the top. Dropped on both sides, up to the first statement of another kind:
        var x:T;      var x:T = 0 | null | NaN | false | undefined;      x = 0 | null | NaN | false | undefined;"""
    i = 0
    n = len(T)
    while i < n:
        k = statement_end(T, i)
        stmt = [x for x in T[i:k] if not (x.kind == 'op' and x.text == ';')]
        if not stmt:
            if k == i:
                break
            i = k
            continue
        texts = [x.text for x in stmt]
        if stmt[0].kind == 'id' and stmt[0].text == 'var':
            if '=' not in texts:
                i = k
                continue
            eq = texts.index('=')
            if ',' not in texts and is_default_literal(stmt[eq + 1:]):
                i = k
                continue
            break
        is_local = (bool(DECOMPILED_LOCAL.match(texts[0])) if decompiled else texts[0] in local_names)
        if len(stmt) == 3 and stmt[0].kind == 'id' and is_local and texts[1] == '=' and is_default_literal(stmt[2:]):
            i = k
            continue
        break
    return T[i:]


def strip_brackets(C):
    while len(C) >= 2 and C[0].text == '(' and match(C, 0) == len(C) - 1:
        C = C[1:-1]
    return C


def negate(C):
    """The condition the decompiler writes when it turns "if (C) continue; rest" into "if (not C) { rest }":
    a single comparison is turned around, a leading ! is taken away, anything else gets a ! in front."""
    C = strip_brackets(list(C))
    depth = 0
    top = []
    for i, t in enumerate(C):
        if t.kind == 'op' and t.text in OPEN:
            depth += 1
        elif t.kind == 'op' and t.text in CLOSE:
            depth -= 1
        elif depth == 0 and t.kind == 'op':
            top.append((i, t.text))
    logical = [x for x in top if x[1] in ('&&', '||', '?')]
    compare = [x for x in top if x[1] in COMPARISONS]
    if not logical and len(compare) == 1:
        i, op = compare[0]
        return C[:i] + [C[i]._replace(text=COMPARISONS[op])] + C[i + 1:]
    if not logical and not compare and C and C[0].kind == 'op' and C[0].text == '!':
        return strip_brackets(C[1:])
    line = C[0].line if C else 0
    return [Tok('op', '!', line, False), Tok('op', '(', line, False)] + C + [Tok('op', ')', line, False)]


def continue_as_condition(T):
    """if (C) continue;  ->  if (not C) ;   (see negate). The decompiler writes loops without continue."""
    out = []
    i = 0
    n = len(T)
    while i < n:
        t = T[i]
        if (t.kind == 'id' and t.text == 'if' and i + 1 < n and T[i + 1].text == '('
                and (i == 0 or T[i - 1].text != '.')):
            close = match(T, i + 1)
            j = close + 1
            end = None
            if j + 1 < n and T[j].text == 'continue' and T[j + 1].text == ';':
                end = j + 2
            elif j + 3 < n and T[j].text == '{' and T[j + 1].text == 'continue' and T[j + 2].text == ';' \
                    and T[j + 3].text == '}':
                end = j + 4
            elif j + 2 < n and T[j].text == '{' and T[j + 1].text == 'continue' and T[j + 2].text == '}':
                end = j + 3
            if end is not None and not (end < n and T[end].kind == 'id' and T[end].text == 'else'):
                out += [t, T[i + 1]] + negate(T[i + 2:close]) + [T[close], Tok('op', ';', t.line, False)]
                i = end
                continue
        out.append(t)
        i += 1
    return out


def returned_temporary_inlined(T):
    """var x:T = E; return x;  ->  return E;   and   x op= E; return x;  ->  return x op E;
    The decompiler writes the short form."""
    out = list(T)
    i = 0
    while i + 2 < len(out):
        if (out[i].kind == 'id' and out[i].text == 'return' and out[i + 1].kind == 'id'
                and out[i + 2].kind == 'op' and out[i + 2].text == ';' and i >= 2
                and out[i - 1].kind == 'op' and out[i - 1].text == ';'):
            name = out[i + 1].text
            # the statement before: back to the previous ; { } at bracket depth 0
            j = i - 2
            depth = 0
            while j >= 0:
                s = out[j]
                if s.kind == 'op' and s.text in (')', ']'):
                    depth += 1
                elif s.kind == 'op' and s.text in ('(', '['):
                    depth -= 1
                elif depth == 0 and s.kind == 'op' and s.text in (';', '{', '}'):
                    break
                j -= 1
            stmt = out[j + 1:i - 1]
            k = 0
            if stmt and stmt[0].kind == 'id' and stmt[0].text == 'var':
                k = 1
            if len(stmt) > k + 2 and stmt[k].kind == 'id' and stmt[k].text == name:
                m = k + 1
                if stmt[m].text == ':':
                    try:
                        _typ, m = parse_type(stmt, m + 1)
                    except SourceError:
                        m = len(stmt)
                if m < len(stmt) and stmt[m].kind == 'op' and stmt[m].text == '=':
                    out[j + 1:i + 3] = [out[i]] + stmt[m + 1:] + [out[i + 2]]
                    i = j + 1
                    continue
                if k == 0 and m < len(stmt) and stmt[m].kind == 'op' and stmt[m].text in COMPOUND:
                    op = stmt[m]._replace(text=COMPOUND[stmt[m].text])
                    out[j + 1:i + 3] = [out[i], stmt[0], op] + stmt[m + 1:] + [out[i + 2]]
                    i = j + 1
                    continue
        i += 1
    return out


def show_number(v):
    v = float(v)
    if v != v:
        return 'NaN'
    if v == int(v) and abs(v) < 1e15:
        return '-0' if v == 0 and math.copysign(1.0, v) < 0 else str(int(v))
    return repr(v)


NO_STATEMENT_START = {'else', 'catch', 'finally', 'in', 'is', 'as', 'instanceof'}
VALUE_WORDS = {'this', 'true', 'false', 'null', 'super', 'undefined'}


def semicolons_inserted(T):
    """ActionScript lets a line end stand for a semicolon. The upstream source uses that in a few
    places; here the semicolon is put in: where a new line starts with a word, outside round and square
    brackets, after something that can end a statement (a name, a value, a closing bracket that does
    not belong to if/while/for/switch, ++ or --)."""
    out = []
    depth = 0
    headers = []
    last_closed_header = False
    prev = None
    for t in T:
        if (t.nl and prev is not None and depth == 0 and t.kind == 'id' and t.text not in NO_STATEMENT_START):
            ends = (prev.kind in ('num', 'str')
                    or (prev.kind == 'id' and (prev.text not in KEYWORDS or prev.text in VALUE_WORDS))
                    or (prev.kind == 'op' and prev.text in ('++', '--', ']'))
                    or (prev.kind == 'op' and prev.text == ')' and not last_closed_header))
            if ends:
                out.append(Tok('op', ';', prev.line, False))
        if t.kind == 'op' and t.text in ('(', '['):
            depth += 1
            headers.append(t.text == '(' and prev is not None and prev.kind == 'id' and prev.text in HEADER_WORDS)
        elif t.kind == 'op' and t.text in (')', ']'):
            depth -= 1
            last_closed_header = headers.pop() if headers else False
        out.append(t)
        prev = t
    return out


def chains_unrolled(T, is_local):
    """a = b = E;  ->  b = E; a = b;   for local variables a and b. The decompiler writes the chain
    where the source has the two statements, because the compiled code is the same."""
    out = list(T)
    i = 0
    start = 0
    depth = 0
    while i < len(out):
        t = out[i]
        if t.kind == 'op' and t.text in ('(', '['):
            depth += 1
        elif t.kind == 'op' and t.text in (')', ']'):
            depth -= 1
        elif t.kind == 'op' and t.text in (';', '{', '}') and depth == 0:
            stmt = out[start:i]
            k = 1 if stmt and stmt[0].kind == 'id' and stmt[0].text == 'var' else 0
            if len(stmt) > k + 4 and stmt[k].kind == 'id' and is_local(stmt[k].text):
                m = k + 1
                if stmt[m].text == ':':
                    try:
                        _typ, m = parse_type(stmt, m + 1)
                    except SourceError:
                        m = len(stmt)
                if (m + 2 < len(stmt) and stmt[m].text == '=' and stmt[m + 1].kind == 'id'
                        and is_local(stmt[m + 1].text) and stmt[m + 2].kind == 'op'
                        and stmt[m + 2].text == '=' and t.text == ';'):
                    inner = stmt[m + 1:]                       # b = E
                    outer = stmt[:m + 1] + [stmt[m + 1]]       # [var] a[:T] = b
                    semi = t
                    out[start:i + 1] = inner + [semi] + outer + [semi]
                    i = start                                   # look at "b = E" again: it may be a chain too
                    continue
            start = i + 1
        i += 1
    return out


def canonical(body, params, own_class, decompiled):
    """The body as a list of atoms, in the order written: member names, parameters by position (P1, P2 ..),
    local variables numbered by first appearance (V1, V2 ..), numbers, strings, operators and a few keywords.
    A local variable that is only written, never read, is left out.

    Left out: brackets, types, 'this', namespace prefixes (b2internal::), the conversions int(x), uint(x),
    Number(x), Boolean(x), String(x), and the words that only structure the code (if, else, while, return,
    continue). Rewritten on both sides in the same way, because the decompiler writes them its own way:
    a for loop as the while loop it is; x op= y as x = x op y; ++x as x++; "if (C) continue;" as the
    turned-around condition; "var x = E; return x;" as "return E;"; "a = b = E;" as "b = E; a = b;";
    "t = X + 1; X = t;" as "X++";
    a break that ends a switch is dropped;
    the default values at the start of a method are dropped (drop_leading_defaults)."""
    T = semicolons_inserted(list(body))
    T = returned_temporary_inlined(continue_as_condition(switch_without_last_break(loops_as_while(T))))
    order = declarations(T, list(params))['order']
    if decompiled:
        T = chains_unrolled(T, lambda name: bool(DECOMPILED_LOCAL.match(name)))
    else:
        T = chains_unrolled(T, lambda name, known=frozenset(order): name in known)
    T = drop_leading_defaults(T, set(order), decompiled)
    d = declarations(T, list(params))
    position = {name: k + 1 for k, name in enumerate(params)}
    local_names = set(order) - set(params)
    renamed = {}
    atoms = []
    n = len(T)
    prev = None
    pending = []                         # prefix ++ / -- waiting for the end of their operand
    open_index = 0
    negative_next = False
    statement_start = 0
    headers = []                         # for each open (: is it the bracket of if/while/for/switch
    case_label = False
    i = 0

    def local(key):
        return MARK + key

    while i < n:
        t = T[i]
        if i in d['types'] and not (prev is not None and prev.kind == 'id' and prev.text in ('as', 'is')):
            prev = t
            i += 1
            continue
        if i in d['declared']:
            j = i + 1
            while j < n and j in d['types']:
                j += 1
            if not (j < n and ((T[j].kind == 'op' and T[j].text == '=') or (T[j].kind == 'id' and T[j].text == 'in'))):
                prev = t
                i += 1
                continue
        atom = None
        if t.kind == 'id':
            after_dot = prev is not None and prev.kind == 'op' and prev.text == '.'
            nxt = T[i + 1].text if i + 1 < n else ''
            if nxt == '::':
                prev = T[i + 1]
                i += 2
                continue
            if nxt == '.<':
                atom, j = parse_type(T, i)
                atoms.append(atom)
                prev = T[j - 1]
                i = j
                continue
            if after_dot:
                atom = t.text
            elif t.text == 'this':
                atom = None
            elif t.text == 'super':
                atom = 'super' if nxt == '.' else None
            elif t.text == own_class and nxt == '.':
                atom = None
            elif t.text in CONVERSIONS and nxt == '(':
                atom = None
            elif decompiled and DECOMPILED_LOCAL.match(t.text):
                m = DECOMPILED_LOCAL.match(t.text)
                atom = local('r' + m.group(1)) if m.group(1) else 'P%s' % m.group(2)
            elif not decompiled and t.text in position:
                atom = 'P%d' % position[t.text]
            elif not decompiled and t.text in local_names:
                atom = local(t.text)
            elif t.text in KEYWORDS:
                atom = t.text if t.text in KEPT_KEYWORDS else None
                if t.text in ('case', 'default'):
                    case_label = True
                if t.text in ('else', 'do'):
                    statement_start = len(atoms)
            else:
                atom = t.text
        elif t.kind == 'num':
            v = number_of(t.text)
            if negative_next:
                v = -v
                negative_next = False
            atom = show_number(v)
        elif t.kind == 'str':
            atom = json.dumps(unescape(t.text[1:-1]))
        else:
            s = t.text
            nxt = T[i + 1] if i + 1 < n else None
            if s in ('++', '--'):
                operand_follows = nxt is not None and (nxt.kind == 'id' or nxt.text == '(')
                operand_before = prev is not None and (prev.kind == 'num' or prev.text in (')', ']')
                                                       or (prev.kind == 'id' and prev.text not in KEYWORDS)
                                                       or (prev.kind == 'id' and prev.text == 'this'))
                if operand_follows and not operand_before:
                    pending.append(s)                  # prefix: goes behind its operand
                    open_index = 0
                else:
                    atom = s
            elif s == '-' and is_unary_position(prev):
                if nxt is not None and nxt.kind == 'num':
                    negative_next = True
                else:
                    atom = 'neg'
            elif s == '+' and is_unary_position(prev):
                atom = None
            elif s in COMPOUND:
                left = atoms[statement_start:]
                atoms.append('=')
                atoms += left
                atoms.append(COMPOUND[s])
            elif s == '(':
                headers.append(prev is not None and prev.kind == 'id' and prev.text in HEADER_WORDS)
            elif s == ')':
                if headers and headers.pop():
                    statement_start = len(atoms)
            elif s in (';', '{', '}'):
                statement_start = len(atoms)
            elif s == ':' and case_label:
                case_label = False
                statement_start = len(atoms)
            elif s not in DROPPED_OPS:
                atom = s
        if atom is not None:
            atoms.append(atom)
        if pending and not (t.kind == 'op' and t.text in ('++', '--')):
            # the operand of a prefix ++ ends at a name or ] that is not followed by . or [, with no [ open
            if t.kind == 'op' and t.text == '[':
                open_index += 1
            elif t.kind == 'op' and t.text == ']':
                open_index -= 1
            following = T[i + 1].text if i + 1 < n else ';'
            if open_index == 0 and (t.kind == 'id' or t.text == ']') and following not in ('.', '[', '::'):
                atoms += pending
                pending = []
        prev = t
        i += 1
    atoms += pending
    # t = X + 1; X = t;  ->  X++   (and the same with - 1). This is how the decompiler writes X++ when X is
    # a static variable; t is a variable of the compiler and appears nowhere else.
    k = 0
    while k < len(atoms):
        a = atoms[k]
        if a[:1] == MARK and k + 1 < len(atoms) and atoms[k + 1] == '=':
            for size in range(1, 5):
                x = atoms[k + 2:k + 2 + size]
                tail = atoms[k + 2 + size:k + 2 + size + 2 + size + 2]
                if (len(tail) == size + 4 and tail[0] in ('+', '-') and tail[1] == '1' and tail[2:2 + size] == x
                        and tail[2 + size] == '=' and tail[3 + size] == a
                        and not any(y[:1] == MARK or y in ('=', '+', '-') for y in x)):
                    atoms[k:k + 2 + size + len(tail)] = x + ['++' if tail[0] == '+' else '--']
                    break
        k += 1
    # A local variable that is written and never read is left out, with its "=": the compiler makes such
    # variables for its own use (the old value of count in stack[count++]), and the decompiler shows them.
    reads = collections.Counter()
    for k, a in enumerate(atoms):
        if a[:1] == MARK and not (k + 1 < len(atoms) and atoms[k + 1] == '='):
            reads[a] += 1
    out = []
    k = 0
    while k < len(atoms):
        a = atoms[k]
        if a[:1] == MARK:
            if not reads[a] and k + 1 < len(atoms) and atoms[k + 1] == '=':
                k += 2
                continue
            if a not in renamed:
                renamed[a] = 'V%d' % (len(renamed) + 1)
            a = renamed[a]
        out.append(a)
        k += 1
    return out


def sequence_difference(a, b):
    """Readable description of where two atom lists differ; [] if they are equal."""
    if a == b:
        return []
    out = []
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == 'equal':
            continue
        before = ' '.join(a[max(0, i1 - 4):i1])
        out.append('after "%s": upstream "%s", game "%s"' % (before, ' '.join(a[i1:i2]), ' '.join(b[j1:j2])))
    return out


# ---------------------------------------------------------------------------------------------------
# Constant expressions (the compiler works them out and stores the result with the field)

class NotConstant(Exception):
    pass


def evaluate(tokens, env, depth=0):
    """Value of an initialiser made of numbers, + - * /, brackets, Math.PI and other constants of env
    ({name: tokens}). Raises NotConstant for anything else."""
    if depth > 20:
        raise NotConstant('too deep')
    T = list(tokens)
    pos = [0]

    def peek():
        return T[pos[0]] if pos[0] < len(T) else None

    def take():
        t = T[pos[0]]
        pos[0] += 1
        return t

    def primary():
        t = peek()
        if t is None:
            raise NotConstant('ends early')
        if t.kind == 'num':
            take()
            return number_of(t.text)
        if t.kind == 'op' and t.text == '(':
            take()
            v = expr()
            if peek() is None or take().text != ')':
                raise NotConstant(') expected')
            return v
        if t.kind == 'op' and t.text == '-':
            take()
            return -primary()
        if t.kind == 'id':
            names = [take().text]
            while peek() is not None and peek().text == '.':
                take()
                names.append(take().text)
            if names == ['Math', 'PI']:
                return math.pi
            if names == ['Number', 'MAX_VALUE']:
                return sys.float_info.max
            if names == ['Number', 'MIN_VALUE']:
                return 5e-324
            name = names[-1]
            if len(names) <= 2 and name in env and env[name] is not None:
                return evaluate(env[name], env, depth + 1)
        raise NotConstant('not a constant: %s' % t.text)

    def term():
        v = primary()
        while peek() is not None and peek().kind == 'op' and peek().text in ('*', '/'):
            op = take().text
            w = primary()
            v = v * w if op == '*' else v / w
        return v

    def expr():
        v = term()
        while peek() is not None and peek().kind == 'op' and peek().text in ('+', '-'):
            op = take().text
            w = term()
            v = v + w if op == '+' else v - w
        return v

    value = expr()
    if pos[0] != len(T):
        raise NotConstant('more after the expression')
    return value


# ---------------------------------------------------------------------------------------------------
# The comparison

def compare_signature(what, params, ret, g_params, g_defaults, g_ret, g_rest, problems):
    names = [p['type'] for p in params if not p['rest']]
    if names != g_params:
        problems.append('%s: parameter types (%s) upstream, (%s) in the game'
                        % (what, ', '.join(names), ', '.join(g_params)))
    if g_rest is not None and any(p['rest'] for p in params) != g_rest:
        problems.append('%s: a rest parameter on one side only' % what)
    defaults = [p['default'] for p in params if p['default'] is not None]
    if len(defaults) != len(g_defaults):
        problems.append('%s: %d default values upstream, %d in the game' % (what, len(defaults), len(g_defaults)))
    else:
        for d, g in zip(defaults, g_defaults):
            lit = literal(d)
            if lit is None or not same_constant(lit, g):
                problems.append('%s: default value %s upstream, %s in the game'
                                % (what, ' '.join(t.text for t in d), show_constant(g)))
    if ret is not None and ret != g_ret:
        problems.append('%s: return type %s upstream, %s in the game' % (what, ret, g_ret))


def _initialised_in_code(abc, method, name):
    if method not in abc.body_of:
        return False
    for ins in swfread.disassemble(abc.body_of[method]['code']):
        if ins.name in ('initproperty', 'setproperty') and abc.local_name(ins.operands[0]) == name:
            return True
    return False


def member_key(m, class_name):
    if m['kind'] == 'method' and m['name'] == class_name:
        return 'constructor'
    return ('static' in m['mods'], m['kind'], m['name'])


def compare_body(result, cname, what, src_class, m, dec_member, abc, method, extra_tokens=()):
    """One method body, both ways: statement by statement against the decompiled source, and by
    fingerprint against the bytecode."""
    own = src_class['name']
    params = [p['name'] for p in m['params']] if m else []
    body = m['body'] if m and m['body'] else []
    row = {'class': cname, 'member': what, 'file': src_class['file'],
           'line': m['line'] if m else src_class['line']}
    if dec_member is None or dec_member.get('body') is None:
        row['sequence'] = ['the decompiled source has no such body'] if body or dec_member is None else []
    else:
        seq_u = canonical(body, params, own, False)
        seq_d = canonical(dec_member['body'], [p['name'] for p in dec_member['params']], own, True)
        row['sequence'] = sequence_difference(seq_u, seq_d)
        row['atoms'] = len(seq_u)
    fp_s = merge_fp(source_fp(list(extra_tokens), []), source_fp(body, params))
    fp_s['names'].discard('\x00field')
    fp_b = byte_fp(abc, method)
    row['fingerprint'], row['rules'] = compare_fp(fp_s, fp_b, own, fp_s['locals'], fp_s['inner_function'])
    result['methods'].append(row)


def compare_class(abc, src, game, dec, result):
    """One class. src: upstream declaration, game: from the bytecode, dec: decompiled declaration."""
    cname = game['package'] + '.' + game['name']
    problems = []
    if src['interface'] != game['interface']:
        problems.append('class or interface: differs')
    if not src['interface']:
        if (src['extends'] or 'Object') != (game['extends'] or 'Object'):
            problems.append('base class: %s upstream, %s in the game' % (src['extends'], game['extends']))
        if sorted(src['implements']) != game['implements']:
            problems.append('interfaces: %s upstream, %s in the game'
                            % (sorted(src['implements']), game['implements']))
    interface = src['interface']
    dec_members = {member_key(m, src['name']): m for m in dec['members']} if dec else {}
    env = {m['name']: m['init'] for m in src['members'] if m['kind'] in ('var', 'const') and 'static' in m['mods']}
    seen = set()
    ctor_src = None
    init_tokens = {False: [], True: []}             # initialisers that end up in code: instance, static
    for m in src['members']:
        static = 'static' in m['mods']
        key = member_key(m, src['name'])
        if key == 'constructor':
            ctor_src = m
            continue
        g = game['members'].get(key)
        what = '%s%s %s' % ('static ' if static else '', m['kind'], m['name'])
        if g is None:
            other = [k for k in game['members'] if k[2] == m['name']]
            problems.append('%s: only upstream%s' % (what, ' (the game has %s)' % ', '.join(
                '%s%s' % ('static ' if k[0] else '', k[1]) for k in other) if other else ''))
            continue
        seen.add(key)
        ns = source_ns(m['mods'], interface)
        g_ns = 'public' if interface else g['ns']
        if ns != g_ns:
            problems.append('%s: namespace %s upstream, %s in the game' % (what, ns, g_ns))
        dm = dec_members.get(key)
        if m['kind'] in ('var', 'const'):
            result['fields'] += 1
            if m['type'] != g['type']:
                problems.append('%s: type %s upstream, %s in the game' % (what, m['type'], g['type']))
            lit = literal(m['init'])
            in_code = _initialised_in_code(abc, game['cinit'] if static else game['iinit'], m['name'])
            if g['value'] is not None:
                if lit is not None and same_constant(lit, g['value']):
                    result['constants_equal'] += 1
                else:
                    try:
                        value = ('number', evaluate(m['init'] or [], env))
                    except (NotConstant, ZeroDivisionError, IndexError):
                        value = None
                    if value is not None and same_constant(value, g['value']):
                        result['constants_worked_out'].append('%s.%s = %s = %s' % (
                            cname, m['name'], ' '.join(t.text for t in m['init']), show_constant(g['value'])))
                    else:
                        problems.append('%s: starts as %s upstream, %s in the game'
                                        % (what, ' '.join(t.text for t in m['init']) if m['init'] else 'nothing',
                                           show_constant(g['value'])))
            elif m['init'] is not None and not in_code:
                if lit is not None and same_constant(lit, TYPE_DEFAULT.get(m['type'], ('null', None))):
                    result['defaults_left_out'].append('%s.%s = %s' % (cname, m['name'], show_constant(lit)))
                else:
                    problems.append('%s: starts as %s upstream, with nothing in the game'
                                    % (what, ' '.join(t.text for t in m['init'])))
            elif m['init'] is None and in_code and dm is not None and dm.get('init') is not None:
                problems.append('%s: no starting value upstream, %s in the game'
                                % (what, ' '.join(t.text for t in dm['init'])))
            if m['init'] is not None and in_code:
                init_tokens[static] += [Tok('id', '\x00field', m['line'], False), Tok('op', '.', m['line'], False),
                                        Tok('id', m['name'], m['line'], False),
                                        Tok('op', '=', m['line'], False)] + list(m['init']) + \
                                       [Tok('op', ';', m['line'], False)]
            # the initialiser, written out: upstream against the decompiled source
            if dm is None:
                problems.append('%s: not in the decompiled source' % what)
            elif m['init'] is not None or dm.get('init') is not None:
                a = canonical(m['init'] or [], [], src['name'], False)
                b = canonical(dm.get('init') or [], [], src['name'], True)
                if a != b and not (m['init'] is not None and dm.get('init') is None and not in_code
                                   and g['value'] is None):
                    problems.append('%s: initialiser differs from the decompiled source: %s'
                                    % (what, '; '.join(sequence_difference(a, b))))
        else:
            compare_signature(what, m['params'], m['ret'], g['params'], g['defaults'], g['ret'], g['rest'], problems)
            if (m['body'] is not None) != g['has_body']:
                problems.append('%s: a body on one side only' % what)
            elif m['body'] is not None:
                compare_body(result, cname, what, src, m, dm, abc, g['method'])
    for key, g in sorted(game['members'].items()):
        if key not in seen:
            problems.append('%s%s %s: only in the game' % ('static ' if key[0] else '', key[1], key[2]))
    if not interface:
        params = ctor_src['params'] if ctor_src else []
        if ctor_src:
            compare_signature('constructor', params, None, game['ctor_params'], game['ctor_defaults'], None,
                              None, problems)
        elif game['ctor_params']:
            problems.append('constructor: none upstream, parameters in the game')
        compare_body(result, cname, 'constructor', src, ctor_src, dec_members.get('constructor'), abc,
                     game['iinit'], init_tokens[False])
        # the static initialiser has no text of its own; its code is the static fields' initialisers,
        # which were compared one by one above. Here: the fingerprint of its bytecode.
        row = {'class': cname, 'member': 'static initialiser', 'file': src['file'], 'line': src['line'],
               'sequence': [], 'atoms': 0}
        fp_s = source_fp(init_tokens[True], [])
        fp_s['names'].discard('\x00field')
        row['fingerprint'], row['rules'] = compare_fp(fp_s, byte_fp(abc, game['cinit']), src['name'])
        result['methods'].append(row)
    for p in problems:
        result['class_problems'].append({'class': cname, 'file': src['file'], 'problem': p})


def read_tree(base, top):
    """{qualified class name: declaration} and the namespaces of every .as file below base/top."""
    classes = {}
    namespaces = []
    errors = []
    texts = {}
    folder_top = os.path.join(base, top)
    for folder, _dirs, files in sorted(os.walk(folder_top)):
        for name in sorted(files):
            if not name.lower().endswith('.as'):
                continue
            path = os.path.join(folder, name)
            where = os.path.relpath(path, base).replace('\\', '/')
            try:
                found, spaces, text = parse_source(path, where)
            except (SourceError, IndexError) as e:
                errors.append('%s: %s' % (where, e))
                continue
            texts[where] = text
            for c in found:
                classes[c['package'] + '.' + c['name']] = c
            namespaces += spaces
    return classes, namespaces, errors, texts


def run_comparison(root, source_dir):
    swf = swfread.load_swf(os.path.join(root, *MAIN_SWF))
    result = {'classes_compared': 0, 'class_problems': [], 'methods': [], 'constants_equal': 0, 'fields': 0,
              'constants_worked_out': [], 'defaults_left_out': [], 'only_upstream': [], 'only_game': [],
              'parse_errors': [], 'licence': {}, 'version': None}
    if not os.path.isdir(os.path.join(source_dir, PACKAGE)):
        raise SystemExit('ERROR: no folder %s in %s' % (PACKAGE, source_dir))
    upstream, namespaces, errors, texts = read_tree(source_dir, PACKAGE)
    result['parse_errors'] += errors
    result['namespaces'] = namespaces
    result['source_files'] = len(texts) + len(errors)
    notices = collections.Counter()
    result['without_notice'] = []
    for where, text in sorted(texts.items()):
        head = text[:1600]
        has = "provided 'as-is'" in head and 'Altered source versions' in head
        notices['zlib notice' if has else 'no notice at the top'] += 1
        if not has:
            result['without_notice'].append(where)
        if where.endswith('/b2Settings.as'):
            m = re.search(r'VERSION\s*:\s*String\s*=\s*"([^"]*)"', text)
            result['version'] = m.group(1) if m else None
    result['licence'] = dict(notices)
    decompiled_dir = os.path.join(root, *DECOMPILED)
    decompiled, _spaces, errors, _texts = read_tree(decompiled_dir, PACKAGE)
    result['parse_errors'] += ['decompiled ' + e for e in errors]
    result['decompiled_classes'] = len(decompiled)
    game = {}
    for _n, start, end in swfread.abc_blocks(swf):
        abc = swfread.Abc(swf.data, start, end)
        for qname, record in game_classes(abc).items():
            game[qname] = (abc, record)
        if '2.1alpha' in abc.strings:
            result['game_version_string'] = '2.1alpha'
    for qname in sorted(set(upstream) | set(game)):
        if qname not in game:
            result['only_upstream'].append(qname)
        elif qname not in upstream:
            result['only_game'].append(qname)
        else:
            abc, record = game[qname]
            result['classes_compared'] += 1
            if qname not in decompiled:
                result['parse_errors'].append('%s: no decompiled source' % qname)
            try:
                compare_class(abc, upstream[qname], record, decompiled.get(qname), result)
            except (SourceError, IndexError) as e:
                result['parse_errors'].append('%s: %s' % (qname, e))
    result['game_classes'] = len(game)
    result['upstream_classes'] = len(upstream)
    return result


# ---------------------------------------------------------------------------------------------------
# What is known about the bodies that differ: tools/box2d_game_changes.json
#
#   "changed": the game's code is not the code of the 2.1a archive. Each entry carries the edits that turn
#       the upstream file into the game's code (line, the text expected on that line, the lines that take
#       its place). The tool applies them to a copy and compares again: the entry holds only if the body
#       differs without the edits and is the same, statement by statement, with them.
#   "read": the code is the same and only written differently by the decompiler. Each entry was read by
#       eye, upstream text next to decompiled text, and carries the exact differences it was read for.
#       If the differences change, the entry no longer applies.

CHANGES_FILE = ('tools', 'box2d_game_changes.json')


def load_changes(root):
    path = os.path.join(root, *CHANGES_FILE)
    if not os.path.isfile(path):
        return {'changed': [], 'read': []}
    with open(path, encoding='utf-8') as f:
        data = json.load(f)
    return {'changed': data.get('changed', []), 'read': data.get('read', [])}


def apply_changes(source_dir, target, changes):
    """Copy the upstream source to target and apply the edits of every "changed" entry."""
    shutil.copytree(source_dir, target)
    for entry in changes['changed']:
        path = os.path.join(target, *entry['file'].split('/'))
        with open(path, 'rb') as f:
            raw = f.read()
        newline = b'\r\n' if b'\r\n' in raw else b'\n'
        lines = raw.split(newline)
        for edit in sorted(entry['edits'], key=lambda e: -e['line']):
            index = edit['line'] - 1
            found = lines[index].decode('utf-8', 'replace').strip() if 0 <= index < len(lines) else None
            if found != edit['expect']:
                raise SystemExit('ERROR: %s line %d is %r, the change expects %r'
                                 % (entry['file'], edit['line'], found, edit['expect']))
            lines[index:index + 1] = [('\t\t' + x).encode('utf-8') for x in edit['replace']]
        with open(path, 'wb') as f:
            f.write(newline.join(lines))


def classify(result, changes, patched=None):
    changed = {(c['class'], c['member']): c for c in changes['changed']}
    read = {(c['class'], c['member']): c for c in changes['read']}
    patched_rows = {(m['class'], m['member']): m for m in patched['methods']} if patched else {}
    totals = collections.Counter()
    for m in result['methods']:
        key = (m['class'], m['member'])
        totals['bodies'] += 1
        if not m['fingerprint']:
            totals['fingerprint equal'] += 1
        if not m['sequence']:
            m['status'] = 'same'
            totals['same, statement by statement'] += 1
            if m['fingerprint']:
                totals['same text, fingerprint differs'] += 1
            continue
        m['status'] = 'OPEN'
        if key in changed:
            after = patched_rows.get(key)
            if after is not None and not after['sequence'] and not after['fingerprint']:
                m['status'] = 'changed'
                m['change'] = changed[key]
            elif after is not None:
                m['after_the_edits'] = after['sequence'] + after['fingerprint']
        elif key in read and read[key].get('sequence') == m['sequence']:
            m['status'] = 'same when read'
            m['reason'] = read[key]['reason']
        totals[{'changed': 'changed', 'same when read': 'same when read by eye', 'OPEN': 'open'}[m['status']]] += 1
    for key in ('same, statement by statement', 'same when read by eye', 'changed', 'open', 'fingerprint equal',
                'same text, fingerprint differs'):
        totals.setdefault(key, 0)
    stale = [k for k in list(changed) + list(read)
             if not any((m['class'], m['member']) == k and m['status'] in ('changed', 'same when read')
                        for m in result['methods'])]
    result['stale_entries'] = ['%s, %s' % k for k in stale]
    result['totals'] = dict(totals)
    return totals['open'] + len(stale)


# ---------------------------------------------------------------------------------------------------
# Planted faults: (file, text, replacement, class, member, what, which check has to report it)

FAULTS = [
    ('Box2D/Common/b2Settings.as', 'b2_linearSlop:Number = 0.005;', 'b2_linearSlop:Number = 0.006;',
     'Box2D.Common.b2Settings', 'b2_linearSlop', 'a constant changed', 'member'),
    ('Box2D/Common/b2Settings.as', 'b2_angularSlop:Number = 2.0 / 180.0 * b2_pi;',
     'b2_angularSlop:Number = 2.0 / 190.0 * b2_pi;',
     'Box2D.Common.b2Settings', 'b2_angularSlop', 'a constant expression changed', 'member'),
    ('Box2D/Common/Math/b2Vec2.as', 'x *= a;', 'x += a;', 'Box2D.Common.Math.b2Vec2', 'Multiply',
     'an operator changed in a method', 'body'),
    ('Box2D/Dynamics/b2Body.as', 'public function GetAngle()', 'public function GetAngleX()',
     'Box2D.Dynamics.b2Body', 'GetAngle', 'a method renamed', 'member'),
    ('Box2D/Dynamics/b2Body.as', 'b2internal var m_sleepTime:Number;', '',
     'Box2D.Dynamics.b2Body', 'm_sleepTime', 'a field removed', 'member'),
    ('Box2D/Dynamics/b2Body.as', 'public function SetAwake(flag:Boolean)', 'public function SetAwake(flag:int)',
     'Box2D.Dynamics.b2Body', 'SetAwake', 'a parameter type changed', 'member'),
    ('Box2D/Common/Math/b2Math.as', 'return a < low ? low : a > high ? high : a;',
     'return a <= low ? low : a > high ? high : a;', 'Box2D.Common.Math.b2Math', 'Clamp',
     'a comparison changed in a method', 'body'),
    ('Box2D/Common/Math/b2Mat22.as', 'col1.x = c; col2.x = -s;', 'col1.x = c; col2.x = s;',
     'Box2D.Common.Math.b2Mat22', 'Set', 'a sign removed in a method', 'body'),
    ('Box2D/Dynamics/b2World.as', 'm_contactManager.m_world = this;', 'm_contactManager.m_broadPhase = this;',
     'Box2D.Dynamics.b2World', 'constructor', 'another field assigned in the constructor', 'body'),
    ('Box2D/Common/Math/b2Math.as', 'var v:b2Vec2 = new b2Vec2(a.x - b.x, a.y - b.y);',
     'var v:b2Vec2 = new b2Vec2(b.x - a.x, a.y - b.y);', 'Box2D.Common.Math.b2Math', 'SubtractVV',
     'two operands swapped: same names, numbers and operations, another order', 'body'),
    ('Box2D/Dynamics/b2Body.as', 'm_xf.R.Set(angle);', 'm_xf.R.Set(angle);\n\t\tm_xf.R.Set(angle);',
     'Box2D.Dynamics.b2Body', 'SetPositionAndAngle', 'a statement written twice', 'body'),
]


def plant_faults(root, source_dir, folder, changes):
    rows = []
    copy = os.path.join(folder, 'Source')
    shutil.copytree(source_dir, copy)
    for rel, old, new, _c, _m, _label, _check in FAULTS:
        path = os.path.join(copy, *rel.split('/'))
        with open(path, 'rb') as f:
            data = f.read()
        if data.count(old.encode('utf-8')) != 1:
            raise SystemExit('ERROR: cannot plant a fault: %r occurs %d times in %s'
                             % (old, data.count(old.encode('utf-8')), rel))
        with open(path, 'wb') as f:
            f.write(data.replace(old.encode('utf-8'), new.encode('utf-8')))
    result = run_comparison(root, copy)
    classify(result, changes)
    for rel, old, new, cname, member, label, check in FAULTS:
        word = re.compile(r'\b%s\b' % re.escape(member))
        hits = []
        if check == 'member':
            hits = [p['problem'] for p in result['class_problems'] if p['class'] == cname
                    and word.search(p['problem'])]
        else:
            for m in result['methods']:
                if m['class'] == cname and word.search(m['member']) and m['status'] == 'OPEN':
                    hits.append('%s: %s' % (m['member'], '; '.join(m['sequence'][:3])))
                    if m['fingerprint']:
                        hits.append('and by the fingerprint: ' + '; '.join(m['fingerprint']))
        rows.append({'fault': '%s: %s' % (rel, label), 'change': '%s -> %s' % (old, new.replace('\n\t\t', ' ')
                                                                              or 'nothing'),
                     'reported': bool(hits), 'as': hits[:2]})
    return rows


# ---------------------------------------------------------------------------------------------------
# Report

def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()


def write_report(root, report_dir, result, fault_rows):
    t = result['totals']
    lines = []
    w = lines.append
    changed = [m for m in result['methods'] if m['status'] == 'changed']
    open_rows = [m for m in result['methods'] if m['status'] == 'OPEN']
    read_same = [m for m in result['methods'] if m['status'] == 'same when read']
    complete = not result['parse_errors'] and not open_rows and not result['stale_entries']
    w('# Box2D in the game against Box2DFlash 2.1a')
    w('')
    w('Generated by `tools/box2d_compare.py`. Do not edit; run the tool again.')
    w('')
    if not complete:
        w('**Result: not finished. %d method bodies differ and have no verdict yet, %d files could not be read.**'
          % (len(open_rows), len(result['parse_errors'])))
    elif not changed and not result['class_problems'] and not result['only_game']:
        w('**Result: the Box2D classes in the game are the published Box2DFlash 2.1a source, unchanged.**')
    else:
        w('**Result: the Box2D in the game is Box2DFlash 2.1a with %d changed method bodies and %d differences '
          'in classes and members. Everything else is the published source.**'
          % (len(changed), len(result['class_problems'])))
    w('')
    w('## What was compared, and how')
    w('')
    archive = os.path.join(root, '.tools', 'downloads', 'Box2DFlashAS3_2.1a.zip')
    if os.path.isfile(archive):
        w('- Upstream: `Box2DFlashAS3 2.1a.zip` from the SourceForge project `box2dflash`, %s bytes, '
          'SHA-256 `%s`. Its README says: Box2DFlash v2.1 alpha, release 28 Mar 2010.'
          % (format(os.path.getsize(archive), ','), sha256_file(archive)))
    w('- Upstream source files below `Source/Box2D`: %d, declaring %d classes and interfaces and %d namespace (%s).'
      % (result['source_files'], result['upstream_classes'], len(result['namespaces']),
         ', '.join('`%s` = "%s"' % (n['name'], n['value']) for n in result['namespaces'])))
    w('- Classes of the package `Box2D` in the game: %d. All of them exist upstream: %s.'
      % (result['game_classes'], 'yes' if not result['only_game'] else 'NO'))
    w('- Version string: upstream `b2Settings.VERSION` is "%s"; the game holds the string "%s".'
      % (result['version'], result.get('game_version_string')))
    w('- Licence: %s%s. It is the zlib licence (Erin Catto): free for any use, altered versions must be marked '
      'as altered, the notice stays in source distributions. The README of the archive says: see source files '
      'for license.'
      % (', '.join('%d source files carry the %s' % (v, k) if k == 'zlib notice' else '%d have %s' % (v, k)
                   for k, v in sorted(result['licence'].items(), reverse=True)),
         (' (%s)' % ', '.join('`%s`' % x.split('/')[-1] for x in result.get('without_notice', [])))
         if result.get('without_notice') else ''))
    w('')
    w('Three comparisons, from strict to loose:')
    w('')
    w('1. **Classes and members, against the bytes of the SWF** (not the decompiler output): base class, '
      'interfaces, and for every member its name, kind, static or not, namespace, declared type, parameter '
      'types, default values, return type, and the constant a field starts with.')
    w('2. **Method bodies and field initialisers, statement by statement, against the decompiled source.** '
      'Both texts are reduced to the same form: member names, parameters by position, local variables '
      'numbered by first appearance, numbers, strings and operators, in the order written. So this comparison '
      'sees every name, value and operator and their order, and which variable is used where.')
    w('')
    w('   What comparison 2 does not see, because the decompiler writes these its own way and both texts are '
      'brought to one form: where brackets are; types; `this` and the `b2internal::` prefix; the conversions '
      '`int(x)`, `uint(x)`, `Number(x)`, `Boolean(x)`, `String(x)`; the words `if`, `else`, `while`, `return`, '
      '`continue`; a local variable that is written and never read; and, at the very start of a method, '
      'statements that give a local variable 0, null, NaN, false or undefined. Rewritten the same way on both '
      'sides: a `for` loop as the `while` loop it is; `x op= y` as `x = x op y`; `++x` as `x++`; '
      '`if (c) continue;` as the turned-around condition; `var x = e; return x;` as `return e;`; '
      '`a = b = e;` as `b = e; a = b;`; a `break` or an empty `default:` at the end of a `switch` is dropped; '
      'a line end that stands for a semicolon gets its semicolon.')
    w('')
    w('3. **Method bodies by fingerprint, against the bytes of the SWF**: the names a body refers to, its '
      'strings, its numbers other than 0, 1 and -1, and how often it multiplies, divides, negates, shifts, adds '
      'or subtracts, and compares (each kind of comparison counted on its own). This does not depend on the '
      'decompiler, and does not see order.')
    w('')
    w('| What | Count |')
    w('|---|---:|')
    w('| Classes compared | %d |' % result['classes_compared'])
    w('| Fields compared | %d |' % result['fields'])
    w('| Differences in classes and members (comparison 1) | %d |' % len(result['class_problems']))
    w('| Method bodies compared (constructors and static initialisers included) | %d |' % t['bodies'])
    w('| ... the same, statement by statement (comparison 2) | %d |' % t['same, statement by statement'])
    w('| ... text differs, read by eye: same code, written differently by the decompiler | %d |'
      % t['same when read by eye'])
    w('| ... **changed: not the code of the 2.1a archive** | %d |' % t['changed'])
    w('| ... differs, no verdict yet | %d |' % t['open'])
    w('| Method bodies whose fingerprint equals the bytecode (comparison 3) | %d |' % t['fingerprint equal'])
    w('| ... same text in comparison 2, but the fingerprint differs | %d |' % t['same text, fingerprint differs'])
    w('')
    if result['parse_errors']:
        w('## Files that could not be read')
        w('')
        for e in result['parse_errors']:
            w('- %s' % e)
        w('')
    w('## Changed method bodies (%d)' % len(changed))
    w('')
    if not changed:
        w('None.')
    if changed:
        w('Each change is written as the edits that turn the upstream file into the code of the game. The tool '
          'applied the edits to a copy of the upstream source and compared again: without them the body '
          'differs from the game; with them it is the same statement by statement and its fingerprint equals '
          'the bytecode. So these edits are the whole difference in that body.')
        w('')
    for m in changed:
        c = m['change']
        w('### `%s`, %s' % (m['class'], m['member']))
        w('')
        w(c['what'])
        w('')
        w('Upstream file `Source/%s`:' % c['file'])
        w('')
        for e in sorted(c['edits'], key=lambda e: e['line']):
            w('- Line %d, `%s`, becomes:' % (e['line'], e['expect']))
            w('')
            w('  ```actionscript')
            for x in e['replace']:
                w('  ' + x)
            w('  ```')
        w('')
        w('What the fingerprint against the bytes sees of this, without the edits: %s.'
          % ('; '.join(m['fingerprint']) if m['fingerprint'] else 'nothing'))
        w('')
    w('## Differences in classes and members (%d)' % len(result['class_problems']))
    w('')
    if result['class_problems']:
        for p in result['class_problems']:
            w('- `%s` (%s): %s' % (p['class'], p['file'], p['problem']))
    else:
        w('None.')
    w('')
    if result['only_game']:
        w('## Classes in the game that upstream does not have (%d)' % len(result['only_game']))
        w('')
        for q in result['only_game']:
            w('- `%s`' % q)
        w('')
    w('## Method bodies that differ and have no verdict (%d)' % len(open_rows))
    w('')
    if not open_rows:
        w('None.')
    for m in open_rows:
        w('- `%s`, %s (%s, line %d): %s%s%s' % (m['class'], m['member'], m['file'], m['line'],
                                               ' // '.join(m['sequence'][:8]).replace('|', '\\|')
                                               + (' // and %d more' % (len(m['sequence']) - 8)
                                                  if len(m['sequence']) > 8 else ''),
                                               (' // fingerprint: ' + '; '.join(m['fingerprint']))
                                               if m['fingerprint'] else '',
                                               (' // still different with the edits of the change list: '
                                                + ' // '.join(m['after_the_edits']).replace('|', '\\|'))
                                               if m.get('after_the_edits') else ''))
    for e in result['stale_entries']:
        w('- An entry of `%s` no longer applies: %s' % ('/'.join(CHANGES_FILE), e))
    w('')
    w('## Same code, written differently by the decompiler (%d)' % len(read_same))
    w('')
    w('Each of these was read by eye, the upstream text next to the decompiled text.')
    w('')
    by_reason = collections.defaultdict(list)
    for m in read_same:
        by_reason[m['reason']].append('`%s.%s`' % (m['class'].split('.')[-1], m['member'].split(' ')[-1]))
    for reason, names in sorted(by_reason.items(), key=lambda kv: -len(kv[1])):
        w('- %s (%d): %s' % (reason, len(names), ', '.join(names)))
    w('')
    w('## Fingerprints (comparison 3)')
    w('')
    used = collections.Counter(r for m in result['methods'] for r in m['rules'])
    w('Rules for what the compiler does, each applied only where its test holds:')
    w('')
    for name, text in RULES.items():
        w('- **%s** (%d bodies): %s.' % (name, used[name], text))
    w('')
    rows = [m for m in result['methods'] if m['fingerprint'] and m['status'] == 'same']
    w('Bodies that are the same in comparison 2 but whose fingerprint differs from the bytecode (%d):' % len(rows))
    w('')
    if not rows:
        w('None.')
    for m in rows:
        w('- `%s`, %s: %s' % (m['class'], m['member'], '; '.join(m['fingerprint'])))
    w('')
    w('## Constants')
    w('')
    w('- Fields whose starting constant in the SWF equals the literal upstream: %d.' % result['constants_equal'])
    w('- Constants the compiler worked out from an expression; the tool worked the upstream expression out '
      'too and got the same number (%d): %s.' % (len(result['constants_worked_out']),
                                                 '; '.join('`%s`' % x for x in result['constants_worked_out'])))
    if result['defaults_left_out']:
        w('- Initialisers the compiler leaves out because the field holds that value anyway (%d): %s.'
          % (len(result['defaults_left_out']), ', '.join('`%s`' % x for x in result['defaults_left_out'])))
    w('')
    w('## Classes upstream that the game does not contain (%d)' % len(result['only_upstream']))
    w('')
    w('The compiler only puts classes into a SWF that the program refers to.')
    w('')
    w(', '.join('`%s`' % q.split('.')[-1] for q in result['only_upstream']) + '.')
    w('')
    if fault_rows is not None:
        w('## The comparison can fail')
        w('')
        w('The upstream source was copied, changed in %d places, and compared with the game again.' % len(fault_rows))
        w('')
        w('| Change planted in the copy | Text | Reported | As |')
        w('|---|---|---|---|')
        for r in fault_rows:
            w('| %s | `%s` | %s | %s |' % (r['fault'], r['change'].replace('|', '\\|'),
                                          'yes' if r['reported'] else '**NO**',
                                          '<br>'.join(x.replace('|', '\\|') for x in r['as'])))
        w('')
    os.makedirs(report_dir, exist_ok=True)
    with open(os.path.join(report_dir, 'box2d-vs-upstream.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines) + '\n')
    with open(os.path.join(report_dir, 'box2d-vs-upstream.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'complete': complete, 'totals': t, 'classes_compared': result['classes_compared'],
                   'only_upstream': result['only_upstream'], 'only_game': result['only_game'],
                   'class_problems': result['class_problems'], 'parse_errors': result['parse_errors'],
                   'defaults_left_out': result['defaults_left_out'],
                   'constants_worked_out': result['constants_worked_out'],
                   'constants_equal': result['constants_equal'], 'licence': result['licence'],
                   'methods': result['methods'], 'planted_faults': fault_rows}, f, indent=1, sort_keys=True)
        f.write('\n')
    return complete


def main():
    args = sys.argv[1:]
    if len(args) != 4:
        raise SystemExit(__doc__)
    root, source_dir, report_dir, scratch = (os.path.abspath(a) for a in args)
    parts = os.path.normcase(scratch).replace('\\', '/').split('/')
    inside = os.path.normcase(scratch).startswith(os.path.normcase(root) + os.sep)
    if 'scratch' not in parts or not inside or os.path.exists(scratch):
        raise SystemExit('ERROR: the scratch folder has to be a new folder below a folder named "scratch" '
                         'inside the project')
    changes = load_changes(root)
    result = run_comparison(root, source_dir)
    os.makedirs(scratch)
    try:
        patched = None
        if changes['changed']:
            apply_changes(source_dir, os.path.join(scratch, 'changed', 'Source'), changes)
            patched = run_comparison(root, os.path.join(scratch, 'changed', 'Source'))
        open_ = classify(result, changes, patched)
        fault_rows = plant_faults(root, source_dir, os.path.join(scratch, 'faults'), changes)
    finally:
        shutil.rmtree(scratch, ignore_errors=True)
    complete = write_report(root, report_dir, result, fault_rows)
    t = result['totals']
    say('classes compared %d, only upstream %d, only in the game %d, member differences %d'
        % (result['classes_compared'], len(result['only_upstream']), len(result['only_game']),
           len(result['class_problems'])))
    say('method bodies %d: same statement by statement %d, same when read by eye %d, changed %d, open %d'
        % (t['bodies'], t['same, statement by statement'], t['same when read by eye'], t['changed'], t['open']))
    say('fingerprint against the bytes equal: %d of %d' % (t['fingerprint equal'], t['bodies']))
    for e in result['parse_errors']:
        say('could not be read: ' + e)
    for e in result['stale_entries']:
        say('entry of %s that no longer applies: %s' % ('/'.join(CHANGES_FILE), e))
    missed = [r['fault'] for r in fault_rows if not r['reported']]
    say('planted faults: %d, reported %d' % (len(fault_rows), len(fault_rows) - len(missed)))
    for m in missed:
        say('  NOT reported: ' + m)
    say('result: %s; report: %s' % ('every difference is accounted for' if complete and not open_
                                    else 'NOT finished', os.path.join(report_dir, 'box2d-vs-upstream.md')))
    return 0 if complete and not open_ and not missed else 1


if __name__ == '__main__':
    sys.exit(main())
