"""Phase 3, step 3: rasterise the vector shapes, static texts and morph shapes listed by asset_convert.py.

usage: python -I -u tools/asset_raster.py <convert folder> <raster folder>
       (the pipeline uses build/assets/convert and build/assets/raster)

- Morph shapes: the decompiler's morph SVG animates its paths and colours between the start and end shape. For each
  ratio the timelines use, a static SVG is written with every animated value interpolated linearly at
  ratio / 65535, which is how Flash interpolates morph edges and styles. Start and end paths must have the same
  commands, or the run stops.
- Then tools/asset_raster.mjs draws every SVG with the test browser at the job's scale.
- Each PNG is read back with tools/pngio.py and checked for its size. A raster that came out fully transparent is
  reported (and fails the run unless the SVG draws nothing).
Writes <raster folder>/<swf>/<key>.png and <raster folder>/<swf>/svg/<key>.svg (morph frames), and
<raster folder>/rasters.json: key -> {png, w, h, scale, sha256}.
"""
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

sys.path.insert(0, r"E:\Claude\.claude\skills\python-safe-scripts\scripts")
import memguard  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pngio  # noqa: E402
import swfxml as sx  # noqa: E402

SVG_NS = 'http://www.w3.org/2000/svg'
NUM = re.compile(r'-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?')
TOKENS = re.compile(r'[A-Za-z]|-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?')
COLOR = re.compile(r'^#([0-9a-fA-F]{6})$')


def fmt(v):
    s = ('%.4f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def lerp_value(attr, start, end, t, where):
    if attr == 'd':
        a, b = TOKENS.findall(start), TOKENS.findall(end)
        if len(a) != len(b) or any(x.isalpha() != y.isalpha() or (x.isalpha() and x != y) for x, y in zip(a, b)):
            raise ValueError('%s: start and end paths have different commands' % where)
        return ' '.join(x if x.isalpha() else fmt(float(x) + (float(y) - float(x)) * t) for x, y in zip(a, b))
    ca, cb = COLOR.match(start), COLOR.match(end)
    if ca and cb:
        pa = [int(ca.group(1)[i:i + 2], 16) for i in (0, 2, 4)]
        pb = [int(cb.group(1)[i:i + 2], 16) for i in (0, 2, 4)]
        return '#' + ''.join('%02x' % round(x + (y - x) * t) for x, y in zip(pa, pb))
    if NUM.fullmatch(start) and NUM.fullmatch(end):
        return fmt(float(start) + (float(end) - float(start)) * t)
    raise ValueError('%s: cannot interpolate %s from %r to %r' % (where, attr, start, end))


def morph_frame(svg_text, ratio, where):
    """A static SVG of a morph shape at one ratio."""
    ET.register_namespace('', SVG_NS)
    ET.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
    ET.register_namespace('ffdec', 'https://www.free-decompiler.com/flash')
    root = ET.fromstring(svg_text)
    t = ratio / 65535.0
    for parent in list(root.iter()):
        for anim in [c for c in parent if c.tag == '{%s}animate' % SVG_NS]:
            values = anim.get('values').split(';')
            if len(values) != 2:
                raise ValueError('%s: animate with %d values' % (where, len(values)))
            attr = anim.get('attributeName')
            parent.set(attr, lerp_value(attr, values[0], values[1], t, where))
            parent.remove(anim)
    for el in root.iter():
        if el.tag in ('{%s}animate' % SVG_NS, '{%s}animateTransform' % SVG_NS, '{%s}set' % SVG_NS):
            raise ValueError('%s: animation left in the frame' % where)
    return '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n' + ET.tostring(root, encoding='unicode')


def main():
    memguard.limit(max_mb=2500, max_seconds=1800)
    conv, out = sys.argv[1], os.path.abspath(sys.argv[2])
    jobs, index = [], {}
    for name in sorted(f[:-5] for f in os.listdir(conv) if f.endswith('.json')):
        with open(os.path.join(conv, name + '.json'), encoding='utf-8') as fh:
            doc = json.load(fh)
        for key, r in sorted(doc['rasters'].items()):
            svg = os.path.join(sx.ROOT, r['svg'])
            if 'ratio' in r:
                with open(svg, encoding='utf-8') as fh:
                    text = fh.read()
                frame = morph_frame(text, r['ratio'], '%s %s' % (name, key))
                svg = os.path.join(out, name, 'svg', key + '.svg')
                os.makedirs(os.path.dirname(svg), exist_ok=True)
                with open(svg, 'w', encoding='utf-8', newline='\n') as fh:
                    fh.write(frame)
            png = os.path.join(out, name, key + '.png')
            if os.path.exists(png):
                os.remove(png)        # a failed run must not leave an old file that looks current
            jobs.append({'svg': svg, 'out': png, 'w': r['w'], 'h': r['h'], 'scale': r['scale']})
            index['%s/%s' % (name, key)] = {'png': os.path.relpath(png, sx.ROOT).replace('\\', '/'),
                                            'scale': r['scale'], 'svgW': r['w'], 'svgH': r['h']}
    jobs_path = os.path.join(out, 'jobs.json')
    os.makedirs(out, exist_ok=True)
    with open(jobs_path, 'w', encoding='utf-8') as fh:
        json.dump(jobs, fh)
    print('%d raster jobs' % len(jobs), flush=True)
    node = subprocess.run(['node', os.path.join(sx.ROOT, 'tools', 'asset_raster.mjs'), jobs_path],
                          cwd=sx.ROOT, timeout=1500)
    if node.returncode != 0:
        print('asset_raster.mjs failed with exit code %d' % node.returncode)
        sys.exit(1)
    problems = []
    for key, info in sorted(index.items()):
        w, h, rgba = pngio.read(os.path.join(sx.ROOT, info['png']))
        ew = math.ceil(info['svgW'] * info['scale'] - 1e-6)
        eh = math.ceil(info['svgH'] * info['scale'] - 1e-6)
        if (w, h) != (ew, eh):
            problems.append('%s: %dx%d, expected %dx%d' % (key, w, h, ew, eh))
        if not any(rgba[3::4]):
            problems.append('%s: fully transparent' % key)
        info.update(w=w, h=h, sha256=hashlib.sha256(rgba).hexdigest())
    with open(os.path.join(out, 'rasters.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(index, fh, indent=1, sort_keys=True)
    os.remove(jobs_path)
    print('checked %d rasters; memory peak %.0f MB' % (len(index), memguard.tree_mb()))
    if problems:
        print('%d PROBLEMS:' % len(problems))
        for p in problems:
            print('  ' + p)
        sys.exit(1)
    print('no problems')


if __name__ == '__main__':
    main()
