"""Shared reading of the decompiler's SWF XML dumps (extracted/<swf>/<swf>.xml) for the Phase 3 asset tools.

The XML and the files next to it are decompiler output: treated as data (parsed, never run).
Units: SWF coordinates are twips (1/20 px); helpers here return pixels unless they say otherwise.
"""
import os
import struct
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXTRACTED = os.path.join(ROOT, 'extracted')

SHAPE_TAGS = ('DefineShapeTag', 'DefineShape2Tag', 'DefineShape3Tag', 'DefineShape4Tag')
MORPH_TAGS = ('DefineMorphShapeTag', 'DefineMorphShape2Tag')
TEXT_TAGS = ('DefineTextTag', 'DefineText2Tag')
EDIT_TEXT_TAGS = ('DefineEditTextTag',)
BUTTON_TAGS = ('DefineButtonTag', 'DefineButton2Tag')
BITMAP_TAGS = ('DefineBitsTag', 'DefineBitsJPEG2Tag', 'DefineBitsJPEG3Tag', 'DefineBitsJPEG4Tag',
               'DefineBitsLosslessTag', 'DefineBitsLossless2Tag')

# FILLSTYLE types (SWF spec): solid, gradients, bitmaps.
FILL_SOLID = 0x00
FILL_LINEAR = 0x10
FILL_RADIAL = 0x12
FILL_FOCAL = 0x13
FILL_BITMAP_REPEAT = 0x40
FILL_BITMAP_CLIP = 0x41
FILL_BITMAP_REPEAT_HARD = 0x42   # repeating, not smoothed
FILL_BITMAP_CLIP_HARD = 0x43     # clipped, not smoothed
BITMAP_FILLS = (FILL_BITMAP_REPEAT, FILL_BITMAP_CLIP, FILL_BITMAP_REPEAT_HARD, FILL_BITMAP_CLIP_HARD)
NO_BITMAP = 65535                # bitmapId of the placeholder fill every bitmap shape carries


def swfs():
    """The 16 game SWFs as (name, folder, xml path), in a fixed order: main SWF first, then by folder."""
    out = []
    for dirpath, dirnames, filenames in os.walk(EXTRACTED):
        dirnames.sort()
        name = os.path.basename(dirpath)
        if name + '.xml' in filenames:
            out.append((name, dirpath, os.path.join(dirpath, name + '.xml')))
    out.sort(key=lambda t: (t[0] != 'roborampage_original', os.path.relpath(t[1], EXTRACTED)))
    return out


def load(xml_path):
    """The top-level tag list of one dump, and the root element (frame rate, stage size)."""
    root = ET.parse(xml_path).getroot()
    return root, list(root.find('tags'))


def char_id(tag):
    for k in ('shapeId', 'characterID', 'characterId', 'spriteId', 'buttonId', 'fontID', 'fontId', 'soundId'):
        v = tag.get(k)
        if v is not None:
            return int(v)
    return None


def num(e, k, default=0.0):
    v = e.get(k)
    return float(v) if v is not None else default


def matrix(e):
    """SWF MATRIX element -> [a, b, c, d, tx, ty], tx and ty in pixels. None for a missing element."""
    if e is None:
        return None
    scale = e.get('hasScale') == 'true'
    rot = e.get('hasRotate') == 'true'
    a = num(e, 'scaleX', 1.0) if scale else 1.0
    d = num(e, 'scaleY', 1.0) if scale else 1.0
    b = num(e, 'rotateSkew0') if rot else 0.0
    c = num(e, 'rotateSkew1') if rot else 0.0
    return [a, b, c, d, num(e, 'translateX') / 20.0, num(e, 'translateY') / 20.0]


def rect(e):
    """SWF RECT element -> (xmin, ymin, xmax, ymax) in twips (integers)."""
    return tuple(int(e.get(k)) for k in ('Xmin', 'Ymin', 'Xmax', 'Ymax'))


def png_size(path):
    """Width and height from a PNG's IHDR, reading 24 bytes."""
    with open(path, 'rb') as fh:
        head = fh.read(24)
    if head[:8] != b'\x89PNG\r\n\x1a\n' or head[12:16] != b'IHDR':
        raise ValueError('not a PNG: %s' % path)
    return struct.unpack('>II', head[16:24])


def bitmap_files(folder):
    """Bitmap id -> exported PNG path ('<id>.png' or '<id>_<linkage>.png') for one SWF folder."""
    img = os.path.join(folder, 'assets', 'images')
    out = {}
    if os.path.isdir(img):
        for f in sorted(os.listdir(img)):
            if f.endswith('.png'):
                out[int(f.split('_', 1)[0].split('.', 1)[0])] = os.path.join(img, f)
    return out
