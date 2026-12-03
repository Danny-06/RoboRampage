"""code_census.py - what the game code uses, what is risky in it, and in which order to port it (Phase 2).

    python -I -u tools/code_census.py <project_root> <report_dir>

Reads the decompiled ActionScript of the main SWF (extracted/roborampage_original/as/scripts) with
tools/as3read.py, and the class table of the SWF's bytecode with tools/swfread.py. Writes to <report_dir>:

  api-census.md / .json   every member of the Flash Player API (and of the SWF's own library and portal
                          classes) that the game code uses, with the number of places and classes. This is
                          the scope of the compatibility layer and of the services facade (PLAN.md 4.1, 4.7).
  trap-census.md / .csv   per game class, how many of the risky constructs of PLAN.md section 9 it holds.
  port-map.csv            one row per class of the SWF: part, category (port, replace, drop), target file,
                          size, dependencies, trap counts, the order of work. docs/port-map.csv starts as a
                          copy of it and then carries the status by hand.
  dependencies.md         the order of work: dependency levels and the groups of classes that need each other.

How a use is found: a chain such as `this._world.world.GetBodyList().GetNext()` is followed from a
variable, parameter, field or class name whose type is written in the code, through the types of fields,
getters and method results: those of the SWF's own classes from the source, those of the Flash Player from
tools/flash_api_table.txt. A chain stops at a value without a written type (`*`, Object, an Array entry).
As a check of the following, member names that only Flash classes have are counted in the game code and set
against the uses that were followed.

Checks of the reader itself, against the bytecode: every class of the SWF found, every member of every
class found with the same kind, and the same declared types of fields, parameters and results.

The files are read as text and never run. Exit code 0 when every file was read and the reader agrees
with the bytecode; the findings themselves are not failures.
"""
import collections
import csv
import io
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import as3read  # noqa: E402
import box2d_compare as b2  # noqa: E402
import swfread  # noqa: E402

SCRIPTS = ('extracted', 'roborampage_original', 'as', 'scripts')
MAIN_SWF = b2.MAIN_SWF
TABLE = 'flash_api_table.txt'
INIT_ORDER = ('reports', 'decompile-health', 'constructor-init-order.json')

# The parts of the main SWF, as in PLAN.md 2.2 and tools/source_size.py; the first match wins.
PARTS = [
    ('game', ('com/miniclip/scrapattack/', 'com/miniclip/box2dgame/', 'com/miniclip/terraingame/',
              'com/miniclip/gameutils/', 'Main.as', 'InputManager.as')),
    ('box2d', ('Box2D/',)),
    ('portal', ('com/miniclip/',)),
    ('maashaack', ('system/', 'core/')),
    ('fl', ('fl/',)),
    ('assets', ('assets/',)),
]
OTHER = 'other'
PART_NAMES = {'game': 'Game code', 'box2d': 'Box2D physics', 'portal': 'Portal services', 'maashaack':
              'maashaack utility library', 'fl': 'Adobe fl.motion / fl.transitions', 'assets': 'Asset class stubs',
              'other': 'Other (Flex stubs, mouse-wheel helpers, splash screen)'}

NUMERIC = ('int', 'uint')
CONVERSIONS = {'int', 'uint', 'Number', 'String', 'Boolean', 'Array', 'Object', 'XML', 'Vector'}
GLOBAL_FUNCTIONS = {'trace', 'isNaN', 'isFinite', 'parseInt', 'parseFloat', 'escape', 'unescape', 'encodeURI',
                    'decodeURI', 'encodeURIComponent', 'decodeURIComponent', 'isXMLName'}
ASSIGN = {'=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '&&=', '||='}


def say(*a):
    print(*a, flush=True)


def part_of(rel):
    for name, prefixes in PARTS:
        if any(rel == p or (p.endswith('/') and rel.startswith(p)) for p in prefixes):
            return name
    return OTHER


# ---------------------------------------------------------------------------------------------------
# The Flash API table

def read_table(path):
    """-> {name: {'package', 'extends', 'members': {(static, name): {'kind': 'prop'|'method', 'type'}}}}, functions"""
    classes = {}
    functions = {}
    cur = None
    head = re.compile(r'^class\s+(\w+)\s+\[([\w. ]+)\](?:\s*:\s*(\w+))?\s*$')
    fn = re.compile(r'^function\s+(\w+)\s+\[([\w.]+)\]\s*:\s*(\S+)\s*$')
    with open(path, encoding='utf-8') as f:
        for number, line in enumerate(f, 1):
            s = line.rstrip('\n')
            if not s.strip() or s.lstrip().startswith('#'):
                continue
            if not s.startswith(' '):
                m = head.match(s)
                if m:
                    cur = {'package': '' if m.group(2) == 'top level' else m.group(2), 'extends': m.group(3), 'members': {}}
                    classes[m.group(1)] = cur
                    continue
                m = fn.match(s)
                if m:
                    functions[m.group(1)] = {'package': m.group(2), 'type': m.group(3)}
                    cur = None
                    continue
                raise SystemExit('ERROR: %s line %d: not understood: %s' % (path, number, s))
            if cur is None or ':' not in s:
                raise SystemExit('ERROR: %s line %d: a member line outside a class: %s' % (path, number, s))
            names, typ = s.rsplit(':', 1)
            typ = typ.strip()
            words = names.split()
            static = False
            if words and words[0] == 'static':
                static = True
                words = words[1:]
            for w in words:
                kind = 'method' if w.endswith('()') else 'prop'
                cur['members'][(static, w[:-2] if kind == 'method' else w)] = {'kind': kind, 'type': typ}
    for name, c in classes.items():
        if c['extends'] and c['extends'] not in classes:
            raise SystemExit('ERROR: %s: the base class %s of %s is not in the table' % (path, c['extends'], name))
    return classes, functions


# ---------------------------------------------------------------------------------------------------
# The bytecode: classes and members, to check the reader

def bytecode_classes(root):
    swf = swfread.load_swf(os.path.join(root, *MAIN_SWF))
    out = {}
    for _n, start, end in swfread.abc_blocks(swf):
        abc = swfread.Abc(swf.data, start, end)
        for inst, cls in zip(abc.instances, abc.classes):
            q = abc.qname(inst['name'])
            if not q:
                continue
            members = {}
            for static, traits in ((False, inst['traits']), (True, cls['traits'])):
                for t in traits:
                    tq = abc.qname(t['name'])
                    name = tq[2] if tq else abc.local_name(t['name'])
                    kind = {'slot': 'var', 'const': 'const'}.get(t['kind'], t['kind'])
                    if kind in ('var', 'const'):
                        typ = abc.local_name(t['type']) if t['type'] else '*'
                        members[(static, kind, name)] = {'type': typ}
                    elif kind in ('method', 'getter', 'setter'):
                        info = abc.methods[t['method']]
                        members[(static, kind, name)] = {
                            'params': [abc.local_name(p) if p else '*' for p in info['param_types']],
                            'ret': abc.local_name(info['return_type']) if info['return_type'] else '*'}
                    else:
                        members[(static, kind, name)] = {}
            info = abc.methods[inst['iinit']]
            out[(q[1] + '.' + q[2]) if q[1] else q[2]] = {
                'members': members, 'interface': bool(inst['flags'] & b2.INTERFACE),
                'extends': abc.local_name(inst['super']) if inst['super'] else None,
                'ctor_params': [abc.local_name(p) if p else '*' for p in info['param_types']]}
    return out


def short(typ):
    """Vector.<com.x.Y> and Box2D.Common.Math.b2Vec2 -> their last names, as the bytecode's local names give them."""
    return re.sub(r'(?:[A-Za-z_$][\w$]*\.)+(?=[A-Za-z_$][\w$]*)', '', typ.replace('.<', '<')).replace('<', '.<')


def check_against_bytecode(sources, bytecode):
    """-> list of differences between what the reader found and the SWF's class table."""
    problems = []
    found = set()
    for q, c in sources.items():
        found.add(q)
        bc = bytecode.get(q)
        if bc is None:
            problems.append('%s: in the source, not in the bytecode' % q)
            continue
        mine = {}
        for m in c['members']:
            if m['kind'] in ('metadata', 'static-init'):
                continue
            static = 'static' in m['mods']
            if m['kind'] == 'method' and m['name'] == c['name'] and not static:
                if [short(p['type']) for p in m['params'] if not p['rest']] != [short(p) for p in bc['ctor_params']]:
                    problems.append('%s: constructor parameters %s in the source, %s in the bytecode'
                                    % (q, [p['type'] for p in m['params']], bc['ctor_params']))
                continue
            mine[(static, m['kind'], re.sub(r'#\d+$', '', m['name']))] = m
        for key in sorted(set(mine) | set(bc['members']), key=str):
            a, b = mine.get(key), bc['members'].get(key)
            label = '%s.%s%s (%s)' % (q, 'static ' if key[0] else '', key[2], key[1])
            if a is None:
                problems.append('%s: in the bytecode, not found in the source' % label)
            elif b is None:
                problems.append('%s: in the source, not in the bytecode' % label)
            elif key[1] in ('var', 'const'):
                if short(a['type']) != short(b['type']):
                    problems.append('%s: type %s in the source, %s in the bytecode' % (label, a['type'], b['type']))
            elif key[1] in ('method', 'getter', 'setter'):
                if [short(p['type']) for p in a['params'] if not p['rest']] != [short(p) for p in b['params']] or short(a['ret']) != short(b['ret']):
                    problems.append('%s: (%s):%s in the source, (%s):%s in the bytecode'
                                    % (label, ','.join(p['type'] for p in a['params']), a['ret'], ','.join(b['params']), b['ret']))
    for q in sorted(set(bytecode) - found):
        problems.append('%s: in the bytecode, not found in the source' % q)
    return problems


# ---------------------------------------------------------------------------------------------------
# Types

class World:
    """All classes the code can name: the SWF's own (key = qualified name) and the Flash table's (key = F:Name)."""

    def __init__(self, files, flash, flash_functions):
        self.files = files
        self.flash = flash
        self.flash_functions = flash_functions
        self.classes = collections.OrderedDict()              # qualified name -> class
        self.by_short = collections.defaultdict(list)
        self.functions = {}                                   # qualified name -> package function
        self.variables = {}                                   # qualified name -> package-level variable
        for rel, f in files.items():
            for c in f['classes']:
                q = (c['package'] + '.' + c['name']) if c['package'] else c['name']
                c['qname'] = q
                c['rel'] = rel
                c['part'] = part_of(rel)
                self.classes[q] = c
                self.by_short[c['name']].append(q)
            for fn in f['functions']:
                self.functions[(fn['package'] + '.' + fn['name']) if fn['package'] else fn['name']] = fn
            for v in f['variables']:
                self.variables[(v['package'] + '.' + v['name']) if v['package'] else v['name']] = v
        self.members = {}
        for q, c in self.classes.items():
            table = {}
            for m in c['members']:
                if m['kind'] in ('metadata', 'static-init'):
                    continue
                static = 'static' in m['mods']
                if m['kind'] == 'method' and m['name'] == c['name'] and not static:
                    continue
                kind = 'method' if m['kind'] == 'method' else 'prop'
                typ = m['type'] if m['kind'] in ('var', 'const') else (m['ret'] if m['kind'] in ('method', 'getter') else m['params'][0]['type'])
                old = table.get((static, m['name']))
                if old is None or m['kind'] == 'getter':
                    table[(static, m['name'])] = {'kind': kind, 'type': typ, 'decl': m['kind']}
            self.members[q] = table

    # names in one file

    def scope(self, f, c=None):
        """{short name: key} of the class names one file can use."""
        names = {}
        for name in self.flash:
            if not self.flash[name]['package']:
                names[name] = 'F:' + name
        for q, cls in self.classes.items():
            if not cls['package']:
                names[cls['name']] = q
        for imp in f['imports']:
            if imp.endswith('.*'):
                pkg = imp[:-2]
                for q, cls in self.classes.items():
                    if cls['package'] == pkg:
                        names[cls['name']] = q
                for name, fc in self.flash.items():
                    if fc['package'] == pkg:
                        names[name] = 'F:' + name
                continue
            if imp in self.classes:
                names[self.classes[imp]['name']] = imp
                continue
            pkg, _, name = imp.rpartition('.')
            if name in self.flash and self.flash[name]['package'] == pkg:
                names[name] = 'F:' + name
            elif name in self.flash_functions and self.flash_functions[name]['package'] == pkg:
                names[name] = 'f:' + name
            elif imp in self.functions:
                names[name] = 'g:' + imp
            elif imp in self.variables:
                names[name] = 'v:' + imp
            else:
                names.setdefault(name, 'U:' + imp)            # imported, but neither in the SWF nor in the table
        for q, cls in self.classes.items():
            if cls['package'] == f['package']:
                names[cls['name']] = q
        for q, fn in self.functions.items():
            if fn['package'] == f['package']:
                names[fn['name']] = 'g:' + q
        for q, v in self.variables.items():
            if v['package'] == f['package']:
                names[v['name']] = 'v:' + q
        for cls in f['classes']:                              # classes of this file, also those outside the package
            names[cls['name']] = cls['qname']
        return names

    def resolve(self, typ, names):
        """A type as written -> key (qualified name, F:Name, Vector.<key>, * or None when unknown)."""
        if typ in (None, '*', 'void'):
            return typ or '*'
        if typ.startswith('Vector.<'):
            inner = self.resolve(typ[len('Vector.<'):-1], names)
            return 'Vector.<%s>' % inner
        if typ in names:
            k = names[typ]
            return k if k[:2] not in ('f:', 'g:', 'v:', 'U:') else None
        if typ in self.classes:
            return typ
        last = typ.rsplit('.', 1)[-1]
        if last in names:
            return names[last]
        return None

    def variable_type(self, q):
        v = self.variables[q]
        return self.resolve(v['type'], self.scope(self.files[v['file']]))

    def base(self, key):
        if key is None:
            return None
        if key.startswith('F:'):
            b = self.flash[key[2:]]['extends']
            return 'F:' + b if b else None
        if key.startswith('Vector.<'):
            return 'F:Object'
        c = self.classes.get(key)
        if c is None:
            return None
        if c['extends'] is None:
            return None if c['interface'] else 'F:Object'
        names = self.scope(self.files[c['rel']])
        return self.resolve(c['extends'], names)

    def interfaces(self, key):
        c = self.classes.get(key)
        if c is None:
            return []
        names = self.scope(self.files[c['rel']])
        return [self.resolve(x, names) for x in c['implements']]

    def lookup(self, key, name, static):
        """-> (owner key, member record with 'type' resolved) or (None, None). Walks base classes and, for
        interfaces, the interfaces they extend."""
        seen = set()
        todo = [key]
        while todo:
            k = todo.pop(0)
            if k is None or k in seen:
                continue
            seen.add(k)
            if k.startswith('Vector.<'):
                m = self.flash['Vector']['members'].get((static, name))
                if m:
                    typ = m['type']
                    if typ == '*' and name in ('pop', 'shift'):
                        typ = k[len('Vector.<'):-1]
                    elif typ == 'Vector':
                        typ = k
                    return 'F:Vector', {'kind': m['kind'], 'type': typ}
                todo.append('F:Object')
                continue
            if k.startswith('F:'):
                m = self.flash[k[2:]]['members'].get((static, name))
                if m:
                    return k, {'kind': m['kind'], 'type': m['type'] if m['type'] in ('*', 'void') else ('F:' + m['type'] if m['type'] in self.flash else None)}
                b = self.flash[k[2:]]['extends']
                if b:
                    todo.append('F:' + b)
                continue
            table = self.members.get(k)
            if table is None:
                continue
            m = table.get((static, name))
            if m:
                c = self.classes[k]
                names = self.scope(self.files[c['rel']])
                return k, {'kind': m['kind'], 'type': self.resolve(m['type'], names), 'decl': m['decl']}
            if static:
                continue                                      # static members are not inherited in AS3
            todo.append(self.base(k))
            todo += self.interfaces(k)
        return None, None


def element_of(key):
    if key and key.startswith('Vector.<'):
        return key[len('Vector.<'):-1]
    return None


# ---------------------------------------------------------------------------------------------------
# Following the code

class Walker:
    def __init__(self, world):
        self.world = world
        self.uses = []                     # every use found
        self.stops = collections.Counter()
        self.followed = collections.Counter()   # (file, line, name after a dot) -> times followed
        self.scopes = {}

    def file_scope(self, f):
        s = self.scopes.get(f['file'])
        if s is None:
            s = self.scopes[f['file']] = self.world.scope(f)
        return s

    def walk_class(self, f, c):
        names = self.file_scope(f)
        own = c['qname']
        for m in c['members']:
            bodies = []
            if m['kind'] in ('method', 'getter', 'setter') and m.get('body') is not None:
                types = {p['name']: self.world.resolve(p['type'], names) for p in m['params']}
                bodies.append((m['body'], types, 'static' in m['mods'], m['name']))
            elif m['kind'] in ('var', 'const') and m.get('init'):
                bodies.append((m['init'], {}, 'static' in m['mods'], m['name']))
            elif m['kind'] == 'static-init':
                bodies.append((m['body'], {}, True, '(class body)'))
            for T, types, static, member in bodies:
                self.walk(list(T), types, own, names, f, static, member)

    def walk_function(self, f, fn):
        names = self.file_scope(f)
        if fn['body'] is None:
            return
        types = {p['name']: self.world.resolve(p['type'], names) for p in fn['params']}
        self.walk(list(fn['body']), types, None, names, f, True, fn['name'])

    def add(self, owner, member, kind, static, f, own, line, member_of, args=None, how=''):
        self.uses.append({'owner': owner, 'member': member, 'kind': kind, 'static': static, 'file': f['file'],
                          'user': own, 'line': line, 'in': member_of, 'args': args, 'how': how})

    def walk(self, T, types, own, names, f, in_static, member_of):
        world = self.world
        n = len(T)
        # local variables: var x:T, function parameters, catch (e:T), for each (var x:T in ...)
        for i, t in enumerate(T):
            if t.kind == 'id' and i + 2 < n and T[i + 1].text == ':' and i and T[i - 1].text in ('var', 'const', ',', '('):
                if T[i - 1].text == ',' and not self._in_declaration(T, i):
                    continue
                try:
                    typ, _j = as3read.parse_type(list(T), i + 2)
                except as3read.SourceError:
                    continue
                types.setdefault(t.text, world.resolve(typ, names))

        def count_args(k):
            close = as3read.match(T, k)
            inner = T[k + 1:close]
            return (len(b2.split_top(inner, ',')) if inner else 0), close

        def assigned(k):
            """Is the name at T[k] written to?"""
            if k + 1 < n and T[k + 1].kind == 'op' and (T[k + 1].text in ASSIGN or T[k + 1].text in ('++', '--')):
                return True
            return False

        i = 0
        while i < n:
            t = T[i]
            prev = T[i - 1].text if i else ''
            nxt = T[i + 1].text if i + 1 < n else ''
            cur = None
            static = False
            j = i
            resume = None
            if t.kind == 'id' and t.text == 'new' and i + 1 < n and T[i + 1].kind == 'id':
                k = i + 1
                written = T[k].text
                while k + 2 < n and T[k + 1].text == '.' and T[k + 2].kind == 'id':
                    k += 2
                    written += '.' + T[k].text
                if k + 1 < n and T[k + 1].text == '.<':
                    try:
                        typ, k2 = as3read.parse_type(list(T), i + 1)
                        key = world.resolve(typ, names)
                        k = k2 - 1
                    except as3read.SourceError:
                        key = None
                else:
                    key = world.resolve(written, names)
                args = None
                end = k
                if k + 1 < n and T[k + 1].text == '(':
                    try:
                        args, end = count_args(k + 1)
                    except as3read.SourceError:
                        pass
                if key:
                    self.add(key if not key.startswith('Vector.<') else 'F:Vector', 'constructor', 'new', False, f, own,
                             t.line, member_of, args)
                if not (key and end > k and end + 1 < n and T[end + 1].text == '.'):
                    i = k + 1
                    continue
                cur = key                                     # new Date().getTime()
                j = end
                resume = k + 1
            if t.kind == 'id' and t.text in ('this', 'super') and prev != '.':
                if t.text == 'this':
                    cur = own
                else:
                    cur = world.base(own) if own else None
                    if nxt == '(':
                        if cur:
                            try:
                                args, _c = count_args(i + 1)
                            except as3read.SourceError:
                                args = None
                            self.add(cur, 'constructor', 'super', False, f, own, t.line, member_of, args)
                        i += 1
                        continue
                if nxt != '.':
                    i += 1
                    continue
            elif t.kind == 'op' and t.text == '(':
                # ( x as T ).member
                try:
                    close = as3read.match(T, i)
                except as3read.SourceError:
                    i += 1
                    continue
                inner = T[i + 1:close]
                is_call = i and (T[i - 1].text in (')', ']') or (T[i - 1].kind == 'id' and T[i - 1].text not in b2.KEYWORDS))
                if not is_call and len(inner) >= 3 and inner[-2].text == 'as' and close + 1 < n and T[close + 1].text == '.':
                    try:
                        typ, _x = as3read.parse_type(list(inner), len(inner) - 1)
                    except as3read.SourceError:
                        typ = inner[-1].text
                    cur = world.resolve(typ, names)
                    j = close
                else:
                    i += 1
                    continue
            elif t.kind != 'id' or prev == '.' or t.text in b2.KEYWORDS and t.text not in ('this', 'super'):
                i += 1
                continue
            elif t.text in types:
                cur = types[t.text]
                if cur is None:
                    i += 1
                    continue
            else:
                # a member of the own class (or its bases) written without this.
                owner, m = (world.lookup(own, t.text, in_static) if own else (None, None))
                if owner is None and own:
                    owner, m = world.lookup(own, t.text, True)       # a static of the own class from a method
                    if owner is not None and owner != own:
                        owner, m = (None, None) if not self._static_of_base(own, owner) else (owner, m)
                if (prev in ('{', ',') and nxt == ':'):
                    owner = None                              # a name in an object literal { name: value }
                if owner is not None:
                    is_static = (False, t.text) not in self._table(owner) and (True, t.text) in self._table(owner)
                    if owner != own:
                        kind = 'call' if (m['kind'] == 'method' and nxt == '(') else (
                            'ref' if m['kind'] == 'method' else ('set' if assigned(i) else 'get'))
                        args = None
                        if kind == 'call':
                            try:
                                args, _c = count_args(i + 1)
                            except as3read.SourceError:
                                pass
                        self.add(owner, t.text, kind, is_static, f, own, t.line, member_of, args, how='inherited')
                    elif m['kind'] == 'method' and nxt != '(':
                        self.add(owner, t.text, 'ref', is_static, f, own, t.line, member_of, how='own')
                    if m['kind'] == 'method':
                        if nxt != '(':
                            i += 1
                            continue
                        try:
                            j = as3read.match(T, i + 1)
                        except as3read.SourceError:
                            i += 1
                            continue
                    cur = m['type']
                    if cur is None or cur in ('*', 'void'):
                        if nxt == '.' or (j > i and j + 1 < n and T[j + 1].text == '.'):
                            self.stops['a member of an own class whose type is * or unknown'] += 1
                        i += 1
                        continue
                else:
                    key = names.get(t.text)
                    if key is None and t.text in world.classes:
                        key = t.text
                    if key and key[:2] == 'f:':
                        if nxt == '(':
                            try:
                                args, j = count_args(i + 1)
                            except as3read.SourceError:
                                args = None
                            self.add('F:(functions)', t.text, 'call', True, f, own, t.line, member_of, args)
                            ftype = world.flash_functions[t.text]['type']
                            cur = 'F:' + ftype if ftype in world.flash else None
                            if cur is None:
                                i += 1
                                continue
                        else:
                            self.add('F:(functions)', t.text, 'ref', True, f, own, t.line, member_of)
                            i += 1
                            continue
                    elif key and key[:2] == 'v:':
                        q = key[2:]
                        self.add('V:' + q, t.text, 'set' if assigned(i) else 'get', True, f, own, t.line, member_of)
                        cur = world.variable_type(q)
                        if cur in (None, '*'):
                            i += 1
                            continue
                    elif key and key[:2] == 'g:':
                        q = key[2:]
                        if nxt == '(':
                            try:
                                args, j = count_args(i + 1)
                            except as3read.SourceError:
                                args = None
                        self.add('G:' + q, t.text, 'call' if nxt == '(' else 'ref', True, f, own, t.line, member_of)
                        i += 1
                        continue
                    elif key and key[:2] != 'U:' and nxt == '.':
                        cur = key
                        static = True
                    elif key and key[:2] != 'U:' and nxt == '(':
                        cur = key                             # a cast or conversion: int(x), MovieClip(x)
                        self.add(key, '(cast)', 'cast', True, f, own, t.line, member_of)
                        try:
                            j = as3read.match(T, i + 1)
                        except as3read.SourceError:
                            i += 1
                            continue
                    elif t.text in GLOBAL_FUNCTIONS and nxt == '(':
                        self.add('F:(functions)', t.text, 'call', True, f, own, t.line, member_of)
                        i += 1
                        continue
                    else:
                        i += 1
                        continue
            # follow the chain:  . name  |  . name ( ... )  |  [ ... ]
            k = j + 1
            while k < n and cur:
                if T[k].text == '[':
                    try:
                        k = as3read.match(T, k) + 1
                    except as3read.SourceError:
                        break
                    el = element_of(cur)
                    if el is None:
                        self.stops['an entry of %s' % ('an Array' if cur == 'F:Array' else 'a value that is not a Vector')] += 1
                    cur = el
                    static = False
                    continue
                if T[k].text != '.' or k + 1 >= n or T[k + 1].kind != 'id':
                    break
                if k + 3 < n and T[k + 2].text == '::' and T[k + 3].kind == 'id':
                    k += 2                                    # x.ns::name: a member in a namespace of its own
                name = T[k + 1].text
                is_call = k + 2 < n and T[k + 2].text == '('
                if cur in ('*', 'void'):
                    self.stops['a value of type *'] += 1
                    break
                owner, m = world.lookup(cur, name, static)
                if owner is None and static:
                    owner, m = world.lookup(cur, name, False)        # Class members of a class reference
                if owner is None:
                    if cur.startswith('F:') and cur not in ('F:Object', 'F:Class'):
                        dyn = cur in ('F:MovieClip', 'F:Sprite', 'F:DisplayObjectContainer')
                        self.add(cur, name, 'dynamic' if dyn else 'unknown', static, f, own, T[k + 1].line, member_of)
                        self.followed[(f['file'],) + self._abs(T, k + 1)] += 1
                    elif cur in ('F:Object',):
                        self.stops['a value of type Object'] += 1
                    elif cur == 'F:Class':
                        self.stops['a value of type Class'] += 1
                    else:
                        self.add(cur, name, 'unknown', static, f, own, T[k + 1].line, member_of)
                    break
                if is_call and m['kind'] == 'method':
                    kind = 'call'
                elif m['kind'] == 'method':
                    kind = 'ref'
                else:
                    kind = 'set' if assigned(k + 1) else 'get'
                args = None
                end = k + 1
                if is_call:
                    try:
                        args, end = count_args(k + 2)
                    except as3read.SourceError:
                        break
                self.add(owner, name, kind, static, f, own, T[k + 1].line, member_of, args)
                self.followed[(f['file'],) + self._abs(T, k + 1)] += 1
                k = end + 1
                cur = m['type'] if not (is_call and m['kind'] == 'prop') else None
                static = False
            i = resume if resume else i + 1

    @staticmethod
    def _abs(T, k):
        return (T[k].line, T[k].text)

    def _table(self, key):
        if key.startswith('F:'):
            return self.world.flash[key[2:]]['members']
        return self.world.members.get(key, {})

    def _static_of_base(self, own, owner):
        k = self.world.base(own)
        seen = set()
        while k and k not in seen:
            seen.add(k)
            if k == owner:
                return True
            k = self.world.base(k)
        return False

    @staticmethod
    def _in_declaration(T, i):
        """For  a, b:T  : is b part of a var declaration or a parameter list (not an object literal)?"""
        depth = 0
        k = i - 1
        while k >= 0:
            x = T[k].text
            if x in (')', ']', '}'):
                depth += 1
            elif x in ('(', '[', '{'):
                if depth == 0:
                    return x == '(' and k > 0 and (T[k - 1].kind == 'id')
                depth -= 1
            elif depth == 0 and x in ('var', 'const'):
                return True
            elif depth == 0 and x == ';':
                return False
            k -= 1
        return False


# ---------------------------------------------------------------------------------------------------
# Traps (PLAN.md section 9), per class

TRAPS = [
    ('t01_int', 1, 'int/uint declarations (fields, parameters, results, locals)'),
    ('t02_no_value', 2, 'fields and locals declared without a value'),
    ('t03_method_refs', 3, 'methods handed on as values (callbacks)'),
    ('t04_as', 4, '`as` casts'),
    ('t05_loops', 5, '`for each` / `for in` loops, Dictionary uses'),
    ('t06_sort', 6, '`sort`/`sortOn` calls, fixed-length Vectors'),
    ('t07_enter_frame', 7, 'ENTER_FRAME and other frame events'),
    ('t08_timeline', 8, 'timeline control and named children of clips'),
    ('t09_units', 9, '`rotation`, `width`/`height` writes, `mouseX`/`mouseY`, scale'),
    ('t10_colour', 10, 'ColorTransform uses'),
    ('t11_bitmap', 11, 'BitmapData drawing, bitmap fills'),
    ('t12_clock', 12, '`getTimer`, `Timer`, `setTimeout`/`setInterval`, `Date.getTime` (wall clock)'),
    ('t13_handlers', 13, 'event listeners added'),
    ('t14_static_init', 14, 'static initialisers that name another class, statements in the class body'),
    ('t15_reflection', 15, '`getDefinitionByName` and other look-ups by name'),
    ('t16_sound', 16, 'Sound, SoundChannel, SoundTransform uses'),
    ('t17_numbers', 17, '`Math.round`, `%`, number formatting'),
    ('t18_keys', 18, 'key codes'),
    ('t20_ctor_order', 20, 'constructor runs own statements that use `this` before `super()`'),
    ('t20_field_init', 20, 'constructor sets fields before `super()` (field initialisations only)'),
]
BITMAP_CALLS = {'draw', 'copyPixels', 'merge', 'applyFilter', 'fillRect', 'colorTransform', 'threshold', 'copyChannel',
                'paletteMap', 'perlinNoise', 'noise', 'floodFill', 'scroll', 'setPixel', 'setPixel32', 'setPixels',
                'getPixel', 'getPixel32', 'hitTest', 'getColorBoundsRect', 'lock', 'unlock'}
TIMELINE = {'gotoAndStop', 'gotoAndPlay', 'play', 'stop', 'nextFrame', 'prevFrame', 'currentFrame', 'totalFrames',
            'currentLabel', 'currentFrameLabel', 'currentLabels', 'framesLoaded', 'addFrameScript', 'scenes', 'currentScene'}
FRAME_EVENTS = {'ENTER_FRAME', 'EXIT_FRAME', 'FRAME_CONSTRUCTED', 'RENDER'}


def class_tokens(f, c):
    a, b = c['span']
    return f['tokens'][a:b]


def trap_counts(world, f, c, uses, init_order):
    T = class_tokens(f, c)
    q = c['qname']
    names = world.scope(f)
    u = [x for x in uses if x['user'] == q]
    count = collections.Counter()

    def owner_is(x, *keys):
        return x['owner'] in keys

    for i, t in enumerate(T):
        if t.kind == 'id' and t.text in NUMERIC and i and T[i - 1].text == ':':
            count['t01_int'] += 1
        if t.kind == 'id' and t.text == 'as' and i:
            count['t04_as'] += 1
        if t.kind == 'id' and t.text == 'for' and i + 1 < len(T):
            if T[i + 1].text == 'each':
                count['t05_loops'] += 1
            elif T[i + 1].text == '(':
                try:
                    close = as3read.match(T, i + 1)
                except as3read.SourceError:
                    continue
                depth = 0
                for x in T[i + 2:close]:
                    if x.text in b2.OPEN:
                        depth += 1
                    elif x.text in b2.CLOSE:
                        depth -= 1
                    elif depth == 0 and x.text == ';':
                        break
                    elif depth == 0 and x.kind == 'id' and x.text == 'in':
                        count['t05_loops'] += 1
                        break
        if t.kind == 'op' and t.text in ('%', '%='):
            count['t17_numbers'] += 1
        if t.kind == 'id' and t.text == 'var' and i + 3 < len(T) and T[i + 2].text == ':':
            try:
                _typ, k = as3read.parse_type(list(T), i + 3)
            except as3read.SourceError:
                continue
            if k < len(T) and T[k].text in (';', ',', 'in'):
                if T[k].text != 'in':
                    count['t02_no_value'] += 1
    for m in c['members']:
        if m['kind'] in ('var', 'const') and m['init'] is None:
            count['t02_no_value'] += 1
        if m['kind'] in ('var', 'const') and 'static' in m['mods'] and m['init']:
            for x in m['init']:
                if x.kind == 'id' and x.text in names and names[x.text] not in (q,) and not names[x.text].startswith(('F:', 'f:')):
                    count['t14_static_init'] += 1
                    break
        if m['kind'] == 'static-init':
            count['t14_static_init'] += 1
    for x in u:
        member, owner, kind = x['member'], x['owner'], x['kind']
        if kind == 'ref' and owner.startswith(('F:', 'G:')) is False:
            count['t03_method_refs'] += 1
        if owner in ('F:Dictionary',) or (owner == 'F:Dictionary'):
            count['t05_loops'] += 1
        if member in ('sort', 'sortOn') and owner in ('F:Array', 'F:Vector'):
            count['t06_sort'] += 1
        if owner == 'F:Vector' and member == 'constructor' and x['args'] == 2:
            count['t06_sort'] += 1
        if owner == 'F:Event' and member in FRAME_EVENTS:
            count['t07_enter_frame'] += 1
        if owner == 'F:MovieClip' and member in TIMELINE:
            count['t08_timeline'] += 1
        if kind == 'dynamic':
            count['t08_timeline'] += 1
        if owner.startswith('F:') and member in ('rotation', 'mouseX', 'mouseY', 'scaleX', 'scaleY'):
            count['t09_units'] += 1
        if owner.startswith('F:') and member in ('width', 'height') and kind == 'set' and owner not in ('F:Rectangle', 'F:BitmapData'):
            count['t09_units'] += 1
        if owner == 'F:ColorTransform' or (owner == 'F:Transform' and member == 'colorTransform'):
            count['t10_colour'] += 1
        if (owner == 'F:BitmapData' and member in BITMAP_CALLS) or (owner == 'F:Graphics' and member in ('beginBitmapFill', 'lineBitmapStyle')):
            count['t11_bitmap'] += 1
        if (owner == 'F:(functions)' and member in ('getTimer', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval')) \
                or owner == 'F:Timer' or (owner == 'F:Date' and member in ('getTime', 'time')):
            count['t12_clock'] += 1
        if member == 'addEventListener':
            count['t13_handlers'] += 1
        if (owner == 'F:(functions)' and member in ('getDefinitionByName', 'getQualifiedClassName', 'getQualifiedSuperclassName', 'describeType')) \
                or (owner == 'F:ApplicationDomain' and member in ('getDefinition', 'hasDefinition')):
            count['t15_reflection'] += 1
        if owner in ('F:Sound', 'F:SoundChannel', 'F:SoundTransform', 'F:SoundMixer'):
            count['t16_sound'] += 1
        if (owner == 'F:Math' and member == 'round') or (member in ('toFixed', 'toPrecision', 'toExponential') and owner in ('F:Number', 'F:int', 'F:uint')):
            count['t17_numbers'] += 1
        if (owner == 'F:KeyboardEvent' and member in ('keyCode', 'charCode')) or owner == 'F:Keyboard':
            count['t18_keys'] += 1
    order, base = init_order.get(q, (None, None))
    if order == 'own statements that use this':
        count['t20_ctor_order'] += 1
    elif order == 'field initialisations only' and base not in (None, 'Object'):
        count['t20_field_init'] += 1
    return count


# ---------------------------------------------------------------------------------------------------
# Dependencies

def dependencies(world, f, c, uses):
    """Classes of the SWF (and functions) a class names: types, new, casts, statics, bases, members used."""
    q = c['qname']
    names = world.scope(f)
    deps = collections.Counter()
    T = class_tokens(f, c)
    for i, t in enumerate(T):
        if t.kind != 'id' or (i and T[i - 1].text == '.'):
            continue
        k = names.get(t.text)
        if k is None or k == q or k.startswith(('F:', 'f:', 'U:')):
            continue
        if k.startswith('g:'):
            k = 'G:' + k[2:]
        elif k.startswith('v:'):
            k = 'V:' + k[2:]
        if (i and T[i - 1].text in ('{', ',') and i + 1 < len(T) and T[i + 1].text == ':'):
            continue
        deps[k] += 1
    for x in uses:
        if x['user'] == q and not x['owner'].startswith('F:') and x['owner'] != q:
            deps[x['owner']] += 1
    hard = set()
    if c['extends']:
        b = world.resolve(c['extends'], names)
        if b and not b.startswith('F:'):
            hard.add(b)
    for x in c['implements']:
        b = world.resolve(x, names)
        if b and not b.startswith('F:'):
            hard.add(b)
    return deps, hard


def tarjan(nodes, edges):
    """Strongly connected groups, in an order where a group comes after the groups it depends on."""
    index = {}
    low = {}
    stack = []
    on = set()
    out = []
    counter = [0]
    sys.setrecursionlimit(10000)

    def visit(v):
        index[v] = low[v] = counter[0]
        counter[0] += 1
        stack.append(v)
        on.add(v)
        for w in sorted(edges.get(v, ())):
            if w not in index:
                visit(w)
                low[v] = min(low[v], low[w])
            elif w in on:
                low[v] = min(low[v], index[w])
        if low[v] == index[v]:
            group = []
            while True:
                w = stack.pop()
                on.discard(w)
                group.append(w)
                if w == v:
                    break
            out.append(sorted(group))

    for v in sorted(nodes):
        if v not in index:
            visit(v)
    return out


# ---------------------------------------------------------------------------------------------------

def label(key):
    if key.startswith('F:'):
        return key[2:]
    if key.startswith('G:'):
        return key[2:] + '()'
    if key.startswith('V:'):
        return key[2:] + ' (package-level variable)'
    return key


def flash_package(world, key):
    if key == 'F:(functions)':
        return '(package-level functions)'
    if key.startswith('F:'):
        p = world.flash[key[2:]]['package']
        return p or '(top level)'
    return ''


def census(root):
    scripts = os.path.join(root, *SCRIPTS)
    if not os.path.isdir(scripts):
        raise SystemExit('ERROR: not found: %s' % scripts)
    files, errors = as3read.read_tree(scripts)
    flash, flash_functions = read_table(os.path.join(os.path.dirname(os.path.abspath(__file__)), TABLE))
    world = World(files, flash, flash_functions)
    bytecode = bytecode_classes(root)
    problems = check_against_bytecode(world.classes, bytecode)
    with open(os.path.join(root, *INIT_ORDER), encoding='utf-8') as fh:
        order_report = json.load(fh)
    init_order = {x['class']: (x['before_super'], x['super']) for x in order_report['classes'] if x['swf'] == 'roborampage_original'}
    walker = Walker(world)
    for rel, f in files.items():
        for c in f['classes']:
            walker.walk_class(f, c)
        for fn in f['functions']:
            walker.walk_function(f, fn)
    uses = walker.uses
    # check of the following, by name: names after a dot that only Flash classes have
    swf_names = set()
    for table in world.members.values():
        swf_names.update(name for (_s, name) in table)
    flash_names = set()
    for fc in flash.values():
        flash_names.update(name for (_s, name) in fc['members'])
    only_flash = flash_names - swf_names
    by_name = collections.Counter()
    by_name_followed = collections.Counter()
    for rel, f in files.items():
        if part_of(rel) != 'game':
            continue
        T = f['tokens']
        here = collections.Counter()
        for k in range(1, len(T)):
            if T[k].kind == 'id' and T[k - 1].text == '.' and T[k].text in only_flash:
                here[(rel, T[k].line, T[k].text)] += 1
        for key, v in here.items():
            by_name[key[2]] += v
            by_name_followed[key[2]] += min(v, walker.followed.get(key, 0))
    return {'files': files, 'errors': errors, 'world': world, 'problems': problems, 'uses': uses,
            'stops': walker.stops, 'init_order': init_order, 'by_name': by_name, 'by_name_followed': by_name_followed,
            'bytecode_classes': len(bytecode)}


# ---------------------------------------------------------------------------------------------------
# The port map

def target_of(c, category):
    rel = c['rel'][:-3]
    if category == 'port':
        top = {'game': 'game/src/game/', 'fl': 'game/src/fl/', 'maashaack': 'game/src/lib/'}.get(c['part'], 'game/src/lib/')
        return top + rel + '.ts'
    if category == 'replace':
        return {'box2d': 'game/src/box2d/ (box2dweb)', 'portal': 'game/src/services/',
                'assets': 'game/src/runtime/ (asset library)'}.get(c['part'], 'game/src/runtime/')
    return ''


def port_map(r):
    world = r['world']
    files = r['files']
    uses = r['uses']
    rows = collections.OrderedDict()
    deps_of = {}
    hard_of = {}
    for q, c in world.classes.items():
        f = files[c['rel']]
        deps, hard = dependencies(world, f, c, uses)
        deps_of[q] = deps
        hard_of[q] = hard
    game = [q for q, c in world.classes.items() if c['part'] == 'game']
    # what the game reaches: directly, and through library code that is ported with it
    direct = collections.Counter()
    for q in game:
        for d in deps_of[q]:
            if d in world.classes and world.classes[d]['part'] != 'game':
                direct[d] += 1
    reached = set(game)
    todo = list(game)
    while todo:
        q = todo.pop()
        for d in deps_of.get(q, ()):
            if d not in world.classes or d in reached:
                continue
            part = world.classes[d]['part']
            if part in ('box2d', 'portal', 'assets'):
                continue                                      # replaced as a whole; what they use does not matter
            reached.add(d)
            todo.append(d)
    used_by = collections.Counter()
    for q, deps in deps_of.items():
        for d in deps:
            if d in world.classes:
                used_by[d] += 1
    for q, c in world.classes.items():
        part = c['part']
        if part == 'game':
            category, why = 'port', 'game code'
        elif part == 'box2d':
            category, why = 'replace', 'box2dweb with the four edits (PLAN.md 4.6)'
        elif part == 'portal':
            category, why = ('replace', 'the game calls it; local services facade (PLAN.md 4.7)') if direct[q] else \
                ('drop', 'portal code the game does not call')
        elif part == 'assets':
            category, why = 'replace', 'class of a library symbol; the asset library makes it from the manifest'
        elif q in reached:
            category, why = 'port', 'library code the game uses'
        else:
            category, why = 'drop', 'not used by the game code'
        rows[q] = {'class': q, 'file': c['rel'], 'part': part, 'category': category, 'reason': why,
                   'target': target_of(c, category), 'interface': c['interface'],
                   'extends': c['extends'] or '', 'deps': deps_of[q], 'hard': hard_of[q], 'used_by': used_by[q],
                   'direct_from_game': direct[q]}
    # order of work among what is ported
    ported = [q for q, x in rows.items() if x['category'] == 'port']
    edges = {q: {d for d in rows[q]['deps'] if d in rows and rows[d]['category'] == 'port' and d != q} for q in ported}
    groups = tarjan(ported, edges)
    group_of = {}
    for g in groups:
        for q in g:
            group_of[q] = g
    level = {}
    for g in groups:                                          # tarjan gives dependencies first
        lv = 0
        for q in g:
            for d in edges[q]:
                if group_of[d] is not g:
                    lv = max(lv, level[group_of[d][0]] + 1)
        for q in g:
            level[q] = lv
    big = [g for g in groups if len(g) > 1]
    group_id = {}
    for k, g in enumerate(sorted(big, key=lambda g: (level[g[0]], g[0])), 1):
        for q in g:
            group_id[q] = k
    for q in ported:
        rows[q]['level'] = level[q]
        rows[q]['group'] = group_id.get(q, '')
    return rows, groups, big, level


# ---------------------------------------------------------------------------------------------------
# Reports

def md(x):
    return str(x).replace('|', '\\|').replace('\n', ' ')


def write_reports(r, report_dir):
    os.makedirs(report_dir, exist_ok=True)
    for name in ('api-census.md', 'api-census.json', 'trap-census.md', 'trap-census.csv', 'port-map.csv',
                 'dependencies.md'):
        path = os.path.join(report_dir, name)
        if os.path.exists(path):
            os.remove(path)
    world = r['world']
    files = r['files']
    game_uses = [u for u in r['uses'] if part_of(u['file']) == 'game']
    game_classes = [c for c in world.classes.values() if c['part'] == 'game']
    rows, groups, big, level = port_map(r)
    init_order = r['init_order']

    # ---- API census
    by_member = collections.OrderedDict()
    for u in game_uses:
        if not u['owner'].startswith('F:'):
            continue
        key = (u['owner'], u['member'], u['static'])
        g = by_member.setdefault(key, {'owner': u['owner'], 'member': u['member'], 'static': u['static'],
                                        'kinds': collections.Counter(), 'places': 0, 'classes': set(), 'first': None})
        g['kinds'][u['kind']] += 1
        g['places'] += 1
        g['classes'].add(u['user'] or u['file'])
        if g['first'] is None:
            g['first'] = '%s:%d' % (u['file'], u['line'])
    lib_member = collections.OrderedDict()
    for u in game_uses:
        o = u['owner']
        if o.startswith('F:'):
            continue
        if o.startswith('G:'):
            part = part_of(world.functions[o[2:]]['file']) if o[2:] in world.functions else 'other'
        elif o.startswith('V:'):
            part = part_of(world.variables[o[2:]]['file']) if o[2:] in world.variables else 'other'
        elif o in world.classes:
            part = world.classes[o]['part']
        else:
            part = 'other'
        if part in ('game',):
            continue
        key = (o, u['member'], u['static'])
        g = lib_member.setdefault(key, {'owner': o, 'part': part, 'member': u['member'], 'static': u['static'],
                                         'kinds': collections.Counter(), 'places': 0, 'classes': set(), 'first': None})
        g['kinds'][u['kind']] += 1
        g['places'] += 1
        g['classes'].add(u['user'] or u['file'])
        if g['first'] is None:
            g['first'] = '%s:%d' % (u['file'], u['line'])
    flash_classes = collections.OrderedDict()
    for g in by_member.values():
        flash_classes.setdefault(g['owner'], []).append(g)
    unknown = [g for g in by_member.values() if g['kinds'].get('unknown') or g['kinds'].get('dynamic')]
    by_name = r['by_name']
    followed = r['by_name_followed']
    total_names = sum(by_name.values())
    total_followed = sum(followed.values())
    L = []
    w = L.append
    w('# API census: what the game code uses of the Flash Player and of the library code in the SWF')
    w('')
    w('Generated by `tools/code_census.py`. Do not edit; run the tool again.')
    w('')
    w('This is the scope of the compatibility layer (PLAN.md 4.1) and of the services facade (4.7). It counts the '
      '**game code** only: the %d classes of `com.miniclip.scrapattack`, `box2dgame`, `terraingame`, `gameutils`, '
      '`Main` and `InputManager`. A "place" is one use in the code; "classes" is the number of game classes with '
      'such a use.' % len(game_classes))
    w('')
    w('| What | Count |')
    w('|---|---:|')
    w('| Script files read | %d of %d |' % (len(files), len(files) + len(r['errors'])))
    w('| Classes found / in the bytecode | %d / %d |' % (len(world.classes), r['bytecode_classes']))
    w('| Differences between the reader and the bytecode (names, kinds, types of members) | %d |' % len(r['problems']))
    w('| Uses found in the game code | %d |' % len(game_uses))
    w('| ... of the Flash Player API | %d places, %d members of %d classes |'
      % (sum(g['places'] for g in by_member.values()), len(by_member), len(flash_classes)))
    w('| ... of library and portal code in the SWF | %d places, %d members |' % (sum(g['places'] for g in lib_member.values()), len(lib_member)))
    w('| Members of Flash classes used that are not in the tool\'s table | %d |' % len(unknown))
    w('| Check by name: places of names only Flash classes have, followed / found | %d / %d |' % (total_followed, total_names))
    w('')
    w('### How far the code could be followed')
    w('')
    w('A chain stops at a value whose type is not written in the code. Uses behind such a stop are not counted '
      'above: %s.' % ', '.join('%s %d' % (k, v) for k, v in sorted(r['stops'].items(), key=lambda x: -x[1])))
    left = {k: by_name[k] - followed[k] for k in by_name if by_name[k] > followed[k]}
    w('')
    w('Check by name: %d places in the game code show, after a dot, a name that only Flash classes have (no class of '
      'the SWF has a member of that name). %d of them were followed to a Flash class. Not followed: %s.'
      % (total_names, total_followed, ', '.join('`%s` %d' % (k, v) for k, v in sorted(left.items(), key=lambda x: -x[1])) or 'none'))
    w('')
    w('## Flash Player API, by package and class')
    w('')
    w('Kinds: get, set, call, ref (a method handed on without calling it), new, cast (`T(x)`), super (a constructor '
      'call from a subclass).')
    order = sorted(flash_classes, key=lambda k: (flash_package(world, k), k))
    pkg = None
    api_json = []
    for key in order:
        p = flash_package(world, key)
        if p != pkg:
            pkg = p
            w('')
            w('### %s' % p)
        items = sorted(flash_classes[key], key=lambda g: (-g['places'], g['member']))
        total = sum(g['places'] for g in items)
        users = set().union(*[g['classes'] for g in items])
        w('')
        w('**%s**: %d places in %d classes.' % (label(key), total, len(users)))
        w('')
        w('| Member | Kinds | Places | Classes | First place |')
        w('|---|---|---:|---:|---|')
        for g in items:
            kinds = ', '.join('%s %d' % (k, v) for k, v in sorted(g['kinds'].items()))
            w('| `%s%s` | %s | %d | %d | `%s` |' % ('static ' if g['static'] else '', g['member'], kinds, g['places'],
                                                   len(g['classes']), g['first']))
            api_json.append({'package': p, 'class': label(key), 'member': g['member'], 'static': g['static'],
                             'kinds': dict(g['kinds']), 'places': g['places'], 'classes': sorted(g['classes']),
                             'first': g['first']})
    w('')
    w('## Members of Flash classes that are not in the tool\'s table')
    w('')
    if unknown:
        w('| Class | Member | Places | First place |')
        w('|---|---|---:|---|')
        for g in unknown:
            w('| `%s` | `%s` | %d | `%s` |' % (label(g['owner']), g['member'], g['places'], g['first']))
    else:
        w('None: every member of a Flash class the game code was found to use is in the table.')
    w('')
    w('## Library and portal code in the SWF that the game code uses')
    w('')
    w('These are the classes the game calls outside its own code. Portal classes are replaced by the services '
      'facade, so their members listed here are its scope. Box2D is the physics library (PLAN.md 4.6): its uses are '
      'only counted here, they are listed in `reports/box2d-types/box2d-types.md`.')
    lib_classes = collections.OrderedDict()
    for g in lib_member.values():
        lib_classes.setdefault(g['owner'], []).append(g)
    lib_json = []
    for part in ('portal', 'fl', 'maashaack', 'assets', 'other', 'box2d'):
        keys = [k for k, v in lib_classes.items() if v[0]['part'] == part]
        if not keys:
            continue
        w('')
        w('### %s' % PART_NAMES[part])
        if part == 'box2d':
            w('')
            w('%d places, %d members of %d classes.' % (sum(g['places'] for k in keys for g in lib_classes[k]),
                                                        sum(len(lib_classes[k]) for k in keys), len(keys)))
            continue
        for key in sorted(keys):
            items = sorted(lib_classes[key], key=lambda g: (-g['places'], g['member']))
            w('')
            w('**%s**: %d places.' % (label(key), sum(g['places'] for g in items)))
            w('')
            w('| Member | Kinds | Places | Classes | First place |')
            w('|---|---|---:|---:|---|')
            for g in items:
                kinds = ', '.join('%s %d' % (k, v) for k, v in sorted(g['kinds'].items()))
                w('| `%s%s` | %s | %d | %d | `%s` |' % ('static ' if g['static'] else '', g['member'], kinds, g['places'],
                                                       len(g['classes']), g['first']))
                lib_json.append({'part': part, 'class': label(key), 'member': g['member'], 'static': g['static'],
                                 'kinds': dict(g['kinds']), 'places': g['places'], 'classes': sorted(g['classes'])})
    w('')
    w('## Reader against the bytecode')
    w('')
    if r['problems']:
        w('%d differences:' % len(r['problems']))
        w('')
        for p in r['problems']:
            w('- %s' % md(p))
    else:
        w('None: every class of the SWF was found, and every member of every class with the same kind and the same '
          'declared types as in the bytecode (names that the decompiler suffixed with `#n` compared without it).')
    with open(os.path.join(report_dir, 'api-census.md'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(L) + '\n')
    with open(os.path.join(report_dir, 'api-census.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump({'flash': api_json, 'library': lib_json, 'unknown': [{'class': label(g['owner']), 'member': g['member'],
                                                                         'places': g['places']} for g in unknown],
                   'stops': dict(r['stops']), 'by_name': {'found': total_names, 'followed': total_followed, 'left': left},
                   'reader_problems': r['problems'], 'files_not_read': r['errors']}, fh, indent=1, sort_keys=True)
        fh.write('\n')

    # ---- trap census
    trap_rows = []
    for c in sorted(game_classes, key=lambda c: c['qname']):
        counts = trap_counts(world, files[c['rel']], c, game_uses, init_order)
        trap_rows.append((c, counts))
        rows[c['qname']]['traps'] = counts
    for q, row in rows.items():
        row.setdefault('traps', collections.Counter())
    L = []
    w = L.append
    w('# Trap census: the risky constructs of PLAN.md section 9, per game class')
    w('')
    w('Generated by `tools/code_census.py`. Do not edit; run the tool again. Per class in `trap-census.csv` and in '
      '`port-map.csv`.')
    w('')
    w('| # | Trap | Places | Classes | Most in |')
    w('|---:|---|---:|---:|---|')
    for key, number, text in TRAPS:
        per = [(c['qname'], cnt[key]) for c, cnt in trap_rows if cnt[key]]
        per.sort(key=lambda x: -x[1])
        w('| %d | %s | %d | %d | %s |' % (number, text, sum(v for _q, v in per), len(per),
                                         ', '.join('`%s` %d' % (q.rsplit('.', 1)[-1], v) for q, v in per[:4])))
    w('')
    w('Trap 19 (decompiler output) is not counted per class: Phase 1 found no method that failed to decompile, and the '
      'P-code of every class is in `extracted/`. The two rows of trap 20 count classes, from '
      '`reports/decompile-health/constructor-init-order.json`: constructors that run statements of their own that use '
      '`this` before `super()`, and constructors of derived classes that only set fields before it.')
    w('')
    w('What each count is:')
    w('')
    w('- 1: `:int` / `:uint` written in a declaration. 2: fields without a value, and `var x:T;` without `=`. '
      '3: methods named without being called (handed on as callbacks). 4: `as`. 5: `for each`, `for ... in`, and '
      'uses of `Dictionary`. 6: `sort`/`sortOn` on Arrays and Vectors, `new Vector.<T>(n, fixed)`. 7: '
      '`Event.ENTER_FRAME`, `EXIT_FRAME`, `FRAME_CONSTRUCTED`, `RENDER`. 8: `MovieClip` timeline members, and '
      'names used on a clip that `MovieClip` does not have. 9: `rotation`, `mouseX`/`mouseY`, `scaleX`/`scaleY`, '
      'writes to `width`/`height` of display objects. 10: `ColorTransform`. 11: drawing members of `BitmapData`, '
      '`beginBitmapFill`. 12: `getTimer`, `setTimeout`, `setInterval`, `Timer`. 13: `addEventListener`. 14: static '
      'fields whose value names another class, statements in a class body. 15: `getDefinitionByName`, '
      '`getQualifiedClassName`, `describeType`, `ApplicationDomain.getDefinition`. 16: `Sound`, `SoundChannel`, '
      '`SoundTransform`, `SoundMixer`. 17: `Math.round`, `%`, `toFixed`. 18: `KeyboardEvent.keyCode`, `Keyboard`.')
    with open(os.path.join(report_dir, 'trap-census.md'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(L) + '\n')
    buf = io.StringIO()
    cw = csv.writer(buf, lineterminator='\n')
    cw.writerow(['class'] + [k for k, _n, _t in TRAPS])
    for c, cnt in trap_rows:
        cw.writerow([c['qname']] + [cnt[k] for k, _n, _t in TRAPS])
    with open(os.path.join(report_dir, 'trap-census.csv'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(buf.getvalue())

    # ---- port map
    buf = io.StringIO()
    cw = csv.writer(buf, lineterminator='\n')
    head = ['class', 'file', 'part', 'category', 'reason', 'target', 'lines', 'code_lines', 'extends',
            'level', 'cycle_group', 'depends_on_ported', 'depends_on_other', 'used_by'] + [k for k, _n, _t in TRAPS] + ['status']
    cw.writerow(head)
    for q, row in sorted(rows.items(), key=lambda x: ({'port': 0, 'replace': 1, 'drop': 2}[x[1]['category']],
                                                       x[1].get('level', 99), x[0])):
        c = world.classes[q]
        text = files[c['rel']]['text']
        lines, code = as3read.code_lines(text)
        ported = sorted(d for d in row['deps'] if d in rows and rows[d]['category'] == 'port' and d != q)
        other = sorted(label(d) for d in row['deps'] if not (d in rows and rows[d]['category'] == 'port'))
        cw.writerow([q, row['file'], row['part'], row['category'], row['reason'], row['target'], lines, code,
                     row['extends'], row.get('level', ''), row.get('group', ''), ' '.join(ported), ' '.join(other),
                     row['used_by']] + [row['traps'][k] for k, _n, _t in TRAPS] + ['not started' if row['category'] == 'port' else ''])
    with open(os.path.join(report_dir, 'port-map.csv'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(buf.getvalue())

    # ---- dependencies
    L = []
    w = L.append
    counts = collections.Counter(x['category'] for x in rows.values())
    w('# Order of work: dependencies between the classes that are ported')
    w('')
    w('Generated by `tools/code_census.py`. Do not edit; run the tool again.')
    w('')
    w('Classes of the SWF: %d. To port: %d. To replace: %d. To drop: %d.'
      % (len(rows), counts['port'], counts['replace'], counts['drop']))
    w('')
    w('| Part | Port | Replace | Drop |')
    w('|---|---:|---:|---:|')
    for part in ('game', 'box2d', 'portal', 'maashaack', 'fl', 'assets', 'other'):
        cc = collections.Counter(x['category'] for x in rows.values() if x['part'] == part)
        w('| %s | %d | %d | %d |' % (PART_NAMES[part], cc['port'], cc['replace'], cc['drop']))
    w('')
    w('A class depends on another when it names it: a type, `new`, a cast, a static member, a base class, or a member '
      'it uses. Level 0 depends on no other ported class; a class of level n depends only on classes of lower levels '
      'and on the classes of its own group. A group is a set of classes that need each other, directly or through '
      'others (a cycle); its classes are ported together. TypeScript allows such cycles as long as no static '
      'initialiser or base class needs the other class while the modules load (trap 14).')
    w('')
    lv = collections.Counter(level[q] for q in level)
    w('Classes per level: %s.' % ', '.join('%d: %d' % (k, lv[k]) for k in sorted(lv)))
    w('')
    w('### Groups of classes that need each other (%d)' % len(big))
    w('')
    for k, g in enumerate(sorted(big, key=lambda g: (level[g[0]], g[0])), 1):
        w('%d. Level %d, %d classes: %s' % (k, level[g[0]], len(g), ', '.join('`%s`' % q.rsplit('.', 1)[-1] for q in g)))
    w('')
    w('### Base classes: the hard order')
    w('')
    w('A base class must be loaded before its subclasses. Base classes that are game code, with the number of game '
      'subclasses:')
    w('')
    subs = collections.Counter()
    for q, row in rows.items():
        if row['category'] != 'port':
            continue
        for h in row['hard']:
            if h in rows and rows[h]['category'] == 'port':
                subs[h] += 1
    w(', '.join('`%s` %d' % (q.rsplit('.', 1)[-1], v) for q, v in subs.most_common()) or 'none')
    w('')
    w('### Library classes in the SWF that are ported with the game')
    w('')
    lib = sorted(q for q, x in rows.items() if x['category'] == 'port' and x['part'] != 'game')
    w(', '.join('`%s`' % q for q in lib) or 'none')
    w('')
    w('### Portal classes the game calls (replaced by the services facade)')
    w('')
    portal = sorted(q for q, x in rows.items() if x['part'] == 'portal' and x['category'] == 'replace')
    w(', '.join('`%s` (%d game classes)' % (q, rows[q]['direct_from_game']) for q in portal) or 'none')
    w('')
    w('### Package-level functions and variables the game uses')
    w('')
    fv = collections.Counter()
    for q, row in rows.items():
        if row['part'] == 'game':
            for d in row['deps']:
                if d.startswith(('G:', 'V:')):
                    fv[d] += 1
    w(', '.join('`%s` (%d game classes)' % (label(d), v) for d, v in sorted(fv.items())) or 'none')
    w('')
    w('### Other classes the game calls')
    w('')
    other = sorted(q for q, x in rows.items() if x['part'] == 'other' and x['direct_from_game'])
    w(', '.join('`%s` (%s)' % (q, rows[q]['category']) for q in other) or 'none')
    with open(os.path.join(report_dir, 'dependencies.md'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(L) + '\n')
    return rows, by_member, unknown, trap_rows


def main():
    args = sys.argv[1:]
    if len(args) != 2:
        print(__doc__, flush=True)
        return 2
    root, report_dir = (os.path.abspath(a) for a in args)
    r = census(root)
    rows, by_member, unknown, trap_rows = write_reports(r, report_dir)
    game_uses = [u for u in r['uses'] if part_of(u['file']) == 'game']
    cats = collections.Counter(x['category'] for x in rows.values())
    say('files read %d, not read %d; classes %d (bytecode %d); reader vs bytecode differences %d'
        % (len(r['files']), len(r['errors']), len(r['world'].classes), r['bytecode_classes'], len(r['problems'])))
    say('uses in the game code %d; Flash members %d in %d places; not in the table %d'
        % (len(game_uses), len(by_member), sum(g['places'] for g in by_member.values()), len(unknown)))
    say('check by name: %d of %d followed' % (sum(r['by_name_followed'].values()), sum(r['by_name'].values())))
    say('port map: port %d, replace %d, drop %d' % (cats['port'], cats['replace'], cats['drop']))
    for e in r['errors']:
        say('not read: %s: %s' % e)
    for p in r['problems'][:20]:
        say('reader vs bytecode: ' + p)
    ok = not r['errors'] and not r['problems']
    say('result: %s; reports in %s' % ('complete' if ok else 'NOT complete', report_dir))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
