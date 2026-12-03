"""box2dweb_vendor.py - the fifth edit and the module form of the vendored box2dweb (PLAN.md 4.6, steps 1 and 2).

    python -I -u tools/box2dweb_vendor.py <project_root> <edited_box2d.js> <out_box2d.js>

<edited_box2d.js> is the copy that `tools/box2dweb_compare.py --write-edited` writes (the four edits of
tools/box2dweb_differences.json applied, compared and found equal to the game's code). This tool:

  1. gives the fields that ActionScript starts at 0 or false and the library leaves undefined their starting value
     (the int, uint and Boolean fields of reports/box2dweb/box2dweb-vs-game.json "fields_without_start"): an
     instance field in its class's field function `Class.Class = function () {...}`, which runs before the
     constructor; a static field in a postDefs entry that runs before all the others;
  2. turns the CommonJS export at the end into an ES module export;
  3. puts a notice that the file is altered under the zlib licence text, as the licence asks.

Every place it changes has to be found exactly once, or it stops without writing.
"""
import sys
sys.path.insert(0, r"E:\Claude\.claude\skills\python-safe-scripts\scripts")
import memguard
memguard.limit(max_mb=500, max_seconds=60)

import hashlib
import json
import os
import re

NOTICE = """/*
* ALTERED SOURCE VERSION (zlib licence, clause 2). This is box2d.js of box2dweb 2.1.0-b, changed for the
* Robo Rampage port: four edits that make its code the code of the Box2D inside the game
* (tools/box2dweb_differences.json, checked by tools/box2dweb_compare.py), starting values 0 or false for %d
* int, uint and Boolean fields (tools/box2dweb_vendor.py), and an ES module export instead of module.exports.
*/
"""


def die(msg):
    raise SystemExit('ERROR: ' + msg)


def main():
    if len(sys.argv) != 4:
        raise SystemExit(__doc__)
    root, src, out = (os.path.abspath(a) for a in sys.argv[1:])
    if os.path.exists(out):
        die('the output file exists already: ' + out)
    report = json.load(open(os.path.join(root, 'reports', 'box2dweb', 'box2dweb-vs-game.json'), encoding='utf-8'))
    fields = [f for f in report['fields_without_start'] if f['type'] in ('int', 'uint', 'Boolean')]
    if len(fields) != 45:
        die('expected 45 int, uint and Boolean fields in the report, found %d' % len(fields))
    text = open(src, encoding='utf-8', newline='').read()
    nl = '\r\n' if '\r\n' in text else '\n'
    lines = text.split(nl)

    def start(f):
        return 'false' if f['type'] == 'Boolean' else '0'

    # 1a. instance fields, grouped by class
    by_class = {}
    statics = []
    for f in fields:
        (statics if f['static'] else by_class.setdefault(f['class'], [])).append(f)
    for cls, fs in sorted(by_class.items()):
        short = cls.rsplit('.', 1)[1]
        pat = re.compile(r'^(\s*)%s\.%s = function \(\) \{(.*)$' % (re.escape(short), re.escape(short)))
        hits = [i for i, l in enumerate(lines) if pat.match(l)]
        if len(hits) != 1:
            die('%s: field function found %d times' % (cls, len(hits)))
        i = hits[0]
        m = pat.match(lines[i])
        indent, rest = m.group(1), m.group(2)
        sets = ' '.join('this.%s = %s;' % (f['field'], start(f)) for f in fs)
        if rest.strip() == '};':
            lines[i] = '%s%s.%s = function () { %s };' % (indent, short, short, sets)
        else:
            lines[i] = '%s%s.%s = function () { %s%s' % (indent, short, short, sets, rest)
    # 1b. static fields: a postDefs entry right after the list is made, so it runs first
    hits = [i for i, l in enumerate(lines) if l.strip() == 'Box2D.postDefs = [];']
    if len(hits) != 1:
        die('"Box2D.postDefs = [];" found %d times' % len(hits))
    sets = ' '.join('%s.%s = %s;' % (f['class'], f['field'], start(f)) for f in statics)
    lines.insert(hits[0] + 1, 'Box2D.postDefs.push(function () { %s });' % sets)
    # 2. module export
    hits = [i for i, l in enumerate(lines) if l.strip() == 'module.exports = Box2D']
    if len(hits) != 1:
        die('"module.exports = Box2D" found %d times' % len(hits))
    lines[hits[0]] = 'export default Box2D;'
    # 3. notice after the licence comment
    end = next((i for i, l in enumerate(lines) if l.strip() == '*/'), None)
    if end is None or end > 30:
        die('licence comment not found at the top')
    lines.insert(end + 1, (NOTICE % len(fields)).rstrip('\n').replace('\n', nl))
    data = nl.join(lines)
    with open(out, 'w', encoding='utf-8', newline='') as fh:
        fh.write(data)
    print('instance fields %d in %d classes, static fields %d' % (sum(map(len, by_class.values())), len(by_class), len(statics)))
    print('written %s, sha256 %s' % (out, hashlib.sha256(data.encode('utf-8')).hexdigest()))


if __name__ == '__main__':
    main()
