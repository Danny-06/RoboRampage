"""box2d_types_compare.py - do the TypeScript descriptions (@types/box2d) fit the library and the game?

    python -I -u tools/box2d_types_compare.py <project_root> <upstream_Source_dir> <box2d.js> <index.d.ts>
                                              <report_dir> <scratch_dir>

PLAN.md section 4.6. <index.d.ts> is the one file of the npm package @types/box2d: hand-written
descriptions of the classes of box2dweb, which the TypeScript compiler will believe when the port is
written against the library. <scratch_dir> is a new folder below a folder named "scratch" inside the
project; the tool makes it and removes it again.

Comparisons:
  1. Descriptions against the library (box2d.js, read by box2dweb_compare.parse_js): every class,
     method, static method and static field that is described has to exist; base classes; number and
     names of parameters. A field that is described has to be set somewhere in the class.
  2. Descriptions against the ActionScript source of Box2DFlash 2.1a (the game's Box2D apart from two
     method bodies): types of fields, parameters and results; which parameters may be left out.
  3. What the descriptions leave out: public members of the game's Box2D that are not described.
  4. The game's own code against the descriptions: every use of a Box2D class in the decompiled game
     code (extracted/), found by following the types of variables, fields and results, is looked up in
     the descriptions and in the library. This says what would not compile, or would compile and not
     work, when the game code is ported. Game classes that are built on a Box2D class are checked
     for the methods they replace. As a check of the following itself, names that only Box2D classes
     have are counted in the game's code and set against the uses that were followed.
  5. b2DebugDraw, which the library replaces with a version of its own and which the comparison of
     method bodies (box2dweb_compare.py) therefore leaves out: its members by name and number of
     parameters, and what the game's own code uses of it.

The tool tests itself: it changes a copy of index.d.ts in known places (FAULTS) and checks that each
change is reported.

Writes <report_dir>/box2d-types.md and .json. Exit code 0 when everything could be read and every
planted fault was reported. Differences are findings for the port, not failures.
All inputs are untrusted text: they are read, never run.
"""
import collections
import hashlib
import json
import os
import re
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import box2d_compare as b2  # noqa: E402
import box2dweb_compare as web  # noqa: E402
import swfread  # noqa: E402

MAX_DTS = 2 * 1024 * 1024
NUMBERS = ('Number', 'int', 'uint')
MODIFIERS = {'public', 'private', 'protected', 'static', 'readonly', 'abstract', 'declare', 'export'}


def say(*a):
    print(*a, flush=True)


def texts(T):
    return [t.text for t in T]


# ---------------------------------------------------------------------------------------------------
# index.d.ts

class DtsError(Exception):
    pass


def ts_type(tokens):
    """A type of the descriptions as one short text: number, boolean, void, any, b2Vec2, b2Vec2[],
    function. Names of packages are taken away (Box2D.Common.Math.b2Vec2 -> b2Vec2)."""
    x = texts(tokens)
    if not x:
        return 'any'
    if x[0] == '(':
        return 'function'
    out = []
    i = 0
    while i < len(x):
        if i + 1 < len(x) and x[i + 1] == '.':
            i += 2
            continue
        out.append(x[i])
        i += 1
    return ''.join(out)


def parse_dts_params(T):
    """T: the tokens between the brackets of a parameter list."""
    params = []
    for part in b2.split_top(T, ','):
        if not part:
            continue
        x = texts(part)
        rest = x[0] == '...'
        k = 1 if rest else 0
        name = x[k]
        k += 1
        optional = False
        if k < len(x) and x[k] == '?':
            optional = True
            k += 1
        typ = 'any'
        if k < len(x) and x[k] == ':':
            typ = ts_type(part[k + 1:])
        params.append({'name': name, 'type': typ, 'optional': optional, 'rest': rest})
    return params


def parse_dts(path):
    size = os.path.getsize(path)
    if size > MAX_DTS:
        raise SystemExit('ERROR: %s: %d bytes is too large' % (path, size))
    with open(path, 'rb') as f:
        text = f.read().decode('utf-8', 'replace')
    T = b2.lex(text, 'index.d.ts')
    out = {'classes': collections.OrderedDict(), 'problems': [], 'bytes': size, 'lines': text.count('\n') + 1,
           'tokens': len(T)}
    i = 0
    n = len(T)
    while i < n:
        t = T[i]
        if not (t.text == 'declare' and i + 1 < n and T[i + 1].text in ('namespace', 'module')):
            if t.kind != 'op' or t.text != ';':
                out['problems'].append('line %d: not understood outside a namespace: %s' % (t.line, t.text))
            i += 1
            continue
        j = i + 2
        package = []
        while T[j].text != '{':
            package.append(T[j].text)
            j += 1
        package = ''.join(package)
        close = b2.match(T, j)
        k = j + 1
        while k < close:
            s = k
            while k < close and T[k].text not in ('{', ';'):
                k += 1
            head = T[s:k]
            if k >= close or T[k].text == ';':
                if head:
                    out['problems'].append('line %d: not understood: %s' % (head[0].line, ' '.join(texts(head))[:80]))
                k += 1
                continue
            end = b2.match(T, k)
            h = texts(head)
            kinds = [w for w in h if w in ('class', 'interface')]
            if len(kinds) != 1:
                out['problems'].append('line %d: not a class or interface: %s' % (head[0].line, ' '.join(h)[:80]))
                k = end + 1
                continue
            p = h.index(kinds[0])
            name = h[p + 1]
            extends = None
            implements = []
            q = p + 2
            while q < len(h):
                if h[q] == 'extends':
                    r = q + 1
                    parts = []
                    while r < len(h) and h[r] not in ('implements', '{'):
                        parts.append(head[r])
                        r += 1
                    extends = ts_type(parts)
                    q = r
                elif h[q] == 'implements':
                    r = q + 1
                    for part in b2.split_top(head[r:], ','):
                        implements.append(ts_type(part))
                    q = len(h)
                else:
                    q += 1
            c = {'name': name, 'qname': package + '.' + name, 'interface': kinds[0] == 'interface', 'extends': extends,
                 'implements': implements, 'line': head[0].line, 'members': []}
            if name in out['classes']:
                out['problems'].append('line %d: %s is described twice' % (head[0].line, name))
            out['classes'][name] = c
            m = k + 1
            while m < end:
                ms = m
                depth = 0
                while m < end and not (depth == 0 and T[m].text == ';'):
                    if T[m].text in b2.OPEN:
                        depth += 1
                    elif T[m].text in b2.CLOSE:
                        depth -= 1
                    m += 1
                decl = T[ms:m]
                m += 1
                if not decl:
                    continue
                x = texts(decl)
                a = 0
                mods = set()
                while a < len(x) and x[a] in MODIFIERS and not (a + 1 < len(x) and x[a + 1] in ('(', ':', '?')):
                    mods.add(x[a])
                    a += 1
                if a >= len(x):
                    out['problems'].append('line %d: member without a name' % decl[0].line)
                    continue
                mname = x[a]
                line = decl[a].line
                try:
                    if a + 1 < len(x) and x[a + 1] == '(':
                        pc = b2.match(decl, a + 1)
                        params = parse_dts_params(decl[a + 2:pc])
                        ret = ts_type(decl[pc + 2:]) if pc + 1 < len(x) and x[pc + 1] == ':' else 'any'
                        kind = 'ctor' if mname == 'constructor' else 'method'
                        c['members'].append({'kind': kind, 'name': mname, 'static': 'static' in mods, 'params': params,
                                             'type': None if kind == 'ctor' else ret, 'line': line,
                                             'visible': 'private' not in mods and 'protected' not in mods})
                    else:
                        b = a + 1
                        optional = False
                        if b < len(x) and x[b] == '?':
                            optional = True
                            b += 1
                        typ = ts_type(decl[b + 1:]) if b < len(x) and x[b] == ':' else 'any'
                        c['members'].append({'kind': 'field', 'name': mname, 'static': 'static' in mods, 'type': typ,
                                             'optional': optional, 'line': line,
                                             'visible': 'private' not in mods and 'protected' not in mods})
                except (b2.SourceError, IndexError) as e:
                    out['problems'].append('line %d: member %s could not be read (%s)' % (line, mname, e))
            k = end + 1
        i = close + 1
    return out


# ---------------------------------------------------------------------------------------------------
# Types: ActionScript against TypeScript

def type_fits(as_type, ts):
    """Does the described type ts say the same as the ActionScript type?"""
    if as_type in NUMBERS:
        return ts == 'number'
    if as_type == 'Boolean':
        return ts == 'boolean'
    if as_type == 'String':
        return ts == 'string'
    if as_type == 'void':
        return ts == 'void'
    if as_type in ('*', 'Object'):
        return ts in ('any', 'Object', 'object')
    if as_type == 'Function':
        return ts in ('function', 'Function', 'any')
    if as_type == 'Array':
        return ts.endswith('[]') or ts.startswith('Array') or ts == 'any'
    if as_type.startswith('Vector.<'):
        inner = as_type[len('Vector.<'):-1]
        if ts.endswith('[]'):
            return type_fits(inner, ts[:-2])
        return False
    return ts == as_type


def type_difference(as_type, ts, as_bases):
    """None if the described type fits; else how it differs: 'looser' (any where the game has a type),
    'narrower' (a type where the game has * or a base class of it), 'wrong'."""
    if type_fits(as_type, ts):
        return None
    if ts in ('any', 'any[]', 'Object', 'object'):
        return 'looser'
    if as_type in ('*', 'Object'):
        return 'narrower'
    k = ts
    seen = set()
    while k in as_bases and k not in seen:
        seen.add(k)
        k = as_bases[k]
        if k == as_type:
            return 'narrower'
    return 'wrong'


def as_visibility(m):
    for k in ('public', 'private', 'protected', 'b2internal'):
        if k in m['mods']:
            return k
    return 'internal'


# ---------------------------------------------------------------------------------------------------
# Lookups along base classes

def chain(name, bases):
    out = []
    seen = set()
    while name and name not in seen:
        seen.add(name)
        out.append(name)
        name = bases.get(name)
    return out


def dts_member(dts, cname, mname, static, kinds):
    """The members called mname (of one of the kinds) that a class of the descriptions has, own or inherited."""
    bases = {c['name']: c['extends'] for c in dts['classes'].values()}
    for k in chain(cname, bases):
        c = dts['classes'].get(k)
        if c is None:
            return []
        found = [m for m in c['members'] if m['name'] == mname and m['kind'] in kinds and m['static'] == static]
        if found:
            return found
        if static:
            continue
    return []


def lib_has(lib, cname, mname, static, kind):
    """Does the library's class have it? kind: 'method' or 'field'."""
    bases = {c['name']: c['base'] for c in lib['classes'].values()}
    for k in chain(cname, bases):
        c = lib['classes'].get(k)
        if c is None:
            return False
        if kind == 'method':
            if mname in (c['statics'] if static else c['methods']):
                return True
        else:
            if static:
                if mname in c['static_fields']:
                    return True
            elif mname in c['props'] or mname in c['fields_set']:
                return True
    return False


def fields_set(c):
    """Names of the fields a class of the library gives a value somewhere: this.x = ..."""
    names = set()
    bodies = [m['body'] for m in c['methods'].values()]
    if c['init']:
        bodies.append(c['init']['body'])
    for d in c['props'].values():
        bodies += [x['body'] for x in d.values()]
    for T in bodies:
        for k in range(len(T) - 3):
            if T[k].text in ('this', '__this') and T[k + 1].text == '.' and T[k + 3].text == '=' and T[k + 2].kind == 'id':
                names.add(T[k + 2].text)
    return names


# ---------------------------------------------------------------------------------------------------
# Comparison 1 to 3: the descriptions against the library and the ActionScript source

def compare_descriptions(dts, lib, ref, game_names):
    """-> result. ref: {qualified name: ActionScript class}; game_names: simple names of the game's classes."""
    as_by_name = {c['name']: c for c in ref.values()}
    as_bases = {c['name']: c['extends'] for c in ref.values() if not c['interface']}
    assigned = set()
    for c in lib['classes'].values():
        c['fields_set'] = fields_set(c)
        bodies = [m['body'] for m in c['methods'].values()] + [m['body'] for m in c['statics'].values()]
        if c['init']:
            bodies.append(c['init']['body'])
        for T in bodies:
            for k in range(len(T) - 2):
                if T[k].text == '.' and T[k + 1].kind == 'id' and T[k + 2].text == '=':
                    assigned.add(T[k + 1].text)
    lib['assigned_names'] = assigned
    r = {'not_in_library': [], 'in_library_differently': [], 'types': [], 'optional': [], 'not_public': [],
         'not_described_classes': [], 'not_described_members': [], 'described_only': [],
         'counts': collections.Counter(), 'classes': []}
    for name, c in dts['classes'].items():
        in_game = name in game_names
        src = as_by_name.get(name)
        row = {'class': name, 'in_game': in_game, 'in_library': name in lib['classes'] or name in lib['interfaces'],
               'in_source': src is not None, 'members': len(c['members'])}
        r['classes'].append(row)
        r['counts']['classes described'] += 1
        where = {'class': name, 'line': c['line'], 'in_game': in_game}
        if not row['in_library']:
            r['not_in_library'].append(dict(where, what='the class', detail='described, but the library has no such class'))
            continue
        if c['interface']:
            continue
        L = lib['classes'].get(name)
        if L is None:
            r['in_library_differently'].append(dict(where, what='the class', detail='a class in the descriptions, an interface in the library'))
            continue
        if L['qname'] != c['qname']:
            r['in_library_differently'].append(dict(where, what='the class', detail='package %s, the library has %s' % (c['qname'], L['qname'])))
        if (c['extends'] or None) != L['base']:
            r['in_library_differently'].append(dict(where, what='base class', detail='%s in the descriptions, %s in the library' % (c['extends'], L['base'])))
        for m in c['members']:
            r['counts']['members described'] += 1
            mw = dict(where, line=m['line'])
            label = '%s%s %s' % ('static ' if m['static'] else '', m['kind'], m['name'])
            # 1. the library
            if m['kind'] == 'ctor':
                j = L['methods'].get(name)
                jp = j['params'] if j else []
                names = [p['name'] for p in m['params']]
                if len(names) != len(jp):
                    r['in_library_differently'].append(dict(mw, what='constructor', detail='parameters (%s) in the descriptions, (%s) in the library' % (', '.join(names), ', '.join(jp))))
                elif names != jp:
                    r['counts']['parameter names that differ'] += 1
            elif m['kind'] == 'method':
                j = (L['statics'] if m['static'] else L['methods']).get(m['name'])
                if j is None and not m['static']:
                    for k in chain(L['base'], {x['name']: x['base'] for x in lib['classes'].values()}):
                        if k in lib['classes'] and m['name'] in lib['classes'][k]['methods']:
                            j = lib['classes'][k]['methods'][m['name']]
                            break
                if j is None:
                    other = m['name'] in (L['methods'] if m['static'] else L['statics'])
                    r['not_in_library'].append(dict(mw, what=label, detail='described, but the library has no such method%s'
                                                    % (' (it has it as a %s method)' % ('plain' if m['static'] else 'static') if other else '')))
                else:
                    names = [p['name'] for p in m['params']]
                    if len(names) != len(j['params']):
                        r['in_library_differently'].append(dict(mw, what=label, detail='parameters (%s) in the descriptions, (%s) in the library' % (', '.join(names), ', '.join(j['params']))))
                    elif names != j['params']:
                        r['counts']['parameter names that differ'] += 1
            else:
                if not lib_has(lib, name, m['name'], m['static'], 'field') and (m['static'] or m['name'] not in assigned):
                    isfn = lib_has(lib, name, m['name'], m['static'], 'method')
                    r['not_in_library'].append(dict(mw, what=label, detail='described as a field, but nothing in the library gives a field of that name a value%s'
                                                    % (' (the library has a method of that name)' if isfn else '')))
            # 2. the ActionScript source
            if src is None:
                continue
            if m['kind'] == 'ctor':
                a = next((x for x in src['members'] if x['kind'] == 'method' and x['name'] == name), None)
                a_static = False
            elif m['kind'] == 'method':
                a = None
                for k in chain(name, as_bases):
                    if k not in as_by_name:
                        break
                    a = next((x for x in as_by_name[k]['members'] if x['kind'] == 'method' and x['name'] == m['name']
                              and ('static' in x['mods']) == m['static']), None)
                    if a is not None or m['static']:
                        break
            else:
                a = None
                for k in chain(name, as_bases):
                    if k not in as_by_name:
                        break
                    a = next((x for x in as_by_name[k]['members'] if x['kind'] in ('var', 'const', 'getter', 'setter')
                              and x['name'] == m['name'] and ('static' in x['mods']) == m['static']), None)
                    if a is not None or m['static']:
                        break
            if a is None:
                if m['kind'] == 'ctor' and not m['params']:
                    continue
                r['described_only'].append(dict(mw, what=label, detail='not in the ActionScript source'))
                continue
            r['counts']['members compared with the ActionScript source'] += 1
            vis = as_visibility(a)
            if vis != 'public':
                r['not_public'].append(dict(mw, what=label, detail='%s in the ActionScript source' % vis))
            if m['kind'] == 'field':
                at = a['type'] if a['kind'] in ('var', 'const') else (a['ret'] if a['kind'] == 'getter' else a['params'][0]['type'])
                how = type_difference(at, m['type'], as_bases)
                if how:
                    r['types'].append(dict(mw, what=label, how=how, detail='%s in the game, %s in the descriptions' % (at, m['type'])))
            else:
                ap = [p for p in a['params'] if not p['rest']]
                if len(ap) != len(m['params']):
                    r['types'].append(dict(mw, what=label, how='wrong', detail='%d parameters in the game, %d in the descriptions' % (len(ap), len(m['params']))))
                else:
                    for p, q in zip(ap, m['params']):
                        how = type_difference(p['type'], q['type'], as_bases)
                        if how:
                            r['types'].append(dict(mw, what=label, how=how, detail='parameter %s: %s in the game, %s in the descriptions' % (p['name'], p['type'], q['type'])))
                        if (p['default'] is not None) != q['optional']:
                            r['optional'].append(dict(mw, what=label, detail='parameter %s: %s in the game, %s in the descriptions'
                                                      % (p['name'], 'may be left out' if p['default'] is not None else 'required',
                                                         'may be left out' if q['optional'] else 'required')))
                how = type_difference(a['ret'], m['type'], as_bases) if m['kind'] == 'method' else None
                if how:
                    r['types'].append(dict(mw, what=label, how=how, detail='result: %s in the game, %s in the descriptions' % (a['ret'], m['type'])))
    only = {(x['class'], x['what']) for x in r['described_only']}
    for x in r['not_in_library']:
        x['in_source'] = (x['class'], x['what']) not in only and x['class'] in as_by_name and x['what'] != 'the class'
    # 3. what the descriptions leave out
    for qname, src in sorted(ref.items()):
        name = src['name']
        if name not in game_names:
            continue
        if name not in dts['classes']:
            r['not_described_classes'].append({'class': name, 'interface': src['interface']})
            continue
        c = dts['classes'][name]
        for a in src['members']:
            if as_visibility(a) != 'public' or src['interface']:
                continue
            static = 'static' in a['mods']
            if a['kind'] == 'method' and a['name'] == name:
                continue
            kinds = ('method',) if a['kind'] == 'method' else ('field',)
            r['counts']['public members of the game\'s classes'] += 1
            what = '%s%s %s' % ('static ' if static else '', 'method' if a['kind'] == 'method' else 'field', a['name'])
            if not dts_member(dts, name, a['name'], static, kinds) and not any(
                    x['class'] == name and x['what'] == what for x in r['not_described_members']):
                r['not_described_members'].append({'class': name, 'what': what, 'line': a['line']})
    return r


# ---------------------------------------------------------------------------------------------------
# Comparison 4: the game's own code

def class_tables(classes):
    """{simple name: {'extends', 'fields': {name: type}, 'methods': {name: result type}, 'static': set of names}}"""
    tables = {}
    doubles = []
    for c in classes.values():
        t = {'extends': c['extends'], 'fields': {}, 'methods': {}, 'static': set(), 'package': c['package'],
             'params': {}}
        for m in c['members']:
            if 'static' in m['mods']:
                t['static'].add(m['name'])
            if m['kind'] in ('var', 'const'):
                t['fields'][m['name']] = m['type']
            elif m['kind'] == 'getter':
                t['fields'][m['name']] = m['ret']
            elif m['kind'] == 'method':
                t['methods'][m['name']] = m['ret']
                t['params'][m['name']] = m['params']
        if c['name'] in tables:
            doubles.append(c['name'])
            continue
        tables[c['name']] = t
    return tables, doubles


def lookup(tables, cname, mname):
    """-> ('field' | 'method', type) of a member of class cname, own or inherited; (None, None) if unknown."""
    kind, typ, _owner = lookup_owner(tables, cname, mname)
    return kind, typ


def lookup_owner(tables, cname, mname):
    """Like lookup, with the class that declares the member as third value."""
    seen = set()
    while cname in tables and cname not in seen:
        seen.add(cname)
        t = tables[cname]
        if mname in t['methods']:
            return 'method', t['methods'][mname], cname
        if mname in t['fields']:
            return 'field', t['fields'][mname], cname
        cname = t['extends']
    return None, None, None


def box2d_base(tables, cname, box2d_names):
    """The first Box2D class among the base classes of a game class, or None."""
    seen = set()
    cname = tables[cname]['extends'] if cname in tables else None
    while cname and cname not in seen:
        seen.add(cname)
        if cname in box2d_names:
            return cname
        cname = tables[cname]['extends'] if cname in tables else None
    return None


def element_type(typ):
    if typ and typ.startswith('Vector.<'):
        return typ[len('Vector.<'):-1]
    return None


def game_uses(root, decompiled_dir, box2d_names):
    """Every use of a member of a Box2D class in the game's own code, as far as the types can be followed.
    -> (uses, statistics). A use: {'class', 'member', 'kind': 'call' | 'field' | 'new', 'static', 'args', 'file', 'line'}"""
    classes, _spaces, errors, _texts = b2.read_tree(decompiled_dir, '')
    tables, doubles = class_tables(classes)
    uses = []
    stats = collections.Counter()
    stats['files that could not be read'] = len(errors)
    stats['class names that occur twice'] = len(doubles)
    is_box2d = lambda c: c['package'] == 'Box2D' or c['package'].startswith('Box2D.')
    # names that only Box2D classes have, among all classes in the game's code: for the count by name
    theirs = set()
    ours = set()
    for c in classes.values():
        (theirs if is_box2d(c) else ours).update(m['name'] for m in c['members'])
    by_name = {'names': theirs, 'total': collections.Counter(), 'box2d': collections.Counter(),
               'other': collections.Counter()}
    # files that could not be read: do they name a Box2D class?
    word = re.compile(r'[A-Za-z_$][A-Za-z0-9_$]*')
    unread = []
    for e in errors:
        where = e.split(': ', 1)[0]
        path = os.path.join(decompiled_dir, *where.split('/'))
        names = set()
        if os.path.isfile(path) and os.path.getsize(path) <= b2.MAX_SOURCE:
            with open(path, 'rb') as f:
                names = set(word.findall(f.read().decode('utf-8', 'replace'))) & box2d_names
        else:
            names = {'(the file could not be opened)'}
        unread.append({'file': where, 'reason': e.split(': ', 1)[-1][:120], 'box2d_names': sorted(names)})
    # game classes that are built on a Box2D class
    subclasses = []
    for qname, c in sorted(classes.items()):
        if is_box2d(c):
            continue
        base = box2d_base(tables, c['name'], box2d_names)
        if base is None:
            continue
        row = {'class': c['name'], 'base': base, 'file': c['file'], 'overrides': [], 'adds': []}
        for m in c['members']:
            if m['kind'] not in ('method', 'getter', 'setter', 'var', 'const') or m['name'] == c['name']:
                continue
            kind, _typ, owner = lookup_owner(tables, base, m['name'])
            if kind is not None and owner in box2d_names:
                row['overrides'].append({'name': m['name'], 'kind': m['kind'], 'override': 'override' in m['mods'],
                                         'params': len(m.get('params') or [])})
            elif m['name'] not in row['adds']:
                row['adds'].append(m['name'])
        subclasses.append(row)
    for qname, c in sorted(classes.items()):
        if is_box2d(c):
            continue
        stats['game classes read'] += 1
        own = c['name']
        for m in c['members']:
            bodies = []
            if m['kind'] in ('method', 'getter', 'setter') and m.get('body') is not None:
                bodies.append((m['body'], {p['name']: p['type'] for p in m['params']}))
            elif m['kind'] in ('var', 'const') and m.get('init'):
                bodies.append((m['init'], {}))
            for T, types in bodies:
                T = list(T)
                # local variables
                for i, t in enumerate(T):
                    if t.kind == 'id' and i + 2 < len(T) and T[i + 1].text == ':' and i and T[i - 1].text in ('var', ',', '('):
                        try:
                            typ, _j = b2.parse_type(list(T), i + 2)
                        except b2.SourceError:
                            continue
                        types.setdefault(t.text, typ)
                walk_uses(T, types, own, tables, box2d_names, uses, stats, c['file'], by_name)
    named = set()
    for where, text in _texts.items():
        if not (where == 'Box2D' or where.startswith('Box2D/')):
            named |= set(word.findall(text)) & box2d_names
    extra = {'unread': unread, 'subclasses': subclasses, 'doubles': sorted(doubles), 'named': sorted(named),
             'by_name': {k: {'total': by_name['total'][k], 'box2d': by_name['box2d'][k], 'other': by_name['other'][k],
                             'only_box2d': k not in ours}
                         for k in sorted(by_name['total'])}}
    return uses, stats, errors, extra


def walk_uses(T, types, own, tables, box2d_names, uses, stats, where, by_name):
    n = len(T)
    i = 0

    def count_args(open_index):
        close = b2.match(T, open_index)
        inner = T[open_index + 1:close]
        return (len(b2.split_top(inner, ',')) if inner else 0), close

    followed = {}                                            # index of a name after a dot -> 'box2d' | 'other'

    while i < n:
        t = T[i]
        prev = T[i - 1].text if i else ''
        nxt = T[i + 1].text if i + 1 < n else ''
        cur = None
        static = False
        j = i
        if t.kind == 'id' and t.text == 'new' and i + 1 < n and T[i + 1].kind == 'id':
            # new b2Body(...)  or  new Box2D.Dynamics.b2Body(...)
            k = i + 1
            while k + 2 < n and T[k + 1].text == '.' and T[k + 2].kind == 'id':
                k += 2
            cname = T[k].text
            if cname in box2d_names:
                args = 0
                if k + 1 < n and T[k + 1].text == '(':
                    args, _c = count_args(k + 1)
                uses.append({'class': cname, 'member': 'constructor', 'kind': 'new', 'static': False, 'args': args,
                             'file': where, 'line': t.line})
            i = k + 1
            continue
        if t.kind != 'id' or prev == '.':
            # a cast in brackets: ( x as T ) . member
            if t.kind == 'op' and t.text == '(':
                try:
                    close = b2.match(T, i)
                except b2.SourceError:
                    i += 1
                    continue
                inner = T[i + 1:close]
                is_call = i and (prev in (')', ']') or (T[i - 1].kind == 'id' and prev not in b2.KEYWORDS))
                if not is_call and len(inner) >= 3 and inner[-2].text == 'as' and close + 1 < n and T[close + 1].text == '.':
                    cur = inner[-1].text
                    j = close
                else:
                    i += 1
                    continue
            else:
                i += 1
                continue
        elif t.text == 'this':
            cur = own
        elif t.text == 'super':
            base = tables[own]['extends'] if own in tables else None
            if nxt == '(' and base in box2d_names:
                try:
                    args, _c = count_args(i + 1)
                except b2.SourceError:
                    args = None
                uses.append({'class': base, 'member': 'constructor', 'kind': 'new', 'static': False, 'args': args,
                             'file': where, 'line': t.line})
            if nxt != '.' or not base:
                i += 1
                continue
            cur = base
        elif t.text in types:
            cur = types[t.text]
        elif t.text in tables and nxt == '.':
            cur = t.text
            static = True
        elif t.text in tables and nxt == '(':
            cur = t.text                                     # a cast: b2PolygonShape(x).m
            try:
                j = b2.match(T, i + 1)
            except b2.SourceError:
                i += 1
                continue
        else:
            kind, typ, owner = lookup_owner(tables, own, t.text)   # a member of the own class, written without this
            if (prev in ('{', ',') and nxt == ':') or t.text in tables:
                kind = None                                  # a name inside { name: value }, or the name of a class
            if kind is not None and owner in box2d_names:
                args = None                                  # inherited from a Box2D class
                if kind == 'method' and nxt == '(':
                    try:
                        args, _c = count_args(i + 1)
                    except b2.SourceError:
                        args = None
                uses.append({'class': owner, 'member': t.text, 'kind': 'call' if kind == 'method' and nxt == '(' else 'field',
                             'static': t.text in tables[owner]['static'], 'args': args, 'file': where, 'line': t.line})
            if kind == 'field':
                cur = typ
            elif kind == 'method' and nxt == '(':
                try:
                    j = b2.match(T, i + 1)
                except b2.SourceError:
                    i += 1
                    continue
                cur = typ
            else:
                i += 1
                continue
        # follow the chain  . name  /  . name ( ... )  /  [ ... ]
        k = j + 1
        while k < n and cur:
            if T[k].text == '[':
                try:
                    k = b2.match(T, k) + 1
                except b2.SourceError:
                    break
                cur = element_type(cur)
                static = False
                continue
            if T[k].text != '.' or k + 1 >= n or T[k + 1].kind != 'id':
                break
            name = T[k + 1].text
            is_call = k + 2 < n and T[k + 2].text == '('
            base = cur.split('.<')[0]
            kind, typ, owner = lookup_owner(tables, base, name)
            if base not in box2d_names and owner in box2d_names:
                base = owner                                 # a game class built on a Box2D class
            if base in box2d_names:
                followed[k + 1] = 'box2d'
                args = None
                if is_call:
                    try:
                        args, _c = count_args(k + 2)
                    except b2.SourceError:
                        args = None
                if kind is None:
                    stats['members of Box2D classes that the source does not have'] += 1
                uses.append({'class': base, 'member': name, 'kind': 'call' if is_call else 'field', 'static': static,
                             'args': args, 'file': where, 'line': T[k + 1].line})
            elif kind is not None:
                followed.setdefault(k + 1, 'other')
            elif base not in tables:
                stats['chains that end at a type that is not known (%s)' % ('Flash or other' if not base.startswith('b2') else 'Box2D')] += 1
            if is_call:
                try:
                    k = b2.match(T, k + 2) + 1
                except b2.SourceError:
                    break
            else:
                k += 2
            cur = typ if kind is not None else None
            static = False
        i += 1                                               # one step only: values handed to a call hold chains too
    for k in range(1, n):
        if T[k].kind == 'id' and T[k - 1].text == '.' and T[k].text in by_name['names']:
            by_name['total'][T[k].text] += 1
            if k in followed:
                by_name[followed[k]][T[k].text] += 1


def check_uses(uses, dts, lib, ref):
    """Look every use up in the descriptions and in the library. -> rows, one per (class, member, kind)"""
    as_by_name = {c['name']: c for c in ref.values()}
    as_bases = {c['name']: c['extends'] for c in ref.values() if not c['interface']}
    grouped = collections.OrderedDict()
    for u in uses:
        key = (u['class'], u['member'], u['kind'], u['static'])
        g = grouped.setdefault(key, {'class': u['class'], 'member': u['member'], 'kind': u['kind'], 'static': u['static'],
                                     'count': 0, 'args': set(), 'example': '%s:%d' % (u['file'], u['line'])})
        g['count'] += 1
        if u['args'] is not None:
            g['args'].add(u['args'])
    rows = []
    for (cname, member, kind, static), g in grouped.items():
        row = dict(g)
        row['args'] = sorted(g['args'])
        row['problems'] = []
        # the ActionScript source: is the member there, and is it public
        a = None
        for k in chain(cname, as_bases):
            if k not in as_by_name:
                break
            want = cname if kind == 'new' else member
            a = next((x for x in as_by_name[k]['members'] if x['name'] == want
                      and (kind == 'new' or ('static' in x['mods']) == static or not static)), None)
            if a is not None or kind == 'new':
                break
        row['visibility'] = as_visibility(a) if a is not None else None
        if a is not None and 'static' in a['mods']:
            static = True
        # the descriptions
        c = dts['classes'].get(cname)
        if c is None:
            row['problems'].append('the class is not described')
        elif kind == 'new':
            ctors = [m for m in c['members'] if m['kind'] == 'ctor']
            for n_args in row['args']:
                fits = not ctors and n_args == 0
                for m in ctors:
                    need = sum(1 for p in m['params'] if not p['optional'])
                    if need <= n_args <= len(m['params']):
                        fits = True
                if not fits:
                    row['problems'].append('called with %d values; the descriptions allow %s' % (
                        n_args, ' or '.join('%d to %d' % (sum(1 for p in m['params'] if not p['optional']), len(m['params']))
                                            for m in ctors) or '0'))
        else:
            found = dts_member(dts, cname, member, static, ('method',) if kind == 'call' else ('field', 'method'))
            if not found:
                other = dts_member(dts, cname, member, not static, ('method', 'field'))
                row['problems'].append('not described%s' % (' (described as %s)' % ('static' if not static else 'not static') if other else ''))
            elif kind == 'call':
                for n_args in row['args']:
                    fits = False
                    for m in found:
                        need = sum(1 for p in m['params'] if not p['optional'])
                        if need <= n_args <= len(m['params']) or any(p['rest'] for p in m['params']):
                            fits = True
                    if not fits:
                        row['problems'].append('called with %d values; the descriptions allow %s' % (
                            n_args, ' or '.join('%d to %d' % (sum(1 for p in m['params'] if not p['optional']), len(m['params']))
                                                for m in found)))
        # the library
        row['library'] = []
        L = lib['classes'].get(cname)
        if L is None:
            if cname not in lib['interfaces']:
                row['library'].append('the library has no such class')
        elif kind == 'new':
            pass
        elif kind == 'call':
            if not lib_has(lib, cname, member, static, 'method'):
                row['library'].append('the library has no such method')
        else:
            if not (lib_has(lib, cname, member, static, 'field') or lib_has(lib, cname, member, static, 'method')
                    or (not static and member in lib.get('assigned_names', ()))):
                row['library'].append('nothing in the library gives a field of that name a value')
        row['replaced'] = cname in lib.get('redefined', {})
        rows.append(row)
    return rows


def check_subclasses(subclasses, dts, lib):
    """The game's classes that are built on a Box2D class: is the base described as a class, and is every
    member they replace described with the same number of parameters?"""
    out = []
    for s in subclasses:
        row = dict(s, problems=[])
        c = dts['classes'].get(s['base'])
        if c is None:
            row['problems'].append('the base class is not described')
        elif c['interface']:
            row['problems'].append('the base class is described as an interface')
        if s['base'] not in lib['classes']:
            row['problems'].append('the library has no class %s' % s['base'])
        for o in s['overrides']:
            if c is None:
                break
            kinds = ('method',) if o['kind'] == 'method' else ('field',)
            found = dts_member(dts, s['base'], o['name'], False, kinds)
            if not found:
                row['problems'].append('%s is replaced, but not described in the base class' % o['name'])
            elif o['kind'] == 'method':
                if not any(len(m['params']) == o['params'] for m in found):
                    row['problems'].append('%s has %d parameters in the game, %s in the descriptions'
                                           % (o['name'], o['params'], ' or '.join(str(len(m['params'])) for m in found)))
                if not lib_has(lib, s['base'], o['name'], False, 'method'):
                    row['problems'].append('%s is replaced, but the library has no such method' % o['name'])
        for name in s['adds']:
            if c is not None and dts_member(dts, s['base'], name, False, ('method', 'field')):
                row['problems'].append('%s is new in the game class, but the descriptions have a member of that name' % name)
        out.append(row)
    return out


def mark_used(result, ref):
    """Give every finding about the descriptions the number of uses of that member in the game's own code."""
    bases = {c['name']: c['extends'] for c in ref.values() if not c['interface']}
    for key in ('not_in_library', 'in_library_differently', 'types', 'optional', 'not_public', 'described_only'):
        for x in result['descriptions'][key]:
            what = x['what']
            member = None if what in ('the class', 'base class') else what.split(' ')[-1]
            n = 0
            for u in result['uses']:
                if not (u['class'] == x['class'] or x['class'] in chain(u['class'], bases) or u['class'] in chain(x['class'], bases)):
                    continue
                if what == 'the class' or member == u['member']:
                    n += u['count']
            x['used'] = n


def by_name_check(by_name, dts, lib, ref, named=()):
    """The uses that could not be followed, by name alone: is a member of that name described anywhere,
    and does the library have one anywhere?"""
    described = {m['name'] for c in dts['classes'].values() for m in c['members']}
    in_lib = set(lib.get('assigned_names', ()))
    for c in lib['classes'].values():
        in_lib.update(c['methods'])
        in_lib.update(c['statics'])
        in_lib.update(c['static_fields'])
        in_lib.update(c['props'])
        in_lib.update(c.get('fields_set', ()))
    owners = collections.defaultdict(list)
    for c in ref.values():
        for m in c['members']:
            if c['name'] not in owners[m['name']]:
                owners[m['name']].append(c['name'])
    rows = []
    for name, v in sorted(by_name.items()):
        rows.append({'name': name, 'total': v['total'], 'box2d': v['box2d'], 'other': v['other'],
                     'not_followed': v['total'] - v['box2d'] - v['other'], 'only_box2d': v['only_box2d'],
                     'classes': sorted(owners.get(name, [])),
                     'classes_named_by_the_game': sorted(set(owners.get(name, [])) & set(named)),
                     'described': name in described, 'in_library': name in in_lib})
    return rows


def debug_draw(lib, ref, dts, use_rows, name='b2DebugDraw'):
    """The class the library replaces with its own: members of the game's source against the replacement."""
    src = next((c for c in ref.values() if c['name'] == name), None)
    L = lib['classes'].get(name)
    if src is None or L is None:
        return None
    game = collections.OrderedDict()
    for m in src['members']:
        if as_visibility(m) != 'public' or m['name'] == name:
            continue
        if m['kind'] == 'method':
            game[m['name']] = {'kind': 'method', 'params': len(m['params'])}
        elif m['kind'] in ('var', 'const'):
            game[m['name']] = {'kind': 'static field' if 'static' in m['mods'] else 'field', 'params': None}
    theirs = collections.OrderedDict()
    for k, m in L['methods'].items():
        if k != name:
            theirs[k] = {'kind': 'method', 'params': len(m['params'])}
    for k in L['static_fields']:
        theirs[k] = {'kind': 'static field', 'params': None}
    c = dts['classes'].get(name)
    described = {m['name']: m for m in c['members']} if c else {}
    rows = []
    for k in list(game) + [x for x in theirs if x not in game]:
        g, t = game.get(k), theirs.get(k)
        d = described.get(k)
        row = {'member': k, 'game': g, 'library': t, 'described': d is not None, 'note': ''}
        if g and not t:
            row['note'] = 'only in the game'
        elif t and not g:
            row['note'] = 'only in the library'
        elif g['kind'] != t['kind'] or g['params'] != t['params']:
            row['note'] = 'differs: %s with %s parameters in the game, %s with %s in the library' % (
                g['kind'], g['params'], t['kind'], t['params'])
        row['used'] = sum(u['count'] for u in use_rows if u['class'] == name and u['member'] == k)
        rows.append(row)
    used = []
    for u in use_rows:
        if u['class'] != name:
            continue
        t = theirs.get(u['member'])
        fits = None
        if u['kind'] == 'call':
            fits = bool(t) and t['kind'] == 'method' and all(a <= t['params'] for a in u['args'])
        elif u['kind'] == 'field':
            fits = bool(t)
        used.append({'member': u['member'], 'kind': u['kind'], 'count': u['count'], 'args': u['args'],
                     'in_library': fits, 'example': u['example']})
    types = [m for m in (c['members'] if c else []) if m['kind'] == 'method'
             and any(p['type'] in ('Sprite', 'CanvasRenderingContext2D') for p in m['params'])
             or (m['kind'] == 'method' and m['type'] in ('Sprite', 'CanvasRenderingContext2D'))]
    return {'members': rows, 'used': used, 'definitions': sorted(set(lib['redefined'].get(name, []))),
            'sprite_types': [{'member': m['name'], 'params': [p['type'] for p in m['params']], 'result': m['type']} for m in types]}


# ---------------------------------------------------------------------------------------------------
# Planted faults: (text in index.d.ts, replacement, what, list it has to show up in, class, member)

FAULTS = [
    ('public GetInertia(): number;', 'public GetInertiaX(): number;',
     'a method renamed', 'not_in_library', 'b2Body', 'GetInertiaX'),
    ('public GetMass(): number;', 'public GetMass(): boolean;',
     'the type of a result changed', 'types', 'b2Body', 'GetMass'),
    ('public SetAwake(flag: boolean): void;', 'public SetAwake(flag: boolean, later: number): void;',
     'a parameter added', 'in_library_differently', 'b2Body', 'SetAwake'),
    ('public SetLinearDamping(linearDamping: number): void;', 'public SetLinearDamping(linearDamping: string): void;',
     'the type of a parameter changed', 'types', 'b2Body', 'SetLinearDamping'),
    ('public static b2_linearSlop: number;', 'public static b2_linearSlopX: number;',
     'a static field renamed', 'not_in_library', 'b2Settings', 'b2_linearSlopX'),
    ('export class b2CircleShape extends b2Shape {', 'export class b2CircleShape extends b2PolygonShape {',
     'another base class', 'in_library_differently', 'b2CircleShape', 'base class'),
    ('public CreateFixture(def: b2FixtureDef): b2Fixture;', '',
     'a method that the game uses removed', 'uses', 'b2Body', 'CreateFixture'),
    ('public static MulFV(s: number, a: b2Vec2): b2Vec2;', 'public MulFV(s: number, a: b2Vec2): b2Vec2;',
     'a static method described as not static', 'not_in_library', 'b2Math', 'MulFV'),
]


def plant_faults(args, dts_path, folder, baseline):
    with open(dts_path, 'rb') as f:
        data = f.read()
    for old, new, _label, _list, _c, _m in FAULTS:
        if data.count(old.encode('utf-8')) != 1:
            raise SystemExit('ERROR: cannot plant a fault: %r occurs %d times in index.d.ts'
                             % (old, data.count(old.encode('utf-8'))))
        data = data.replace(old.encode('utf-8'), new.encode('utf-8'))
    os.makedirs(folder)
    target = os.path.join(folder, 'index.d.ts')
    with open(target, 'wb') as f:
        f.write(data)
    result = run(*args, dts_path=target)

    def keys(res, name):
        if name == 'uses':
            return {(x['class'], x['member'], tuple(x['problems'])) for x in res['uses'] if x['problems']}
        return {(x['class'], x['what'], x['detail']) for x in res['descriptions'][name]}

    rows = []
    for old, new, label, name, cname, member in FAULTS:
        fresh = keys(result, name) - keys(baseline, name)
        hits = sorted(x for x in fresh if x[0] == cname and member in ' '.join(str(y) for y in x[1:]))
        rows.append({'fault': label, 'change': '%s  ->  %s' % (old, new or 'nothing'), 'reported': bool(hits),
                     'as': '; '.join('; '.join(y) if isinstance(y, tuple) else str(y) for y in hits[0][1:]) if hits else ''})
    return rows


# ---------------------------------------------------------------------------------------------------

def run(root, source_dir, js_path, dts_path=None):
    dts = parse_dts(dts_path)
    lib = web.parse_js(js_path)
    ref, _spaces, errors, _texts = b2.read_tree(source_dir, b2.PACKAGE)
    swf = swfread.load_swf(os.path.join(root, *b2.MAIN_SWF))
    game = {}
    for _n, start, end in swfread.abc_blocks(swf):
        abc = swfread.Abc(swf.data, start, end)
        game.update(b2.game_classes(abc))
    game_names = {q.rsplit('.', 1)[1] for q in game}
    result = {'read_problems': dts['problems'] + lib['problems'] + ['ActionScript: ' + e for e in errors],
              'dts': {k: dts[k] for k in ('bytes', 'lines', 'tokens')},
              'descriptions': compare_descriptions(dts, lib, ref, game_names)}
    box2d_names = {c['name'] for c in ref.values()}
    decompiled = os.path.join(root, *b2.DECOMPILED)
    uses, stats, use_errors, extra = game_uses(root, decompiled, box2d_names)
    result['use_statistics'] = dict(stats)
    result['use_errors'] = use_errors
    result['uses_found'] = len(uses)
    result['uses'] = check_uses(uses, dts, lib, ref)
    result['replaced_classes'] = sorted(lib['redefined'])
    result['unread_game_files'] = extra['unread']
    result['double_class_names'] = extra['doubles']
    result['subclasses'] = check_subclasses(extra['subclasses'], dts, lib)
    result['by_name'] = by_name_check(extra['by_name'], dts, lib, ref, extra['named'])
    result['box2d_classes_named_by_the_game'] = extra['named']
    mark_used(result, ref)
    result['debug_draw'] = debug_draw(lib, ref, dts, result['uses'])
    return result


def md(text):
    return str(text).replace('|', '\\|').replace('\n', ' ')


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()


def write_report(report_dir, dts_path, result, fault_rows):
    os.makedirs(report_dir, exist_ok=True)
    d = result['descriptions']
    c = d['counts']
    uses = result['uses']
    bad_uses = [u for u in uses if u['problems']]
    lib_uses = [u for u in uses if u['library']]
    missed = [r for r in fault_rows if not r['reported']]
    complete = not result['read_problems'] and not missed
    game_only = lambda rows: [x for x in rows if x.get('in_game', True)]
    L = []
    w = L.append
    w('# The TypeScript descriptions (@types/box2d) against the library and the game')
    w('')
    w('Generated by `tools/box2d_types_compare.py`. Do not edit; run the tool again.')
    w('')
    dd = result['debug_draw'] or {'members': [], 'used': [], 'definitions': [], 'sprite_types': []}
    replaced = set(result['replaced_classes'])
    wrong_types = [x for x in d['types'] if x.get('how') == 'wrong' and x['class'] not in replaced]
    sub_bad = [x for x in result['subclasses'] if x['problems']]
    w('**Result: the game\'s own code uses %d different members of Box2D classes in %d places that could be followed. '
      '%d of them are not described or are described differently, and %d are not in the library as the game uses '
      'them. The descriptions as a whole are not exact: they name %d things that the library does not have or never '
      'sets, %d members have other parameters than in the library, and %d types are wrong; %s.**%s'
      % (len(uses), result['uses_found'], len(bad_uses), len(lib_uses), len(d['not_in_library']),
         len(d['in_library_differently']), len(wrong_types),
         (lambda k: 'none of these is a member the game\'s own code was found to use' if not k
          else '%d of these are members the game\'s own code uses' % k)(
             sum(1 for x in d['not_in_library'] + d['in_library_differently'] + wrong_types if x.get('used'))),
         '' if complete else ' **NOT finished: %d things could not be read, %d planted faults were not reported.**'
         % (len(result['read_problems']), len(missed))))
    w('')
    w('## What was compared, and how')
    w('')
    w('- The descriptions: `index.d.ts` of the npm package `@types/box2d` 0.0.39, %d bytes, %d lines, SHA-256 `%s`. '
      'They are written by hand for box2dweb and describe %d classes with %d members. The TypeScript compiler takes '
      'them at their word: a member that is described and missing in the library compiles and then fails when it '
      'runs; a member that is in the library and not described does not compile.'
      % (result['dts']['bytes'], result['dts']['lines'], sha256_file(dts_path), c['classes described'], c['members described']))
    w('- The library: `box2d.js` of `box2dweb` 2.1.0-b, as read by `tools/box2dweb_compare.py`.')
    w('- The game\'s Box2D: the ActionScript source of Box2DFlash 2.1a. The game\'s two changes are inside two method '
      'bodies and change no name or type.')
    w('- The game\'s own code: the decompiled ActionScript in `extracted/`. Every chain like `body.GetWorld().GetGravity()` '
      'is followed from a variable, parameter or field whose type is written in the code, through the types of fields and '
      'results, so each use is known by class and member.')
    w('- Nothing was run.')
    w('')
    w('| What | Count |')
    w('|---|---:|')
    w('| Classes described | %d |' % c['classes described'])
    w('| ... of them classes of the game | %d |' % sum(1 for x in d['classes'] if x['in_game']))
    w('| ... of them not in the library | %d |' % sum(1 for x in d['classes'] if not x['in_library']))
    w('| Classes of the game that are not described | %d |' % len(d['not_described_classes']))
    w('| Members described | %d |' % c['members described'])
    w('| ... described, but not in the library | %d |' % len(d['not_in_library']))
    w('| ... in the library with other parameters or another base class | %d |' % len(d['in_library_differently']))
    w('| ... same number of parameters, other names (no effect) | %d |' % c['parameter names that differ'])
    w('| Members compared with the ActionScript source | %d |' % c['members compared with the ActionScript source'])
    w('| ... with a type that differs | %d |' % len(d['types']))
    w('| ... where "may be left out" differs | %d |' % len(d['optional']))
    w('| ... described, but not public in the source | %d |' % len(d['not_public']))
    w('| Described, but not in the ActionScript source | %d |' % len(d['described_only']))
    w('| Public members of the game\'s classes | %d |' % c['public members of the game\'s classes'])
    w('| ... not described | %d |' % len(d['not_described_members']))
    w('| Uses of Box2D in the game\'s own code that could be followed | %d |' % result['uses_found'])
    w('| ... different members used | %d |' % len(uses))
    w('| ... **not described, or described differently** | %d |' % len(bad_uses))
    w('| ... **not in the library as used** | %d |' % len(lib_uses))
    w('')
    w('## The game\'s own code against the descriptions')
    w('')
    w('These are the places where ported game code would not compile against the descriptions as they are. '
      '"Visibility" is what the ActionScript source says about the member.')
    w('')
    if bad_uses:
        w('| Class | Member | Used as | Times | Visibility in the source | Problem | First place |')
        w('|---|---|---|---:|---|---|---|')
        for u in sorted(bad_uses, key=lambda u: (u['class'], u['member'])):
            w('| `%s` | `%s` | %s%s | %d | %s | %s | `%s` |' % (u['class'], u['member'], 'static ' if u['static'] else '',
                                                            {'call': 'call', 'field': 'field', 'new': 'new'}[u['kind']], u['count'],
                                                            u['visibility'] or 'not in the source', md('; '.join(u['problems'])),
                                                            u['example'].replace('extracted/roborampage_original/as/scripts/', '')))
    else:
        w('None: every use that could be followed is described.')
    w('')
    w('## The game\'s own code against the library')
    w('')
    if lib_uses:
        w('| Class | Member | Used as | Times | In the library | First place |')
        w('|---|---|---|---:|---|---|')
        for u in sorted(lib_uses, key=lambda u: (u['class'], u['member'])):
            w('| `%s` | `%s` | %s | %d | %s | `%s` |' % (u['class'], u['member'], u['kind'], u['count'], md('; '.join(u['library'])),
                                                     u['example'].replace('extracted/roborampage_original/as/scripts/', '')))
    else:
        w('Every member the game uses is in the library.')
    w('')
    rep_uses = [u for u in uses if u.get('replaced')]
    if rep_uses:
        w('%d of the members used belong to a class that the library replaces with its own version (%s); see the '
          'section on that class below.' % (len(rep_uses), ', '.join('`%s`' % k for k in sorted({u['class'] for u in rep_uses}))))
    w('')
    w('### Game classes that are built on a Box2D class')
    w('')
    w('A class that `extends` a Box2D class needs the base class described as a class, and every method it replaces '
      'described with the same number of parameters.')
    w('')
    w('| Game class | Built on | Replaces | Adds | Problem |')
    w('|---|---|---|---|---|')
    for x in result['subclasses']:
        w('| `%s` | `%s` | %s | %s | %s |' % (x['class'], x['base'],
                                            ', '.join('`%s` (%d parameter%s)' % (o['name'], o['params'], '' if o['params'] == 1 else 's') for o in x['overrides']) or 'nothing',
                                            ', '.join('`%s`' % a for a in x['adds']) or 'nothing',
                                            md('; '.join(x['problems'])) or 'none'))
    w('')
    w('### How far the game\'s code could be followed')
    w('')
    s = result['use_statistics']
    unread = result['unread_game_files']
    naming = [u for u in unread if u['box2d_names']]
    w('- %d classes outside the Box2D package were read. %d files could not be read by this tool (%s). Their text was '
      'searched for the names of the Box2D classes: %s.'
      % (s.get('game classes read', 0), len(unread), ', '.join('`%s`' % u['file'].rsplit('/', 1)[-1] for u in unread) or 'none',
         'none of them names one' if not naming else '**%s name one**' % ', '.join('`%s`' % u['file'] for u in naming)))
    if result['double_class_names']:
        w('- %d class names occur twice in the game\'s code (%s); the tool knows a class by its short name and took the '
          'first. None is a Box2D class.' % (len(result['double_class_names']), ', '.join('`%s`' % k for k in result['double_class_names'])))
    w('- A chain stops where a type is not written in the code (a value of type `*` or `Object`, an entry of an '
      '`Array`, a class of the Flash player): %d chains stopped that way. Uses of Box2D behind such a stop are not in '
      'the lists above.' % sum(v for k, v in s.items() if k.startswith('chains')))
    bn = result['by_name']
    only = [x for x in bn if x['only_box2d']]
    shared = [x for x in bn if not x['only_box2d']]
    left = [x for x in only if x['not_followed']]
    w('- Count by name, as a check of the following: %d member names that only Box2D classes have (among all classes in '
      'the game\'s code) occur %d times after a dot in the game\'s own code. %d of these were followed to a Box2D class, '
      '%d were not followed.' % (len(only), sum(x['total'] for x in only), sum(x['box2d'] for x in only),
                                 sum(x['not_followed'] for x in only)))
    if left:
        w('  - Not followed: %s.'
          % ', '.join('`%s` %d times (in the Box2D source a member of %s; %s)'
                      % (x['name'], x['not_followed'], ', '.join('`%s`' % k for k in x['classes'][:3]),
                         'the game\'s own files name none of these classes' if not x['classes_named_by_the_game']
                         else '**the game\'s own files name %s**' % ', '.join('`%s`' % k for k in x['classes_named_by_the_game']))
                      for x in left))
        w('  - Classes of the Flash player have members of these names too (`Matrix.a`, `b`, `c`; `DisplayObject.parent`; '
          '`Vector3D.w`). That these places belong to them is my reading; the tool only shows which Box2D classes the '
          'game\'s files name.')
    w('  - %d more names of Box2D members are also names in game classes (like `x`, `y`, `position`). They occur %d times: '
      '%d followed to a Box2D class, %d followed to a game class, %d not followed. For the ones not followed the count '
      'cannot say whether a Box2D class is behind them; the most frequent: %s.'
      % (len(shared), sum(x['total'] for x in shared), sum(x['box2d'] for x in shared), sum(x['other'] for x in shared),
         sum(x['not_followed'] for x in shared),
         ', '.join('`%s` %d' % (x['name'], x['not_followed'])
                   for x in sorted(shared, key=lambda x: -x['not_followed'])[:8] if x['not_followed']) or 'none'))
    lost = [x for x in shared if x['not_followed'] and not (x['described'] and x['in_library'])]
    w('  - By name alone: of the %d shared names with places not followed, %s.'
      % (sum(1 for x in shared if x['not_followed']),
         'every one is described in some class and is in the library' if not lost else
         'these are described nowhere or are not in the library: %s'
         % ', '.join('`%s` (%s; %s; a member of %s; %s)' % (
             x['name'], 'described' if x['described'] else 'not described',
             'in the library' if x['in_library'] else 'not in the library',
             ', '.join('`%s`' % k for k in x['classes'][:3]),
             'the game\'s own files name none of these classes' if not x['classes_named_by_the_game']
             else '**the game\'s own files name %s**' % ', '.join('`%s`' % k for k in x['classes_named_by_the_game'])) for x in lost)))
    w('')
    w('The Box2D classes the game\'s own code uses, with the number of uses: %s.'
      % ', '.join('`%s` %d' % (k, v) for k, v in sorted(collections.Counter(
          {k: sum(u['count'] for u in uses if u['class'] == k) for k in {u['class'] for u in uses}}).items())))
    w('')
    w('## Described, but not in the library (%d)' % len(d['not_in_library']))
    w('')
    w('Code that uses one of these compiles and fails when it runs. "In the game" says whether the class is one '
      'of the 92 that the game contains.')
    w('')
    if d['not_in_library']:
        w('| Class | In the game | What | Detail | In the game\'s source | Uses in the game\'s own code | Line |')
        w('|---|---|---|---|---|---:|---:|')
        for x in d['not_in_library']:
            w('| `%s` | %s | %s | %s | %s | %d | %d |' % (x['class'], 'yes' if x['in_game'] else 'no', md(x['what']), md(x['detail']),
                                                        'yes, declared without a value' if x.get('in_source') else 'no', x.get('used', 0), x['line']))
        w('')
        w('Where the game\'s source has the field, declared without a value and never set, the game reads `null`, 0 or '
          'NaN there and the library `undefined`. Where it has not, the name in the descriptions is a slip '
          '(`Key` for `key`, `m_localpoint` for `m_localPoint`, `startsInsideCollide` for `e_startsInsideCollide`).')
    w('')
    w('## In the library with other parameters or another base class (%d)' % len(d['in_library_differently']))
    w('')
    if d['in_library_differently']:
        w('| Class | In the game | What | Detail | Uses in the game\'s own code | Line |')
        w('|---|---|---|---|---:|---:|')
        for x in d['in_library_differently']:
            w('| `%s` | %s | %s | %s | %d | %d |' % (x['class'], 'yes' if x['in_game'] else 'no', md(x['what']), md(x['detail']), x.get('used', 0), x['line']))
    w('')
    w('## Types that differ from the game\'s source (%d)' % len(d['types']))
    w('')
    w('int, uint and Number count as `number`, Boolean as `boolean`, `*` and Object as `any`, a `Vector.<T>` as `T[]`, '
      'a Function as a function type.')
    w('')
    groups = [('Wrong', 'code written from the game\'s source would not compile, or a wrong use would',
               [x for x in d['types'] if x.get('how') == 'wrong' and x['class'] not in replaced]),
              ('Narrower in the descriptions', 'the game says `*` or a base class, the descriptions name one class; a cast is '
               'needed where the game hands over something else',
               [x for x in d['types'] if x.get('how') == 'narrower' and x['class'] not in replaced]),
              ('Looser in the descriptions', '`any` where the game names a class; compiles, checks less',
               [x for x in d['types'] if x.get('how') == 'looser' and x['class'] not in replaced]),
              ('In a class the library replaces', 'the library\'s version draws on a canvas instead of a Flash sprite',
               [x for x in d['types'] if x['class'] in replaced])]
    for title, meaning, rows in groups:
        if not rows:
            continue
        w('### %s (%d): %s' % (title, len(rows), meaning))
        w('')
        w('| Class | In the game | What | Detail | Uses in the game\'s own code | Line |')
        w('|---|---|---|---|---:|---:|')
        for x in rows:
            w('| `%s` | %s | %s | %s | %d | %d |' % (x['class'], 'yes' if x['in_game'] else 'no', md(x['what']), md(x['detail']), x.get('used', 0), x['line']))
        w('')
    w('')
    w('## "May be left out" differs (%d)' % len(d['optional']))
    w('')
    w('A parameter with a default value in the game may be left out; the descriptions mark that with `?`. Where the '
      'descriptions say "required" and the game has a default, a call that leaves the value out does not compile.')
    w('')
    if d['optional']:
        w('| Class | In the game | What | Detail | Uses in the game\'s own code | Line |')
        w('|---|---|---|---|---:|---:|')
        for x in d['optional']:
            w('| `%s` | %s | %s | %s | %d | %d |' % (x['class'], 'yes' if x['in_game'] else 'no', md(x['what']), md(x['detail']), x.get('used', 0), x['line']))
    w('')
    w('## What the descriptions leave out')
    w('')
    w('- Classes of the game that are not described, %d: %s.'
      % (len(d['not_described_classes']), ', '.join('`%s`' % x['class'] for x in d['not_described_classes']) or 'none'))
    by_class = collections.OrderedDict()
    for x in d['not_described_members']:
        by_class.setdefault(x['class'], []).append(x['what'])
    w('- Public members of described classes that are not described, %d in %d classes:' % (len(d['not_described_members']), len(by_class)))
    for k, v in by_class.items():
        w('  - `%s`: %s' % (k, ', '.join(v)))
    w('- Described, but not public in the game\'s source, %d: the descriptions open up members that the source keeps '
      'to itself (`b2internal`, `private`). Nothing fails by that.' % len(d['not_public']))
    w('- Described, but not in the ActionScript source at all, %d%s' % (len(d['described_only']), ':' if d['described_only'] else '.'))
    for x in d['described_only']:
        w('  - `%s`, %s (line %d)' % (x['class'], x['what'], x['line']))
    w('')
    w('## The class the library replaces: `b2DebugDraw`')
    w('')
    w('The library defines `b2DebugDraw` twice; the second definition replaces these parts of the first: %s. The '
      'comparison of method bodies in `reports/box2dweb/box2dweb-vs-game.md` leaves the class out for that reason. '
      'Here its members are compared by name and number of parameters.'
      % (', '.join('`%s`' % k for k in dd['definitions']) or 'none'))
    w('')
    differ = [m for m in dd['members'] if m['note']]
    w('- Public members in the game\'s source: %d. In the library\'s version: %d. Same name, same kind and same number '
      'of parameters: %d.' % (sum(1 for m in dd['members'] if m['game']), sum(1 for m in dd['members'] if m['library']),
                              sum(1 for m in dd['members'] if m['game'] and m['library'] and not m['note'])))
    w('- Differences: %s.' % (', '.join('`%s` (%s)' % (m['member'], m['note']) for m in differ) or 'none'))
    w('- Not described: %s.' % (', '.join('`%s`' % m['member'] for m in dd['members'] if m['game'] and not m['described']) or 'none of the game\'s members'))
    w('- What the methods do is not the same and was not compared: the game\'s version draws into a Flash `Sprite`, '
      'the library\'s into the drawing context of a canvas. `SetSprite` therefore takes another kind of object '
      '(%s).' % ('; '.join('`%s`: %s in the descriptions' % (t['member'], ', '.join(t['params']) or t['result']) for t in dd['sprite_types']) or 'the descriptions give no type'))
    w('')
    w('What the game\'s own code uses of it:')
    w('')
    w('| Member | Used as | Times | Values handed over | In the library\'s version | Place |')
    w('|---|---|---:|---|---|---|')
    for u in dd['used']:
        w('| `%s` | %s | %d | %s | %s | `%s` |' % (u['member'], u['kind'], u['count'], ', '.join(str(a) for a in u['args']) or '',
                                               {True: 'yes', False: '**no**', None: 'the constructor takes no values'}[u['in_library']],
                                               u['example'].replace('extracted/roborampage_original/as/scripts/', '')))
    w('')
    w('## Test of this comparison: planted faults')
    w('')
    w('A copy of `index.d.ts` was changed in %d known places and compared again.' % len(fault_rows))
    w('')
    w('| Planted fault | Change | Reported | As |')
    w('|---|---|---|---|')
    for r in fault_rows:
        w('| %s | `%s` | %s | %s |' % (md(r['fault']), md(r['change']), 'yes' if r['reported'] else '**NO**', md(r['as'])))
    w('')
    w('## What this comparison does not show')
    w('')
    w('- Uses of Box2D that the tool could not follow (see "How far the game\'s code could be followed") are not checked.')
    w('- What the methods of `b2DebugDraw` do in the library.')
    w('- The types of the values the game hands over are not compared with the described parameter types; only the '
      'number of values is.')
    w('- Whether the described classes are complete for classes the game does not contain.')
    w('- The descriptions say nothing about behaviour.')
    w('')
    for p in result['read_problems']:
        w('- could not be read: ' + md(p))
    with open(os.path.join(report_dir, 'box2d-types.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(L) + '\n')
    out = dict(result)
    out['descriptions'] = dict(d, counts=dict(c))
    out['planted_faults'] = fault_rows
    out['complete'] = complete
    with open(os.path.join(report_dir, 'box2d-types.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(out, f, indent=1, sort_keys=True)
        f.write('\n')
    return complete


def main():
    args = sys.argv[1:]
    if len(args) != 6:
        raise SystemExit(__doc__)
    root, source_dir, js_path, dts_path, report_dir, scratch = (os.path.abspath(a) for a in args)
    parts = os.path.normcase(scratch).replace('\\', '/').split('/')
    inside = os.path.normcase(scratch).startswith(os.path.normcase(root) + os.sep)
    if 'scratch' not in parts or not inside or os.path.exists(scratch):
        raise SystemExit('ERROR: the scratch folder has to be a new folder below a folder named "scratch" '
                         'inside the project')
    for path in (js_path, dts_path):
        if not os.path.isfile(path):
            raise SystemExit('ERROR: not found: %s' % path)
    if not os.path.isdir(os.path.join(source_dir, b2.PACKAGE)):
        raise SystemExit('ERROR: no folder %s in %s' % (b2.PACKAGE, source_dir))
    result = run(root, source_dir, js_path, dts_path=dts_path)
    os.makedirs(scratch)
    try:
        fault_rows = plant_faults((root, source_dir, js_path), dts_path, os.path.join(scratch, 'faults'), result)
    finally:
        shutil.rmtree(scratch, ignore_errors=True)
    complete = write_report(report_dir, dts_path, result, fault_rows)
    d = result['descriptions']
    say('classes described %d, members %d' % (d['counts']['classes described'], d['counts']['members described']))
    say('described but not in the library %d, in the library differently %d, types that differ %d, optional differs %d'
        % (len(d['not_in_library']), len(d['in_library_differently']), len(d['types']), len(d['optional'])))
    say('classes of the game not described %d, public members not described %d'
        % (len(d['not_described_classes']), len(d['not_described_members'])))
    say('uses of Box2D in the game code %d, different members %d, not described or differently %d, not in the library %d'
        % (result['uses_found'], len(result['uses']), sum(1 for u in result['uses'] if u['problems']),
           sum(1 for u in result['uses'] if u['library'])))
    say('game classes built on a Box2D class %d, with a problem %d; game files not read %d, naming Box2D %d'
        % (len(result['subclasses']), sum(1 for x in result['subclasses'] if x['problems']), len(result['unread_game_files']),
           sum(1 for u in result['unread_game_files'] if u['box2d_names'])))
    only = [x for x in result['by_name'] if x['only_box2d']]
    say('names only Box2D has: %d occurrences, %d followed, %d not' % (sum(x['total'] for x in only), sum(x['box2d'] for x in only),
                                                                      sum(x['not_followed'] for x in only)))
    for p in result['read_problems'][:10]:
        say('could not be read: ' + p)
    missed = [r['fault'] for r in fault_rows if not r['reported']]
    say('planted faults: %d, reported %d' % (len(fault_rows), len(fault_rows) - len(missed)))
    for m in missed:
        say('  NOT reported: ' + m)
    say('result: %s; report: %s' % ('finished' if complete else 'NOT finished', os.path.join(report_dir, 'box2d-types.md')))
    return 0 if complete else 1


if __name__ == '__main__':
    sys.exit(main())
