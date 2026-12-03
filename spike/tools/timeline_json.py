"""Phase 2 spike: turn a JPEXS XML dump of one SWF into a compact timeline JSON for the spike player.

usage: python -I -u spike/tools/timeline_json.py <extracted swf folder> <out.json>
example: python -I -u spike/tools/timeline_json.py extracted/assets/boss spike/out/boss.json

Reads only. The XML and SVG files are decompiler output: treated as data (parsed, never run).
The display-list simulation (which instance sits at which depth on which frame) is NOT done here: the player does
it, because that is the part of the runtime this spike tests. Throwaway code.

Output:
  shapes  {id: {svg, x, y}}    vector/shapes|texts|morphshapes/<id>.svg; x, y = where the SVG's (0,0) goes, in px
  buttons {id: [record]}       up-state records only, as one-frame sprites
  sprites {id: {frames, labels, tags: [[op, ...] per frame]}}
          op: {"place": depth, char?, move, m?, cx?, name?, clip?, blend?, filters?, ratio?} | {"remove": depth}
  symbols {class name: id}
  stats   counts of everything that was skipped or only recorded
"""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET

SHAPE_TAGS = {'DefineShapeTag', 'DefineShape2Tag', 'DefineShape3Tag', 'DefineShape4Tag'}
TEXT_TAGS = {'DefineTextTag', 'DefineText2Tag', 'DefineEditTextTag'}
MORPH_TAGS = {'DefineMorphShapeTag', 'DefineMorphShape2Tag'}
SVG_ORIGIN = re.compile(r'<g transform="matrix\(([-\d.eE]+), ([-\d.eE]+), ([-\d.eE]+), ([-\d.eE]+), ([-\d.eE]+), ([-\d.eE]+)\)"')


def num(e, k, default=0.0):
    v = e.get(k)
    return float(v) if v is not None else default


def matrix(e):
    """SWF MATRIX element -> [a, b, c, d, tx, ty] with tx, ty in pixels."""
    if e is None:
        return None
    a = num(e, 'scaleX', 1.0) if e.get('hasScale') == 'true' else 1.0
    d = num(e, 'scaleY', 1.0) if e.get('hasScale') == 'true' else 1.0
    b = num(e, 'rotateSkew0') if e.get('hasRotate') == 'true' else 0.0
    c = num(e, 'rotateSkew1') if e.get('hasRotate') == 'true' else 0.0
    return [a, b, c, d, num(e, 'translateX') / 20.0, num(e, 'translateY') / 20.0]


def cxform(e):
    """CXFORM(WITHALPHA) -> [rm, gm, bm, am, ra, ga, ba, aa]; multipliers as 0..1+, adds as -255..255."""
    if e is None:
        return None
    mult = [1.0, 1.0, 1.0, 1.0]
    add = [0.0, 0.0, 0.0, 0.0]
    if e.get('hasMultTerms') == 'true':
        mult = [num(e, k + 'MultTerm', 256) / 256.0 for k in ('red', 'green', 'blue', 'alpha')]
    if e.get('hasAddTerms') == 'true':
        add = [num(e, k + 'AddTerm') for k in ('red', 'green', 'blue', 'alpha')]
    if mult == [1.0] * 4 and add == [0.0] * 4:
        return None
    return mult + add


def filters(e):
    if e is None:
        return None
    out = []
    for f in e:
        kind = f.get('type')
        rec = {'type': kind}
        for k in ('blurX', 'blurY', 'strength', 'passes', 'angle', 'distance'):
            if f.get(k) is not None:
                rec[k] = float(f.get(k))
        for k in ('innerGlow', 'knockout', 'compositeSource'):
            if f.get(k) is not None:
                rec[k] = f.get(k) == 'true'
        col = f.find('glowColor')
        if col is None:
            col = f.find('dropShadowColor')
        if col is not None:
            rec['color'] = [int(col.get(k, '0')) for k in ('red', 'green', 'blue', 'alpha')]
        out.append(rec)
    return out or None


def place(tag, stats):
    op = {'place': int(tag.get('depth')), 'move': tag.get('placeFlagMove') == 'true'}
    if tag.get('placeFlagHasCharacter') == 'true':
        op['char'] = int(tag.get('characterId'))
    if tag.get('placeFlagHasMatrix') == 'true':
        op['m'] = matrix(tag.find('matrix'))
    if tag.get('placeFlagHasColorTransform') == 'true':
        op['cx'] = cxform(tag.find('colorTransform'))
    if tag.get('placeFlagHasName') == 'true':
        op['name'] = tag.get('name')
    if tag.get('placeFlagHasClipDepth') == 'true':
        op['clip'] = int(tag.get('clipDepth'))
    if tag.get('placeFlagHasRatio') == 'true':
        op['ratio'] = int(tag.get('ratio'))
    if tag.get('placeFlagHasBlendMode') == 'true':
        op['blend'] = int(tag.get('blendMode'))
    if tag.get('placeFlagHasFilterList') == 'true':
        op['filters'] = filters(tag.find('surfaceFilterList'))
    if tag.get('placeFlagHasCacheAsBitmap') == 'true':
        stats['cacheAsBitmap'] = stats.get('cacheAsBitmap', 0) + 1
    if tag.get('placeFlagHasClipActions') == 'true':
        stats['clipActions'] = stats.get('clipActions', 0) + 1
    return op


def timeline(tags, stats):
    frames, labels, cur = [], {}, []
    for t in tags:
        kind = t.get('type')
        if kind in ('PlaceObject2Tag', 'PlaceObject3Tag'):
            cur.append(place(t, stats))
        elif kind in ('RemoveObject2Tag', 'RemoveObjectTag'):
            cur.append({'remove': int(t.get('depth'))})
        elif kind == 'FrameLabelTag':
            labels[t.get('name')] = len(frames)
        elif kind == 'ShowFrameTag':
            frames.append(cur)
            cur = []
        elif kind not in ('EndTag',):
            stats['ignored ' + kind] = stats.get('ignored ' + kind, 0) + 1
    return frames, labels


def svg_origin(path):
    with open(path, encoding='utf-8', errors='replace') as fh:
        head = fh.read(4096)
    m = SVG_ORIGIN.search(head)
    if not m:
        return None
    a, b, c, d, tx, ty = (float(v) for v in m.groups())
    if (a, b, c, d) != (1.0, 0.0, 0.0, 1.0):
        return None
    return -tx, -ty


def main():
    folder, out = sys.argv[1], sys.argv[2]
    name = os.path.basename(os.path.normpath(folder))
    root = ET.parse(os.path.join(folder, name + '.xml')).getroot()
    stats = {}
    shapes, buttons, sprites, symbols = {}, {}, {}, {}
    top = root.find('tags')
    for t in top:
        kind = t.get('type')
        if kind in SHAPE_TAGS or kind in TEXT_TAGS or kind in MORPH_TAGS:
            cid = t.get('shapeId') or t.get('characterID') or t.get('characterId')
            sub = 'shapes' if kind in SHAPE_TAGS else 'texts' if kind in TEXT_TAGS else 'morphshapes'
            rel = 'vector/%s/%s.svg' % (sub, cid)
            full = os.path.join(folder, *rel.split('/'))
            if not os.path.isfile(full):
                stats['no svg ' + sub] = stats.get('no svg ' + sub, 0) + 1
                continue
            origin = svg_origin(full)
            if origin is None:
                stats['svg origin unreadable'] = stats.get('svg origin unreadable', 0) + 1
                continue
            shapes[cid] = {'svg': rel, 'x': origin[0], 'y': origin[1], 'kind': sub}
        elif kind == 'DefineSpriteTag':
            frames, labels = timeline(t.find('subTags'), stats)
            sprites[t.get('spriteId')] = {'frames': frames, 'labels': labels}
        elif kind == 'DefineButton2Tag':
            recs = []
            for r in t.find('characters'):
                if r.get('buttonStateUp') != 'true':
                    continue
                rec = {'place': int(r.get('placeDepth')), 'char': int(r.get('characterId')), 'move': False,
                       'm': matrix(r.find('placeMatrix'))}
                cx = cxform(r.find('colorTransform'))
                if cx:
                    rec['cx'] = cx
                if r.get('buttonHasBlendMode') == 'true':
                    rec['blend'] = int(r.get('blendMode'))
                if r.get('buttonHasFilterList') == 'true':
                    rec['filters'] = filters(r.find('filterList'))
                recs.append(rec)
            buttons[t.get('buttonId')] = recs
        elif kind == 'SymbolClassTag':
            ids = [i.text for i in t.find('tags')]
            names = [i.text for i in t.find('names')]
            symbols.update(dict(zip(names, (int(i) for i in ids))))
        elif kind in ('DefineFont3Tag', 'DefineFontAlignZonesTag', 'DefineFontNameTag', 'CSMSettingsTag'):
            pass  # texts come as SVG
        elif kind.startswith('DefineBits') or kind == 'JPEGTablesTag':
            pass  # bitmaps are inside the shape SVGs
        else:
            stats['top-level ' + kind] = stats.get('top-level ' + kind, 0) + 1
    # buttons become one-frame sprites
    for bid, recs in buttons.items():
        sprites[bid] = {'frames': [recs], 'labels': {}, 'button': True}
    doc = {'swf': name, 'frameRate': float(root.get('frameRate')), 'shapes': shapes, 'sprites': sprites,
           'symbols': symbols, 'stats': stats}
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as fh:
        json.dump(doc, fh, separators=(',', ':'))
    print('%s: %d shapes/texts, %d sprites (%d buttons), %d symbols -> %s' % (
        name, len(shapes), len(sprites), len(buttons), len(symbols), out))
    for k in sorted(stats):
        print('  %s: %d' % (k, stats[k]))


if __name__ == '__main__':
    main()
