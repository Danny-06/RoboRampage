"""Phase 3, step 2: convert the decompiler's SWF XML into one intermediate JSON per SWF.

usage: python -I -u tools/asset_convert.py <out folder>        (the pipeline uses build/assets/convert)

Reads extracted/ only. The XML and SVG files are decompiler output: treated as data (parsed, never run).

For each SWF it writes <out>/<swf>.json with:
  chars     every character in the runtime format of docs/asset-pipeline.md, except that texture keys are not yet
            placed in atlas pages ("tex" names a key listed under "bitmaps" or "rasters")
  bitmaps   texture key -> {"png": path, "w", "h", "separate": bool}       bitmaps drawn as themselves
  rasters   texture key -> {"svg": path, "scale": s, "ratio"?: n, "x0", "y0", "w", "h"}   to be rasterised
  symbols, exports, root (the SWF's own timeline), frameRate

Anything the rules in docs/asset-pipeline.md do not cover is collected and the run exits with code 1, listing all
of it. Nothing is guessed.
"""
import json
import math
import os
import re
import sys

sys.path.insert(0, r"E:\Claude\.claude\skills\python-safe-scripts\scripts")
import memguard  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import swfxml as sx  # noqa: E402
import mediainfo as mi  # noqa: E402

TOP_HANDLED = set(sx.SHAPE_TAGS + sx.MORPH_TAGS + sx.TEXT_TAGS + sx.EDIT_TEXT_TAGS + sx.BITMAP_TAGS) | {
    'DefineSpriteTag', 'DefineButton2Tag', 'DefineFont3Tag', 'DefineFontNameTag', 'DefineFontAlignZonesTag',
    'DefineSoundTag', 'SymbolClassTag', 'ExportAssetsTag', 'PlaceObject2Tag', 'PlaceObject3Tag',
    'RemoveObject2Tag', 'ShowFrameTag', 'FrameLabelTag', 'EndTag', 'SoundStreamHead2Tag',
    'DefineSceneAndFrameLabelDataTag'}
# Tags with no effect on what is drawn or played (checked in the survey): recorded nowhere.
TOP_IGNORED = {'FileAttributesTag', 'MetadataTag', 'SetBackgroundColorTag', 'DoABC2Tag', 'ScriptLimitsTag',
               'ProductInfoTag', 'CSMSettingsTag', 'JPEGTablesTag'}
SPRITE_TAGS = {'PlaceObject2Tag', 'PlaceObject3Tag', 'RemoveObject2Tag', 'ShowFrameTag', 'FrameLabelTag', 'EndTag',
               'SoundStreamHead2Tag'}
PLACE_FLAGS_OK = {'placeFlagMove', 'placeFlagHasCharacter', 'placeFlagHasMatrix', 'placeFlagHasColorTransform',
                  'placeFlagHasName', 'placeFlagHasRatio', 'placeFlagHasClipDepth', 'placeFlagHasBlendMode',
                  'placeFlagHasFilterList'}
BLEND_OK = {0, 1, 3, 4, 8, 13}     # normal (0 and 1), multiply, screen, add, overlay
SEPARATE_IMAGE = re.compile(r'^assets\.BgSlice\d\d$')
SVG_ORIGIN = re.compile(r'<g transform="matrix\(([-\d.eE]+), ([-\d.eE]+), ([-\d.eE]+), ([-\d.eE]+), '
                        r'([-\d.eE]+), ([-\d.eE]+)\)"')
SVG_SIZE = re.compile(r'height="([\d.]+)px" width="([\d.]+)px"')
TOL_PX = 0.05                      # 1 twip; rotations stored as 0.0018 instead of 0 move corners by < 0.02 px


class Problems(list):
    def add(self, swf, where, what):
        self.append('%s: %s: %s' % (swf, where, what))


def rel(path):
    return os.path.relpath(path, sx.ROOT).replace('\\', '/')


def sound_facts(ch, sound_data_hex, mp3_path):
    """Add seek, total and gapless to a sound record from its SWF data; return a problem, or None.

    An MP3 DefineSound's data is 2 bytes of SeekSamples (little-endian, signed) and then the MP3 frames. Flash
    plays `samples` samples starting `seek` samples into what the frames decode to.
    """
    data = bytes.fromhex(sound_data_hex or '')
    with open(mp3_path, 'rb') as fh:
        mp3 = fh.read()
    if data[2:] != mp3:
        return 'exported MP3 is not the SWF sound data after its 2 seek bytes'
    try:
        info = mi.mp3_info(mp3)
    except ValueError as e:
        return 'MP3: %s' % e
    if (info['rate'], info['channels']) != (ch['rate'], ch['channels']):
        return 'MP3 frames say %d Hz, %d channels; the tag says %d Hz, %d' % (
            info['rate'], info['channels'], ch['rate'], ch['channels'])
    ch['seek'] = int.from_bytes(data[:2], 'little', signed=True)
    ch['total'] = info['total']
    if 'gapless' in info:
        ch['gapless'] = info['gapless']
    if ch['seek'] < 0 or ch['seek'] + ch['samples'] > ch['total']:
        return 'seek %d + %d samples is outside the %d decoded samples' % (ch['seek'], ch['samples'], ch['total'])
    return None


ADD_FRAME_SCRIPT = re.compile(r'addFrameScript\(([^)]*)\)')
FRAME_ARGS = re.compile(r'^\s*(\d+)\s*,\s*(?:this\.)?(frame\d+)\s*$')
PACKAGE = re.compile(r'^\s*package\s+([\w.]*)\s*\{', re.M)


def frame_scripts(folder, name, problems):
    """Frame scripts of the classes linked to symbols: class name -> frame indices (from 0) that call stop().

    Flash compiles a symbol's timeline code into its class as `addFrameScript(frame, method)`. In these SWFs every
    such method is either `stop();` or empty. That is read from the decompiled classes (data, parsed with fixed
    patterns); any other body, or a call in another form, is a problem: the timeline player would need a new rule.
    """
    out = {}
    base = os.path.join(folder, 'as', 'scripts')
    for dirpath, _, files in os.walk(base):
        for f in sorted(files):
            if not f.endswith('.as'):
                continue
            path = os.path.join(dirpath, f)
            with open(path, encoding='utf-8') as fh:
                src = fh.read()
            calls = ADD_FRAME_SCRIPT.findall(src)
            if not calls:
                continue
            pkg = PACKAGE.search(src)
            cls = ((pkg.group(1) + '.') if pkg and pkg.group(1) else '') + f[:-3]
            where = 'class %s' % cls
            if len(calls) != 1:
                problems.add(name, where, '%d addFrameScript calls' % len(calls))
                continue
            args = [a.strip() for a in calls[0].split(',')]
            stops = []
            for k in range(0, len(args), 2):
                m = FRAME_ARGS.match(', '.join(args[k:k + 2]))
                if m is None:
                    problems.add(name, where, 'addFrameScript arguments %r' % calls[0])
                    break
                frame, method = int(m.group(1)), m.group(2)
                body = re.search(r'function\s+%s\s*\(\s*\)\s*:\s*\*\s*\{([^{}]*)\}' % method, src)
                code = body.group(1).strip() if body else None
                if code == 'stop();':
                    stops.append(frame)
                elif code != '':
                    problems.add(name, where, 'frame %d script is not stop() or empty: %r' % (frame + 1, code))
            out[cls] = stops
    return out


def cxform(e):
    if e is None:
        return None
    mult = [1.0, 1.0, 1.0, 1.0]
    add = [0.0, 0.0, 0.0, 0.0]
    if e.get('hasMultTerms') == 'true':
        mult = [sx.num(e, k + 'MultTerm', 256) / 256.0 for k in ('red', 'green', 'blue', 'alpha')]
    if e.get('hasAddTerms') == 'true':
        add = [sx.num(e, k + 'AddTerm') for k in ('red', 'green', 'blue', 'alpha')]
    return mult + add


def glow_list(e, swf, where, problems):
    out = []
    for f in (e if e is not None else []):
        if f.get('type') != 'GLOWFILTER':
            problems.add(swf, where, 'filter %s' % f.get('type'))
            continue
        col = f.find('glowColor')
        out.append({'type': 'glow', 'color': [int(col.get(k)) for k in ('red', 'green', 'blue', 'alpha')],
                    'blurX': float(f.get('blurX')), 'blurY': float(f.get('blurY')),
                    'strength': float(f.get('strength')), 'passes': int(f.get('passes')),
                    'inner': f.get('innerGlow') == 'true', 'knockout': f.get('knockout') == 'true'})
        if f.get('compositeSource') != 'true':
            problems.add(swf, where, 'glow with compositeSource false')
    return out


def place_op(t, swf, where, problems):
    for a, v in t.attrib.items():
        if a.startswith('placeFlag') and v == 'true' and a not in PLACE_FLAGS_OK:
            problems.add(swf, where, '%s %s' % (t.get('type'), a))
    op = {'place': int(t.get('depth'))}
    if t.get('placeFlagMove') == 'true':
        op['move'] = True
    if t.get('placeFlagHasCharacter') == 'true':
        op['char'] = int(t.get('characterId'))
    if t.get('placeFlagHasMatrix') == 'true':
        op['m'] = sx.matrix(t.find('matrix'))
    if t.get('placeFlagHasColorTransform') == 'true':
        op['cx'] = cxform(t.find('colorTransform'))
    if t.get('placeFlagHasName') == 'true':
        op['name'] = t.get('name')
    if t.get('placeFlagHasClipDepth') == 'true':
        op['clip'] = int(t.get('clipDepth'))
    if t.get('placeFlagHasRatio') == 'true':
        op['ratio'] = int(t.get('ratio'))
    if t.get('placeFlagHasBlendMode') == 'true':
        op['blend'] = int(t.get('blendMode'))
        if op['blend'] not in BLEND_OK:
            problems.add(swf, where, 'blend mode %d' % op['blend'])
    if t.get('placeFlagHasFilterList') == 'true':
        op['filters'] = glow_list(t.find('surfaceFilterList'), swf, where, problems)
    return op


def timeline(tags, swf, where, problems, allowed):
    frames, labels, cur = [], {}, []
    for t in tags:
        kind = t.get('type')
        if kind not in allowed:
            if kind not in TOP_IGNORED or allowed is SPRITE_TAGS:
                problems.add(swf, where, 'tag %s inside a timeline' % kind)
            continue
        if kind in ('PlaceObject2Tag', 'PlaceObject3Tag'):
            cur.append(place_op(t, swf, '%s depth %s frame %d' % (where, t.get('depth'), len(frames) + 1),
                                problems))
        elif kind == 'RemoveObject2Tag':
            cur.append({'remove': int(t.get('depth'))})
        elif kind == 'FrameLabelTag':
            labels[t.get('name')] = len(frames)
        elif kind == 'ShowFrameTag':
            frames.append(cur)
            cur = []
        elif kind == 'SoundStreamHead2Tag':
            pass  # stream headers without stream blocks (survey): nothing to play
    if cur:
        problems.add(swf, where, '%d timeline ops after the last ShowFrame' % len(cur))
    return frames, labels


def fills_of(fs_el):
    out = []
    inner = fs_el.find('fillStyles') if fs_el is not None else None
    for it in (inner if inner is not None else []):
        t = int(it.get('fillStyleType'))
        rec = {'type': t}
        if t in sx.BITMAP_FILLS:
            rec['bitmap'] = int(it.get('bitmapId'))
            rec['m'] = sx.matrix(it.find('bitmapMatrix'))
        out.append(rec)
    return out


def shape_paths(shapes_el):
    """Walk the shape records: used fill styles (in use order) with their edges, and counts of the rest."""
    fills = fills_of(shapes_el.find('fillStyles'))
    f0 = f1 = ln = 0
    x = y = 0
    used, edges = [], {}
    info = {'lines': 0, 'curves': 0, 'diagonal': 0, 'styleSets': 1}
    for r in shapes_el.find('shapeRecords'):
        kind = r.get('type')
        if kind == 'StyleChangeRecord':
            if r.get('stateNewStyles') == 'true':
                fills = fills_of(r.find('fillStyles'))
                info['styleSets'] += 1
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
                    info['diagonal'] += 1 if dx and dy else 0
                elif r.get('vertLineFlag') == 'true':
                    dx, dy = 0, int(r.get('deltaY'))
                else:
                    dx, dy = int(r.get('deltaX')), 0
            else:
                info['curves'] += 1
                dx = int(r.get('controlDeltaX')) + int(r.get('anchorDeltaX'))
                dy = int(r.get('controlDeltaY')) + int(r.get('anchorDeltaY'))
            for f in (f0, f1):
                if f:
                    key = (info['styleSets'], f)
                    if key not in edges:
                        used.append((key, fills[f - 1]))
                        edges[key] = []
                    edges[key].append((x, y, x + dx, y + dy))
            if ln:
                info['lines'] += 1
            x, y = x + dx, y + dy
    return used, edges, info


def bitmap_quad(tag, bitmaps, swf, where, problems):
    """('quad', quad) for a shape drawn as one bitmap, ('raster', reason) for one to rasterise. Problems are added
    for a shape that looks like one bitmap but does not cover its rectangle exactly."""
    used, edges, info = shape_paths(tag.find('shapes'))
    bmp_fills = [f for _, f in used if f['type'] in sx.BITMAP_FILLS]
    bitmap_quad.last_bitmaps = sorted({f['bitmap'] for f in bmp_fills})
    if not bmp_fills:
        return 'raster', 'vector'
    if any(f['type'] in (sx.FILL_BITMAP_REPEAT, sx.FILL_BITMAP_REPEAT_HARD) for f in bmp_fills):
        return 'raster', 'bitmap-repeat'
    if len(used) != 1 or info['lines'] or info['curves'] or info['diagonal'] or len(edges[used[0][0]]) != 4:
        return 'raster', 'bitmap-mixed'
    f = bmp_fills[0]
    if f['bitmap'] not in bitmaps:
        problems.add(swf, where, 'fills with bitmap %d, which has no exported PNG' % f['bitmap'])
        return 'raster', 'missing bitmap'
    w, h = bitmaps[f['bitmap']]
    a, b, c, d, tx, ty = f['m']
    m = [a / 20.0, b / 20.0, c / 20.0, d / 20.0, tx, ty]
    corners = [(m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]) for u, v in ((0, 0), (w, 0), (0, h), (w, h))]
    bx0, by0 = min(p[0] for p in corners), min(p[1] for p in corners)
    bx1, by1 = max(p[0] for p in corners), max(p[1] for p in corners)
    segs = edges[used[0][0]]
    xs = [s[0] for s in segs] + [s[2] for s in segs]
    ys = [s[1] for s in segs] + [s[3] for s in segs]
    rx0, ry0, rx1, ry1 = min(xs) / 20.0, min(ys) / 20.0, max(xs) / 20.0, max(ys) / 20.0
    quad = {'tex': 'b%d' % f['bitmap'], 'm': m, 'smooth': f['type'] == sx.FILL_BITMAP_CLIP}
    same = all(abs(p - q) <= TOL_PX for p, q in zip((rx0, ry0, rx1, ry1), (bx0, by0, bx1, by1)))
    if same:
        return 'quad', quad
    inside = rx0 >= bx0 - TOL_PX and ry0 >= by0 - TOL_PX and rx1 <= bx1 + TOL_PX and ry1 <= by1 + TOL_PX
    if inside and b == 0 and c == 0 and abs(a) == 20.0 and abs(d) == 20.0:
        # A part of a 1:1 bitmap that is at most flipped: the rectangle taken back into texture pixels.
        us = sorted(((rx0 - tx) / m[0], (rx1 - tx) / m[0]))
        vs = sorted(((ry0 - ty) / m[3], (ry1 - ty) / m[3]))
        exact = (us[0], vs[0], us[1] - us[0], vs[1] - vs[0])
        crop = [round(v) for v in exact]
        if any(abs(v - r) > TOL_PX for v, r in zip(exact, crop)):
            problems.add(swf, where, 'crop rectangle not on whole pixels: %r' % (exact,))
        quad['crop'] = crop
        return 'quad', quad
    problems.add(swf, where, 'bitmap %d does not cover its rectangle: rect %r, bitmap %r'
                 % (f['bitmap'], (rx0, ry0, rx1, ry1), (bx0, by0, bx1, by1)))
    return 'raster', 'bitmap not covering'


def svg_frame(path):
    """(x0, y0, w, h): where the SVG's (0, 0) is in the character's space, and the SVG's size in px."""
    with open(path, encoding='utf-8', errors='replace') as fh:
        head = fh.read(4096)
    o = SVG_ORIGIN.search(head)
    s = SVG_SIZE.search(head)
    if not o or not s:
        return None
    a, b, c, d, tx, ty = (float(v) for v in o.groups())
    if (a, b, c, d) != (1.0, 0.0, 0.0, 1.0):
        return None
    return -tx, -ty, float(s.group(2)), float(s.group(1))


def norm2(m):
    """Largest singular value of the 2x2 part of [a, b, c, d, tx, ty]: the largest scale it applies."""
    a, b, c, d = m[0], m[1], m[2], m[3]
    s1 = a * a + b * b + c * c + d * d
    det = a * d - b * c
    return math.sqrt((s1 + math.sqrt(max(s1 * s1 - 4 * det * det, 0.0))) / 2.0)


def convert(name, folder, xml_path, problems):
    root, tags = sx.load(xml_path)
    png = sx.bitmap_files(folder)
    sizes = {i: sx.png_size(p) for i, p in png.items()}
    sounds = {}
    sdir = os.path.join(folder, 'assets', 'sounds')
    for f in sorted(os.listdir(sdir)) if os.path.isdir(sdir) else []:
        if f.endswith('.mp3'):
            sounds[int(f.split('_', 1)[0].split('.', 1)[0])] = os.path.join(sdir, f)
    fonts = {}
    fdir = os.path.join(folder, 'assets', 'fonts')
    for f in sorted(os.listdir(fdir)) if os.path.isdir(fdir) else []:
        if f.endswith('.ttf'):
            fonts[int(f.split('_', 1)[0])] = os.path.join(fdir, f)
    chars, bitmaps, rasters = {}, {}, {}
    symbols, exports = {}, {}
    font_names = {}
    scenes = None
    morph_svgs = {}
    for t in tags:
        kind = t.get('type')
        if kind in TOP_IGNORED:
            continue
        if kind not in TOP_HANDLED:
            problems.add(name, 'top level', 'tag %s' % kind)
            continue
        cid = sx.char_id(t)
        where = '%s %s' % (kind, cid)
        if kind in sx.BITMAP_TAGS:
            if cid not in png:
                problems.add(name, where, 'no exported PNG')
                continue
            chars[cid] = {'t': 'bitmap', 'tex': 'b%d' % cid, 'w': sizes[cid][0], 'h': sizes[cid][1]}
            bitmaps['b%d' % cid] = {'png': rel(png[cid]), 'w': sizes[cid][0], 'h': sizes[cid][1], 'separate': False}
        elif kind in sx.SHAPE_TAGS:
            b = sx.rect(t.find('shapeBounds'))
            res, info = bitmap_quad(t, sizes, name, where, problems)
            ch = {'t': 'shape', 'bounds': [v / 20.0 for v in b]}
            if res == 'quad':
                ch['q'] = [info]
            else:
                svg = os.path.join(folder, 'vector', 'shapes', '%d.svg' % cid)
                fr = svg_frame(svg) if os.path.isfile(svg) else None
                if fr is None:
                    problems.add(name, where, 'no usable SVG to rasterise (%s)' % info)
                    continue
                ch['raster'] = info
                ch['q'] = [{'tex': 's%d' % cid, 'raster': True}]
                if bitmap_quad.last_bitmaps:
                    ch['rasterBitmaps'] = bitmap_quad.last_bitmaps
                rasters['s%d' % cid] = {'svg': rel(svg), 'x0': fr[0], 'y0': fr[1], 'w': fr[2], 'h': fr[3]}
            chars[cid] = ch
        elif kind in sx.TEXT_TAGS:
            svg = os.path.join(folder, 'vector', 'texts', '%d.svg' % cid)
            fr = svg_frame(svg) if os.path.isfile(svg) else None
            if fr is None:
                problems.add(name, where, 'no usable SVG to rasterise')
                continue
            chars[cid] = {'t': 'shape', 'bounds': [v / 20.0 for v in sx.rect(t.find('textBounds'))],
                          'raster': 'text', 'q': [{'tex': 't%d' % cid, 'raster': True}]}
            rasters['t%d' % cid] = {'svg': rel(svg), 'x0': fr[0], 'y0': fr[1], 'w': fr[2], 'h': fr[3]}
        elif kind in sx.MORPH_TAGS:
            svg = os.path.join(folder, 'vector', 'morphshapes', '%d.svg' % cid)
            fr = svg_frame(svg) if os.path.isfile(svg) else None
            if fr is None:
                problems.add(name, where, 'no usable SVG to rasterise')
                continue
            sb, eb = sx.rect(t.find('startBounds')), sx.rect(t.find('endBounds'))
            chars[cid] = {'t': 'morph', 'startBounds': [v / 20.0 for v in sb], 'endBounds': [v / 20.0 for v in eb],
                          'ratios': {}}
            morph_svgs[cid] = (svg, fr)
        elif kind == 'DefineEditTextTag':
            ch = {'t': 'edittext', 'bounds': [v / 20.0 for v in sx.rect(t.find('bounds'))]}
            for k in ('align', 'leftMargin', 'rightMargin', 'indent', 'leading'):
                if t.get('hasLayout') == 'true':
                    ch[k] = int(t.get(k)) / (20.0 if k != 'align' else 1)
            if t.get('hasFont') == 'true':
                ch['font'] = int(t.get('fontId'))
                ch['size'] = int(t.get('fontHeight')) / 20.0
            if t.get('hasFontClass') == 'true':
                problems.add(name, where, 'edit text with a font class')
            if t.get('hasTextColor') == 'true':
                col = t.find('textColor')
                ch['color'] = [int(col.get(k)) for k in ('red', 'green', 'blue', 'alpha')]
            if t.get('hasMaxLength') == 'true':
                ch['maxLength'] = int(t.get('maxLength'))
            if t.get('hasText') == 'true':
                ch['text'] = t.get('initialText')
            for k in ('html', 'multiline', 'wordWrap', 'readOnly', 'noSelect', 'useOutlines', 'border', 'autoSize',
                      'password', 'wasStatic'):
                ch[k] = t.get(k) == 'true'
            if t.get('variableName'):
                ch['variable'] = t.get('variableName')
            chars[cid] = ch
        elif kind == 'DefineFont3Tag':
            ch = {'t': 'font', 'name': t.get('fontName').replace('\\u0000', '').rstrip('\x00'),
                  'bold': t.get('fontFlagsBold') == 'true', 'italic': t.get('fontFlagsItalic') == 'true',
                  'glyphs': len(list(t.find('glyphShapeTable'))) if t.find('glyphShapeTable') is not None else 0}
            if t.get('fontFlagsHasLayout') == 'true':
                # DefineFont3 metrics are in 1/20 of the 1024-unit EM square.
                for k in ('fontAscent', 'fontDescent', 'fontLeading'):
                    ch[k[4:].lower()] = int(t.get(k)) / 20480.0
            codes = t.find('codeTable')
            if codes is not None and len(list(codes)):
                ch['chars'] = ''.join(chr(int(c.text)) for c in codes)
            if len(ch.get('chars', '')) != ch['glyphs']:
                problems.add(name, where, '%d glyphs but %d codes' % (ch['glyphs'], len(ch.get('chars', ''))))
            if cid in fonts:
                ch['ttf'] = rel(fonts[cid])
                with open(fonts[cid], 'rb') as fh:
                    try:
                        mapped = mi.ttf_codepoints(fh.read())
                    except ValueError as e:
                        problems.add(name, where, 'TTF: %s' % e)
                        mapped = set()
                missing = sorted(c for c in set(ch.get('chars', '')) if ord(c) not in mapped)
                if missing:
                    problems.add(name, where, 'TTF lacks %d of its characters: %r' % (len(missing),
                                                                                     ''.join(missing[:20])))
            elif ch['glyphs']:
                problems.add(name, where, 'font with glyphs but no exported TTF')
            chars[cid] = ch
        elif kind == 'DefineFontNameTag':
            font_names[int(t.get('fontId'))] = t.get('fontName')
        elif kind == 'DefineSoundTag':
            fmt = int(t.get('soundFormat'))
            if fmt != 2:
                problems.add(name, where, 'sound format %d (only MP3 is expected)' % fmt)
                continue
            if cid not in sounds:
                problems.add(name, where, 'no exported MP3')
                continue
            ch = {'t': 'sound', 'mp3': rel(sounds[cid]),
                  'rate': (5512, 11025, 22050, 44100)[int(t.get('soundRate'))],
                  'channels': 2 if t.get('soundType') == 'true' else 1,
                  'samples': int(t.get('soundSampleCount'))}
            err = sound_facts(ch, t.get('soundData'), sounds[cid])
            if err:
                problems.add(name, where, err)
                continue
            chars[cid] = ch
        elif kind == 'DefineSpriteTag':
            frames, labels = timeline(list(t.find('subTags')), name, where, problems, SPRITE_TAGS)
            chars[cid] = {'t': 'sprite', 'frames': frames, 'labels': labels}
        elif kind == 'DefineButton2Tag':
            recs = []
            for r in t.find('characters'):
                rw = '%s depth %s' % (where, r.get('placeDepth'))
                rec = {'states': [s for s, k in (('up', 'buttonStateUp'), ('over', 'buttonStateOver'),
                                                  ('down', 'buttonStateDown'), ('hit', 'buttonStateHitTest'))
                                  if r.get(k) == 'true'],
                       'depth': int(r.get('placeDepth')), 'char': int(r.get('characterId')),
                       'm': sx.matrix(r.find('placeMatrix'))}
                cx = cxform(r.find('colorTransform'))
                if cx and cx != [1.0] * 4 + [0.0] * 4:
                    rec['cx'] = cx
                if r.get('buttonHasBlendMode') == 'true':
                    rec['blend'] = int(r.get('blendMode'))
                    if rec['blend'] not in BLEND_OK:
                        problems.add(name, rw, 'blend mode %d' % rec['blend'])
                if r.get('buttonHasFilterList') == 'true':
                    rec['filters'] = glow_list(r.find('filterList'), name, rw, problems)
                recs.append(rec)
            if t.find('actions') is not None and len(list(t.find('actions'))):
                problems.add(name, where, 'button with AS2 actions')
            chars[cid] = {'t': 'button', 'trackAsMenu': t.get('trackAsMenu') == 'true', 'records': recs}
        elif kind == 'SymbolClassTag':
            ids = [int(i.text) for i in t.find('tags')]
            for i, n in zip(ids, [i.text for i in t.find('names')]):
                symbols[n] = i
        elif kind == 'ExportAssetsTag':
            ids = [int(i.text) for i in t.find('tags')]
            for i, n in zip(ids, [i.text for i in t.find('names')]):
                exports[n] = i
        elif kind == 'DefineSceneAndFrameLabelDataTag':
            scenes = {'scenes': [[int(o.text), n.text] for o, n in zip(t.find('sceneOffsets'), t.find('sceneNames'))],
                      'labels': [[int(f.text), n.text] for f, n in zip(t.find('frameNums'), t.find('frameNames'))]}
    for fid, fname in font_names.items():
        if fid in chars and chars[fid]['t'] == 'font':
            chars[fid]['fullName'] = fname
    root_frames, root_labels = timeline(tags, name, 'root timeline', problems, TOP_HANDLED)
    # Character 0 is the SWF's own main timeline; the document class is linked to it.
    chars[0] = {'t': 'sprite', 'frames': root_frames, 'labels': root_labels, 'root': True}
    # Characters referenced but not defined.
    for cid, ch in list(chars.items()):
        refs = []
        if ch['t'] == 'sprite':
            refs = [op['char'] for fr in ch['frames'] for op in fr if 'char' in op]
        elif ch['t'] == 'button':
            refs = [r['char'] for r in ch['records']]
        elif ch['t'] == 'edittext' and 'font' in ch:
            refs = [ch['font']]
        for r in refs:
            if r not in chars:
                problems.add(name, '%s %d' % (ch['t'], cid), 'refers to undefined character %d' % r)
    for n, i in list(symbols.items()) + list(exports.items()):
        if i not in chars:
            problems.add(name, 'symbol %s' % n, 'character %d not defined' % i)
        elif SEPARATE_IMAGE.match(n):
            if chars[i]['t'] != 'bitmap':
                problems.add(name, 'symbol %s' % n, 'expected a bitmap, found %s' % chars[i]['t'])
            else:
                bitmaps[chars[i]['tex']]['separate'] = True
    for cls, stops in frame_scripts(folder, name, problems).items():
        cid = symbols.get(cls)
        if cid is None or chars.get(cid, {}).get('t') != 'sprite':
            problems.add(name, 'class %s' % cls, 'frame scripts, but the class is not linked to a sprite')
            continue
        for f in stops:
            if f >= len(chars[cid]['frames']):
                problems.add(name, 'class %s' % cls, 'frame script on frame %d of %d' % (f + 1,
                                                                                     len(chars[cid]['frames'])))
        if stops:
            chars[cid]['stop'] = sorted(stops)
    scale, ratios = draw_scales(chars, root_frames, set(symbols.values()) | set(exports.values()))
    for cid, ch in chars.items():
        if ch['t'] == 'shape' and ch.get('raster'):
            key = ch['q'][0]['tex']
            rasters[key]['scale'] = raster_scale(scale.get(cid, 1.0))
            rasters[key]['drawScale'] = round(scale.get(cid, 1.0), 4)
        elif ch['t'] == 'morph':
            svg, fr = morph_svgs[cid]
            for r in sorted(ratios.get(cid, {0})):
                key = 'm%dr%d' % (cid, r)
                ch['ratios'][str(r)] = [{'tex': key, 'raster': True}]
                rasters[key] = {'svg': rel(svg), 'x0': fr[0], 'y0': fr[1], 'w': fr[2], 'h': fr[3], 'ratio': r,
                                'scale': raster_scale(scale.get(cid, 1.0)), 'drawScale': round(scale.get(cid, 1.0), 4)}
    used_bitmaps = {q['tex'] for ch in chars.values() if ch['t'] == 'shape' for q in ch['q'] if not q.get('raster')}
    used_bitmaps |= {b['tex'] for n, i in list(symbols.items()) + list(exports.items())
                     for b in [chars.get(i)] if b and b['t'] == 'bitmap'}
    in_rasters = {'b%d' % i for ch in chars.values() for i in ch.get('rasterBitmaps', [])}
    for key in bitmaps:
        bitmaps[key]['used'] = key in used_bitmaps
        bitmaps[key]['inRasters'] = key in in_rasters
    return {'swf': name, 'frameRate': float(root.get('frameRate')), 'frameCount': int(root.get('frameCount')),
            'chars': {str(k): chars[k] for k in sorted(chars)}, 'bitmaps': bitmaps, 'rasters': rasters,
            'symbols': symbols, 'exports': exports, 'root': {'frames': root_frames, 'labels': root_labels},
            'scenes': scenes}


def raster_scale(s):
    """Rasterise at the largest scale drawn, at least 1, rounded up to a quarter; up to 1 % above a quarter step
    rounds down (a scale of 1.004 is drawn at 1)."""
    return max(1.0, math.ceil(s * 4 / 1.01 - 1e-9) / 4.0)


def draw_scales(chars, root_frames, linked):
    """Largest scale each character is drawn at through the timelines (code may scale further: not visible here),
    and the ratios each morph is shown at."""
    parents = {}          # child id -> list of (parent id or None for root, local scale)
    ratios = {}

    def walk(owner, frames):
        at = {}
        for fr in frames:
            for op in fr:
                if 'remove' in op:
                    at.pop(op['remove'], None)
                    continue
                d = op['place']
                cur = at.get(d, {'char': None, 'm': [1, 0, 0, 1, 0, 0], 'ratio': 0})
                if 'char' in op:
                    if not op.get('move'):
                        cur = {'char': op['char'], 'm': [1, 0, 0, 1, 0, 0], 'ratio': 0}
                    else:
                        cur = dict(cur, char=op['char'])
                if 'm' in op:
                    cur = dict(cur, m=op['m'])
                if 'ratio' in op:
                    cur = dict(cur, ratio=op['ratio'])
                at[d] = cur
                if cur['char'] is not None:
                    parents.setdefault(cur['char'], []).append((owner, norm2(cur['m'])))
                    if chars.get(cur['char'], {}).get('t') == 'morph':
                        ratios.setdefault(cur['char'], set()).add(cur['ratio'])

    for cid, ch in chars.items():   # character 0, the main timeline, is one of them
        if ch['t'] == 'sprite':
            walk(cid, ch['frames'])
        elif ch['t'] == 'button':
            for r in ch['records']:
                parents.setdefault(r['char'], []).append((cid, norm2(r['m'])))
    memo = {}

    def scale_of(cid, stack=()):
        if cid in memo:
            return memo[cid]
        if cid in stack:
            raise ValueError('characters placed inside themselves: %r' % (stack + (cid,),))
        best = 1.0 if (cid in linked or cid not in parents) else 0.0
        for p, s in parents.get(cid, []):
            best = max(best, s * (1.0 if p is None else scale_of(p, stack + (cid,))))
        memo[cid] = best
        return best

    return {cid: scale_of(cid) for cid in chars}, ratios


def main():
    memguard.limit(max_mb=2500, max_seconds=600)
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    problems = Problems()
    totals = {}
    for name, folder, xml_path in sx.swfs():
        doc = convert(name, folder, xml_path, problems)
        with open(os.path.join(out, name + '.json'), 'w', encoding='utf-8', newline='\n') as fh:
            json.dump(doc, fh, indent=None, separators=(',', ':'), sort_keys=True)
        kinds = {}
        for ch in doc['chars'].values():
            kinds[ch['t']] = kinds.get(ch['t'], 0) + 1
        print('%-22s %s; %d bitmaps (%d separate, %d unused), %d rasters' % (
            name, ', '.join('%s %d' % kv for kv in sorted(kinds.items())), len(doc['bitmaps']),
            sum(b['separate'] for b in doc['bitmaps'].values()),
            sum(not b['used'] and not b['inRasters'] for b in doc['bitmaps'].values()), len(doc['rasters'])),
            flush=True)
        for key, b in sorted(doc['bitmaps'].items()):
            if not b['used'] and not b['inRasters']:
                print('    unused bitmap %s %dx%d' % (key, b['w'], b['h']))
        for k, v in kinds.items():
            totals[k] = totals.get(k, 0) + v
    print('all: %s' % ', '.join('%s %d' % kv for kv in sorted(totals.items())))
    print('memory peak %.0f MB' % memguard.tree_mb())
    if problems:
        print('\n%d PROBLEMS:' % len(problems))
        for p in problems:
            print('  ' + p)
        sys.exit(1)
    print('no problems')


if __name__ == '__main__':
    main()
