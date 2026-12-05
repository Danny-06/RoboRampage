"""parity_lint.py - the structural parity lint (PLAN.md section 8, rule 7). Advisory.

For every ported class in docs/port-map.csv it compares the decompiled ActionScript with the TypeScript:
  - numbers: every numeric literal of the original that the port does not have (and the other way round);
  - strings: every string literal likewise;
  - members: every name used after a dot (`x.name`, `this.name`).
It compares sets per class, not per method, so a value used in a different place is not seen, and a value written
as an expression in the port (`5 / 4` for 1.25) shows as a difference. Differences are leads for the second-pass
review, not errors: the port has its own runtime names (`view`, `GetUserData` casts) and comments, and literals the
original computes at run time.

0 and 1 are not compared (too common to mean anything). Comments in both languages are skipped; the TypeScript's
template strings count as strings (their fixed parts).

The decompiled files are read as text and never run.

Usage, from the project root:
    python -I -u tools/parity_lint.py                    write reports/parity/parity-lint.md and .json
    python -I -u tools/parity_lint.py --class NAME ...   print the differences of these classes
"""
import csv
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import as3read  # noqa: E402

AS3_ROOT = os.path.join("extracted", "roborampage_original", "as", "scripts")
MAP = os.path.join("docs", "port-map.csv")
OUT_DIR = os.path.join("reports", "parity")
MAX_SOURCE = 2 * 1024 * 1024
IGNORED_NUMBERS = {0.0, 1.0}

TS_TOKEN = re.compile(r'''
  (?P<ws>\s+)
 |(?P<lc>//[^\n]*)
 |(?P<bc>/\*.*?\*/)
 |(?P<tpl>`(?:\\.|\$\{(?:[^{}]|\{[^{}]*\})*\}|[^`\\])*`)
 |(?P<num>0[xX][0-9a-fA-F_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?n?)
 |(?P<id>[A-Za-z_$][A-Za-z0-9_$]*|\#[A-Za-z_$][A-Za-z0-9_$]*)
 |(?P<str>"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')
 |(?P<op>\?\?=|\?\.|\?\?|>>>=|\.\.\.|===|!==|>>>|<<=|>>=|&&=|\|\|=|=>|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|/=|%=|&=|\|=|\^=|\*\*|<<|>>|[{}()\[\];,.:?~!<>=+\-*/%&|^@])
''', re.X | re.S)
TS_REGEX = re.compile(r'/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n\[])+/[dgimsuy]*')
TS_REGEX_AFTER = {'return', 'case', 'typeof', 'delete', 'throw', 'else', 'do', 'void', 'new', 'in', 'of', 'instanceof'}
TPL_PART = re.compile(r'\$\{(?:[^{}]|\{[^{}]*\})*\}')


def number_value(text):
    t = text.replace('_', '').rstrip('n')
    try:
        v = float(int(t, 16)) if t.lower().startswith('0x') else float(t)
    except ValueError:
        return None
    return float('%.12g' % v)


def string_value(text):
    body = text[1:-1]
    return re.sub(r'\\(.)', lambda m: {'n': '\n', 't': '\t', 'r': '\r'}.get(m.group(1), m.group(1)), body)


def read_text(path):
    if os.path.getsize(path) > MAX_SOURCE:
        raise ValueError('%s is too large for a source file' % path)
    with open(path, 'rb') as f:
        return f.read().decode('utf-8-sig', 'replace')


def lex_ts(text, where):
    out = []
    pos, n = 0, len(text)
    while pos < n:
        if text[pos] == '/' and not text.startswith('//', pos) and not text.startswith('/*', pos):
            prev = out[-1] if out else None
            if prev is None or (prev[0] == 'op' and prev[1] not in (')', ']', '}', '++', '--')) or (
                    prev[0] == 'id' and prev[1] in TS_REGEX_AFTER):
                m = TS_REGEX.match(text, pos)
                if m:
                    out.append(('regex', m.group()))
                    pos = m.end()
                    continue
        m = TS_TOKEN.match(text, pos)
        if not m:
            line = text.count('\n', 0, pos) + 1
            raise ValueError('%s, line %d: cannot read %r' % (where, line, text[pos:pos + 20]))
        kind = m.lastgroup
        if kind not in ('ws', 'lc', 'bc'):
            out.append((kind, m.group()))
        pos = m.end()
    return out


def features(tokens):
    """-> (numbers, strings, members) sets from (kind, text) tokens."""
    numbers, strings, members = set(), set(), set()
    prev = None
    for kind, text in tokens:
        if kind == 'num':
            v = number_value(text)
            if v is not None and v not in IGNORED_NUMBERS:
                numbers.add(v)
        elif kind == 'str':
            strings.add(string_value(text))
        elif kind == 'tpl':
            for part in TPL_PART.split(text[1:-1]):
                if part:
                    strings.add(string_value('"' + part + '"'))
        elif kind == 'id' and prev in ('.', '?.'):
            members.add(text)
        prev = text if kind == 'op' else None
    return numbers, strings, members


def without_headers(tokens):
    """The tokens without `package a.b.c` names, `import a.b.c;` and `use namespace x;` statements: their dotted
    names are not members used by the code."""
    out = []
    i, n = 0, len(tokens)
    while i < n:
        kind, text = tokens[i]
        prev = tokens[i - 1][1] if i else ''
        if kind == 'id' and text in ('import', 'use') and prev != '.':
            while i < n and tokens[i][1] != ';':
                i += 1
            i += 1
            continue
        if kind == 'id' and text == 'package' and prev != '.':
            i += 1
            while i < n and tokens[i][1] != '{':
                i += 1
            continue
        out.append((kind, text))
        i += 1
    return out


def class_features_as3(path, where):
    parsed = as3read.parse_file(path, where)
    return features(without_headers([(t.kind, t.text) for t in parsed['tokens']]))


def class_features_ts(path):
    return features(without_headers(lex_ts(read_text(path), path)))


def compare(cls, as3_file, ts_file):
    a_num, a_str, a_mem = class_features_as3(os.path.join(AS3_ROOT, as3_file), as3_file)
    t_num, t_str, t_mem = class_features_ts(ts_file)
    # The package and import lines name the class's own package: not a string or a member of the code.
    return {
        'class': cls,
        'ts': ts_file,
        'numbers_missing': sorted(a_num - t_num),
        'numbers_extra': sorted(t_num - a_num),
        'strings_missing': sorted(a_str - t_str),
        'strings_extra': sorted(t_str - a_str),
        'members_missing': sorted(a_mem - t_mem),
        'members_extra': sorted(t_mem - a_mem),
    }


def ported_rows():
    with open(MAP, encoding='utf-8', newline='') as f:
        for r in csv.DictReader(f):
            if r['category'] == 'port' and r['status'] in ('ported', 'reviewed', 'verified'):
                yield r


def fmt_num(v):
    return str(int(v)) if v == int(v) else repr(v)


def main():
    args = sys.argv[1:]
    only = None
    if args and args[0] == '--class':
        only = set(args[1:])
        if not only:
            sys.exit('--class needs one or more class names')
    if not (os.path.isfile(MAP) and os.path.isdir(AS3_ROOT)):
        sys.exit('run from the project root: docs/port-map.csv and %s are needed' % AS3_ROOT)
    results, errors = [], []
    for r in ported_rows():
        cls = r['class']
        if only and cls not in only and cls.split('.')[-1] not in only:
            continue
        try:
            results.append(compare(cls, r['file'], r['target']))
        except (ValueError, as3read.SourceError, IndexError, OSError) as e:
            errors.append((cls, str(e)))
    if only:
        for res in results:
            print('== %s (%s)' % (res['class'], res['ts']))
            for key in ('numbers_missing', 'strings_missing', 'members_missing', 'numbers_extra', 'strings_extra',
                        'members_extra'):
                vals = res[key]
                if vals:
                    shown = [fmt_num(v) if isinstance(v, float) else repr(v) for v in vals]
                    print('  %s: %s' % (key.replace('_', ' '), ', '.join(shown)))
        for cls, e in errors:
            print('!! %s: %s' % (cls, e))
        return
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(os.path.join(OUT_DIR, 'parity-lint.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'results': results, 'errors': errors}, f, indent=1, ensure_ascii=False)
        f.write('\n')
    missing = [x for x in results if x['numbers_missing'] or x['strings_missing'] or x['members_missing']]
    lines = [
        '# Structural parity lint',
        '',
        'Made by `tools/parity_lint.py` (PLAN.md section 8, rule 7). Advisory: for each ported class, the numbers, '
        'strings and member names of the decompiled original that the TypeScript does not have. Details, and what '
        'the port has that the original does not, are in `parity-lint.json`.',
        '',
        '- Classes compared: %d' % len(results),
        '- Classes with something of the original missing: %d' % len(missing),
        '- Files that could not be read: %d' % len(errors),
        '',
        '| class | numbers missing | strings missing | members missing |',
        '|---|---|---|---|',
    ]

    def cell(vals, limit=8):
        shown = [fmt_num(v) if isinstance(v, float) else '`%s`' % str(v).replace('|', '\\|').replace('\n', '\\n')
                 for v in vals[:limit]]
        more = ' (+%d)' % (len(vals) - limit) if len(vals) > limit else ''
        return ', '.join(shown) + more

    for x in sorted(missing, key=lambda x: x['class']):
        lines.append('| `%s` | %s | %s | %s |' % (x['class'], cell(x['numbers_missing']), cell(x['strings_missing']),
                                                   cell(x['members_missing'])))
    if errors:
        lines += ['', '## Not read', '']
        lines += ['- `%s`: %s' % (c, e) for c, e in errors]
    with open(os.path.join(OUT_DIR, 'parity-lint.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines) + '\n')
    print('compared %d classes; %d with something of the original missing; %d not read' % (
        len(results), len(missing), len(errors)))


if __name__ == '__main__':
    main()
