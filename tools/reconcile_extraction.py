"""reconcile_extraction.py - compare the decompiler's output with the inventory (PLAN.md, Phase 1 step 2).

    python -I -u tools/reconcile_extraction.py <project_root> <extracted_dir> <report_dir>

Three readings of the same 16 SWFs are compared:
    1. reports/inventory/inventory.json   (tools/swf_inventory.py, made before anything was decompiled)
    2. the original SWF bytes, read here with tools/swfread.py (a second, separately written reader)
    3. the files the decompiler wrote into <extracted_dir>

Per SWF it checks: classes and their members, script files, images, sounds, fonts, sprites and their
frames, shapes, morph shapes, texts, buttons, the symbol-class table and the XML. Every file under
<extracted_dir> has to be claimed by one of these checks; a file nobody expects is a mismatch.

A difference is either a MISMATCH, or it is covered by one of the rules in EXPLAINED below. A rule
is not a free pass: each one states a condition that is tested on the original bytes.

Writes <report_dir>/reconciliation.md and reconciliation.json. Exit code 0 only without mismatches.
The decompiler's output is treated as data: it is parsed, never executed.
"""
import collections
import hashlib
import json
import os
import re
import struct
import sys
import xml.etree.ElementTree as ET
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import swfread  # noqa: E402

GAME_DIR = 'games/robo-rampage/es/'
LOADER = 'gameloader.swf'
MAX_READ = 64 * 1024 * 1024

EXPLAINED = {
    'E1': 'Script files and classes are different things. The decompiler writes one file per script of '
          'the bytecode. A script holds one public definition, which is a class, an interface, or a '
          'package-level function, variable, constant or namespace; a private helper class shares the '
          'file of its script. The files expected here are derived from the script table of the '
          'original bytecode, and every class of the inventory is found in exactly one of them.',
    'E2': 'A font tag without glyphs has no outlines, so there is no TTF to write. Tested: the font '
          'tag in the original SWF has a glyph count of 0, and no file carries its id.',
    'E3': 'The decompiler writes an empty WAV (header only, 0 samples) for a sound-stream header on '
          'the main timeline that has no stream data. Tested: the original SWF has a SoundStreamHead '
          'tag on the main timeline and not a single SoundStreamBlock, and the file is a 44-byte WAV '
          'header with a data length of 0. It is not one of the sounds of the game.',
    'E4': 'The symbol table file lists the pairs of the ExportAssets tag (the older linkage tag) '
          'followed by the pairs of the SymbolClass tag. The inventory lists the SymbolClass pairs. '
          'Tested: the rows equal ExportAssets + SymbolClass read from the original bytes, in that '
          'order, and every ExportAssets pair is also a SymbolClass pair.',
}


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def read_bytes(path):
    with open(path, 'rb') as f:
        data = f.read(MAX_READ + 1)
    if len(data) > MAX_READ:
        raise ValueError('%s is larger than %d bytes' % (path, MAX_READ))
    return data


def list_files(folder):
    found = []
    for base, dirs, files in os.walk(folder):
        dirs.sort()
        for f in files:
            found.append(os.path.relpath(os.path.join(base, f), folder).replace(os.sep, '/'))
    return sorted(found)


# ---------------------------------------------------------------------------------------------------
# small readers for the exported formats

def png_info(path):
    """Width, height, bit depth, colour type of a PNG after checking its signature, every chunk
    checksum and the closing IEND chunk."""
    d = read_bytes(path)
    if d[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('no PNG signature')
    p = 8
    header = None
    ended = False
    while p + 12 <= len(d):
        length = struct.unpack_from('>I', d, p)[0]
        kind = d[p + 4:p + 8]
        end = p + 12 + length
        if end > len(d):
            raise ValueError('chunk %r runs past the end of the file' % kind)
        if zlib.crc32(d[p + 4:p + 8 + length]) != struct.unpack_from('>I', d, p + 8 + length)[0]:
            raise ValueError('bad checksum in chunk %r' % kind)
        if kind == b'IHDR':
            header = struct.unpack_from('>IIBB', d, p + 8)
        if kind == b'IEND':
            ended = True
            p = end
            break
        p = end
    if header is None or not ended or p != len(d):
        raise ValueError('incomplete PNG (header %s, IEND %s, %d bytes after it)' % (header is not None, ended,
                                                                                    len(d) - p))
    return header


MP3_RATES = {3: (44100, 48000, 32000), 2: (22050, 24000, 16000), 0: (11025, 12000, 8000)}
MP3_KBPS_V1 = (0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320)
MP3_KBPS_V2 = (0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160)


def mp3_info(d):
    """Walk the MPEG layer III frames of an MP3 stream: rate, channels, frame count, sample count."""
    p = 0
    frames = 0
    samples = 0
    rate = channels = None
    while p + 4 <= len(d):
        h = struct.unpack_from('>I', d, p)[0]
        if h >> 21 != 0x7FF:
            break
        version = (h >> 19) & 3
        layer = (h >> 17) & 3
        bitrate_index = (h >> 12) & 15
        rate_index = (h >> 10) & 3
        padding = (h >> 9) & 1
        if version == 1 or layer != 1 or bitrate_index in (0, 15) or rate_index == 3:
            break
        frame_rate = MP3_RATES[version][rate_index]
        kbps = (MP3_KBPS_V1 if version == 3 else MP3_KBPS_V2)[bitrate_index]
        per_frame = 1152 if version == 3 else 576
        length = (144000 if version == 3 else 72000) * kbps // frame_rate + padding
        frame_channels = 1 if (h >> 6) & 3 == 3 else 2
        if rate is None:
            rate, channels = frame_rate, frame_channels
        elif (rate, channels) != (frame_rate, frame_channels):
            break
        if p + length > len(d):
            break
        p += length
        frames += 1
        samples += per_frame
    return {'rate': rate, 'channels': channels, 'frames': frames, 'samples': samples, 'unparsed': len(d) - p}


def ttf_info(path):
    """Glyph count and the set of character codes a TrueType font maps to a glyph."""
    d = read_bytes(path)
    count = struct.unpack_from('>H', d, 4)[0]
    tables = {}
    for i in range(count):
        tag, _cs, off, length = struct.unpack_from('>4sIII', d, 12 + 16 * i)
        tables[tag.decode('latin-1')] = (off, length)
    for needed in ('maxp', 'cmap', 'glyf', 'head'):
        if needed not in tables:
            raise ValueError('table %s missing' % needed)
    glyphs = struct.unpack_from('>H', d, tables['maxp'][0] + 4)[0]
    cmap = tables['cmap'][0]
    codes = set()
    for i in range(struct.unpack_from('>H', d, cmap + 2)[0]):
        _platform, _encoding, off = struct.unpack_from('>HHI', d, cmap + 4 + 8 * i)
        sub = cmap + off
        fmt = struct.unpack_from('>H', d, sub)[0]
        if fmt == 4:
            seg = struct.unpack_from('>H', d, sub + 6)[0] // 2
            ends = sub + 14
            starts = ends + 2 * seg + 2
            deltas = starts + 2 * seg
            ranges = deltas + 2 * seg
            for s in range(seg):
                end = struct.unpack_from('>H', d, ends + 2 * s)[0]
                start = struct.unpack_from('>H', d, starts + 2 * s)[0]
                delta = struct.unpack_from('>H', d, deltas + 2 * s)[0]
                range_offset = struct.unpack_from('>H', d, ranges + 2 * s)[0]
                for c in range(start, end + 1):
                    if c == 0xFFFF:
                        continue
                    if range_offset == 0:
                        gid = (c + delta) & 0xFFFF
                    else:
                        gid = struct.unpack_from('>H', d, ranges + 2 * s + range_offset + 2 * (c - start))[0]
                        if gid:
                            gid = (gid + delta) & 0xFFFF
                    if gid:
                        codes.add(c)
        elif fmt == 12:
            for g in range(struct.unpack_from('>I', d, sub + 12)[0]):
                start, end, _gid = struct.unpack_from('>III', d, sub + 16 + 12 * g)
                codes.update(range(start, end + 1))
        elif fmt == 0:
            codes.update(c for c in range(256) if d[sub + 6 + c])
        elif fmt == 6:
            first, n = struct.unpack_from('>HH', d, sub + 6)
            codes.update(first + k for k in range(n) if struct.unpack_from('>H', d, sub + 10 + 2 * k)[0])
        else:
            raise ValueError('cmap format %d is not read by this check' % fmt)
    return {'glyphs': glyphs, 'codes': codes}


def is_empty_wav(path):
    d = read_bytes(path)
    return (len(d) == 44 and d[:4] == b'RIFF' and d[8:12] == b'WAVE' and d[36:40] == b'data'
            and struct.unpack_from('<I', d, 40)[0] == 0)


def safe_xml_head(path):
    """Refuse XML that declares a document type or entities (nothing the decompiler writes does)."""
    with open(path, 'rb') as f:
        head = f.read(4096)
    if b'<!DOCTYPE' in head or b'<!ENTITY' in head:
        raise ValueError('XML with a DOCTYPE or ENTITY declaration is not parsed')


def svg_wellformed(path):
    safe_xml_head(path)
    root = None
    for event, elem in ET.iterparse(path, events=('start', 'end')):
        if root is None:
            root = elem.tag
        if event == 'end':
            elem.clear()
    return root


XML_TAG_NAMES = {'CSMSettings': 'CSMTextSettings', 'DoABC2': 'DoABC', 'DoABC': 'DoABC1'}


def xml_summary(path):
    """Tag counts of the decompiler's XML (main timeline and inside sprites) and the bytecode it holds."""
    safe_xml_head(path)
    top = collections.Counter()
    nested = collections.Counter()
    bodies = {}
    stack = []
    for event, elem in ET.iterparse(path, events=('start', 'end')):
        if event == 'start':
            stack.append(elem.tag)
            depth = len(stack)
            kind = elem.get('type', '')
            if depth == 1:
                if elem.tag != 'swf':
                    raise ValueError('root element is %r, not swf' % elem.tag)
                if elem.get('hasEndTag') == 'true':
                    top['End'] += 1
            elif stack == ['swf', 'tags', 'item'] and kind.endswith('Tag'):
                name = kind[:-3]
                top[XML_TAG_NAMES.get(name, name)] += 1
                if kind == 'DefineSpriteTag' and elem.get('hasEndTag') == 'true':
                    nested['End'] += 1
            elif stack == ['swf', 'tags', 'item', 'subTags', 'item'] and kind.endswith('Tag'):
                name = kind[:-3]
                nested[XML_TAG_NAMES.get(name, name)] += 1
            if kind == 'MethodBody' and elem.get('codeBytes') is not None:
                index = int(elem.get('method_info'))
                if index in bodies:
                    raise ValueError('two bodies for method %d in the XML' % index)
                bodies[index] = elem.get('codeBytes')
        else:
            stack.pop()
            if len(stack) >= 3:
                elem.clear()
    return dict(top), dict(nested), bodies


CLASS_LINE = re.compile(r'^(?P<indent> *)(?P<mods>(?:(?:public|internal|private|final|dynamic)\s+)*)'
                        r'(?P<kind>class|interface)\s+(?P<name>[\w$]+)'
                        r'(?:\s+extends\s+(?P<ext>[\w$.<>,\s]+?))?(?:\s+implements\s+(?P<impl>[\w$.,\s]+?))?\s*$')
# The decompiler writes name#123 when a class has members of the same name in different namespaces
# (123 is the namespace's index). The suffix is not part of the name.
MEMBER_LINE = re.compile(r'^(?P<mods>(?:[A-Za-z_$][\w$]*\s+)*?)'
                         r'(?:function\s+(?:(?P<acc>get|set)\s+)?(?P<fname>[\w$]+)(?:#\d+)?\s*\(|'
                         r'(?P<vkind>var|const|namespace)\s+(?P<vname>[\w$]+))')
PACKAGE_LINE = re.compile(r'^package(?:\s+(?P<name>[\w$.]+))?\s*$')


def short(name):
    return name.rsplit('.', 1)[-1].rsplit(':', 1)[-1]


def parse_as(path):
    """The classes and interfaces declared in one decompiled .as file, with their members.
    Relies on the decompiler's layout: a member is declared exactly one indent step (3 spaces) inside
    its class; everything deeper is code."""
    text = read_bytes(path).decode('utf-8')
    lines = text.replace('\r\n', '\n').split('\n')
    package = None
    in_package = False
    classes = []
    current = None
    for line in lines:
        if current is None:
            m = PACKAGE_LINE.match(line)
            if m and package is None:
                package = m.group('name') or ''
                in_package = True
                continue
            if in_package and line == '}':
                in_package = False
                continue
            m = CLASS_LINE.match(line)
            if m:
                ext = [short(x.strip()) for x in (m.group('ext') or '').split(',') if x.strip()]
                impl = [short(x.strip()) for x in (m.group('impl') or '').split(',') if x.strip()]
                current = {'package': package if in_package else '', 'name': m.group('name'),
                           'interface': m.group('kind') == 'interface', 'indent': len(m.group('indent')),
                           'extends': ext, 'implements': impl, 'methods': [], 'accessors': [], 'fields': [],
                           'static_methods': [], 'static_fields': [], 'in_package': in_package}
                classes.append(current)
            continue
        indent = len(line) - len(line.lstrip(' '))
        if line.strip() == '}' and indent == current['indent']:
            current = None
            continue
        if indent != current['indent'] + 3:
            continue
        m = MEMBER_LINE.match(line.strip())
        if not m:
            continue
        # a namespace declared in a class is a constant of the class, not of its instances
        static = 'static' in m.group('mods').split() or m.group('vkind') == 'namespace'
        if m.group('fname'):
            name = m.group('fname')
            if m.group('acc'):
                current['static_methods' if static else 'accessors'].append(name)
            elif static:
                current['static_methods'].append(name)
            elif name != current['name']:
                current['methods'].append(name)
        else:
            current['static_fields' if static else 'fields'].append(m.group('vname'))
    return package, classes


# ---------------------------------------------------------------------------------------------------

class Results:
    def __init__(self):
        self.rows = []

    def add(self, swf, check, expected, found, ok, note='', rule=''):
        status = 'match' if ok and not rule else ('explained' if ok else 'MISMATCH')
        self.rows.append({'swf': swf, 'check': check, 'expected': expected, 'found': found, 'status': status,
                          'rule': rule, 'note': note})
        return ok

    def mismatches(self):
        return [r for r in self.rows if r['status'] == 'MISMATCH']


def first(items, limit=6):
    items = list(items)
    text = ', '.join(str(i) for i in items[:limit])
    return text + (' ... (%d in all)' % len(items) if len(items) > limit else '')


DEFINITION_WORDS = {'class': 'class or interface', 'const': 'constant or namespace',
                    'slot': 'variable or function', 'method': 'function', 'function': 'function',
                    'getter': 'getter', 'setter': 'setter'}


def check_swf(res, name, inv, swf_path, out, totals):
    claimed = set()
    files = list_files(out) if os.path.isdir(out) else []
    file_set = set(files)

    def claim(rel):
        if rel in file_set:
            claimed.add(rel)
            return True
        return False

    swf = swfread.load_swf(swf_path)
    tags = swfread.walk_tags(swf)

    # -- the two independent readers must agree with each other before either is used as a reference
    top = collections.Counter(t.name for t in tags if t.parent == 0)
    nested = collections.Counter(t.name for t in tags if t.parent != 0)
    res.add(name, 'tag counts, second reader vs inventory (main timeline)', sum(inv['tags'].values()),
            sum(top.values()), dict(top) == inv['tags'])
    res.add(name, 'tag counts, second reader vs inventory (inside sprites)', sum(inv['nested_tags'].values()),
            sum(nested.values()), dict(nested) == inv['nested_tags'])
    by_kind = collections.defaultdict(list)
    for t in tags:
        if t.kind:
            by_kind[t.kind].append(t)
    ids = [t.char_id for t in tags if t.kind]
    res.add(name, 'character ids are unique', len(ids), len(set(ids)), len(ids) == len(set(ids)))

    # Linkage names, read from the original bytes. The decompiler appends them to the file name of a
    # linked character: first the ExportAssets name, then the SymbolClass name.
    export_pairs = []
    symbol_pairs = []
    for t in tags:
        if t.code == 56:
            export_pairs += swfread.linkage_pairs(swf, t)
        elif t.code == 76:
            symbol_pairs += swfread.linkage_pairs(swf, t)
    link_names = collections.defaultdict(list)
    for cid, link in export_pairs + symbol_pairs:
        link_names[cid].append(link)

    def suffix(cid):
        return ''.join('_' + n for n in link_names.get(cid, []))

    def same_linkage(cid, inventory_names):
        return sorted(set(inventory_names)) == sorted(set(link_names.get(cid, [])))

    # -- scripts and classes
    blocks = swfread.abc_blocks(swf, tags)
    inv_abc = inv.get('abc') or {'classes': [], 'bodies': 0, 'methods': 0, 'code_bytes': 0}
    abcs = [swfread.Abc(swf.data, start, end) for _n, start, end in blocks]
    res.add(name, 'bytecode blocks read to the last byte', len(blocks), sum(1 for a in abcs if a.complete),
            all(a.complete for a in abcs))
    n_classes = sum(len(a.instances) for a in abcs)
    n_bodies = sum(len(a.bodies) for a in abcs)
    res.add(name, 'classes in the bytecode, second reader vs inventory', len(inv_abc['classes']), n_classes,
            n_classes == len(inv_abc['classes']))
    res.add(name, 'method bodies in the bytecode, second reader vs inventory', inv_abc['bodies'], n_bodies,
            n_bodies == inv_abc['bodies'])
    expected_paths = []
    definition_kinds = collections.Counter()
    other_definitions = []
    script_problems = []
    for a in abcs:
        for index, path, kind in swfread.script_files(a):
            if path is None:
                script_problems.append('script %d has no public or package-internal definition' % index)
                continue
            expected_paths.append(path)
            definition_kinds[DEFINITION_WORDS.get(kind, kind)] += 1
            if kind != 'class':
                other_definitions.append('%s (%s)' % (path.replace('/', '.'), DEFINITION_WORDS.get(kind, kind)))
    n_scripts = sum(len(a.scripts) for a in abcs)
    totals['scripts'] += n_scripts
    for folder, ext in (('as', '.as'), ('pcode', '.pcode')):
        prefix = folder + '/scripts/'
        found = sorted(f[len(prefix):-len(ext)] for f in files if f.startswith(prefix) and f.endswith(ext))
        odd = [f for f in files if f.startswith(folder + '/') and not (f.startswith(prefix) and f.endswith(ext))]
        missing = sorted(set(expected_paths) - set(found))
        extra = sorted(set(found) - set(expected_paths))
        ok = not missing and not extra and not odd and not script_problems and len(found) == n_scripts
        note = ''
        if not ok:
            note = 'missing: %s; unexpected: %s; other files: %s; %s' % (first(missing), first(extra), first(odd),
                                                                        first(script_problems))
        rule = 'E1' if ok and n_scripts != len(inv_abc['classes']) else ''
        if rule:
            note = ('%d scripts hold %d classes. The scripts\' public definitions: %s.' % (
                n_scripts, len(inv_abc['classes']),
                ', '.join('%d x %s' % (c, k) for k, c in sorted(definition_kinds.items()))))
            if folder == 'as':
                note += ' The %d that are not classes: %s' % (len(other_definitions),
                                                             ', '.join(sorted(other_definitions)))
        res.add(name, '%s files = scripts of the bytecode' % ext, n_scripts, len(found), ok, note, rule)
        for f in found:
            claim(prefix + f + ext)
        totals[ext + ' files'] += len(found)

    declared = {}
    parse_problems = []
    for f in files:
        if f.startswith('as/scripts/') and f.endswith('.as'):
            try:
                _package, classes = parse_as(os.path.join(out, *f.split('/')))
            except (ValueError, UnicodeDecodeError) as e:
                parse_problems.append('%s: %s' % (f, e))
                continue
            for c in classes:
                key = (c['package'], c['name'])
                if key in declared:
                    parse_problems.append('%s.%s declared twice' % key)
                c['file'] = f
                declared[key] = c
    inv_classes = {(c['package'], c['name']): c for c in inv_abc['classes']}
    missing = sorted(set(inv_classes) - set(declared))
    extra = sorted(set(declared) - set(inv_classes))
    res.add(name, 'classes: inventory vs declarations in the .as files', len(inv_classes), len(declared),
            not missing and not extra and not parse_problems and len(inv_classes) == len(inv_abc['classes']),
            '' if not (missing or extra or parse_problems) else
            'not declared: %s; not in the inventory: %s; %s' % (first('.'.join(k) for k in missing),
                                                                first('.'.join(k) for k in extra),
                                                                first(parse_problems)))
    totals['classes'] += len(declared)
    member_problems = []
    members_checked = 0
    for key in sorted(set(inv_classes) & set(declared)):
        ic = inv_classes[key]
        dc = declared[key]
        label = '.'.join(k for k in key if k)
        if ic['interface'] != dc['interface']:
            member_problems.append('%s: interface flag differs' % label)
        if ic['interface']:
            if sorted(short(x) for x in ic['implements']) != sorted(dc['extends']):
                member_problems.append('%s: extended interfaces differ (%s / %s)' % (label, ic['implements'],
                                                                                     dc['extends']))
        else:
            inv_super = short(ic['super']) if ic['super'] else ''
            dec_super = dc['extends'][0] if dc['extends'] else 'Object'
            if (inv_super or 'Object') != dec_super:
                member_problems.append('%s: superclass differs (%s / %s)' % (label, ic['super'], dc['extends']))
            if sorted(short(x) for x in ic['implements']) != sorted(dc['implements']):
                member_problems.append('%s: implemented interfaces differ (%s / %s)' % (label, ic['implements'],
                                                                                        dc['implements']))
        for field in ('methods', 'accessors', 'fields', 'static_methods', 'static_fields'):
            if ic[field] != len(dc[field]):
                member_problems.append('%s: %d %s in the bytecode, %d declared' % (label, ic[field], field,
                                                                                  len(dc[field])))
        dec_members = set(dc['methods']) | set(dc['accessors']) | set(dc['fields'])
        dec_static = set(dc['static_methods']) | set(dc['static_fields'])
        if set(ic['members']) != dec_members:
            member_problems.append('%s: member names differ (%s)' % (
                label, first(sorted(set(ic['members']) ^ dec_members))))
        if set(ic['static_members']) != dec_static:
            member_problems.append('%s: static member names differ (%s)' % (
                label, first(sorted(set(ic['static_members']) ^ dec_static))))
        members_checked += sum(len(dc[field]) for field in ('methods', 'accessors', 'fields',
                                                            'static_methods', 'static_fields'))
    expected_members = sum(c['methods'] + c['accessors'] + c['fields'] + c['static_methods'] + c['static_fields']
                           for c in inv_abc['classes'])
    res.add(name, 'class members: kind, count and names per class', expected_members, members_checked,
            not member_problems and members_checked == expected_members, first(member_problems, 8))
    totals['class members'] += members_checked

    # -- images
    bad = []
    for b in inv['bitmaps']:
        rel = 'assets/images/%d%s.png' % (b['id'], suffix(b['id']))
        if not claim(rel):
            bad.append('%d: %s missing' % (b['id'], rel))
            continue
        try:
            w, h, _depth, _ctype = png_info(os.path.join(out, *rel.split('/')))
        except ValueError as e:
            bad.append('%d: %s' % (b['id'], e))
            continue
        if [w, h] != b['dims']:
            bad.append('%d: %dx%d, inventory %s' % (b['id'], w, h, b['dims']))
    found = [f for f in files if f.startswith('assets/images/')]
    walker_ids = sorted(t.char_id for t in by_kind['image'])
    if walker_ids != sorted(b['id'] for b in inv['bitmaps']):
        bad.append('image ids differ between the two readers')
    res.add(name, 'images: one valid PNG per bitmap, same size', len(inv['bitmaps']), len(found),
            not bad and len(found) == len(inv['bitmaps']), first(bad))
    totals['images'] += len(found)

    # -- sounds
    bad = []
    sound_tags = {t.char_id: t for t in by_kind['sound']}
    for s in inv['sounds']:
        rel = 'assets/sounds/%d%s.mp3' % (s['id'], suffix(s['id']))
        if s['id'] not in sound_tags or not claim(rel):
            bad.append('%d: %s missing' % (s['id'], rel))
            continue
        info = swfread.sound_info(swf, sound_tags[s['id']])
        data = read_bytes(os.path.join(out, *rel.split('/')))
        if s['format'] != 'MP3' or info['format'] != 2:
            bad.append('%d: not MP3 (%s, %s)' % (s['id'], s['format'], info['format']))
            continue
        if data != info['data'][2:]:
            bad.append('%d: file differs from the sound data in the SWF' % s['id'])
        mp3 = mp3_info(data)
        if mp3['unparsed'] or mp3['rate'] != s['rate'] or (mp3['channels'] == 2) != s['stereo']:
            bad.append('%d: MPEG frames say %s Hz %s ch, %d bytes unread; inventory %s Hz stereo=%s'
                       % (s['id'], mp3['rate'], mp3['channels'], mp3['unparsed'], s['rate'], s['stereo']))
        if not 0 <= mp3['samples'] - info['samples'] <= 4 * 1152:
            bad.append('%d: %d samples in the MPEG frames, %d declared' % (s['id'], mp3['samples'],
                                                                        info['samples']))
        if not same_linkage(s['id'], s['linkage']):
            bad.append('%d: linkage names differ between the two readers' % s['id'])
    mp3_files = sum(1 for f in files if f.startswith('assets/sounds/') and f.endswith('.mp3'))
    res.add(name, 'sounds: one MP3 per sound, bytes identical to the SWF', len(inv['sounds']), mp3_files,
            not bad and len(sound_tags) == len(inv['sounds']) == mp3_files, first(bad))
    totals['sounds'] += mp3_files
    stream_heads = [t for t in tags if t.parent == 0 and t.code in (18, 45)]
    stream_blocks = [t for t in tags if t.code == 19]
    for rel in [f for f in files if f.startswith('assets/sounds/') and f not in claimed]:
        ok = (rel == 'assets/sounds/-1.wav' and len(stream_heads) == 1 and not stream_blocks
              and is_empty_wav(os.path.join(out, *rel.split('/'))))
        claim(rel)
        res.add(name, 'extra sound file %s' % rel, 'none', rel, ok,
                'empty WAV for a sound-stream header without data' if ok else 'unexpected sound file',
                'E3' if ok else '')

    # -- fonts
    bad = []
    font_tags = {t.char_id: t for t in by_kind['font']}
    exported = 0
    characters = 0
    for fnt in inv['fonts']:
        # file name: id, linkage names, font name
        rel = 'assets/fonts/%d%s_%s.ttf' % (fnt['id'], suffix(fnt['id']), fnt['name'])
        info = swfread.font_info(swf, font_tags[fnt['id']]) if fnt['id'] in font_tags else None
        if info is None or info['glyphs'] != fnt['glyphs'] or info['name'] != fnt['name']:
            bad.append('%d: the two readers disagree about this font' % fnt['id'])
            continue
        if fnt['glyphs'] == 0:
            ok = not [f for f in files if f.startswith('assets/fonts/%d_' % fnt['id'])]
            res.add(name, 'font %d "%s" has no glyphs' % (fnt['id'], fnt['name']), 'TTF', 'no file', ok,
                    '' if ok else 'a file exists for a font without glyphs', 'E2' if ok else '')
            continue
        if not claim(rel):
            bad.append('%d: %s missing' % (fnt['id'], rel))
            continue
        exported += 1
        try:
            ttf = ttf_info(os.path.join(out, *rel.split('/')))
        except (ValueError, struct.error, IndexError) as e:
            bad.append('%d: %s' % (fnt['id'], e))
            continue
        lost = sorted(set(info['codes']) - ttf['codes'])
        characters += len(set(info['codes']))
        if lost:
            bad.append('%d: characters missing from the TTF: %s' % (fnt['id'], first(lost)))
        if ttf['glyphs'] < fnt['glyphs']:
            bad.append('%d: TTF has %d glyphs, the SWF font %d' % (fnt['id'], ttf['glyphs'], fnt['glyphs']))
    with_glyphs = sum(1 for fnt in inv['fonts'] if fnt['glyphs'])
    res.add(name, 'fonts: one TTF per font with glyphs, every character present', with_glyphs, exported,
            not bad and exported == with_glyphs and len(font_tags) == len(inv['fonts']),
            first(bad) if bad else ('%d characters checked' % characters if characters else ''))
    totals['font tags'] += len(font_tags)
    totals['font files'] += exported

    # -- sprites and frames
    bad = []
    sprite_tags = {t.char_id: t for t in by_kind['sprite']}
    sprite_dirs = {f.split('/')[1] for f in files if f.startswith('frames/')}
    frames_found = 0
    for sp in inv['sprites']:
        folder = 'frames/DefineSprite_%d%s' % (sp['id'], suffix(sp['id']))
        tag = sprite_tags.get(sp['id'])
        if tag is None or tag.frames != sp['frames'] or tag.show_frames != sp['frames']:
            bad.append('%d: the two readers disagree about the frame count' % sp['id'])
        if not same_linkage(sp['id'], sp['linkage']):
            bad.append('%d: linkage names differ between the two readers' % sp['id'])
        present = sorted(f for f in files if f.startswith(folder + '/'))
        wanted = sorted('%s/%d.png' % (folder, n) for n in range(1, sp['frames'] + 1))
        if present != wanted:
            bad.append('%d: %d frame files in %s, %d frames' % (sp['id'], len(present), folder, sp['frames']))
        sizes = set()
        for rel in present:
            claim(rel)
            try:
                sizes.add(png_info(os.path.join(out, *rel.split('/')))[:2])
            except ValueError as err:
                bad.append('%s: %s' % (rel, err))
        if len(sizes) > 1:
            bad.append('%d: frames of different sizes %s' % (sp['id'], sorted(sizes)))
        frames_found += len(present)
    total_frames = sum(sp['frames'] for sp in inv['sprites'])
    res.add(name, 'sprites: one folder each', len(inv['sprites']), len(sprite_dirs),
            not bad and len(sprite_dirs) == len(inv['sprites']) and len(sprite_tags) == len(inv['sprites']),
            first(bad))
    res.add(name, 'sprite frames: one valid PNG per frame', total_frames, frames_found,
            not bad and frames_found == total_frames, first(bad))
    totals['sprites'] += len(sprite_dirs)
    totals['sprite frames'] += frames_found

    # -- shapes, morph shapes, texts, buttons (ids from the second reader, counts from the inventory)
    def id_files(kind, folder, pattern, count_expected, label):
        bad = []
        wanted = sorted(t.char_id for t in by_kind[kind])
        for cid in wanted:
            for rel in pattern(cid):
                if not claim(rel):
                    bad.append('%d: %s missing' % (cid, rel))
                elif rel.endswith('.svg'):
                    try:
                        root = svg_wellformed(os.path.join(out, *rel.split('/')))
                        if not root.endswith('svg'):
                            bad.append('%s: root element %s' % (rel, root))
                    except (ET.ParseError, ValueError) as e:
                        bad.append('%s: %s' % (rel, e))
        found = [f for f in files if f.startswith(folder + '/')]
        ok = not bad and len(wanted) == count_expected == len(found)
        res.add(name, label, count_expected, len(found), ok,
                first(bad) if bad else ('' if ok else '%d ids in the SWF, %d files' % (len(wanted), len(found))))
        return len(found)

    inv_shapes = sum(v for k, v in inv['shapes'].items() if k != 'morph')
    inv_morphs = inv['shapes'].get('morph', 0)
    totals['shapes'] += id_files('shape', 'vector/shapes', lambda c: ['vector/shapes/%d.svg' % c], inv_shapes,
                                 'shapes: one well-formed SVG per shape')
    totals['morph shapes'] += id_files('morphshape', 'vector/morphshapes',
                                       lambda c: ['vector/morphshapes/%d.svg' % c], inv_morphs,
                                       'morph shapes: one well-formed SVG each')
    by_kind['anytext'] = by_kind['text'] + by_kind['edittext']
    inv_texts = inv['static_texts'] + len(inv['edit_texts'])
    edit_ok = sorted(e['id'] for e in inv['edit_texts']) == sorted(t.char_id for t in by_kind['edittext'])
    n = id_files('anytext', 'vector/texts', lambda c: ['vector/texts/%d.svg' % c], inv_texts,
                 'texts: one well-formed SVG per static or dynamic text')
    totals['texts'] += n
    for sub in ('formatted', 'plain'):
        id_files('anytext', 'text/' + sub, lambda c, sub=sub: ['text/%s/%d.txt' % (sub, c)], inv_texts,
                 'texts: one %s text file each' % sub)
    if not edit_ok:
        res.add(name, 'dynamic text ids, second reader vs inventory', len(inv['edit_texts']),
                len(by_kind['edittext']), False, 'ids differ')
    bad = []
    button_dirs = {f.split('/')[2] for f in files if f.startswith('vector/buttons/')}
    states = ['1_up.svg', '2_over.svg', '3_down.svg', '4_hittest.svg']    # the four states of a button
    for t in by_kind['button']:
        folder = 'vector/buttons/%s_%d%s' % (t.name, t.char_id, suffix(t.char_id))
        present = sorted(f for f in files if f.startswith(folder + '/'))
        if present != [folder + '/' + s for s in states]:
            bad.append('%d: files %s' % (t.char_id, [p.rsplit('/', 1)[1] for p in present]))
        for rel in present:
            claim(rel)
            try:
                svg_wellformed(os.path.join(out, *rel.split('/')))
            except (ET.ParseError, ValueError) as err:
                bad.append('%s: %s' % (rel, err))
    res.add(name, 'buttons: one folder with the four state SVGs each', inv['buttons']['count'], len(button_dirs),
            not bad and len(button_dirs) == inv['buttons']['count'] == len(by_kind['button']), first(bad))
    totals['buttons'] += len(button_dirs)

    # -- symbol table
    rel = 'assets/symbolClass/symbols.csv'
    rows = None
    if claim(rel):
        rows = []
        for line in read_bytes(os.path.join(out, *rel.split('/'))).decode('utf-8').replace('\r\n', '\n').split('\n'):
            if line:
                m = re.match(r'^(\d+);"(.*)"$', line)
                rows.append((int(m.group(1)), m.group(2)) if m else ('?', line))
    inv_pairs = sorted((l['id'], l['name']) for l in inv['linkage'])
    ok = rows is not None and sorted(symbol_pairs) == inv_pairs and rows == export_pairs + symbol_pairs \
        and set(export_pairs) <= set(symbol_pairs)
    rule = 'E4' if ok and export_pairs else ''
    res.add(name, 'symbol table rows', len(inv_pairs), len(rows) if rows is not None else 'no file', ok,
            '%d ExportAssets rows + %d SymbolClass rows' % (len(export_pairs), len(symbol_pairs)) if rule else
            ('' if ok else 'rows differ from the tags in the SWF'), rule)
    totals['symbol-class pairs'] += (len(rows) - len(export_pairs)) if rows is not None else 0

    # -- XML
    xml_rel = name.rsplit('/', 1)[-1] + '.xml'
    if claim(xml_rel):
        try:
            x_top, x_nested, x_bodies = xml_summary(os.path.join(out, xml_rel))
        except (ET.ParseError, ValueError) as e:
            res.add(name, 'XML is well-formed', 'yes', str(e), False)
        else:
            res.add(name, 'XML: tags on the main timeline, by type', sum(inv['tags'].values()),
                    sum(x_top.values()), x_top == inv['tags'],
                    '' if x_top == inv['tags'] else 'differs: %s' % first(
                        '%s %s/%s' % (k, inv['tags'].get(k), x_top.get(k))
                        for k in sorted(set(inv['tags']) | set(x_top)) if inv['tags'].get(k) != x_top.get(k)))
            res.add(name, 'XML: tags inside sprites, by type', sum(inv['nested_tags'].values()),
                    sum(x_nested.values()), x_nested == inv['nested_tags'],
                    '' if x_nested == inv['nested_tags'] else 'differs: %s' % first(
                        '%s %s/%s' % (k, inv['nested_tags'].get(k), x_nested.get(k))
                        for k in sorted(set(inv['nested_tags']) | set(x_nested))
                        if inv['nested_tags'].get(k) != x_nested.get(k)))
            same = 0
            differ = []
            for a in abcs:
                for b in a.bodies:
                    if x_bodies.get(b['method'], '').lower() == b['code'].hex():
                        same += 1
                    else:
                        differ.append(b['method'])
            res.add(name, 'XML: bytecode of every method body equals the SWF', n_bodies, same,
                    not differ and len(x_bodies) == n_bodies and len(abcs) <= 1, first(differ))
            totals['method bodies'] += same
    else:
        res.add(name, 'XML file', xml_rel, 'missing', False)

    leftovers = sorted(file_set - claimed)
    res.add(name, 'files nobody expects', 0, len(leftovers), not leftovers, first(leftovers))
    totals['files'] += len(files)


def write_report(report_dir, res, totals, expected_totals, context):
    os.makedirs(report_dir, exist_ok=True)
    mism = res.mismatches()
    explained = [r for r in res.rows if r['status'] == 'explained']
    lines = ['# Reconciliation of the extraction against the inventory', '',
             'Generated by `tools/reconcile_extraction.py`. Do not edit; run the tool again.', '',
             '- Extracted folder: `%s`' % context['extracted'],
             '- Inventory: `reports/inventory/inventory.json` (archive sha256 `%s`)' % context['archive_sha256'],
             '- Decompiler: %s' % context['decompiler'],
             '- Checks: %d, of which %d match, %d are explained differences, **%d are mismatches**'
             % (len(res.rows), len(res.rows) - len(mism) - len(explained), len(explained), len(mism)), '',
             '**Result: %s**' % ('reconciled, every difference is explained' if not mism else
                                 'NOT reconciled, see the mismatches below'), '',
             '## Totals', '', '| What | Expected | Extracted | |', '|---|---:|---:|---|']
    for label, key in context['total_rows']:
        want = expected_totals.get(key)
        got = totals.get(key, 0)
        lines.append('| %s | %s | %s | %s |' % (label, '{:,}'.format(want) if want is not None else '',
                                                '{:,}'.format(got),
                                                'match' if want is None or want == got else '**differs**'))
    lines += ['', 'Expected numbers come from the inventory, except the script files, whose number is the '
              'script count of the bytecode as read by the second reader. Extracted numbers are counted from '
              'the files, per SWF, by the checks further down.', '']
    if mism:
        lines += ['## Mismatches', '', '| SWF | Check | Expected | Found | Note |', '|---|---|---:|---:|---|']
        for r in mism:
            lines.append('| %s | %s | %s | %s | %s |' % (r['swf'], r['check'], r['expected'], r['found'],
                                                        r['note'].replace('|', '/')))
        lines.append('')
    lines += ['## Explained differences', '']
    if not explained:
        lines.append('None.')
    for rule in sorted({r['rule'] for r in explained}):
        lines += ['**%s.** %s' % (rule, EXPLAINED[rule]), '']
        for r in explained:
            if r['rule'] == rule:
                lines.append('- `%s`: %s (expected %s, found %s)%s' % (
                    r['swf'], r['check'], r['expected'], r['found'], ': ' + r['note'] if r['note'] else ''))
        lines.append('')
    lines += ['## Per SWF', '']
    by_swf = collections.OrderedDict()
    for r in res.rows:
        by_swf.setdefault(r['swf'], []).append(r)
    for swf, rows in by_swf.items():
        lines += ['### %s' % swf, '', '| Check | Expected | Found | Result |', '|---|---:|---:|---|']
        for r in rows:
            result = r['status'] if r['status'] != 'explained' else 'explained (%s)' % r['rule']
            if r['status'] == 'MISMATCH':
                result = '**MISMATCH** ' + r['note'].replace('|', '/')
            elif r['note'] and r['status'] == 'match':
                result += ', ' + r['note'].replace('|', '/')
            lines.append('| %s | %s | %s | %s |' % (r['check'], r['expected'], r['found'], result))
        lines.append('')
    with open(os.path.join(report_dir, 'reconciliation.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines) + '\n')
    with open(os.path.join(report_dir, 'reconciliation.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'result': 'reconciled' if not mism else 'not reconciled', 'checks': len(res.rows),
                   'mismatches': len(mism), 'explained': len(explained), 'totals': dict(totals),
                   'expected_totals': expected_totals, 'rules': EXPLAINED, 'rows': res.rows}, f, indent=1)
        f.write('\n')


def main():
    if len(sys.argv) != 4:
        print(__doc__, flush=True)
        return 2
    root, extracted, report_dir = (os.path.abspath(a) for a in sys.argv[1:])
    for stale in ('reconciliation.md', 'reconciliation.json'):
        if os.path.exists(os.path.join(report_dir, stale)):
            os.remove(os.path.join(report_dir, stale))     # no old report may pass for a new one
    with open(os.path.join(root, 'reports', 'inventory', 'inventory.json'), encoding='utf-8') as f:
        inv = json.load(f)
    manifest_path = os.path.join(extracted, 'EXTRACTION.json')
    if not os.path.isfile(manifest_path):
        print('ERROR: %s not found' % manifest_path, flush=True)
        return 2
    with open(manifest_path, encoding='utf-8') as f:
        manifest = json.load(f)
    sources = {s['output']: s for s in manifest['sources']}
    game = [s for s in inv['swfs'] if s['path'].startswith(GAME_DIR) and not s['path'].endswith(LOADER)]
    res = Results()
    totals = collections.Counter()
    res.add('(all)', 'game SWFs in the inventory', 16, len(game), len(game) == 16)
    res.add('(all)', 'SWFs in the extraction manifest', len(game), len(sources), len(sources) == len(game))

    # every file of the extraction must be the file its own checksum list describes
    sums_path = os.path.join(extracted, 'SHA256SUMS')
    listed = {}
    if os.path.isfile(sums_path):
        with open(sums_path, encoding='utf-8') as f:
            for line in f:
                if line.strip():
                    digest, rel = line.rstrip('\n').split(' *', 1)
                    listed[rel] = digest
    all_files = [f for f in list_files(extracted) if f != 'SHA256SUMS']
    changed = [f for f in all_files if listed.get(f) != sha256_file(os.path.join(extracted, *f.split('/')))]
    missing = sorted(set(listed) - set(all_files))
    # each kind of difference is named, so that many of one kind cannot push the other out of the note
    note = '; '.join(text for text in (first(['missing: ' + f for f in missing], 15),
                                       first(['changed or not listed: ' + f for f in changed], 15)) if text)
    res.add('(all)', 'files match the extraction\'s own SHA256SUMS', len(listed),
            len(set(listed) & set(all_files)) - sum(1 for f in changed if f in listed),
            not changed and not missing, note)

    expected_dirs = set()
    for s in game:
        name = s['path'][len(GAME_DIR):-len('.swf')]
        expected_dirs.add(name)
        swf_path = os.path.join(root, 'original', 'site', *s['path'].split('/'))
        digest = sha256_file(swf_path)
        src = sources.get(name, {})
        res.add(name, 'same file in inventory, original/ and extraction manifest', s['sha256'][:16] + '...',
                digest[:16] + '...', digest == s['sha256'] == src.get('sha256'))
        check_swf(res, name, s, swf_path, os.path.join(extracted, *name.split('/')), totals)
        print('%-30s %s' % (name, 'ok' if not [r for r in res.rows if r['swf'] == name
                                                 and r['status'] == 'MISMATCH'] else 'MISMATCH'), flush=True)
    stray = [f for f in all_files if f != 'EXTRACTION.json'
             and not any(f.startswith(d + '/') for d in expected_dirs)]
    res.add('(all)', 'files outside the 16 SWF folders', 0, len(stray), not stray, first(stray))

    expected_totals = {
        'classes': sum(len((s.get('abc') or {}).get('classes', [])) for s in game),
        'images': sum(len(s['bitmaps']) for s in game),
        'sounds': sum(len(s['sounds']) for s in game),
        'sprites': sum(len(s['sprites']) for s in game),
        'sprite frames': sum(sp['frames'] for s in game for sp in s['sprites']),
        'font tags': sum(len(s['fonts']) for s in game),
        'font files': sum(1 for s in game for f in s['fonts'] if f['glyphs']),
        'shapes': sum(v for s in game for k, v in s['shapes'].items() if k != 'morph'),
        'morph shapes': sum(s['shapes'].get('morph', 0) for s in game),
        'texts': sum(s['static_texts'] + len(s['edit_texts']) for s in game),
        'buttons': sum(s['buttons']['count'] for s in game),
        'symbol-class pairs': sum(len(s['linkage']) for s in game),
        'method bodies': sum((s.get('abc') or {}).get('bodies', 0) for s in game),
        'class members': sum(c['methods'] + c['accessors'] + c['fields'] + c['static_methods'] + c['static_fields']
                             for s in game for c in (s.get('abc') or {}).get('classes', [])),
    }
    main_swf = [s for s in game if s['path'].endswith('roborampage_original.swf')][0]
    context = {
        'extracted': os.path.relpath(extracted, root).replace(os.sep, '/'),
        'archive_sha256': inv['archive_sha256'],
        'decompiler': '%s %s' % (manifest['decompiler']['name'], manifest['decompiler']['version']),
        'total_rows': [
            ('Classes and interfaces, 16 SWFs (main SWF: %d)' % len(main_swf['abc']['classes']), 'classes'),
            ('Class members checked by kind and name', 'class members'),
            ('Method bodies (bytecode in the XML identical to the SWF)', 'method bodies'),
            ('Bitmaps (PNG)', 'images'), ('Sounds (MP3)', 'sounds'), ('Sprites', 'sprites'),
            ('Sprite frames (PNG)', 'sprite frames'), ('Font tags, read from the SWFs', 'font tags'),
            ('Fonts with glyphs (TTF)', 'font files'),
            ('Shapes (SVG)', 'shapes'), ('Morph shapes (SVG)', 'morph shapes'),
            ('Static and dynamic texts', 'texts'), ('Buttons', 'buttons'),
            ('Symbol-class pairs', 'symbol-class pairs'),
            ('Script files (.as)', '.as files'), ('Files in the 16 SWF folders', 'files')],
    }
    expected_totals['.as files'] = totals['scripts']
    for key, want in expected_totals.items():
        res.add('(all)', 'total: %s' % key, want, totals.get(key, 0), want == totals.get(key, 0))
    write_report(report_dir, res, totals, expected_totals, context)
    mism = res.mismatches()
    explained = [r for r in res.rows if r['status'] == 'explained']
    print('checks: %d, match: %d, explained: %d, MISMATCH: %d' % (len(res.rows), len(res.rows) - len(mism)
                                                                  - len(explained), len(explained), len(mism)),
          flush=True)
    for r in mism[:60]:
        print('  MISMATCH %s | %s | expected %s, found %s | %s' % (r['swf'], r['check'], r['expected'], r['found'],
                                                                   r['note'][:400]), flush=True)
    print('report: %s' % os.path.join(report_dir, 'reconciliation.md'), flush=True)
    return 1 if mism else 0


if __name__ == '__main__':
    sys.exit(main())
