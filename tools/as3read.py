"""as3read.py - read decompiled ActionScript 3 source into classes, members and tokens.

Used by the Phase 2 census (tools/code_census.py). It builds on the reader of tools/box2d_compare.py and
reads what that one stops at:
  - regular expression literals (/\\d+/g) where an expression may start;
  - names the obfuscated portal code carries (#1, #653);
  - statements directly in a class body (static initialisers), kept as members of kind 'static-init';
  - Flash metadata ([Embed(...)], [Event(...)]) and 'use namespace'.

The files are read as text, never run. A file that still cannot be read is reported with the reason.
"""
import collections
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import box2d_compare as b2  # noqa: E402

MAX_SOURCE = 2 * 1024 * 1024

TOKEN = re.compile(r'''
  (?P<ws>\s+)
 |(?P<lc>//[^\n]*)
 |(?P<bc>/\*.*?\*/)
 |(?P<num>0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)
 |(?P<id>[A-Za-z_$][A-Za-z0-9_$]*(?:\#\d+)?|\#\d+)
 |(?P<str>"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')
 |(?P<op>>>>=|\.\.\.|===|!==|>>>|<<=|>>=|&&=|\|\|=|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|/=|%=|&=|\|=|\^=|<<|>>|::|\.<|[{}()\[\];,.:?~!<>=+\-*/%&|^@])
''', re.X | re.S)
REGEX = re.compile(r'/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n\[])+/[gimsx]*')
# after these a / starts a regular expression, not a division
REGEX_AFTER_WORDS = {'return', 'case', 'in', 'typeof', 'delete', 'throw', 'else', 'do', 'void', 'new', 'is', 'as',
                     'instanceof'}
NOT_AFTER_OPS = {')', ']', '}', '++', '--'}

Tok = b2.Tok
SourceError = b2.SourceError
match = b2.match
parse_type = b2.parse_type
parse_params = b2.parse_params


def regex_may_start(out):
    if not out:
        return True
    p = out[-1]
    if p.kind == 'op':
        return p.text not in NOT_AFTER_OPS
    if p.kind == 'id':
        return p.text in REGEX_AFTER_WORDS
    return False


def lex(text, where):
    out = []
    pos = 0
    line = 1
    nl = True
    n = len(text)
    while pos < n:
        if text[pos] == '/' and not text.startswith('//', pos) and not text.startswith('/*', pos) and regex_may_start(out):
            m = REGEX.match(text, pos)
            if m:
                out.append(Tok('regex', m.group(), line, nl))
                nl = False
                pos = m.end()
                continue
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


def statement_end(T, j, end):
    """Index of the ; that ends the statement starting at j (or of the closing } of a block statement)."""
    depth = 0
    k = j
    while k < end:
        x = T[k]
        if x.kind == 'op':
            if x.text in b2.OPEN:
                depth += 1
            elif x.text in b2.CLOSE:
                depth -= 1
                if depth == 0 and x.text == '}' and T[j].text in ('if', 'for', 'while', 'with', 'switch', 'try', '{'):
                    nxt = T[k + 1].text if k + 1 < end else ''
                    if nxt not in ('else', 'catch', 'finally'):
                        return k
            elif x.text == ';' and depth == 0:
                return k
        k += 1
    return end - 1


def parse_members(T, start, end, where):
    members = []
    mods = []
    j = start
    while j < end:
        t = T[j]
        if t.kind == 'op' and t.text == ';':
            mods = []
            j += 1
        elif t.kind == 'op' and t.text == '[' and not mods:
            close = match(T, j)                              # metadata: [Embed(source=...)]
            members.append({'kind': 'metadata', 'name': T[j + 1].text if j + 1 < close else '', 'tokens': T[j + 1:close],
                            'line': t.line, 'mods': []})
            j = close + 1
        elif t.kind == 'id' and t.text in ('var', 'const'):
            kind = t.text
            j += 1
            while True:
                if T[j].kind != 'id':
                    raise SourceError('%s, line %d: a name was expected after %s' % (where, T[j].line, kind))
                name, line = T[j].text, T[j].line
                j += 1
                typ = '*'
                typed = False
                if j < end and T[j].text == ':':
                    typ, j = parse_type(T, j + 1)
                    typed = True
                init = None
                if j < end and T[j].kind == 'op' and T[j].text == '=':
                    j += 1
                    first = j
                    depth = 0
                    while j < end:
                        x = T[j]
                        if depth == 0 and ((x.kind == 'op' and x.text in (',', ';'))
                                           or (x.nl and j > first and b2.starts_declaration(T, j, end))):
                            break
                        if x.kind == 'op' and x.text in b2.OPEN:
                            depth += 1
                        elif x.kind == 'op' and x.text in b2.CLOSE:
                            depth -= 1
                        j += 1
                    init = T[first:j]
                members.append({'kind': kind, 'name': name, 'mods': list(mods), 'type': typ, 'typed': typed,
                                'init': init, 'line': line})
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
        elif t.kind == 'id' and t.text == 'namespace' and j + 1 < end and T[j + 1].kind == 'id':
            # private namespace x;  - in the bytecode a static constant of type Namespace
            k = j + 2
            init = None
            if k < end and T[k].text == '=':
                init = T[k + 1:k + 2]
                k += 2
            members.append({'kind': 'const', 'name': T[j + 1].text, 'mods': list(mods) + ['static'], 'type': '*',
                            'typed': True, 'init': init, 'line': t.line, 'namespace': True})
            mods = []
            j = k
        elif t.kind == 'id' and t.text in ('import', 'include'):
            while j < end and not (T[j].kind == 'op' and T[j].text == ';'):
                j += 1
        elif t.kind == 'id' and t.text == 'use' and j + 1 < end and T[j + 1].text == 'namespace':
            while j < end and not (T[j].kind == 'op' and T[j].text == ';'):
                j += 1
        elif t.kind == 'id' and b2.starts_declaration(T, j, end):
            mods.append(t.text)                              # a modifier, or a namespace used as one
            j += 1
        else:
            k = statement_end(T, j, end)                     # a statement in the class body: runs once, statically
            members.append({'kind': 'static-init', 'name': '(class body)', 'mods': ['static'], 'body': T[j:k + 1],
                            'line': t.line})
            mods = []
            j = k + 1
    return members


def parse_file(path, where):
    """-> {'package', 'imports': [qualified names], 'classes': [...], 'text', 'tokens'}"""
    size = os.path.getsize(path)
    if size > MAX_SOURCE:
        raise SourceError('%s: %d bytes is too large for a source file' % (where, size))
    with open(path, 'rb') as f:
        raw = f.read()
    text = raw.decode('utf-8-sig', 'replace')
    T = lex(text, where)
    out = {'package': '', 'imports': [], 'classes': [], 'functions': [], 'variables': [], 'text': text, 'tokens': T,
           'file': where}
    i = 0
    n = len(T)
    package = ''
    package_end = -1
    while i < n:
        t = T[i]
        if i > package_end:
            package = ''                                     # classes after the package block are top level
        if t.kind == 'id' and t.text == 'package' and (i == 0 or T[i - 1].text != '.'):
            i += 1
            parts = []
            while T[i].text != '{':
                parts.append(T[i].text)
                i += 1
            package = out['package'] = ''.join(parts)
            package_end = match(T, i)
            i += 1
        elif t.kind == 'id' and t.text == 'import' and (i == 0 or T[i - 1].text != '.'):
            j = i + 1
            parts = []
            while j < n and T[j].text != ';':
                parts.append(T[j].text)
                j += 1
            out['imports'].append(''.join(parts))
            i = j
        elif t.kind == 'id' and t.text in ('class', 'interface') and (i == 0 or T[i - 1].text != '.'):
            name = T[i + 1].text
            mods = []
            k = i - 1
            while k >= 0 and T[k].kind == 'id' and T[k].text in b2.MODS:
                mods.append(T[k].text)
                k -= 1
            j = i + 2
            extends = None
            implements = []
            while T[j].text != '{':
                if T[j].text == 'extends':
                    if t.text == 'class':
                        extends, j = parse_type(T, j + 1)
                    else:
                        j += 1
                elif T[j].kind == 'id' and T[j].text != 'implements':
                    typ, j = parse_type(T, j)
                    implements.append(typ)
                else:
                    j += 1
            close = match(T, j)
            out['classes'].append({'package': package, 'name': name, 'interface': t.text == 'interface',
                                   'extends': extends, 'implements': implements, 'line': t.line, 'file': where,
                                   'mods': mods, 'members': parse_members(T, j + 1, close, where),
                                   'span': (j + 1, close)})
            i = close + 1
        elif t.kind == 'id' and t.text == 'function' and (i == 0 or T[i - 1].text != '.') and i + 1 < n and T[i + 1].kind == 'id':
            # a package-level function (flash.utils.getTimer style), e.g. com.miniclip.gamemanager.absoluteURI
            name = T[i + 1].text
            params, j = parse_params(T, i + 2)
            ret = '*'
            if T[j].text == ':':
                ret, j = parse_type(T, j + 1)
            body = None
            if T[j].text == '{':
                k = match(T, j)
                body = T[j + 1:k]
                j = k + 1
            out['functions'].append({'package': package, 'name': name, 'params': params, 'ret': ret,
                                     'body': body, 'line': t.line, 'file': where})
            i = j
        elif t.kind == 'id' and t.text in ('var', 'const') and i <= package_end and i + 1 < n and T[i + 1].kind == 'id':
            # a package-level variable, e.g. com.miniclip.MiniclipGameManager
            name = T[i + 1].text
            j = i + 2
            typ = '*'
            if T[j].text == ':':
                typ, j = parse_type(T, j + 1)
            k = statement_end(T, j, n)
            out['variables'].append({'package': package, 'name': name, 'kind': t.text, 'type': typ,
                                     'init': T[j + 1:k] if T[j].text == '=' else None, 'line': t.line, 'file': where})
            i = k + 1
        else:
            i += 1
    return out


def read_tree(base):
    """Every .as file below base. -> (files {relative path: parsed}, errors [(path, reason)])"""
    files = collections.OrderedDict()
    errors = []
    for folder, dirs, names in os.walk(base):
        dirs.sort()
        for name in sorted(names):
            if not name.lower().endswith('.as'):
                continue
            path = os.path.join(folder, name)
            where = os.path.relpath(path, base).replace('\\', '/')
            try:
                files[where] = parse_file(path, where)
            except (SourceError, IndexError) as e:
                errors.append((where, str(e)))
    return files, errors


def code_lines(text):
    lines = text.replace('\r\n', '\n').split('\n')
    if lines and lines[-1] == '':
        lines.pop()
    return len(lines), sum(1 for x in lines if x.strip() not in ('', '{', '}'))
