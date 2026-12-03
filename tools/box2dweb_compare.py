"""box2dweb_compare.py - is the JavaScript library box2dweb the same Box2D as the one inside the game?

    python -I -u tools/box2dweb_compare.py <project_root> <upstream_Source_dir> <box2d.js> <report_dir> <scratch_dir>
                                           [--write-edited <new_file>]

--write-edited: also write box2d.js with the edits of tools/box2dweb_differences.json applied, the copy
that the tool compared and found equal to the game's code. For taking the library into the port.

PLAN.md section 4.6. <upstream_Source_dir> is the folder "Source" of the unpacked Box2DFlashAS3 2.1a
archive, <box2d.js> the one file of the npm package box2dweb. <scratch_dir> is a new folder below a
folder named "scratch" inside the project; the tool makes it and removes it again.

What stands for "the Box2D inside the game": the ActionScript source of Box2DFlash 2.1a with the two
changes of the game applied (tools/box2d_game_changes.json). Phase 1 showed that this is the game's code
(reports/box2d/box2d-vs-upstream.md). Only the classes that the game contains are compared; the list
comes from the bytes of the main SWF.

Comparisons:
  1. Classes: which exist, base class, interfaces, and that the base constructor is run.
  2. Members: methods by name (static or not), their parameters by name and order, default values of
     parameters, getters and setters, the starting values of fields and of static fields.
  3. Constants: the numbers the static fields end up with. The JavaScript side is worked out in the order
     the file runs its assignments; a constant that is read before it is set is undefined there.
  4. Method bodies, statement by statement: both texts are reduced to one form (box2d_compare.canonical,
     after js_like_as() below has undone what the converter did) and compared in order.
  5. Starting values that JavaScript does not give: fields and local variables of a number or Boolean
     type that the ActionScript declares without a value start as 0, NaN or false there, and as undefined
     in JavaScript.

  6. Grouping: for the bodies that are the same in 4, the texts are compared again with their brackets,
     after the pairs that do not change how an expression is read are taken away on both sides
     (without_redundant_brackets).
  7. Whole numbers: where the ActionScript cuts a fraction off (a value goes into an int or uint), and
     where the library writes parseInt.

A body that differs needs an entry in tools/box2dweb_differences.json, see load_known(): either an edit to
box2d.js that makes it the same (the tool applies all edits to a copy and compares again), or a note that
it was read by eye.

The tool tests itself: it changes a copy of box2d.js in known places (FAULTS) and checks that each change
is reported.

Writes <report_dir>/box2dweb-vs-game.md and .json. Exit code 0 when every difference is accounted for and
every planted fault was reported.

box2d.js and the upstream files are untrusted text: they are read, never run.
"""
import collections
import difflib
import json
import math
import os
import re
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import box2d_compare as b2  # noqa: E402
import swfread  # noqa: E402

Tok = b2.Tok
PACKAGES = {'Collision', 'Shapes', 'Common', 'Math', 'Dynamics', 'Contacts', 'Controllers', 'Joints'}
MAX_JS = 4 * 1024 * 1024
NUMBER_TYPES = ('int', 'uint', 'Number')
KNOWN_FILE = ('tools', 'box2dweb_differences.json')


def say(*a):
    print(*a, flush=True)


class JsError(Exception):
    pass


def texts(T):
    return [t.text for t in T]


def show(T, limit=160):
    s = ' '.join(texts(T))
    return s if len(s) <= limit else s[:limit] + ' ...'


# ---------------------------------------------------------------------------------------------------
# box2d.js: structure

def js_statement_end(T, i, end):
    """Index after the statement that starts at T[i]: up to its ; outside brackets, or after a } that
    closes a function body and is not followed by ; , ) . ("""
    depth = 0
    j = i
    while j < end:
        t = T[j]
        if t.kind == 'op' and t.text in b2.OPEN:
            depth += 1
        elif t.kind == 'op' and t.text in b2.CLOSE:
            depth -= 1
            if depth == 0 and t.text == '}':
                nxt = T[j + 1] if j + 1 < end else None
                if nxt is None or not (nxt.kind == 'op' and nxt.text in (';', ',', ')', '.', '(')):
                    return j + 1
        elif t.kind == 'op' and t.text == ';' and depth == 0:
            return j + 1
        j += 1
    return end


def parse_function(T, i):
    """T[i] is the word function. -> (parameter names, body tokens, index after the closing bracket)"""
    j = i + 1
    if T[j].kind == 'id':
        j += 1
    if T[j].text != '(':
        raise JsError('line %d: ( expected after function' % T[j].line)
    close = b2.match(T, j)
    params = [t.text for t in T[j + 1:close] if t.kind == 'id']
    if T[close + 1].text != '{':
        raise JsError('line %d: { expected after the parameters' % T[close + 1].line)
    end = b2.match(T, close + 1)
    return params, T[close + 2:end], end + 1


def unqualified(T):
    """Box2D.Collision.Shapes.b2Shape -> b2Shape (the names of the packages are taken away)."""
    out = []
    i = 0
    n = len(T)
    while i < n:
        t = T[i]
        if (t.kind == 'id' and t.text == 'Box2D' and (i == 0 or T[i - 1].text != '.')
                and i + 2 < n and T[i + 1].text == '.' and T[i + 2].text in PACKAGES):
            j = i + 2
            while j + 2 < n and T[j].text in PACKAGES and T[j + 1].text == '.' and T[j + 2].kind == 'id':
                j += 2
            if T[j].text not in PACKAGES:
                i = j
                continue
        out.append(t)
        i += 1
    return out


def new_class(name, line):
    return {'name': name, 'qname': None, 'line': line, 'wrapper': None, 'runs_ctor': False, 'base': None,
            'super_set': None, 'implements': [], 'init': None, 'methods': {}, 'statics': {}, 'props': {},
            'static_fields': collections.OrderedDict()}


def parse_js(path):
    size = os.path.getsize(path)
    if size > MAX_JS:
        raise SystemExit('ERROR: %s: %d bytes is too large' % (path, size))
    with open(path, 'rb') as f:
        raw = f.read()
    text = raw.decode('utf-8', 'replace')
    T = b2.lex(text, 'box2d.js')
    lib = {'classes': collections.OrderedDict(), 'interfaces': {}, 'problems': [], 'static_order': [],
           'postdef_other': [], 'tokens': len(T), 'bytes': size, 'lines': text.count('\n') + 1,
           'version': None, 'aliases': 0, 'redefined': {}}
    m = re.search(r'VERSION\s*=\s*"([^"]*)"', text)
    lib['version'] = m.group(1) if m else None
    head = text[:1600]
    lib['zlib_notice'] = "provided 'as-is'" in head and 'Altered source versions' in head
    blocks = []
    i = 0
    n = len(T)
    depth = 0
    while i < n:
        t = T[i]
        if (depth == 0 and t.text == '(' and i + 3 < n and T[i + 1].text == 'function' and T[i + 2].text == '('):
            close_params = b2.match(T, i + 2)
            params = [x.text for x in T[i + 3:close_params]]
            if T[close_params + 1].text == '{':
                close = b2.match(T, close_params + 1)
                blocks.append((params, close_params + 2, close))
                i = b2.match(T, i) + 1
                continue
        i += 1
    if not blocks:
        raise SystemExit('ERROR: %s does not look like box2dweb: no blocks found' % path)
    classes = lib['classes']
    for params, start, close in blocks:
        if params:                                  # the helper functions (inherit, is, parseUInt ...)
            continue
        first = T[start]
        if first.text == 'var':
            read_definitions(unqualified(T[start:close]), lib)
        else:
            read_predefinitions(T, start, close, lib)
    for name, c in classes.items():
        if c['qname'] is None:
            lib['problems'].append('%s: declared, but not put into a package' % name)
        w = ' '.join(texts(c['wrapper'] or []))
        plain = '%s . %s . apply ( this , arguments ) ;' % (name, name)
        with_ctor = plain + ' if ( this . constructor === %s ) this . %s . apply ( this , arguments ) ;' % (name, name)
        if w == with_ctor:
            c['runs_ctor'] = True
        elif w != plain:
            lib['problems'].append('%s: the function that makes an object is not of the usual form: %s' % (name, w[:120]))
        if c['init'] is None:
            lib['problems'].append('%s: no function with the starting values of the fields' % name)
        if c['runs_ctor'] != (name in c['methods']):
            lib['problems'].append('%s: constructor %s, but the function that makes an object %s it'
                                   % (name, 'present' if name in c['methods'] else 'absent',
                                      'runs' if c['runs_ctor'] else 'does not run'))
        if c['base'] != c['super_set']:
            lib['problems'].append('%s: inherits from %s, __super is %s' % (name, c['base'], c['super_set']))
    return lib


def read_predefinitions(T, start, close, lib):
    i = start
    while i < close:
        j = js_statement_end(T, i, close)
        s = T[i:j]
        x = texts(s)
        if x == [';']:
            pass
        elif x[0] == 'function' and s[1].kind == 'id':
            _params, body, _end = parse_function(s, 0)
            c = new_class(x[1], s[0].line)
            c['wrapper'] = body
            lib['classes'][x[1]] = c
        elif x[0] == 'Box2D' and '=' in x:
            eq = x.index('=')
            qname = ''.join(x[:eq])
            name = x[eq - 1]
            value = s[eq + 1]
            if value.kind == 'str':
                lib['interfaces'][name] = qname
                if value.text[1:-1] != qname:
                    lib['problems'].append('line %d: interface %s is given the text %s' % (s[0].line, qname, value.text))
            elif value.text == name and name in lib['classes']:
                lib['classes'][name]['qname'] = qname
            else:
                lib['problems'].append('line %d: not understood: %s' % (s[0].line, show(s)))
        else:
            lib['problems'].append('line %d: not understood: %s' % (s[0].line, show(s)))
        i = j


def read_definitions(T, lib):
    classes = lib['classes']
    close = len(T)
    i = 0
    while i < close:
        j = js_statement_end(T, i, close)
        s = T[i:j]
        x = texts(s)
        line = s[0].line
        i = j
        try:
            if x == [';']:
                continue
            if x[0] == 'var':
                for part in b2.split_top(s[1:-1] if x[-1] == ';' else s[1:], ','):
                    p = texts(part)
                    lib['aliases'] += 1
                    if len(p) != 3 or p[1] != '=' or p[0] != p[2]:
                        lib['problems'].append('line %d: a short name stands for something else: %s' % (line, ' '.join(p)))
                continue
            if x[:4] == ['Box2D', '.', 'inherit', '(']:
                classes[x[4]]['base'] = x[6]
                continue
            if x[:6] == ['Box2D', '.', 'postDefs', '.', 'push', '(']:
                _params, body, _end = parse_function(s, 6)
                k = 0
                while k < len(body):
                    e = js_statement_end(body, k, len(body))
                    st = body[k:e]
                    y = texts(st)
                    k = e
                    if y == [';']:
                        continue
                    if len(y) > 4 and y[1] == '.' and y[3] == '=' and y[0] in classes:
                        init = st[4:-1] if y[-1] == ';' else st[4:]
                        classes[y[0]]['static_fields'][y[2]] = {'init': init, 'line': st[0].line,
                                                                'order': len(lib['static_order'])}
                        lib['static_order'].append((y[0], y[2]))
                    else:
                        lib['postdef_other'].append('line %d: %s' % (st[0].line, show(st)))
                continue
            if x[0] == 'Object' and x[:4] == ['Object', '.', 'defineProperty', '(']:
                cname = x[4]
                prop = s[8].text[1:-1]
                if x[5:8] != ['.', 'prototype', ','] or s[8].kind != 'str':
                    raise JsError('line %d: property definition not understood' % line)
                found = False
                for k in range(9, len(s) - 2):
                    if x[k] in ('get', 'set') and x[k + 1] == ':' and x[k + 2] == 'function':
                        params, body, _end = parse_function(s, k + 2)
                        classes[cname]['props'].setdefault(prop, {})[x[k]] = {'params': params, 'body': body,
                                                                               'line': s[k].line}
                        found = True
                        break
                if not found:
                    raise JsError('line %d: property definition without get or set' % line)
                continue
            if len(x) > 6 and x[1] == '.' and x[2] == 'prototype' and x[3] == '.' and x[5] == '=':
                c = classes[x[0]]
                if x[6] == 'function':
                    params, body, _end = parse_function(s, 6)
                    if x[4] in c['methods']:
                        lib['redefined'].setdefault(x[0], []).append(x[4])
                    c['methods'][x[4]] = {'params': params, 'body': body, 'line': line}
                elif x[4] == '__super' and x[7:] == ['.', 'prototype', ';']:
                    c['super_set'] = x[6]
                else:
                    lib['problems'].append('line %d: not understood: %s' % (line, show(s)))
                continue
            if len(x) > 4 and x[1] == '.' and x[3] == '=' and x[0] in classes:
                c = classes[x[0]]
                if x[4] == 'function':
                    params, body, _end = parse_function(s, 4)
                    if x[2] == x[0]:
                        if c['init'] is not None:
                            lib['redefined'].setdefault(x[0], []).append('starting values of the fields')
                        c['init'] = {'params': params, 'body': body, 'line': line}
                    else:
                        if x[2] in c['statics']:
                            lib['redefined'].setdefault(x[0], []).append(x[2])
                        c['statics'][x[2]] = {'params': params, 'body': body, 'line': line}
                elif x[2] == '__implements' and x[4:] == ['{', '}', ';']:
                    pass
                else:
                    lib['problems'].append('line %d: not understood: %s' % (line, show(s)))
                continue
            if len(x) == 9 and x[1:3] == ['.', '__implements'] and x[3] == '[' and x[5:] == [']', '=', 'true', ';']:
                classes[x[0]]['implements'].append(x[4])
                continue
            lib['problems'].append('line %d: not understood: %s' % (line, show(s)))
        except (JsError, b2.SourceError, IndexError, KeyError) as e:
            lib['problems'].append('line %d: could not be read (%s): %s' % (line, e, show(s, 80)))


# ---------------------------------------------------------------------------------------------------
# From the JavaScript the converter wrote back to the form of the ActionScript source

def strip_prologue(body):
    """if (p === undefined) p = D;  at the start of a function  ->  ({p: tokens of D}, the rest)"""
    defaults = collections.OrderedDict()
    i = 0
    n = len(body)
    lead = []
    if texts(body[:5]) == ['var', '__this', '=', 'this', ';']:
        lead = body[:5]                            # stays in front of the rest
        i = 5
    while i + 9 < n:
        x = texts(body[i:i + 8])
        if (x[0] == 'if' and x[1] == '(' and body[i + 2].kind == 'id' and x[3] == '===' and x[4] == 'undefined'
                and x[5] == ')' and x[6] == x[2] and x[7] == '='):
            j = i + 8
            depth = 0
            while j < n and not (depth == 0 and body[j].text == ';'):
                if body[j].kind == 'op' and body[j].text in b2.OPEN:
                    depth += 1
                elif body[j].kind == 'op' and body[j].text in b2.CLOSE:
                    depth -= 1
                j += 1
            defaults[x[2]] = body[i + 8:j]
            i = j + 1
        else:
            break
    return defaults, lead + body[i:]


def top_level(T, words):
    """Indexes of the tokens of T, outside brackets, whose text is in words."""
    out = []
    depth = 0
    for k, t in enumerate(T):
        if t.kind == 'op' and t.text in b2.OPEN:
            depth += 1
        elif t.kind == 'op' and t.text in b2.CLOSE:
            depth -= 1
        elif depth == 0 and t.text in words:
            out.append(k)
    return out


def js_like_as(T, notes):
    """Undo what the converter did, token by token:
        parseInt(E), Box2D.parseUInt(E)        ->  int(E), uint(E)
        (E instanceof T ? E : null)             ->  (E as T)
        Box2D.is(E, T)  and  E instanceof T     ->  (E is T)
        this.__super.M.call(this, args)         ->  super.M(args)
        Box2D.generateCallback(this, F)         ->  F
        new Vector_a2j_Number(n)                ->  new NumberVector(n)   (see settle_vectors)
    notes counts what was found."""
    out = []
    i = 0
    n = len(T)

    def op(text, like):
        return Tok('op', text, like.line, False)

    def word(text, like):
        return Tok('id', text, like.line, False)

    while i < n:
        t = T[i]
        x = t.text
        nxt = T[i + 1].text if i + 1 < n else ''
        prev = T[i - 1].text if i else ''
        if t.kind == 'id' and x == 'parseInt' and nxt == '(' and prev != '.':
            notes['parseInt'] += 1
            out.append(word('int', t))
            i += 1
            continue
        if t.kind == 'id' and x == 'Box2D' and prev != '.' and nxt == '.' and i + 3 < n and T[i + 3].text == '(':
            name = T[i + 2].text
            close = b2.match(T, i + 3)
            inner = T[i + 4:close]
            if name == 'parseUInt':
                notes['parseUInt'] += 1
                out.append(word('uint', t))
                i += 3
                continue
            if name == 'is':
                parts = b2.split_top(inner, ',')
                if len(parts) == 2:
                    notes['Box2D.is'] += 1
                    out += [op('(', t)] + js_like_as(parts[0], notes) + [word('is', t)] + js_like_as(parts[1], notes) \
                        + [op(')', t)]
                    i = close + 1
                    continue
            if name == 'generateCallback':
                parts = b2.split_top(inner, ',')
                if len(parts) == 2 and texts(parts[0]) == ['this']:
                    notes['generateCallback'] += 1
                    out += js_like_as(parts[1], notes)
                    i = close + 1
                    continue
        if t.kind == 'op' and x == '(':
            close = b2.match(T, i)
            inner = T[i + 1:close]
            q = top_level(inner, ('?',))
            c = top_level(inner, (':',))
            io = top_level(inner, ('instanceof',))
            if len(q) == 1 and len(io) == 1 and c and io[0] < q[0] < c[-1]:
                e1 = inner[:io[0]]
                typ = inner[io[0] + 1:q[0]]
                e2 = inner[q[0] + 1:c[-1]]
                last = inner[c[-1] + 1:]
                if texts(e1) == texts(e2) and texts(last) == ['null']:
                    notes['as'] += 1
                    out += [t] + js_like_as(e1, notes) + [word('as', t)] + typ + [T[close]]
                    i = close + 1
                    continue
        if (t.kind == 'id' and x == 'this' and i + 7 < n and texts(T[i + 1:i + 3]) == ['.', '__super']
                and T[i + 3].text == '.' and T[i + 5].text == '.' and T[i + 6].text == 'call' and T[i + 7].text == '('):
            close = b2.match(T, i + 7)
            parts = b2.split_top(T[i + 8:close], ',')
            if parts and texts(parts[0]) == ['this']:
                notes['super'] += 1
                out += [word('super', t), op('.', t), T[i + 4], T[i + 7]]
                first = True
                for part in parts[1:]:
                    if not first:
                        out.append(op(',', t))
                    out += js_like_as(part, notes)
                    first = False
                out.append(T[close])
                i = close + 1
                continue
        if t.kind == 'id' and x == 'function' and i + 1 < n:
            # a function written inside a method: the fallbacks 0 for its number parameters are taken away
            j = i + 1
            if T[j].kind == 'id':
                j += 1
            if T[j].text == '(':
                close = b2.match(T, j)
                if close + 1 < n and T[close + 1].text == '{':
                    end = b2.match(T, close + 1)
                    defaults, rest = strip_prologue(T[close + 2:end])
                    if defaults and all(texts(d) == ['0'] for d in defaults.values()):
                        notes['fallback 0 for a parameter of a function inside a method'] += len(defaults)
                        out += T[i:close + 2] + js_like_as(rest, notes) + [T[end]]
                        i = end + 1
                        continue
        if t.kind == 'id' and x == 'instanceof':
            notes['instanceof'] += 1
            out.append(word('is', t))
            i += 1
            continue
        if t.kind == 'id' and x == 'Vector_a2j_Number':
            out.append(word('NumberVector', t))
            i += 1
            continue
        if t.kind == 'id' and x == 'var' and texts(T[i + 1:i + 5]) == ['__this', '=', 'this', ';']:
            notes['__this'] += 1                    # var __this = this;  for the functions written inside
            i += 5
            continue
        if t.kind == 'id' and x == '__this' and prev != '.':
            out.append(word('this', t))
            i += 1
            continue
        out.append(t)
        i += 1
    return out


def locals_started(T, counts):
    """var x:Number;  ->  var x:Number = 0;   (and the same for int and uint)
    The converter gives every local variable of a number type that is declared without a value the value 0.
    For int and uint that is what ActionScript does too. For Number, ActionScript starts with NaN; such
    variables are listed (unset_number_locals) so that it can be checked that they are set before use."""
    out = []
    i = 0
    n = len(T)
    while i < n:
        t = T[i]
        out.append(t)
        i += 1
        if not (t.kind == 'id' and t.text == 'var' and (i < 2 or T[i - 2].text != '.')):
            continue
        while i < n and T[i].kind == 'id':
            name = T[i]
            out.append(name)
            i += 1
            typ = '*'
            if i < n and T[i].text == ':':
                typ, j = b2.parse_type(T, i + 1)
                out += T[i:j]
                i = j
            if i < n and T[i].text == '=':
                depth = 0
                while i < n:
                    x = T[i]
                    if x.kind == 'op' and x.text in b2.OPEN:
                        depth += 1
                    elif x.kind == 'op' and x.text in b2.CLOSE:
                        if depth == 0:
                            break
                        depth -= 1
                    elif depth == 0 and x.kind == 'op' and x.text in (',', ';'):
                        break
                    out.append(x)
                    i += 1
            elif not (i < n and T[i].kind == 'id' and T[i].text == 'in'):
                if typ in NUMBER_TYPES:
                    out += [Tok('op', '=', name.line, False), Tok('num', '0', name.line, False)]
                    counts[typ].append(name.text)
            if i < n and T[i].text == ',':
                out.append(T[i])
                i += 1
                continue
            break
    return out


def list_loops_as_index_loops(T):
    """for each (var x:T in E) S  ->  var i = 0, x; for (i = 0; i < E.length; ++i) { x = E[i]; S }
    which is how the converter writes it (it always calls the index i)."""
    out = []
    i = 0
    n = len(T)

    def tok(kind, text, like):
        return Tok(kind, text, like.line, False)

    while i < n:
        t = T[i]
        if (t.kind == 'id' and t.text == 'for' and i + 4 < n and T[i + 1].text == 'each' and T[i + 2].text == '('
                and T[i + 3].text == 'var' and T[i + 4].kind == 'id'):
            close = b2.match(T, i + 2)
            name = T[i + 4]
            j = i + 5
            if T[j].text == ':':
                _typ, j = b2.parse_type(T, j + 1)
            if T[j].text == 'in':
                expr = T[j + 1:close]
                k = b2.statement_end(T, close + 1)
                body = T[close + 1:k]
                if body and body[0].text == '{':
                    body = body[1:-1]
                idx = tok('id', 'i', t)
                out += [tok('id', 'var', t), idx, tok('op', '=', t), tok('num', '0', t), tok('op', ',', t), name,
                        tok('op', ';', t),
                        t, tok('op', '(', t), idx, tok('op', '=', t), tok('num', '0', t), tok('op', ';', t),
                        idx, tok('op', '<', t)] + expr + [tok('op', '.', t), tok('id', 'length', t), tok('op', ';', t),
                                                           tok('op', '++', t), idx, tok('op', ')', t), tok('op', '{', t),
                                                           name, tok('op', '=', t)] + expr + \
                       [tok('op', '[', t), idx, tok('op', ']', t), tok('op', ';', t)] + \
                    list_loops_as_index_loops(body) + [tok('op', '}', t)]
                i = k
                continue
        out.append(t)
        i += 1
    return out


def as_prepared(T, base_name, counts=None):
    """The ActionScript side, brought to the same form:
        new Vector.<Number|int|uint>(n)  ->  new NumberVector(n);   new Vector.<T>(n)  ->  new Vector(n)
        super(args)                      ->  super.Base(args)   (as the converter writes it)
        and see locals_started() and list_loops_as_index_loops()."""
    if counts is None:
        counts = collections.defaultdict(list)
    for k, t in enumerate(T):
        if t.kind == 'id' and t.text == 'each' and k and T[k - 1].text == 'for':
            counts['for each'].append(t.line)
        elif t.kind == 'op' and t.text in ('&&=', '||='):
            counts['&&='].append(t.line)
    T = list_loops_as_index_loops(locals_started(b2.semicolons_inserted(list(T)), counts))
    out = []
    i = 0
    n = len(T)
    while i < n:
        t = T[i]
        if t.kind == 'id' and t.text == 'Vector' and i + 1 < n and T[i + 1].text == '.<' \
                and i and T[i - 1].text == 'new':
            typ, j = b2.parse_type(list(T), i)
            inner = typ[len('Vector.<'):-1]
            out.append(Tok('id', 'NumberVector' if inner in NUMBER_TYPES else 'Vector', t.line, False))
            i = j
            continue
        if t.kind == 'id' and t.text == 'super' and i + 1 < n and T[i + 1].text == '(' and base_name:
            out += [t, Tok('op', '.', t.line, False), Tok('id', base_name, t.line, False)]
            i += 1
            continue
        out.append(t)
        i += 1
    return out


def without_family(T, family):
    """b2Shape.e_circleShape -> e_circleShape inside b2Shape and the classes that inherit from it: the
    ActionScript may name a static member of its own class or of a base class with or without the class."""
    out = []
    i = 0
    n = len(T)
    while i < n:
        t = T[i]
        if (t.kind == 'id' and t.text in family and i + 1 < n and T[i + 1].text == '.'
                and (i == 0 or T[i - 1].text not in ('.', 'new'))):
            i += 2
            continue
        out.append(t)
        i += 1
    return out


def atoms_of(body, params, own, family, js, notes=None, base_name=None, counts=None):
    T = list(body)
    if js:
        T = js_like_as(T, notes if notes is not None else collections.Counter())
    else:
        T = as_prepared(T, base_name, counts)
    T = without_family(T, family)
    return keep_conversions(T, params, own)


def strict_texts(body, own, family, js, base_name=None):
    """The body as its plain token texts, brackets included, for the strict comparison: only what the two
    languages must write differently is taken away (types, this., b2internal::, semicolons, the word of a
    conversion to a whole number together with its pair of brackets)."""
    T = list(body)
    if js:
        T = js_like_as(T, collections.Counter())
    else:
        T = as_prepared(T, base_name)
    T = without_family(T, family | {own})
    # a pair of round brackets that holds exactly one cast, (E as T), is taken away on both sides: the
    # converter always writes the pair, the ActionScript only where it needs it
    while True:
        cast_pairs = set()
        for k, t in enumerate(T):
            if (t.kind == 'op' and t.text == '(' and k not in cast_pairs
                    and not (k and T[k - 1].kind == 'id' and T[k - 1].text not in b2.KEYWORDS)):
                close = b2.match(T, k)
                inner = T[k + 1:close]
                ops = top_level(inner, ('as',))
                if (len(ops) == 1 and len(inner) - ops[0] <= 4
                        and not top_level(inner, (',', '?', '&&', '||', '+', '-', '*', '/'))
                        and not any(x in cast_pairs for x in range(k, close + 1))):
                    cast_pairs.update((k, close))
        if not cast_pairs:
            break
        T = [t for k, t in enumerate(T) if k not in cast_pairs]
    d = b2.declarations(T, [])
    out = []
    pending_close = False
    statement_start = 0
    skip_close = []                                  # for each open bracket: is it the one of a dropped conversion
    n = len(T)
    i = 0
    while i < n:
        t = T[i]
        prev = T[i - 1] if i else None
        if i in d['types'] and not (prev is not None and prev.kind == 'id' and prev.text in ('as', 'is')):
            i += 1
            continue
        nxt = T[i + 1].text if i + 1 < n else ''
        if t.kind == 'id' and nxt == '::':
            i += 2
            continue
        if t.kind == 'id' and t.text == 'this' and nxt == '.':
            i += 2
            continue
        if (t.kind == 'id' and t.text in ('int', 'uint') and nxt == '('
                and (prev is None or prev.text not in ('.', ':', 'as', 'is'))):
            skip_close.append(True)
            i += 2
            continue
        if t.kind == 'op' and t.text in b2.OPEN:
            skip_close.append(False)
        elif t.kind == 'op' and t.text in b2.CLOSE:
            if skip_close and skip_close.pop():
                i += 1
                continue
        if t.kind == 'op' and t.text == ';':
            if pending_close:
                out.append(')')
                pending_close = False
            statement_start = len(out)
            i += 1
            continue
        if t.kind == 'op' and t.text in ('{', '}'):
            statement_start = len(out) + 1
        if t.kind == 'op' and t.text in ('&&=', '||='):
            # x &&= E  ->  x = x && (E)   (JavaScript had no &&= when the library was made)
            k = len(out)
            while k > statement_start and (is_operand(out[k - 1]) or out[k - 1] == '.'):
                k -= 1
            lhs = out[k:]
            out += ['='] + lhs + [t.text[:2], '(']
            pending_close = True
            i += 1
            continue
        if t.kind == 'num':
            out.append(b2.show_number(b2.number_of(t.text)))
        elif t.kind == 'str':
            out.append(json.dumps(b2.unescape(t.text[1:-1])))
        elif t.kind == 'id' and t.text == 'const' and (prev is None or prev.text != '.'):
            out.append('var')                        # a local constant: the converter writes var
        else:
            out.append(t.text)
        i += 1
    return out


PRECEDENCE = {'*': 13, '/': 13, '%': 13, '+': 12, '-': 12, '<<': 11, '>>': 11, '>>>': 11,
              '<': 10, '<=': 10, '>': 10, '>=': 10, 'instanceof': 10, 'in': 10, 'is': 10, 'as': 10,
              '==': 9, '!=': 9, '===': 9, '!==': 9, '&': 8, '^': 7, '|': 6, '&&': 5, '||': 4, '?': 3, ':': 3,
              '=': 2, '+=': 2, '-=': 2, '*=': 2, '/=': 2, '%=': 2, '&=': 2, '|=': 2, '^=': 2, '<<=': 2, '>>=': 2,
              '>>>=': 2, '&&=': 2, '||=': 2, ',': 1}
UNARY = 14
HEADERS = {'if', 'while', 'for', 'switch', 'catch', 'function', 'with', 'each'}
PREFIX_WORDS = {'return', 'typeof', 'new', 'delete', 'void', 'throw', 'case', 'in', 'is', 'as', 'instanceof', 'else',
                'do'}


def is_operand(text):
    """A name, a number or a text (not an operator, not a keyword that stands in front of an expression)."""
    c = text[:1]
    return (c.isalnum() or c in '_$"\'') and text not in PREFIX_WORDS and text not in HEADERS


def without_redundant_brackets(X):
    """Take away every pair of round brackets that does not change how the expression is read: the pair
    groups (it is not the bracket of a call or of if/while/for), and every operator inside binds more
    tightly than the operators next to the pair. What is left is the same on both sides exactly when the
    two texts group their operations in the same way."""
    X = list(X)
    changed = True
    while changed:
        changed = False
        match = {}
        stack = []
        for k, x in enumerate(X):
            if x in ('(', '[', '{'):
                stack.append(k)
            elif x in (')', ']', '}'):
                if stack:
                    match[stack.pop()] = k
        for k in sorted(match, reverse=True):
            if X[k] != '(':
                continue
            close = match[k]
            before = X[k - 1] if k else ';'
            after = X[close + 1] if close + 1 < len(X) else ';'
            if is_operand(before) or before in (')', ']') or before in HEADERS:
                continue                                 # a call, or the bracket of if/while/for/function
            if after in ('.', '[', '('):
                inner_ops = [x for x in X[k + 1:close] if not is_operand(x) and x != '.']
                if inner_ops:
                    continue                             # (a + b).c : the pair is needed
            # lowest precedence of a binary operator directly inside the pair
            depth = 0
            lowest = 99
            for j in range(k + 1, close):
                x = X[j]
                if x in ('(', '[', '{'):
                    depth += 1
                elif x in (')', ']', '}'):
                    depth -= 1
                elif depth == 0 and x in PRECEDENCE:
                    prev = X[j - 1]
                    unary = x in ('-', '+') and not (is_operand(prev) or prev in (')', ']', '++', '--'))
                    if not unary:
                        lowest = min(lowest, PRECEDENCE[x])
                elif depth == 0 and x in ('!', '~', '++', '--') and lowest == 99:
                    pass
            # what stands on the left of the pair
            if before in ('-', '+', '!', '~', '++', '--'):
                b2_ = X[k - 2] if k >= 2 else ';'
                binary = before in ('-', '+') and (is_operand(b2_) or b2_ in (')', ']'))
                left = PRECEDENCE[before] if binary else UNARY
            else:
                left = PRECEDENCE.get(before, 0)
            if before in PREFIX_WORDS and before not in ('return', 'case', 'throw', 'else', 'do'):
                left = UNARY
            if not lowest > left:
                continue
            right = PRECEDENCE.get(after, 0)
            if after in ('?', '=') or (after in PRECEDENCE and PRECEDENCE[after] == 2):
                if not lowest > right:
                    continue
            elif after == ':':
                pass
            elif not lowest >= right:
                continue
            del X[close]
            del X[k]
            changed = True
            break
    return X


def difference(a, b):
    """Where two lists of atoms differ, readable; [] if they are the same. a: the game, b: the library."""
    if a == b:
        return []
    out = []
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == 'equal':
            continue
        before = ' '.join(a[max(0, i1 - 4):i1])
        out.append('after "%s": game "%s", library "%s"' % (before, ' '.join(a[i1:i2]), ' '.join(b[j1:j2])))
    return out


CONVERSION_ATOMS = ('TO_INT', 'TO_UINT')


def without_conversions(atoms):
    """-> (the atoms without TO_INT and TO_UINT, [(position in that list, which)])"""
    plain = []
    places = []
    for a in atoms:
        if a in CONVERSION_ATOMS:
            places.append((len(plain), a))
        else:
            plain.append(a)
    return plain, places


def keep_conversions(T, params, own):
    """box2d_compare.canonical leaves int(x), uint(x), Number(x) out. Here int and uint matter (the
    JavaScript has to cut off the fraction where the ActionScript does), so they are kept as atoms."""
    marked = []
    for i, t in enumerate(T):
        if (t.kind == 'id' and t.text in ('int', 'uint') and i + 1 < len(T) and T[i + 1].text == '('
                and (i == 0 or T[i - 1].text not in ('.', ':', 'as', 'is'))):
            marked.append(t._replace(text='TO_' + t.text.upper()))
        else:
            marked.append(t)
    return b2.canonical(marked, params, own, False)


# ---------------------------------------------------------------------------------------------------
# Whole numbers. ActionScript cuts the fraction off whenever a value goes into a variable, field or
# result of type int or uint. JavaScript has no such types: the library has to say parseInt(...).

WHOLE = ('int', 'uint')
WHOLE_OPS = {'+', '-', '*', '%', '&', '|', '^', '<<', '>>', '>>>', '~', '(', ')', '?', ':', '==', '!=', '<', '>',
             '<=', '>=', '&&', '||', '!', '++', '--', '===', '!==', '[', ']'}


def local_types(m):
    """{name: type} of the parameters and local variables of an ActionScript method."""
    types = {p['name']: p['type'] for p in m['params']}
    T = list(m['body'] or [])
    for i, t in enumerate(T):
        if (t.kind == 'id' and i + 2 < len(T) and T[i + 1].text == ':' and i
                and T[i - 1].text in ('var', ',', 'const', '(')):
            try:
                typ, _j = b2.parse_type(list(T), i + 2)
            except b2.SourceError:
                continue
            types.setdefault(t.text, typ)
    return types


def whole_for_sure(expr, types, facts):
    """True if the expression can only give a whole number: whole literals, variables and fields of type
    int or uint, methods that return int or uint, .length, int(...) and uint(...), joined by operators that
    keep whole numbers whole. A division, a Number, or a name that is not known makes it False."""
    i = 0
    n = len(expr)
    owner = None                                        # class of the object in front of the last dot
    whole_lists = ('Vector.<int>', 'Vector.<uint>')

    def field_type(name, cls):
        """Type of the field name: in class cls if that is known, else what all classes agree on."""
        if cls and cls in facts['own'] and name in facts['own'][cls]:
            return facts['own'][cls][name]
        kinds = facts['fields'].get(name) or set()
        return next(iter(kinds)) if len(kinds) == 1 else None

    while i < n:
        t = expr[i]
        nxt = expr[i + 1].text if i + 1 < n else ''
        prev = expr[i - 1].text if i else ''
        if t.kind == 'num':
            v = b2.number_of(t.text)
            if v != int(v):
                return False
        elif t.kind == 'str':
            return False
        elif t.kind == 'op':
            if t.text == '.':
                pass
            elif t.text not in WHOLE_OPS:
                return False
        elif t.text in ('int', 'uint') and nxt == '(':
            i = b2.match(expr, i + 1)                  # whatever is inside is cut off
        elif nxt == '(':
            if facts['returns'].get(t.text) and facts['returns'][t.text] <= set(WHOLE):
                i = b2.match(expr, i + 1)
            else:
                return False
        else:
            typ = None
            if prev == '.':
                typ = 'int' if t.text == 'length' else field_type(t.text, owner)
            elif t.text in types:
                typ = types[t.text]
            elif t.text in ('this', 'as', 'is'):
                typ = 'this'
            else:
                typ = field_type(t.text, types.get('this'))
                if typ is None and t.text in facts['own']:
                    typ = t.text                        # a class named in front of a static member
            if nxt == '.':
                owner = types.get('this') if typ == 'this' else typ
            elif nxt == '[' and typ in whole_lists:
                i = b2.match(expr, i + 1)              # an entry of a list of whole numbers
            elif typ == 'this':
                pass
            elif typ not in WHOLE:
                return False
        i += 1
    return True


def whole_targets(m, types, facts, own_fields):
    """The places of an ActionScript method where a value goes into something of type int or uint and is
    not a whole number for sure. -> [(target name, text)]"""
    out = []
    T = b2.semicolons_inserted(list(m['body'] or []))
    i = 0
    n = len(T)
    start = 0
    depth = 0
    while i < n:
        t = T[i]
        if t.kind == 'op' and t.text in ('(', '['):
            depth += 1
        elif t.kind == 'op' and t.text in (')', ']'):
            depth -= 1
        if t.kind == 'op' and t.text in (';', '{', '}'):
            start = i + 1
        elif t.kind == 'id' and t.text == 'return' and m['ret'] in WHOLE:
            j = i + 1
            d = 0
            while j < n and not (d == 0 and T[j].text == ';'):
                d += T[j].text in b2.OPEN
                d -= T[j].text in b2.CLOSE
                j += 1
            if not whole_for_sure(T[i + 1:j], types, facts):
                out.append(('return', show(T[i:j], 100)))
        elif t.kind == 'op' and (t.text == '=' or t.text in b2.COMPOUND) and i and T[i - 1].kind == 'id':
            name = T[i - 1].text
            dotted = i >= 2 and T[i - 2].text == '.'
            if dotted:
                typ = facts['fields'].get(name)
                whole = bool(typ) and typ <= set(WHOLE)
            elif name in types:
                whole = types[name] in WHOLE
            else:
                whole = name in own_fields and own_fields[name] in WHOLE
            if whole:
                j = i + 1
                d = 0
                while j < n:
                    x = T[j]
                    if x.kind == 'op' and x.text in b2.OPEN:
                        d += 1
                    elif x.kind == 'op' and x.text in b2.CLOSE:
                        if d == 0:
                            break
                        d -= 1
                    elif d == 0 and x.kind == 'op' and x.text in (';', ','):
                        break
                    j += 1
                expr = T[i + 1:j]
                divides = t.text == '/='
                if divides or not whole_for_sure(expr, types, facts):
                    out.append((name, show(T[max(start, i - 6):j], 100)))
        i += 1
    return out


def library_conversions(body):
    """The parseInt / Box2D.parseUInt of a method of the library, each with what it is assigned to.
    -> [(kind of target: 'local' | 'field' | 'return' | 'expression', name, text)]"""
    out = []
    T = list(body)
    for k, t in enumerate(T):
        if not (t.kind == 'id' and t.text in ('parseInt', 'parseUInt') and k + 1 < len(T) and T[k + 1].text == '('):
            continue
        s = k
        if t.text == 'parseUInt':
            if k < 2 or T[k - 1].text != '.' or T[k - 2].text != 'Box2D':
                continue
            s = k - 2
        elif k and T[k - 1].text == '.':
            continue
        end = b2.match(T, k + 1)
        text = show(T[max(0, s - 4):end + 1], 100)
        if s >= 2 and T[s - 1].text == '=' and T[s - 2].kind == 'id':
            name = T[s - 2].text
            if s >= 3 and T[s - 3].text == '.':
                out.append(('field', name, text))
            else:
                out.append(('local', name, text))
        elif s >= 1 and T[s - 1].text == 'return':
            out.append(('return', 'return', text))
        else:
            out.append(('expression', '', text))
    return out


# ---------------------------------------------------------------------------------------------------
# Fields that start as undefined in the library: how are they read?

BIT_OPS = {'&', '|', '^', '<<', '>>', '>>>', '~', '&=', '|=', '^=', '<<=', '>>=', '>>>='}
ARITHMETIC_OPS = {'+', '-', '*', '/', '%', '+=', '-=', '*=', '/=', '%=', '++', '--'}
RELATIONAL_OPS = {'<', '>', '<=', '>='}
EQUALITY_OPS = {'==', '!=', '===', '!=='}
TRUTH_OPS = {'&&', '||', '!', '?'}


def field_uses(bodies, names):
    """How the library reads the fields with these names (by name, whatever the class).
    -> {name: Counter of 'bit' | 'truth' | 'arithmetic' | 'relational' | 'equality' | 'passed on' | 'write'}
    bit: an operand of & | ^ ~ << >>, where undefined counts as 0.  truth: tested as true or false, where
    undefined counts as false.  arithmetic, relational, equality: undefined behaves like NaN there, not
    like 0 or false.  passed on: assigned, handed to a function, returned, used as an index."""
    uses = {n: collections.Counter() for n in names}
    for T in bodies:
        n = len(T)
        for k, t in enumerate(T):
            if not (t.kind == 'id' and t.text in uses and k and T[k - 1].text == '.'):
                continue
            nxt = T[k + 1].text if k + 1 < n else ';'
            s = k                                           # start of the chain a.b.c
            while s >= 2 and T[s - 1].text == '.' and T[s - 2].kind == 'id':
                s -= 2
            prev = T[s - 1].text if s else ';'
            before = T[s - 2].text if s >= 2 else ';'
            if nxt == '=':
                kind = 'write'
            elif nxt in ('++', '--') or prev in ('++', '--'):
                kind = 'arithmetic'
            elif nxt in BIT_OPS or prev in BIT_OPS:
                kind = 'bit'
            elif nxt in ARITHMETIC_OPS or (prev in ARITHMETIC_OPS and before not in ('=', '(', ',', 'return')):
                kind = 'arithmetic'
            elif prev == '-':
                kind = 'arithmetic'                         # a sign
            elif nxt in RELATIONAL_OPS or prev in RELATIONAL_OPS:
                kind = 'relational'
            elif nxt in EQUALITY_OPS or prev in EQUALITY_OPS:
                kind = 'equality'
            elif nxt in TRUTH_OPS or prev in TRUTH_OPS or (prev == '(' and before in ('if', 'while') and nxt == ')'):
                kind = 'truth'
            else:
                kind = 'passed on'
            uses[t.text][kind] += 1
    return uses


# ---------------------------------------------------------------------------------------------------
# Values of constants

class NotNumber(Exception):
    pass


UNDEFINED = object()


def number_value(tokens, lookup):
    """Value of an expression of numbers, + - * / % | & << >>, brackets, Math.PI, Number.MAX_VALUE and
    the static fields lookup(class or None, name) knows. A field that lookup reports as UNDEFINED counts
    as JavaScript's undefined: every calculation with it gives NaN."""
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
            raise NotNumber('ends early')
        if t.kind == 'num':
            take()
            return b2.number_of(t.text)
        if t.kind == 'op' and t.text == '(':
            take()
            v = bits()
            if peek() is None or take().text != ')':
                raise NotNumber(') expected')
            return v
        if t.kind == 'op' and t.text == '-':
            take()
            return -primary()
        if t.kind == 'op' and t.text == '+':
            take()
            return primary()
        if t.kind == 'id' and t.text in ('parseInt', 'int') and pos[0] + 1 < len(T) and T[pos[0] + 1].text == '(':
            take()
            v = primary()
            if v == v and abs(v) != math.inf:
                return float(math.trunc(v))
            return math.nan if t.text == 'parseInt' else 0.0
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
            if names == ['Number', 'POSITIVE_INFINITY']:
                return math.inf
            if names == ['Number', 'NEGATIVE_INFINITY']:
                return -math.inf
            if len(names) <= 2:
                v = lookup(names[0] if len(names) == 2 else None, names[-1])
                if v is UNDEFINED:
                    return math.nan
                if v is not None:
                    return v
        raise NotNumber('not a number: %s' % t.text)

    def term():
        v = primary()
        while peek() is not None and peek().kind == 'op' and peek().text in ('*', '/', '%'):
            o = take().text
            w = primary()
            if o == '*':
                v = v * w
            elif o == '/':
                v = v / w if w != 0 else (math.nan if v == 0 or v != v else math.copysign(math.inf, v))
            else:
                v = math.fmod(v, w) if w != 0 else math.nan
        return v

    def expr():
        v = term()
        while peek() is not None and peek().kind == 'op' and peek().text in ('+', '-'):
            o = take().text
            w = term()
            v = v + w if o == '+' else v - w
        return v

    def shift():
        v = expr()
        while peek() is not None and peek().kind == 'op' and peek().text in ('<<', '>>'):
            o = take().text
            w = expr()
            if v != v or w != w:
                v, w = 0, 0
            v = float(int(v) << int(w)) if o == '<<' else float(int(v) >> int(w))
        return v

    def bits():
        v = shift()
        while peek() is not None and peek().kind == 'op' and peek().text in ('|', '&'):
            o = take().text
            w = shift()
            a = 0 if v != v else int(v)
            c = 0 if w != w else int(w)
            v = float(a | c) if o == '|' else float(a & c)
        return v

    value = bits()
    if pos[0] != len(T):
        raise NotNumber('more after the expression')
    return value


def same_number(a, b):
    if a != a or b != b:
        return a != a and b != b
    return a == b


def show_value(v):
    if v is None:
        return 'not a number expression'
    if v is UNDEFINED:
        return 'undefined'
    return b2.show_number(v) if v == v and abs(v) != math.inf else str(v)


# ---------------------------------------------------------------------------------------------------
# The comparison

def literal_text(tokens):
    return ' '.join(texts(tokens)) if tokens is not None else 'nothing'


def ancestors(name, bases):
    out = []
    seen = set()
    while name in bases and bases[name] and name not in seen:
        seen.add(name)
        name = bases[name]
        out.append(name)
    return out


def first_statements(T):
    """The statements of a body that are not inside any bracket, as token lists."""
    out = []
    i = 0
    n = len(T)
    while i < n:
        j = b2.statement_end(T, i)
        if j <= i:
            j = i + 1
        out.append(T[i:j])
        i = j
    return out


def unset_number_locals(body, names):
    """Of the Number variables declared without a value: those whose first appearance after the
    declaration is not a plain assignment to them. (ActionScript starts them with NaN, the library with 0.)
    A variable that is first set inside a branch or a loop and read after it is not found by this."""
    T = b2.semicolons_inserted(list(body))
    late = []
    for name in names:
        seen_declaration = False
        verdict = None
        for i, t in enumerate(T):
            if not (t.kind == 'id' and t.text == name and (i == 0 or T[i - 1].text != '.')):
                continue
            if not seen_declaration:
                seen_declaration = True
                continue
            nxt = T[i + 1].text if i + 1 < len(T) else ''
            prev = T[i - 1].text
            verdict = nxt == '=' and prev not in ('++', '--')
            break
        if verdict is False:
            late.append(name)
    return late


def assigned_fields(body):
    """Names of the fields that the top-level statements of a body give a value: this.x = ..., x = ..."""
    names = set()
    for s in first_statements(body):
        x = texts(s)
        if len(x) > 3 and x[0] == 'this' and x[1] == '.' and x[3] == '=':
            names.add(x[2])
        elif len(x) > 1 and s[0].kind == 'id' and x[1] == '=':
            names.add(x[0])
    return names


def compare(root, ref_dir, js_path):
    """ref_dir: the folder Source that stands for the game's code. -> result"""
    lib = parse_js(js_path)
    swf = swfread.load_swf(os.path.join(root, *b2.MAIN_SWF))
    game = {}
    for _n, start, end in swfread.abc_blocks(swf):
        abc = swfread.Abc(swf.data, start, end)
        for qname, record in b2.game_classes(abc).items():
            game[qname] = record
    ref, _spaces, errors, _texts = b2.read_tree(ref_dir, b2.PACKAGE)
    result = {'library': {k: lib[k] for k in ('tokens', 'bytes', 'lines', 'version', 'aliases', 'zlib_notice')},
              'read_problems': list(lib['problems']) + ['ActionScript: ' + e for e in errors],
              'postdef_other': lib['postdef_other'],
              'game_classes': len(game), 'js_classes': len(lib['classes']), 'js_interfaces': len(lib['interfaces']),
              'classes_compared': 0, 'missing_classes': [], 'extra_classes': [], 'class_problems': [],
              'member_problems': [], 'bodies': [], 'defaults': collections.Counter(), 'constants': [],
              'read_before_set': [], 'fields_without_start': [], 'locals_without_start': [],
              'static_conversions': [], 'conversions': [], 'uncut': [], 'cut': [],
              'replaced_classes': {k: sorted(set(v)) for k, v in lib['redefined'].items()},
              'notes': collections.Counter(), 'counts': collections.Counter()}
    as_bases = {c['name']: c['extends'] for c in ref.values() if not c['interface']}
    # what is known about types, for the whole-number checks: by member name, over all classes
    facts = {'fields': collections.defaultdict(set), 'returns': collections.defaultdict(set), 'own': {}}
    for c in ref.values():
        own = {}
        for m in c['members']:
            if m['kind'] in ('var', 'const'):
                facts['fields'][m['name']].add(m['type'])
                own[m['name']] = m['type']
            elif m['kind'] == 'getter':
                facts['fields'][m['name']].add(m['ret'])
                own[m['name']] = m['ret']
            elif m['kind'] == 'method':
                facts['returns'][m['name']].add(m['ret'])
        facts['own'][c['name']] = own
    result['facts'] = facts
    js_names = set(lib['classes']) | set(lib['interfaces'])
    for qname in sorted(game):
        if qname not in ref:
            result['read_problems'].append('%s: in the game, not in the ActionScript source' % qname)
    game_names = {q.rsplit('.', 1)[1] for q in game}
    for name in sorted(js_names - game_names):
        result['extra_classes'].append(name)
    compare_constants(lib, ref, game, result)
    for qname in sorted(game):
        if qname not in ref:
            continue
        src = ref[qname]
        name = src['name']
        if src['interface']:
            result['classes_compared'] += 1
            if name not in lib['interfaces']:
                result['missing_classes'].append(qname + ' (interface)')
            elif lib['interfaces'][name] != qname:
                result['class_problems'].append({'class': qname, 'problem': 'the interface is %s in the library'
                                                 % lib['interfaces'][name]})
            continue
        if name not in lib['classes']:
            result['missing_classes'].append(qname)
            continue
        if name in lib['redefined']:
            continue                                   # defined twice in the library: reported, not compared
        result['classes_compared'] += 1
        try:
            compare_class(qname, src, lib['classes'][name], lib, ref, as_bases, result)
        except (b2.SourceError, JsError, IndexError) as e:
            result['read_problems'].append('%s: %s' % (qname, e))
    # how the library reads the fields it does not give a starting value
    bodies = []
    for c in lib['classes'].values():
        if c['init']:
            bodies.append(c['init']['body'])
        bodies += [m['body'] for m in c['methods'].values()] + [m['body'] for m in c['statics'].values()]
        for d in c['props'].values():
            bodies += [x['body'] for x in d.values()]
        bodies += [f['init'] for f in c['static_fields'].values()]
    uses = field_uses(bodies, {f['field'] for f in result['fields_without_start']})
    for f in result['fields_without_start']:
        u = uses[f['field']]
        f['uses'] = {k: v for k, v in sorted(u.items())}
        if f['type'] == 'Number':
            risky = ()                                   # NaN and undefined behave alike in calculations
        elif f['type'] == 'Boolean':
            risky = ('equality', 'passed on', 'arithmetic', 'relational')
        else:
            risky = ('equality', 'passed on', 'arithmetic', 'relational')
        f['can_differ'] = sorted(k for k in risky if u.get(k))
    return result


def compare_class(qname, src, c, lib, ref, as_bases, result):
    name = src['name']
    problems = []
    if c['qname'] != qname:
        problems.append('package: the library has it as %s' % c['qname'])
    if (src['extends'] or None) != c['base']:
        problems.append('base class: %s in the game, %s in the library' % (src['extends'], c['base']))
    if sorted(src['implements']) != sorted(c['implements']):
        problems.append('interfaces: %s in the game, %s in the library' % (sorted(src['implements']), sorted(c['implements'])))
    family = set([name] + ancestors(name, as_bases))
    base = src['extends']
    notes = result['notes']
    facts = result['facts']
    own_fields = {}
    for k in reversed([name] + ancestors(name, as_bases)):
        own_fields.update(facts['own'].get(k, {}))

    def whole_numbers(what, m, j):
        types = local_types(m)
        types['this'] = name
        convs = library_conversions(j['body'])
        given = collections.Counter()
        for kind, target, text in convs:
            if kind == 'local':
                typ = types.get(target)
            elif kind == 'field':
                kinds = facts['fields'].get(target) or set()
                typ = 'int' if kinds and kinds <= set(WHOLE) else '/'.join(sorted(kinds)) or None
            elif kind == 'return':
                typ = m['ret']
            else:
                typ = None
            ok = None if kind == 'expression' else typ in WHOLE
            given[target] += 1
            result['conversions'].append({'class': qname, 'member': what, 'js_line': j['line'], 'kind': kind,
                                          'target': target, 'type': typ, 'ok': ok, 'text': text})
        needed = collections.Counter()
        for target, text in whole_targets(m, types, facts, own_fields):
            needed[target] += 1
            row = {'class': qname, 'member': what, 'line': m['line'], 'js_line': j['line'], 'target': target,
                   'text': text}
            if needed[target] > given[target]:
                result['uncut'].append(row)
            else:
                result['cut'].append(row)

    def body_row(what, as_body, as_params, js_body, js_params, line, js_line):
        started = collections.defaultdict(list)
        a, a_conv = without_conversions(atoms_of(as_body, as_params, name, family, False, base_name=base,
                                                 counts=started))
        b, b_conv = without_conversions(atoms_of(js_body, js_params, name, family, True, notes))
        row = {'class': qname, 'member': what, 'file': src['file'], 'line': line, 'js_line': js_line,
               'atoms': len(a), 'sequence': difference(a, b),
               'conversions_game': len(a_conv), 'conversions_library': len(b_conv)}
        if not row['sequence']:
            sa = strict_texts(as_body, name, family, False, base)
            sb = strict_texts(js_body, name, family, True)
            row['brackets_same_as_written'] = sa == sb
            row['strict'] = difference(without_redundant_brackets(sa), without_redundant_brackets(sb))
            # the same code: which conversions to a whole number stand on one side only
            row['conversions_only_game'] = ['%s after "%s"' % (k, ' '.join(a[max(0, p - 3):p]))
                                            for p, k in a_conv if (p, k) not in b_conv]
            row['conversions_only_library'] = ['%s after "%s"' % (k, ' '.join(b[max(0, p - 3):p]))
                                               for p, k in b_conv if (p, k) not in a_conv]
        result['counts']['for each loops'] += len(started.pop('for each', []))
        result['counts']['&&= and ||='] += len(started.pop('&&=', []))
        for typ, names in started.items():
            result['counts']['local variables of type %s declared without a value' % typ] += len(names)
        if started.get('Number'):
            late = unset_number_locals(as_body, started['Number'])
            if late:
                result['locals_without_start'].append({'class': qname, 'member': what, 'line': line,
                                                       'js_line': js_line, 'names': late})
        result['bodies'].append(row)

    seen = {'methods': set(), 'statics': set(), 'props': set(), 'static_fields': set()}
    ctor = None
    instance_init = []
    fields = []
    for m in src['members']:
        static = 'static' in m['mods']
        if m['kind'] == 'method' and m['name'] == name:
            ctor = m
            continue
        what = '%s%s %s' % ('static ' if static else '', m['kind'], m['name'])
        if m['kind'] in ('var', 'const'):
            result['counts']['fields'] += 1
            if static:
                seen['static_fields'].add(m['name'])
                f = c['static_fields'].get(m['name'])
                if m['init'] is None and f is None:
                    if m['type'] in NUMBER_TYPES or m['type'] == 'Boolean':
                        result['fields_without_start'].append({'class': qname, 'field': m['name'], 'type': m['type'],
                                                               'static': True, 'line': m['line']})
                    continue
                if f is None:
                    problems.append('%s: starts as %s in the game, the library gives it no value'
                                    % (what, literal_text(m['init'])))
                    continue
                a, a_conv = without_conversions(atoms_of(m['init'] or [], [], name, family, False, base_name=base))
                b, b_conv = without_conversions(atoms_of(f['init'], [], name, family, True, notes))
                result['counts']['static starting values compared'] += 1
                if a != b:
                    problems.append('%s: starting value differs: %s' % (what, '; '.join(difference(a, b))))
                elif a_conv != b_conv:
                    result['static_conversions'].append({'class': qname, 'field': m['name'], 'type': m['type'],
                                                         'game': len(a_conv), 'library': len(b_conv),
                                                         'text': literal_text(f['init'])})
            else:
                fields.append(m)
                if m['init'] is not None:
                    instance_init += [Tok('id', 'this', m['line'], False), Tok('op', '.', m['line'], False),
                                      Tok('id', m['name'], m['line'], False), Tok('op', '=', m['line'], False)] \
                        + list(m['init']) + [Tok('op', ';', m['line'], False)]
            continue
        if m['body'] is None:
            continue
        if m['kind'] in ('getter', 'setter'):
            key = 'get' if m['kind'] == 'getter' else 'set'
            seen['props'].add((m['name'], key))
            j = c['props'].get(m['name'], {}).get(key)
        elif static:
            seen['statics'].add(m['name'])
            j = c['statics'].get(m['name'])
        else:
            seen['methods'].add(m['name'])
            j = c['methods'].get(m['name'])
        if j is None:
            where = [k for k in ('methods', 'statics') if m['name'] in c[k]]
            problems.append('%s: not in the library%s' % (what, ' (it has it as %s)' % ', '.join(where) if where else ''))
            continue
        compare_function(qname, what, m, j, name, problems, result)
        whole_numbers(what, m, j)
        _d, js_body = strip_prologue(j['body'])
        body_row(what, m['body'], [p['name'] for p in m['params']], js_body, j['params'], m['line'], j['line'])
    for k in sorted(set(c['methods']) - seen['methods'] - {name}):
        problems.append('method %s: only in the library' % k)
    for k in sorted(set(c['statics']) - seen['statics']):
        problems.append('static method %s: only in the library' % k)
    for prop, d in sorted(c['props'].items()):
        for key in sorted(d):
            if (prop, key) not in seen['props']:
                problems.append('%s %s: only in the library' % ('getter' if key == 'get' else 'setter', prop))
    for k in sorted(set(c['static_fields']) - seen['static_fields']):
        problems.append('static field %s: only in the library (%s)' % (k, literal_text(c['static_fields'][k]['init'])))
    # starting values of the fields: the ActionScript's initialisers against the library's function
    init_body = list(c['init']['body']) if c['init'] else []
    if c['base']:
        head = '%s . %s . apply ( this , arguments ) ;' % (c['base'], c['base'])
        if ' '.join(texts(init_body[:len(head.split())])) == head:
            init_body = init_body[len(head.split()):]
        else:
            problems.append('starting values: the function does not begin by running the one of %s' % c['base'])
    body_row('starting values of the fields', instance_init, [], init_body, [], src['line'],
             c['init']['line'] if c['init'] else c['line'])
    # constructor
    js_ctor = c['methods'].get(name)
    if ctor is not None and js_ctor is not None:
        compare_function(qname, 'constructor', ctor, js_ctor, name, problems, result)
        whole_numbers('constructor', ctor, js_ctor)
    elif ctor is not None and ctor['params']:
        problems.append('constructor: parameters in the game, no constructor in the library')
    _d, js_body = strip_prologue(js_ctor['body']) if js_ctor else ({}, [])
    as_body = list(ctor['body']) if ctor is not None and ctor['body'] else []
    # the base constructor: ActionScript runs it by itself when the constructor does not name it
    base_has_ctor = False
    for anc in ancestors(name, as_bases):
        anc_src = next((r for r in ref.values() if r['name'] == anc and not r['interface']), None)
        if anc_src and any(mm['kind'] == 'method' and mm['name'] == anc and mm['body'] for mm in anc_src['members']):
            base_has_ctor = True
    if base and base_has_ctor and 'super' not in texts(as_body):
        as_body = [Tok('id', 'super', src['line'], False), Tok('op', '(', src['line'], False),
                   Tok('op', ')', src['line'], False), Tok('op', ';', src['line'], False)] + as_body
        result['counts']['base constructor run without being named'] += 1
    body_row('constructor', as_body, [p['name'] for p in ctor['params']] if ctor else [], js_body,
             js_ctor['params'] if js_ctor else [], ctor['line'] if ctor else src['line'],
             js_ctor['line'] if js_ctor else c['line'])
    # fields that the ActionScript declares without a value
    given = assigned_fields(init_body) | (assigned_fields(js_body) if js_ctor else set())
    for m in fields:
        if m['init'] is None and (m['type'] in NUMBER_TYPES or m['type'] == 'Boolean'):
            result['counts']['fields of a number or Boolean type declared without a value'] += 1
            if m['name'] not in given:
                result['fields_without_start'].append({'class': qname, 'field': m['name'], 'type': m['type'],
                                                       'static': False, 'line': m['line']})
    for p in problems:
        result['member_problems'].append({'class': qname, 'file': src['file'], 'problem': p})


def compare_function(qname, what, m, j, own, problems, result):
    """Parameters: names in order, and the default values (the library sets them at the start of the body)."""
    as_names = [p['name'] for p in m['params'] if not p['rest']]
    if as_names != j['params']:
        problems.append('%s: parameters (%s) in the game, (%s) in the library'
                        % (what, ', '.join(as_names), ', '.join(j['params'])))
        return
    defaults, _rest = strip_prologue(j['body'])
    for p in m['params']:
        if p['rest']:
            problems.append('%s: takes any number of values (...%s) in the game' % (what, p['name']))
            continue
        d = defaults.get(p['name'])
        if p['default'] is not None:
            result['defaults']['parameters with a default value'] += 1
            if d is None:
                problems.append('%s: parameter %s defaults to %s in the game, the library sets no default'
                                % (what, p['name'], literal_text(p['default'])))
            else:
                a = b2.canonical(list(p['default']), [], own, False)
                b = b2.canonical(list(d), [], own, False)
                if a != b:
                    problems.append('%s: parameter %s defaults to %s in the game, %s in the library'
                                    % (what, p['name'], literal_text(p['default']), literal_text(d)))
        elif d is not None:
            # a value the ActionScript requires; the library fills in something if it is left out
            result['defaults']['required parameters that the library gives a fallback'] += 1
            ok = (p['type'] in NUMBER_TYPES and texts(d) == ['0']) or (p['type'] == 'Boolean' and texts(d) == ['false'])
            if not ok:
                problems.append('%s: parameter %s (%s) has no default in the game, the library falls back to %s'
                                % (what, p['name'], p['type'], literal_text(d)))
    for k in defaults:
        if k not in as_names:
            problems.append('%s: the library sets a default for %s, which is not a parameter' % (what, k))


def compare_constants(lib, ref, game, result):
    """The numbers the static fields end up with. Game side: the ActionScript compiler works a constant
    expression out when it compiles (Phase 1 checked the results against the bytes of the SWF). Library
    side: the assignments run one after the other, in the order of the file."""
    by_name = {c['name']: c for q, c in ref.items() if q in game and not c['interface']}
    as_fields = {}
    for cname, c in by_name.items():
        for m in c['members']:
            if m['kind'] in ('var', 'const') and 'static' in m['mods']:
                as_fields[(cname, m['name'])] = m

    def as_value(cname, fname, depth=0):
        m = as_fields.get((cname, fname))
        if m is None or m['init'] is None or depth > 20:
            return None
        try:
            return number_value(m['init'], lambda k, n: as_value(k or cname, n, depth + 1))
        except (NotNumber, IndexError):
            return None

    js_values = {}
    known = set(lib['static_order'])
    for cname, fname in lib['static_order']:
        f = lib['classes'][cname]['static_fields'][fname]
        unset = []

        def lookup(k, n, cname=cname, unset=unset):
            key = (k or cname, n)
            if key in js_values:
                return js_values[key]
            if key in known:
                unset.append('%s.%s' % key)
                return UNDEFINED
            return None

        try:
            v = number_value(f['init'], lookup)
        except (NotNumber, IndexError):
            v = None
            # an expression that is not a number may still read a static field too early
            T = f['init']
            for k in range(len(T) - 2):
                if T[k].kind == 'id' and T[k + 1].text == '.' and (T[k].text, T[k + 2].text) in known \
                        and (T[k].text, T[k + 2].text) not in js_values and (k == 0 or T[k - 1].text != '.'):
                    unset.append('%s.%s' % (T[k].text, T[k + 2].text))
        js_values[(cname, fname)] = v if v is not None else 'object'
        for u in unset:
            result['read_before_set'].append({'class': cname, 'field': fname, 'line': f['line'], 'reads': u,
                                              'text': literal_text(f['init'])})
        if cname in by_name and (cname, fname) in as_fields:
            a = as_value(cname, fname)
            if a is not None or v is not None:
                result['constants'].append({'class': cname, 'field': fname, 'line': f['line'],
                                            'game': show_value(a), 'library': show_value(v),
                                            'same': a is not None and v is not None and same_number(a, v),
                                            'text': literal_text(f['init'])})


# ---------------------------------------------------------------------------------------------------

def load_known(root):
    """tools/box2dweb_differences.json says what is known about the differences:

    "library_edits": changes to box2d.js that make the library's code the code of the game. Each entry
        names the class and member (or the constant) it is for and carries line edits (line, the text
        expected on that line, the lines that take its place). The tool applies all of them to a copy and
        compares again: an entry holds only if its member differs without the edits and is the same with
        them. These edits are the list of changes for the copy of the library that goes into the port.
    "read": a body that is the same code written differently. Read by eye; carries the exact differences
        it was read for and no longer applies when they change.
    "accepted": differences in the set of classes that are left as they are, each with the reason."""
    path = os.path.join(root, *KNOWN_FILE)
    data = {}
    if os.path.isfile(path):
        with open(path, encoding='utf-8') as f:
            data = json.load(f)
    return {'library_edits': data.get('library_edits', []), 'read': data.get('read', []),
            'accepted': data.get('accepted', []), 'whole_numbers_read': data.get('whole_numbers_read', [])}


def apply_library_edits(js_path, target, known):
    with open(js_path, 'rb') as f:
        raw = f.read()
    newline = b'\r\n' if b'\r\n' in raw else b'\n'
    lines = raw.split(newline)
    edits = [e for entry in known['library_edits'] for e in entry['edits']]
    for edit in sorted(edits, key=lambda e: -e['line']):
        index = edit['line'] - 1
        found = lines[index].decode('utf-8', 'replace').strip() if 0 <= index < len(lines) else None
        if found != edit['expect']:
            raise SystemExit('ERROR: box2d.js line %d is %r, the edit expects %r' % (edit['line'], found, edit['expect']))
        lines[index:index + 1] = [x.encode('utf-8') for x in edit['replace']]
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, 'wb') as f:
        f.write(newline.join(lines))


def differs(r):
    return bool(r['sequence'] or r.get('strict') or r.get('conversions_only_game'))


def findings(result):
    """Everything a comparison reports as different, as a set (used to see what a planted fault adds)."""
    s = set()
    for r in result['bodies']:
        if differs(r):
            s.add(('body', r['class'], r['member'], tuple(r['sequence']), tuple(r.get('strict', [])),
                   tuple(r.get('conversions_only_game', []))))
    for p in result['member_problems']:
        s.add(('member', p['class'], p['problem']))
    for p in result['class_problems']:
        s.add(('class', p['class'], p['problem']))
    for c in result['constants']:
        if not c['same']:
            s.add(('constant', c['class'], c['field'], c['library']))
    for x in result['read_before_set']:
        s.add(('order', x['class'], x['field'], x['reads']))
    for x in result['read_problems']:
        s.add(('read', x, ''))
    for x in result['missing_classes']:
        s.add(('missing', x, ''))
    return s


def classify(result, patched, plain, known, changes):
    """Give every difference a status. -> number of things that are not accounted for"""
    read = {(r['class'], r['member']): r for r in known['read']}
    edits = {(e.get('class'), e.get('member')): e for e in known['library_edits'] if e.get('member')}
    constant_edits = {e['constant']: e for e in known['library_edits'] if e.get('constant')}
    accepted = {a['item']: a for a in known['accepted']}
    after = {(r['class'], r['member']): r for r in patched['bodies']}
    before_plain = {(r['class'], r['member']): r for r in plain['bodies']}
    game_changed = {(c['class'], c['member']) for c in changes['changed']}
    used = set()
    totals = collections.Counter()
    for r in result['bodies']:
        key = (r['class'], r['member'])
        totals['bodies'] += 1
        if key in game_changed:
            p = before_plain.get(key)
            r['game_change'] = True
            r['library_has_the_2_1a_code'] = p is not None and not differs(p)
        if not differs(r):
            r['status'] = 'same'
            totals['same'] += 1
            if r.get('brackets_same_as_written'):
                totals['same, brackets as written'] += 1
            continue
        r['status'] = 'OPEN'
        if key in read and read[key].get('sequence') == r['sequence'] and not r.get('strict'):
            r['status'] = 'same when read'
            r['reason'] = read[key]['reason']
            used.add(('read',) + key)
        elif key in edits and key in after and not differs(after[key]):
            r['status'] = 'made the same by an edit'
            r['edit'] = edits[key]
            used.add(('edit',) + key)
        totals[r['status']] += 1
    open_items = []
    for c in result['constants']:
        if c['same']:
            continue
        name = '%s.%s' % (c['class'], c['field'])
        c['status'] = 'OPEN'
        pc = next((x for x in patched['constants'] if x['class'] == c['class'] and x['field'] == c['field']), None)
        if name in constant_edits and pc is not None and pc['same']:
            c['status'] = 'made the same by an edit'
            c['edit'] = constant_edits[name]
            used.add(('constant', name))
        else:
            open_items.append('constant %s' % name)
    if patched['read_before_set']:
        open_items.append('with the edits, a constant is still read before it is set: %s'
                          % ', '.join('%(class)s.%(field)s' % x for x in patched['read_before_set']))
    for r in patched['bodies']:
        key = (r['class'], r['member'])
        if differs(r) and not (key in read and read[key].get('sequence') == r['sequence'] and not r.get('strict')):
            open_items.append('with the edits, %s, %s still differs' % key)
    for x in result['missing_classes']:
        item = 'missing class ' + x
        if item in accepted:
            used.add(('accepted', item))
        else:
            open_items.append(item)
    for x in sorted(result['replaced_classes']):
        item = 'replaced class ' + x
        if item in accepted:
            used.add(('accepted', item))
        else:
            open_items.append(item)
    for p in result['member_problems'] + result['class_problems']:
        open_items.append('%s: %s' % (p['class'], p['problem']))
    for p in result['read_problems']:
        open_items.append('could not be read: %s' % p)
    for r in result['bodies']:
        if r['status'] == 'OPEN':
            open_items.append('%s, %s' % (r['class'], r['member']))
    stale = []
    for key in read:
        if ('read',) + key not in used:
            stale.append('read: %s, %s' % key)
    for key in edits:
        if ('edit',) + key not in used:
            stale.append('edit: %s, %s' % key)
    for name in constant_edits:
        if ('constant', name) not in used:
            stale.append('edit: constant %s' % name)
    for item in accepted:
        if ('accepted', item) not in used:
            stale.append('accepted: %s' % item)
    whole = {(x['class'], x['member'], x['target']): x for x in known['whole_numbers_read']}
    for x in result['uncut']:
        key = (x['class'], x['member'], x['target'])
        if key in whole:
            x['reason'] = whole[key]['reason']
            used.add(('whole',) + key)
        else:
            open_items.append('not cut off to a whole number: %s, %s, %s' % key)
    for key in whole:
        if ('whole',) + key not in used:
            stale.append('whole_numbers_read: %s, %s, %s' % key)
    result['accepted'] = [accepted[i] for i in sorted(accepted) if ('accepted', i) in used]
    result['open'] = open_items
    result['stale_entries'] = stale
    result['totals'] = dict(totals)
    for k in ('same', 'same, brackets as written', 'same when read', 'made the same by an edit', 'OPEN'):
        result['totals'].setdefault(k, 0)
    result['edits'] = known['library_edits']
    result['with_the_edits'] = {
        'bodies that differ': sum(1 for r in patched['bodies'] if differs(r)),
        'of them same when read': sum(1 for r in patched['bodies'] if differs(r)
                                      and (r['class'], r['member']) in read),
        'constants that differ': sum(1 for c in patched['constants'] if not c['same']),
        'constants read before they are set': len(patched['read_before_set'])}
    return len(open_items) + len(stale)


# ---------------------------------------------------------------------------------------------------
# Planted faults: (text in box2d.js, replacement, what, kind of finding expected, class, member or field)

FAULTS = [
    ('Box2D.Common.b2Settings.b2_linearSlop = 0.005;', 'Box2D.Common.b2Settings.b2_linearSlop = 0.006;',
     'a constant changed', 'constant', 'b2Settings', 'b2_linearSlop'),
    ('Box2D.Common.b2Settings.b2_toiSlop = 8.0 * b2Settings.b2_linearSlop;',
     'Box2D.Common.b2Settings.b2_toiSlop = 8.0 * b2Settings.b2_timeToSleep;',
     'a constant made to read another constant that is set later', 'order', 'b2Settings', 'b2_toiSlop'),
    ('return a.x * b.x + a.y * b.y;', 'return a.x * b.x - a.y * b.y;',
     'an operator changed in a method', 'body', 'Box2D.Common.Math.b2Math', 'Dot'),
    ('var v = new b2Vec2(a.x - b.x, a.y - b.y);', 'var v = new b2Vec2(b.x - a.x, a.y - b.y);',
     'two operands swapped: same names, numbers and operators, another order', 'body',
     'Box2D.Common.Math.b2Math', 'SubtractVV'),
    ('return a.x * b.y - a.y * b.x;', 'return a.x * (b.y - a.y) * b.x;',
     'brackets added that change the grouping: same names and operators in the same order', 'body',
     'Box2D.Common.Math.b2Math', 'CrossVV'),
    ('b2Body.prototype.GetAngle = function', 'b2Body.prototype.GetAngleX = function',
     'a method renamed', 'member', 'Box2D.Dynamics.b2Body', 'GetAngle'),
    ('if (transform === undefined) transform = null;', 'if (transform === undefined) transform = new b2Transform();',
     'the default value of a parameter changed', 'member', 'Box2D.Dynamics.b2World', 'QueryShape'),
    ('this.m_xf = new b2Transform();', '',
     'the starting value of a field removed', 'body', 'Box2D.Dynamics.b2Body', 'starting values'),
    ('this.m_xf.R.Set(angle);', 'this.m_xf.R.Set(angle);\n      this.m_xf.R.Set(angle);',
     'a statement written twice', 'body', 'Box2D.Dynamics.b2Body', 'SetPositionAndAngle'),
    ('this.m_contactManager.m_world = this;', 'this.m_contactManager.m_broadPhase = this;',
     'another field assigned in the constructor', 'body', 'Box2D.Dynamics.b2World', 'constructor'),
    ('this.m_vertices[parseInt(i + 1)]', 'this.m_vertices[i + 1]',
     'a conversion to a whole number removed where the game has one', 'body',
     'Box2D.Collision.Shapes.b2PolygonShape', 'ComputeMass'),
    ('Box2D.inherit(b2CircleShape, Box2D.Collision.Shapes.b2Shape);',
     'Box2D.inherit(b2CircleShape, Box2D.Collision.Shapes.b2PolygonShape);',
     'another base class', 'member', 'Box2D.Collision.Shapes.b2CircleShape', 'base class'),
]


def plant_faults(root, game_source, js_path, folder, baseline):
    with open(js_path, 'rb') as f:
        data = f.read()
    for old, new, _label, _kind, _c, _m in FAULTS:
        if data.count(old.encode('utf-8')) != 1:
            raise SystemExit('ERROR: cannot plant a fault: %r occurs %d times in box2d.js'
                             % (old, data.count(old.encode('utf-8'))))
        data = data.replace(old.encode('utf-8'), new.encode('utf-8'))
    os.makedirs(folder)
    target = os.path.join(folder, 'box2d.js')
    with open(target, 'wb') as f:
        f.write(data)
    result = compare(root, game_source, target)
    new_findings = findings(result) - findings(baseline)
    rows = []
    for old, new, label, kind, cname, member in FAULTS:
        hits = [x for x in new_findings if x[0] == kind and x[1] == cname and member in ' '.join(str(y) for y in x[2:])]
        text = ''
        if hits:
            h = sorted(hits, key=str)[0]
            parts = ['; '.join(y) if isinstance(y, tuple) else str(y) for y in h[2:] if y and y != ()]
            text = '; '.join(parts)[:220]
        rows.append({'fault': label, 'change': '%s  ->  %s' % (old, new.replace('\n      ', ' ') or 'nothing'),
                     'expected': '%s, %s %s' % (kind, cname, member), 'reported': bool(hits), 'as': text})
    return rows


# ---------------------------------------------------------------------------------------------------
# Report

def sha256_file(path):
    import hashlib
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()


def short(qname):
    return qname[len('Box2D.'):] if qname.startswith('Box2D.') else qname


def md(text):
    return str(text).replace('|', '\\|').replace('\n', ' ')


def edit_lines(entry):
    out = []
    for e in entry['edits']:
        out.append('- Line %d, `%s`, becomes:' % (e['line'], e['expect']))
        out.append('')
        out.append('  ```javascript')
        out += ['  ' + x for x in e['replace']]
        out.append('  ```')
    return out


def write_report(root, report_dir, js_path, result, fault_rows):
    os.makedirs(report_dir, exist_ok=True)
    t = result['totals']
    lib = result['library']
    bodies = result['bodies']
    cons = result['constants']
    missed = [r for r in fault_rows if not r['reported']]
    complete = not result['open'] and not result['stale_entries'] and not missed
    edited = [r for r in bodies if r['status'] == 'made the same by an edit']
    read_rows = [r for r in bodies if r['status'] == 'same when read']
    fields = result['fields_without_start']
    never_set = [f for f in fields if f['type'] in WHOLE and not f['uses'].get('write')
                 and any(f['uses'].get(k) for k in ('arithmetic', 'relational', 'equality', 'passed on'))]
    L = []
    w = L.append
    w('# box2dweb against the Box2D in the game')
    w('')
    w('Generated by `tools/box2dweb_compare.py`. Do not edit; run the tool again.')
    w('')
    if complete:
        w('**Result: the code of box2dweb 2.1.0-b is the code of the game\'s Box2D in %d of %d method bodies, '
          'with the same grouping of operations. %d bodies differ and %d constant differs; %d edits to `box2d.js` '
          '(listed below, applied and checked by the tool) make the library\'s code equal to the game\'s. '
          'Apart from the code, the library gives %d fields no starting value where the game starts them at 0 or '
          'false; %d of them are counters that are never set and are therefore NaN in the library.**'
          % (t['same'], t['bodies'], t['made the same by an edit'] + t['same when read'],
             sum(1 for c in cons if not c['same']), len(result['edits']),
             sum(1 for f in fields if f['type'] != 'Number'), len(never_set)))
    else:
        w('**Result: NOT finished.** %d things are not accounted for, %d entries no longer apply, %d planted '
          'faults were not reported.' % (len(result['open']), len(result['stale_entries']), len(missed)))
        for x in result['open']:
            w('- open: ' + md(x))
        for x in result['stale_entries']:
            w('- no longer applies: ' + md(x))
    w('')
    w('## What was compared, and how')
    w('')
    w('- The library: `box2d.js` of the npm package `box2dweb` 2.1.0-b, %d bytes, %d lines, SHA-256 `%s`. '
      'Its version string is "%s". It starts with the zlib notice: %s.'
      % (lib['bytes'], lib['lines'], sha256_file(js_path), lib['version'], 'yes' if lib['zlib_notice'] else 'no'))
    w('- The game: the ActionScript source of Box2DFlash 2.1a with the game\'s two changes applied '
      '(`tools/box2d_game_changes.json`). Phase 1 showed that this is the code inside the game '
      '(`reports/box2d/box2d-vs-upstream.md`). Only the %d classes that the game contains are compared; the '
      'list comes from the bytes of the SWF.' % result['game_classes'])
    w('- `box2d.js` was made from the ActionScript by a converter program. It keeps the names of classes, '
      'methods, parameters and local variables, so the two texts can be compared name by name.')
    w('- Nothing was run. Both sides are read as text.')
    w('')
    w('The comparisons:')
    w('')
    w('1. **Classes**: which exist, base class, interfaces, and that the constructor of the base class is run.')
    w('2. **Members**: methods by name, static or not; parameters by name and order; default values of '
      'parameters; getters and setters; the starting values of fields and static fields.')
    w('3. **Constants**: the number each static field ends up with. In the game the compiler works a constant '
      'expression out (Phase 1 checked the results against the bytes of the SWF). In the library the '
      'assignments run one after the other when the file is loaded; a constant that is read before it is set '
      'is `undefined` at that moment.')
    w('4. **Method bodies, statement by statement.** Both texts are reduced to the same form (member names, '
      'parameters by position, local variables numbered by first appearance, numbers, texts, operators, in the '
      'order written) after what the converter did has been undone (listed under "What the converter does").')
    w('5. **Grouping.** For the bodies that are the same in comparison 4, the texts are compared again with '
      'all their brackets, after taking away on both sides the pairs of round brackets that do not change how '
      'an expression is read (every operator inside binds more tightly than the operators next to the pair). '
      'So a bracket that moves or disappears and changes the order of a calculation is seen.')
    w('6. **Starting values that JavaScript does not give.** ActionScript starts a field or local variable of '
      'type int or uint at 0, a Number at NaN, a Boolean at false. In JavaScript all of them start as '
      '`undefined` unless the code sets them.')
    w('7. **Whole numbers.** ActionScript cuts the fraction off when a value goes into an int or uint. '
      'JavaScript does not; the library has to write `parseInt(...)`.')
    w('')
    w('| What | Count |')
    w('|---|---:|')
    w('| Classes of the game | %d |' % result['game_classes'])
    w('| ... compared | %d |' % result['classes_compared'])
    w('| ... not in the library | %d |' % len(result['missing_classes']))
    w('| ... defined twice in the library, not compared | %d |' % len(result['replaced_classes']))
    w('| Classes only in the library (not in the game) | %d |' % len(result['extra_classes']))
    w('| Differences in classes and members | %d |' % (len(result['member_problems']) + len(result['class_problems'])))
    w('| Fields compared | %d |' % result['counts'].get('fields', 0))
    w('| Parameters with a default value, all the same | %d |' % result['defaults'].get('parameters with a default value', 0))
    w('| Static fields with a starting value compared | %d |' % result['counts'].get('static starting values compared', 0))
    w('| Number constants worked out on both sides | %d |' % len(cons))
    w('| ... the same | %d |' % sum(1 for c in cons if c['same']))
    w('| ... **differ** | %d |' % sum(1 for c in cons if not c['same']))
    w('| Method bodies compared (constructors and the starting values of the fields included) | %d |' % t['bodies'])
    w('| ... the same, statement by statement and in grouping | %d |' % t['same'])
    w('| ...... of them with every bracket as written | %d |' % t['same, brackets as written'])
    w('| ... differ, read by eye: same code written differently | %d |' % t['same when read'])
    w('| ... **differ; an edit to the library makes them the same** | %d |' % t['made the same by an edit'])
    w('| ... differ, not accounted for | %d |' % t['OPEN'])
    w('')
    w('## The edits that make the library\'s code the code of the game (%d)' % len(result['edits']))
    w('')
    w('Each edit is given as line edits to `box2d.js`. The tool applied all of them to a copy and compared '
      'again. With the edits: %d bodies differ (%d of them are the ones read by eye below), %d constants differ, '
      '%d constants are read before they are set.'
      % (result['with_the_edits']['bodies that differ'], result['with_the_edits']['of them same when read'],
         result['with_the_edits']['constants that differ'], result['with_the_edits']['constants read before they are set']))
    w('')
    for n, e in enumerate(result['edits'], 1):
        where = '`%s`, %s' % (e['class'], e['member']) if e.get('member') else 'constant `%s`' % e['constant']
        w('### %d. %s' % (n, where))
        w('')
        w(e['what'])
        w('')
        row = next((r for r in bodies if e.get('member') and r['class'] == e['class'] and r['member'] == e['member']), None)
        if row is not None and row.get('game_change'):
            w('This is one of the two changes of the game. Compared with the unchanged 2.1a source the '
              'library\'s body is %s.' % ('the same: the library has the 2.1a code here'
                                           if row.get('library_has_the_2_1a_code') else 'different too'))
            w('')
        L.extend(edit_lines(e))
        w('')
    w('## Same code, written differently (%d)' % len(read_rows))
    w('')
    w('Read by eye, library text next to ActionScript text. Each entry holds only for the exact differences '
      'recorded with it in `tools/box2dweb_differences.json`.')
    w('')
    for r in read_rows:
        w('- `%s`, %s (`box2d.js` line %d): %s' % (short(r['class']), r['member'], r['js_line'], r['reason']))
    w('')
    w('## Classes')
    w('')
    for a in result['accepted']:
        w('- **%s**: %s' % (a['item'], a['reason']))
    w('- Only in the library, %d: %s. These are classes of Box2DFlash that the game does not contain (the '
      'ActionScript compiler leaves out what a program does not use), plus `b2internal`, which is the namespace.'
      % (len(result['extra_classes']), ', '.join('`%s`' % x for x in result['extra_classes'])))
    w('- Base classes and interfaces: no difference. Where the ActionScript runs the constructor of the base '
      'class without naming it (%d classes), the library calls it too.'
      % result['counts'].get('base constructor run without being named', 0))
    w('')
    w('## Constants')
    w('')
    diff = [c for c in cons if not c['same']]
    w('%d number constants were worked out on both sides; %d are the same.' % (len(cons), len(cons) - len(diff)))
    w('')
    if diff:
        w('| Constant | In the game | In the library | Library text | Status |')
        w('|---|---|---|---|---|')
        for c in diff:
            w('| `%s.%s` | %s | %s | `%s` (line %d) | %s |' % (c['class'], c['field'], c['game'], c['library'],
                                                          md(c['text']), c['line'], c.get('status', '')))
        w('')
    for x in result['read_before_set']:
        w('- `%s.%s` (line %d) reads `%s` before that one is set, so it is worked out with `undefined`.'
          % (x['class'], x['field'], x['line'], x['reads']))
    w('')
    w('## Starting values that the library does not give')
    w('')
    by_type = collections.Counter(f['type'] for f in fields)
    w('The game declares %d fields of a number or Boolean type without a value. The library sets %d of them '
      'in the constructor or with the other starting values. %d it does not set: %s.'
      % (result['counts'].get('fields of a number or Boolean type declared without a value', 0) +
         sum(1 for f in fields if f['static']),
         result['counts'].get('fields of a number or Boolean type declared without a value', 0) +
         sum(1 for f in fields if f['static']) - len(fields), len(fields),
         ', '.join('%d %s' % (v, k) for k, v in sorted(by_type.items()))))
    w('')
    w('- **Number (%d fields)**: NaN in the game, `undefined` in the library. In calculations and comparisons '
      'the two behave alike (the result is NaN or false). No difference is expected from these.' % by_type.get('Number', 0))
    w('- **int, uint, Boolean (%d fields)**: 0 or false in the game, `undefined` in the library. `undefined` '
      'counts as 0 in bit operations and as false in a test, but it is not equal to 0 or false, and adding to '
      'it gives NaN. Whether that matters depends on whether the field is set before it is first read, which '
      'this comparison cannot tell. The table says how the library reads each of these fields anywhere.'
      % (len(fields) - by_type.get('Number', 0)))
    w('')
    if never_set:
        w('**Never set anywhere in the library, and counted up or handed on** (so they are NaN where the game '
          'has a number): %s. They are counters; nothing in Box2D decides anything by them.'
          % ', '.join('`%s.%s`' % (short(f['class']), f['field']) for f in never_set))
        w('')
    w('| Field | Type | Read where undefined is not 0 / false | All uses |')
    w('|---|---|---|---|')
    for f in fields:
        if f['type'] == 'Number':
            continue
        w('| `%s.%s`%s | %s | %s | %s |' % (short(f['class']), f['field'], ' (static)' if f['static'] else '',
                                          f['type'], ', '.join(f['can_differ']) or 'no',
                                          ', '.join('%s %d' % kv for kv in sorted(f['uses'].items()))))
    w('')
    w('How to read "all uses": bit = operand of `& | ^ ~ << >>`; truth = tested as true or false; arithmetic, '
      'relational, equality = used with `+ - * / ++`, `< >`, `== !=`; passed on = assigned, handed to a function, '
      'returned or used as an index; write = given a value. The counts are by field name over the whole library, '
      'so fields of the same name in different classes are counted together.')
    w('')
    c = result['counts']
    w('**Local variables.** The game declares %d local variables of type Number, %d of type int and %d of type '
      'uint without a value. The library gives all of them 0. For int and uint that is what ActionScript does. '
      'For Number the game has NaN; %d methods read such a variable before setting it (first appearance in the '
      'text is not an assignment)%s'
      % (c.get('local variables of type Number declared without a value', 0),
         c.get('local variables of type int declared without a value', 0),
         c.get('local variables of type uint declared without a value', 0), len(result['locals_without_start']),
         '.' if not result['locals_without_start'] else ':'))
    for x in result['locals_without_start']:
        w('- `%s`, %s: %s' % (short(x['class']), x['member'], ', '.join(x['names'])))
    w('')
    w('## Whole numbers')
    w('')
    convs = result['conversions']
    assigned = [x for x in convs if x['kind'] != 'expression']
    w('- The library has %d conversions (`parseInt`, `Box2D.parseUInt`) in the compared methods. %d stand where '
      'a value is assigned or returned; in all %d of these the target is of type int or uint in the game: %s. '
      'The other %d stand inside an expression, at places where the game has `int(...)` or `uint(...)` too.'
      % (len(convs), len(assigned), sum(1 for x in assigned if x['ok']),
         'yes' if all(x['ok'] for x in assigned) else 'NO', len(convs) - len(assigned)))
    only_game = sum(len(r.get('conversions_only_game', [])) for r in bodies)
    w('- Conversions that the game writes out and the library lacks: %d.' % only_game)
    w('- Places where the game puts a value into an int or uint that is not a whole number for sure (a '
      'division, a Number, a result of unknown type), and the library cuts it off as well: %d.' % len(result['cut']))
    w('- Such places where the library does **not** cut it off: %d.' % len(result['uncut']))
    for x in result['uncut']:
        w('  - `%s`, %s (`box2d.js` line %d): `%s`. %s' % (short(x['class']), x['member'], x['js_line'],
                                                         md(x['text']), x.get('reason', '')))
    w('- `parseInt` is not the same as ActionScript\'s `int()` for every value: it turns the number into text '
      'first, so a number below 0.000001 or above 1e21 gives a wrong result, and NaN stays NaN where `int()` '
      'gives 0. `Box2D.parseUInt` is `Math.abs(parseInt(v))`, where `uint()` of a negative number wraps around. '
      'In all %d places above the value is a whole number already, so this does not come into play.' % len(assigned))
    w('- Not checked: values handed to a parameter of type int, and whole numbers that leave the range of an '
      'int (ActionScript wraps them around, JavaScript does not).')
    w('')
    w('## What the converter does')
    w('')
    w('These are undone before the comparison, or allowed for. Counts are occurrences in the compared code.')
    w('')
    n = result['notes']
    d = result['defaults']
    w('| In the ActionScript | In `box2d.js` | Count |')
    w('|---|---|---:|')
    w('| a field of the own object, `m_x` | `this.m_x` | everywhere |')
    w('| types (`var a:Number`, `function f(a:int):void`) | none | everywhere |')
    w('| field with a starting value, `var m_xf:b2Transform = new b2Transform();` | a function `Class.Class` that '
      'sets all of them; it runs before the constructor, base class first | %d classes |' % result['classes_compared'])
    w('| static field with a starting value | an assignment in a list that runs after all classes are defined | %d |'
      % c.get('static starting values compared', 0))
    w('| parameter with a default value | `if (p === undefined) p = value;` at the start | %d |'
      % d.get('parameters with a default value', 0))
    w('| required parameter of a number or Boolean type | the same line with 0 or false | %d |'
      % d.get('required parameters that the library gives a fallback', 0))
    w('| `var x:Number;` (also int, uint) | `var x = 0;` | %d |'
      % sum(c.get('local variables of type %s declared without a value' % k, 0) for k in NUMBER_TYPES))
    w('| value going into an int or uint | `parseInt(...)`, `Box2D.parseUInt(...)` | %d |' % len(assigned))
    w('| `x as T` | `(x instanceof T ? x : null)` | %d |' % (n.get('as', 0)))
    w('| `x is T` | `Box2D.is(x, T)` or `x instanceof T` | %d |' % (n.get('Box2D.is', 0) + n.get('instanceof', 0)))
    w('| `super.f(a)`, `super(a)` | `this.__super.f.call(this, a)` | %d |' % n.get('super', 0))
    w('| `new Vector.<Number>(n)` | `new Vector_a2j_Number(n)`, a list filled with 0 | all |')
    w('| `new Vector.<T>(n)` | `new Vector(n)`, which is `Array` | all |')
    w('| `for each (var x in list)` | a loop over an index `i` | %d |' % c.get('for each loops', 0))
    w('| a function written inside a method, using fields | `var __this = this;` and `__this.m_x` | %d methods |'
      % n.get('__this', 0))
    w('| a method handed over as a value | `Box2D.generateCallback(this, this.f)` | %d |' % n.get('generateCallback', 0))
    w('| `x &&= e` | `x = x && e` | %d |' % c.get('&&= and ||=', 0))
    w('| a negative value, `-a * b` | in a pair of brackets, `(-a * b)`; the pair never changes the grouping '
      '(comparison 5) | many |')
    w('| a getter or setter | `Object.defineProperty(...)` | all |')
    w('')
    w('## Test of this comparison: planted faults')
    w('')
    w('A copy of `box2d.js` was changed in %d known places and compared again. Each change has to be reported '
      'at its place.' % len(fault_rows))
    w('')
    w('| Planted fault | Change | Reported | As |')
    w('|---|---|---|---|')
    for r in fault_rows:
        w('| %s | `%s` | %s | %s |' % (md(r['fault']), md(r['change']), 'yes' if r['reported'] else '**NO**', md(r['as'])))
    w('')
    w('## What this comparison does not show')
    w('')
    w('- **Behaviour.** Nothing was run. Equal code does not prove equal results: JavaScript and the Flash '
      'player both calculate with 64-bit numbers, but `Math.sin`, `Math.cos`, `Math.atan2`, `Math.pow` and the '
      'like may differ in the last digit between engines. That is for the tests of Phase 4.')
    w('- **Set before first read.** For the fields in the table above the comparison cannot tell whether the '
      'code sets them before it reads them.')
    w('- **Lists.** An ActionScript `Vector` refuses to read or write beyond its end; a JavaScript `Array` gives '
      '`undefined` or grows. Not compared.')
    w('- **The classes that are not compared** (see "Classes").')
    w('- **Comparison 4 leaves out**: types, `this`, and the words `if`, `else`, `while`, `return`, `continue`. '
      'Comparison 5 closes the gap for brackets, but only for bodies that are the same in comparison 4.')
    w('- **`@types/box2d`** (the TypeScript descriptions) is not compared here.')
    w('- The 12 method bodies of Phase 1 that were read by eye against the decompiled code rest on that reading.')
    w('')
    with open(os.path.join(report_dir, 'box2dweb-vs-game.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(L) + '\n')
    out = dict(result)
    out.pop('facts', None)
    for k in ('notes', 'counts', 'defaults'):
        out[k] = dict(out[k])
    out['planted_faults'] = fault_rows
    out['complete'] = complete
    with open(os.path.join(report_dir, 'box2dweb-vs-game.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(out, f, indent=1, sort_keys=True)
        f.write('\n')
    return complete


def main():
    args = sys.argv[1:]
    write_edited = None
    if '--write-edited' in args:
        k = args.index('--write-edited')
        if k + 1 >= len(args):
            raise SystemExit(__doc__)
        write_edited = os.path.abspath(args[k + 1])
        del args[k:k + 2]
    if len(args) != 5:
        raise SystemExit(__doc__)
    root, source_dir, js_path, report_dir, scratch = (os.path.abspath(a) for a in args)
    if write_edited is not None and (os.path.exists(write_edited)
                                     or not os.path.normcase(write_edited).startswith(os.path.normcase(root) + os.sep)
                                     or not os.path.isdir(os.path.dirname(write_edited))):
        raise SystemExit('ERROR: --write-edited needs a file name that does not exist yet, in an existing folder '
                         'inside the project')
    parts = os.path.normcase(scratch).replace('\\', '/').split('/')
    inside = os.path.normcase(scratch).startswith(os.path.normcase(root) + os.sep)
    if 'scratch' not in parts or not inside or os.path.exists(scratch):
        raise SystemExit('ERROR: the scratch folder has to be a new folder below a folder named "scratch" '
                         'inside the project')
    if not os.path.isdir(os.path.join(source_dir, b2.PACKAGE)):
        raise SystemExit('ERROR: no folder %s in %s' % (b2.PACKAGE, source_dir))
    if not os.path.isfile(js_path):
        raise SystemExit('ERROR: not found: %s' % js_path)
    changes = b2.load_changes(root)
    known = load_known(root)
    os.makedirs(scratch)
    try:
        game_source = os.path.join(scratch, 'game', 'Source')
        b2.apply_changes(source_dir, game_source, changes)
        result = compare(root, game_source, js_path)
        plain = compare(root, source_dir, js_path)
        edited_js = os.path.join(scratch, 'edited', 'box2d.js')
        apply_library_edits(js_path, edited_js, known)
        patched = compare(root, game_source, edited_js)
        open_ = classify(result, patched, plain, known, changes)
        if write_edited is not None:
            if open_:
                raise SystemExit('ERROR: not every difference is accounted for; the edited file is not written')
            shutil.copyfile(edited_js, write_edited)
            say('edited copy written: %s, sha256 %s' % (write_edited, sha256_file(write_edited)))
        fault_rows = plant_faults(root, game_source, js_path, os.path.join(scratch, 'faults'), result)
    finally:
        shutil.rmtree(scratch, ignore_errors=True)
    complete = write_report(root, report_dir, js_path, result, fault_rows)
    t = result['totals']
    say('classes of the game %d, compared %d, not in the library %d, defined twice %d, only in the library %d'
        % (result['game_classes'], result['classes_compared'], len(result['missing_classes']),
           len(result['replaced_classes']), len(result['extra_classes'])))
    say('method bodies %d: same %d (brackets as written %d), same when read %d, made the same by an edit %d, open %d'
        % (t['bodies'], t['same'], t['same, brackets as written'], t['same when read'],
           t['made the same by an edit'], t['OPEN']))
    cons = result['constants']
    say('number constants %d: same %d, differ %d' % (len(cons), sum(1 for x in cons if x['same']),
                                                     sum(1 for x in cons if not x['same'])))
    say('with the %d edits: %s' % (len(known['library_edits']), result['with_the_edits']))
    for x in result['open']:
        say('open: ' + x)
    for x in result['stale_entries']:
        say('entry of %s that no longer applies: %s' % ('/'.join(KNOWN_FILE), x))
    missed = [r['fault'] for r in fault_rows if not r['reported']]
    say('planted faults: %d, reported %d' % (len(fault_rows), len(fault_rows) - len(missed)))
    for m in missed:
        say('  NOT reported: ' + m)
    say('result: %s; report: %s' % ('every difference is accounted for' if complete and not open_ else 'NOT finished',
                                    os.path.join(report_dir, 'box2dweb-vs-game.md')))
    return 0 if complete and not open_ and not missed else 1


if __name__ == '__main__':
    sys.exit(main())
