"""Phase 3 survey: what kinds of shapes and bitmaps the 16 game SWFs contain, so the pipeline handles all of them.

usage: python -I -u tools/asset_survey.py [out.json]

Every DefineShape is sorted into one class:
  bitmap-exact    one bitmap fill, no lines, the path is one axis-aligned rectangle that equals the bitmap's own
                  bounds at 1:1 (fill matrix scale 20 twips per pixel, no rotation). Drawn as the bitmap itself.
  bitmap-sub      as above, but the rectangle is a part of the bitmap, or the bitmap is placed at a whole-pixel
                  scale other than 1:1 is NOT included here (that is bitmap-transformed).
  bitmap-transformed  a bitmap fill with scale other than 20 or with rotation/skew.
  bitmap-repeat   a repeating (tiled) bitmap fill is used.
  bitmap-mixed    a bitmap fill plus other fills or lines, or a non-rectangular path.
  vector          no bitmap fill used: solid colours, gradients, lines.
Reads only. Prints a summary; writes the per-shape table as JSON when a path is given.
"""
import collections
import json
import os
import sys

sys.path.insert(0, r"E:\Claude\.claude\skills\python-safe-scripts\scripts")
import memguard  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import swfxml as sx  # noqa: E402


def fill_list(fs_el):
    """FILLSTYLEARRAY element -> list of dicts (type, bitmap, matrix)."""
    out = []
    if fs_el is None:
        return out
    inner = fs_el.find('fillStyles')
    for it in (inner if inner is not None else []):
        t = int(it.get('fillStyleType'))
        rec = {'type': t}
        if t in sx.BITMAP_FILLS:
            rec['bitmap'] = int(it.get('bitmapId'))
            rec['m'] = sx.matrix(it.find('bitmapMatrix'))
        out.append(rec)
    return out


def line_count(ls_el):
    if ls_el is None:
        return 0
    inner = ls_el.find('lineStyles')
    return len(list(inner)) if inner is not None else 0


def analyse(tag, sizes):
    shapes = tag.find('shapes')
    fills = fill_list(shapes.find('fillStyles'))
    nlines = line_count(shapes.find('lineStyles'))
    f0 = f1 = ln = 0
    x = y = 0
    used_fills = []          # (fill record, edges list) per used fill style in use order
    used_lines = 0
    edges_by_fill = collections.defaultdict(list)
    curves = 0
    straight_diag = 0
    style_sets = 1
    for r in shapes.find('shapeRecords'):
        kind = r.get('type')
        if kind == 'StyleChangeRecord':
            if r.get('stateNewStyles') == 'true':
                fills = fill_list(r.find('fillStyles'))
                nlines = line_count(r.find('lineStyles'))
                style_sets += 1
            if r.get('stateMoveTo') == 'true':
                x, y = int(r.get('moveDeltaX')), int(r.get('moveDeltaY'))
            if r.get('stateFillStyle0') == 'true':
                f0 = int(r.get('fillStyle0'))
            if r.get('stateFillStyle1') == 'true':
                f1 = int(r.get('fillStyle1'))
            if r.get('stateLineStyle') == 'true':
                ln = int(r.get('lineStyle'))
        elif kind in ('StraightEdgeRecord', 'CurvedEdgeRecord'):
            if kind == 'StraightEdgeRecord':
                if r.get('generalLineFlag') == 'true':
                    dx, dy = int(r.get('deltaX')), int(r.get('deltaY'))
                    if dx and dy:
                        straight_diag += 1
                elif r.get('vertLineFlag') == 'true':
                    dx, dy = 0, int(r.get('deltaY'))
                else:
                    dx, dy = int(r.get('deltaX')), 0
            else:
                curves += 1
                dx = int(r.get('controlDeltaX')) + int(r.get('anchorDeltaX'))
                dy = int(r.get('controlDeltaY')) + int(r.get('anchorDeltaY'))
            seg = (x, y, x + dx, y + dy)
            for f in (f0, f1):
                if f:
                    key = (style_sets, f)
                    if key not in edges_by_fill:
                        used_fills.append((key, fills[f - 1] if f <= len(fills) else {'type': -1}))
                    edges_by_fill[key].append(seg)
            if ln:
                used_lines += 1
            x, y = x + dx, y + dy
    kinds = [rec for _, rec in used_fills]
    bitmap_used = [k for k in kinds if k['type'] in sx.BITMAP_FILLS]
    info = {'fills': [k['type'] for k in kinds], 'lines': used_lines, 'curves': curves}
    if not bitmap_used:
        return 'vector', info
    info['bitmaps'] = [k['bitmap'] for k in bitmap_used]
    if any(k['type'] in (sx.FILL_BITMAP_REPEAT, sx.FILL_BITMAP_REPEAT_HARD) for k in bitmap_used):
        return 'bitmap-repeat', info
    if len(kinds) != 1 or used_lines or curves or straight_diag:
        return 'bitmap-mixed', info
    k = bitmap_used[0]
    a, b, c, d, tx, ty = k['m']
    info['smooth'] = k['type'] == sx.FILL_BITMAP_CLIP
    if b or c or a != 20.0 or d != 20.0:
        info['m'] = k['m']
        return 'bitmap-transformed', info
    segs = edges_by_fill[used_fills[0][0]]
    xs = [s[0] for s in segs] + [s[2] for s in segs]
    ys = [s[1] for s in segs] + [s[3] for s in segs]
    box = (min(xs), min(ys), max(xs), max(ys))
    if len(segs) != 4:
        info['segments'] = len(segs)
        return 'bitmap-mixed', info
    size = sizes.get(k['bitmap'])
    if size is None:
        info['missing bitmap'] = k['bitmap']
        return 'bitmap-mixed', info
    bmp = (round(tx * 20), round(ty * 20), round(tx * 20) + size[0] * 20, round(ty * 20) + size[1] * 20)
    info['rect_px'] = [v / 20 for v in box]
    info['bitmap_px'] = [v / 20 for v in bmp]
    if box == bmp:
        return 'bitmap-exact', info
    if box[0] >= bmp[0] and box[1] >= bmp[1] and box[2] <= bmp[2] and box[3] <= bmp[3]:
        return 'bitmap-sub', info
    return 'bitmap-mixed', info


def main():
    memguard.limit(max_mb=2000, max_seconds=300)
    out_path = sys.argv[1] if len(sys.argv) > 1 else None
    table = []
    totals = collections.Counter()
    tag_counts = collections.Counter()
    fill_types = collections.Counter()
    for name, folder, xml_path in sx.swfs():
        files = sx.bitmap_files(folder)
        sizes = {i: sx.png_size(p) for i, p in files.items()}
        _, tags = sx.load(xml_path)
        per = collections.Counter()

        def walk(tag_list):
            for t in tag_list:
                kind = t.get('type')
                tag_counts[kind] += 1
                if kind in sx.SHAPE_TAGS:
                    cls, info = analyse(t, sizes)
                    per[cls] += 1
                    totals[cls] += 1
                    for ft in info['fills']:
                        fill_types[ft] += 1
                    table.append({'swf': name, 'id': sx.char_id(t), 'tag': kind, 'class': cls, **info})
                elif kind == 'DefineSpriteTag':
                    walk(list(t.find('subTags')))
        walk(tags)
        print('%-22s %s' % (name, ', '.join('%s %d' % kv for kv in sorted(per.items()))))
    print('\nall shapes: %s' % ', '.join('%s %d' % kv for kv in sorted(totals.items())))
    print('fill styles in use: %s' % ', '.join('0x%02X %d' % kv for kv in sorted(fill_types.items())))
    print('tags: %s' % ', '.join('%s %d' % kv for kv in sorted(tag_counts.items())))
    for cls in ('bitmap-sub', 'bitmap-transformed', 'bitmap-repeat', 'bitmap-mixed'):
        rows = [r for r in table if r['class'] == cls]
        if rows:
            print('\n%s (%d):' % (cls, len(rows)))
            for r in rows[:25]:
                print('  ', {k: v for k, v in r.items() if k != 'class'})
            if len(rows) > 25:
                print('   ... %d more' % (len(rows) - 25))
    smooth = sum(1 for r in table if r.get('smooth'))
    print('\nsmoothed single-bitmap shapes: %d' % smooth)
    if out_path:
        with open(out_path, 'w', encoding='utf-8') as fh:
            json.dump(table, fh, indent=1)
        print('wrote %d rows to %s' % (len(table), out_path))
    print('memory peak %.0f MB' % memguard.tree_mb())


if __name__ == '__main__':
    main()
