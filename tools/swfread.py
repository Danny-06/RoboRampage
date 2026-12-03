"""swfread.py - a small reader for SWF files, their tags and their ActionScript 3 bytecode (ABC).

Used by the Phase 1 checks (reconcile_extraction.py, decompile_health.py) as a reader that is
independent of the decompiler: it takes the bytes of the original SWF and reports what is in them.
It was written separately from tools/swf_inventory.py and shares no code with it, so the inventory,
this reader and the decompiler are three readings of the same files that can be compared.

Nothing from a SWF is executed; the files are data. Limits guard against absurd sizes.

    swf = load_swf(path)                 container: version, frame rate, the tag bytes
    for t in walk_tags(swf): ...         every tag, sprites' inner tags included
    abc = Abc(data, start, end)          one DoABC block: constant pool, classes, scripts, method bodies
    disassemble(code)                    instructions of one method body
"""
import struct
import zlib

MAX_FILE = 64 * 1024 * 1024
MAX_BODY = 256 * 1024 * 1024

TAG_NAMES = {
    0: 'End', 1: 'ShowFrame', 2: 'DefineShape', 4: 'PlaceObject', 5: 'RemoveObject', 6: 'DefineBits',
    7: 'DefineButton', 8: 'JPEGTables', 9: 'SetBackgroundColor', 10: 'DefineFont', 11: 'DefineText',
    12: 'DoAction', 13: 'DefineFontInfo', 14: 'DefineSound', 15: 'StartSound', 17: 'DefineButtonSound',
    18: 'SoundStreamHead', 19: 'SoundStreamBlock', 20: 'DefineBitsLossless', 21: 'DefineBitsJPEG2',
    22: 'DefineShape2', 23: 'DefineButtonCxform', 24: 'Protect', 26: 'PlaceObject2', 28: 'RemoveObject2',
    32: 'DefineShape3', 33: 'DefineText2', 34: 'DefineButton2', 35: 'DefineBitsJPEG3',
    36: 'DefineBitsLossless2', 37: 'DefineEditText', 39: 'DefineSprite', 41: 'ProductInfo', 43: 'FrameLabel',
    45: 'SoundStreamHead2', 46: 'DefineMorphShape', 48: 'DefineFont2', 56: 'ExportAssets',
    57: 'ImportAssets', 58: 'EnableDebugger', 59: 'DoInitAction', 60: 'DefineVideoStream', 61: 'VideoFrame',
    62: 'DefineFontInfo2', 63: 'DebugID', 64: 'EnableDebugger2', 65: 'ScriptLimits', 66: 'SetTabIndex',
    69: 'FileAttributes', 70: 'PlaceObject3', 71: 'ImportAssets2', 72: 'DoABC1', 73: 'DefineFontAlignZones',
    74: 'CSMTextSettings', 75: 'DefineFont3', 76: 'SymbolClass', 77: 'Metadata', 78: 'DefineScalingGrid',
    82: 'DoABC', 83: 'DefineShape4', 84: 'DefineMorphShape2', 86: 'DefineSceneAndFrameLabelData',
    87: 'DefineBinaryData', 88: 'DefineFontName', 89: 'StartSound2', 90: 'DefineBitsJPEG4', 91: 'DefineFont4',
}

# Tags that define a character; the character id is the first 16-bit value of the tag.
KIND_OF = {
    2: 'shape', 22: 'shape', 32: 'shape', 83: 'shape', 46: 'morphshape', 84: 'morphshape',
    6: 'image', 21: 'image', 35: 'image', 90: 'image', 20: 'image', 36: 'image',
    14: 'sound', 10: 'font', 48: 'font', 75: 'font', 91: 'font', 11: 'text', 33: 'text', 37: 'edittext',
    7: 'button', 34: 'button', 39: 'sprite', 87: 'binary', 60: 'video',
}


class SwfError(Exception):
    pass


class Swf:
    def __init__(self, path, signature, version, declared, data, tags_start, frame_rate, frame_count, rect):
        self.path = path
        self.signature = signature
        self.version = version
        self.declared_length = declared
        self.data = data                    # the file body after the 8-byte header, uncompressed
        self.tags_start = tags_start
        self.frame_rate = frame_rate
        self.frame_count = frame_count
        self.rect = rect                    # xmin, xmax, ymin, ymax in twips


def _u16(d, p):
    return d[p] | (d[p + 1] << 8)


def _u32(d, p):
    return struct.unpack_from('<I', d, p)[0]


def _cstring(d, p, end):
    e = d.index(0, p, end)
    return d[p:e].decode('utf-8', 'replace'), e + 1


def load_swf(path):
    with open(path, 'rb') as f:
        raw = f.read(MAX_FILE + 1)
    if len(raw) > MAX_FILE:
        raise SwfError('%s: larger than %d bytes' % (path, MAX_FILE))
    if len(raw) < 21 or raw[:3] not in (b'FWS', b'CWS'):
        raise SwfError('%s: not an uncompressed or zlib-compressed SWF' % path)
    declared = _u32(raw, 4)
    if raw[:3] == b'CWS':
        dec = zlib.decompressobj()
        data = dec.decompress(raw[8:], MAX_BODY)
        if dec.unconsumed_tail:
            raise SwfError('%s: uncompressed body larger than %d bytes' % (path, MAX_BODY))
    else:
        data = raw[8:]
    if len(data) + 8 != declared:
        raise SwfError('%s: header says %d bytes, body has %d' % (path, declared, len(data) + 8))
    nbits = data[0] >> 3
    total = 5 + 4 * nbits
    value = int.from_bytes(data[:(total + 7) // 8], 'big') >> (((total + 7) // 8) * 8 - total)
    rect = []
    for i in range(4):
        v = (value >> (nbits * (3 - i))) & ((1 << nbits) - 1)
        if nbits and v & (1 << (nbits - 1)):
            v -= 1 << nbits
        rect.append(v)
    p = (total + 7) // 8
    return Swf(path, raw[:3].decode(), raw[3], declared, data, p + 4, _u16(data, p) / 256.0, _u16(data, p + 2),
               rect)


def _iter(d, p, end):
    """Tags of one tag list: (code, payload start, payload length). Stops after the End tag."""
    while p + 2 <= end:
        v = _u16(d, p)
        p += 2
        code = v >> 6
        length = v & 0x3F
        if length == 0x3F:
            length = _u32(d, p)
            p += 4
        if p + length > end:
            raise SwfError('tag %d at %d runs past the end of its list' % (code, p))
        yield code, p, length
        p += length
        if code == 0:
            return
    raise SwfError('tag list without End tag')


class Tag:
    __slots__ = ('code', 'name', 'start', 'length', 'parent', 'char_id', 'kind', 'frames', 'show_frames')

    def __init__(self, code, start, length, parent):
        self.code = code
        self.name = TAG_NAMES.get(code, 'Tag%d' % code)
        self.start = start
        self.length = length
        self.parent = parent                # 0 for the main timeline, else the id of the enclosing sprite
        self.char_id = None
        self.kind = KIND_OF.get(code)
        self.frames = None                  # sprites: the frame count field
        self.show_frames = None             # sprites: ShowFrame tags actually present


def walk_tags(swf):
    """Every tag of the file in file order; the tags inside a sprite follow their DefineSprite tag."""
    d = swf.data
    out = []
    for code, start, length in _iter(d, swf.tags_start, len(d)):
        t = Tag(code, start, length, 0)
        if t.kind:
            t.char_id = _u16(d, start)
        out.append(t)
        if code == 39:
            t.frames = _u16(d, start + 2)
            shown = 0
            for c2, s2, l2 in _iter(d, start + 4, start + length):
                inner = Tag(c2, s2, l2, t.char_id)
                if inner.kind:
                    raise SwfError('definition tag %s inside sprite %d' % (inner.name, t.char_id))
                if c2 == 1:
                    shown += 1
                out.append(inner)
            t.show_frames = shown
    return out


def linkage_pairs(swf, tag):
    """(character id, name) pairs of an ExportAssets or SymbolClass tag, in tag order."""
    d = swf.data
    p = tag.start
    end = tag.start + tag.length
    count = _u16(d, p)
    p += 2
    pairs = []
    for _ in range(count):
        cid = _u16(d, p)
        name, p = _cstring(d, p + 2, end)
        pairs.append((cid, name))
    if p != end:
        raise SwfError('%s: %d bytes left after %d entries' % (tag.name, end - p, count))
    return pairs


def sound_info(swf, tag):
    """DefineSound: format code, rate code, 16-bit flag, stereo flag, sample count, data bytes."""
    d = swf.data
    flags = d[tag.start + 2]
    return {'id': _u16(d, tag.start), 'format': flags >> 4, 'rate_code': (flags >> 2) & 3,
            'bits16': bool(flags & 2), 'stereo': bool(flags & 1), 'samples': _u32(d, tag.start + 3),
            'data': bytes(d[tag.start + 7:tag.start + tag.length])}


def font_info(swf, tag):
    """DefineFont2/DefineFont3: name, glyph count and the character code of every glyph."""
    d = swf.data
    if tag.code not in (48, 75):
        raise SwfError('font_info reads DefineFont2 and DefineFont3 only, not %s' % tag.name)
    p = tag.start + 2
    flags = d[p]
    name_len = d[p + 2]
    name = bytes(d[p + 3:p + 3 + name_len]).split(b'\0')[0].decode('utf-8', 'replace')
    p += 3 + name_len
    glyphs = _u16(d, p)
    p += 2
    codes = []
    if glyphs:
        wide_offsets = bool(flags & 0x08)
        table = p                                              # the code table offset counts from here
        p += glyphs * (4 if wide_offsets else 2)
        code_table = table + (_u32(d, p) if wide_offsets else _u16(d, p))
        wide_codes = bool(flags & 0x04)
        for i in range(glyphs):
            codes.append(_u16(d, code_table + 2 * i) if wide_codes else d[code_table + i])
        if code_table + glyphs * (2 if wide_codes else 1) > tag.start + tag.length:
            raise SwfError('font %d: code table runs past the end of the tag' % _u16(d, tag.start))
    return {'id': _u16(d, tag.start), 'name': name, 'glyphs': glyphs, 'codes': codes,
            'bold': bool(flags & 0x01), 'italic': bool(flags & 0x02)}


def abc_blocks(swf, tags=None):
    """(name, start, end) of every ABC block: DoABC (82) carries flags and a name first, DoABC1 (72) does not."""
    d = swf.data
    out = []
    for t in (tags if tags is not None else walk_tags(swf)):
        if t.code == 82:
            name, p = _cstring(d, t.start + 4, t.start + t.length)
            out.append((name, p, t.start + t.length))
        elif t.code == 72:
            out.append(('', t.start, t.start + t.length))
    return out


# ---------------------------------------------------------------------------------------------------
# ABC (AVM2 bytecode container)

NS_KINDS = {0x08: 'Namespace', 0x16: 'PackageNamespace', 0x17: 'PackageInternalNs', 0x18: 'ProtectedNamespace',
            0x19: 'ExplicitNamespace', 0x1A: 'StaticProtectedNs', 0x05: 'PrivateNamespace'}
TRAIT_KINDS = {0: 'slot', 1: 'method', 2: 'getter', 3: 'setter', 4: 'class', 5: 'function', 6: 'const'}


class Abc:
    def __init__(self, d, start, end):
        self.d = d
        self.p = start
        self.end = end
        self.minor = self._u16()
        self.major = self._u16()
        self.ints = [0] + [self._s32() for _ in range(max(self._u30() - 1, 0))]
        self.uints = [0] + [self._u30() for _ in range(max(self._u30() - 1, 0))]
        n = max(self._u30() - 1, 0)
        self.doubles = [float('nan')] + list(struct.unpack_from('<%dd' % n, d, self.p))
        self.p += 8 * n
        self.strings = ['']
        for _ in range(max(self._u30() - 1, 0)):
            ln = self._u30()
            self.strings.append(d[self.p:self.p + ln].decode('utf-8', 'replace'))
            self.p += ln
        self.namespaces = [(0, 0)]
        for _ in range(max(self._u30() - 1, 0)):
            kind = self._u8()
            self.namespaces.append((kind, self._u30()))
        self.ns_sets = [[]]
        for _ in range(max(self._u30() - 1, 0)):
            self.ns_sets.append([self._u30() for _ in range(self._u30())])
        # Multinames as (kind name, values...). The kinds ending in A are the attribute forms (@name).
        self.multinames = [None]
        for _ in range(max(self._u30() - 1, 0)):
            kind = self._u8()
            if kind in (0x07, 0x0D):
                ns = self._u30()
                self.multinames.append(('QName' if kind == 0x07 else 'QNameA', ns, self._u30()))
            elif kind in (0x0F, 0x10):
                self.multinames.append(('RTQName' if kind == 0x0F else 'RTQNameA', self._u30()))
            elif kind in (0x11, 0x12):
                self.multinames.append(('RTQNameL' if kind == 0x11 else 'RTQNameLA',))
            elif kind in (0x09, 0x0E):
                name = self._u30()
                self.multinames.append(('Multiname' if kind == 0x09 else 'MultinameA', name, self._u30()))
            elif kind in (0x1B, 0x1C):
                self.multinames.append(('MultinameL' if kind == 0x1B else 'MultinameLA', self._u30()))
            elif kind == 0x1D:
                base = self._u30()
                self.multinames.append(('TypeName', base, [self._u30() for _ in range(self._u30())]))
            else:
                raise SwfError('unknown multiname kind 0x%02x' % kind)
        self.methods = []
        for _ in range(self._u30()):
            param_count = self._u30()
            return_type = self._u30()
            param_types = [self._u30() for _ in range(param_count)]
            name = self._u30()
            flags = self._u8()
            optional = []
            if flags & 0x08:
                for _ in range(self._u30()):
                    value = self._u30()
                    optional.append((value, self._u8()))
            param_names = [self._u30() for _ in range(param_count)] if flags & 0x80 else []
            self.methods.append({'param_types': param_types, 'return_type': return_type, 'name': name,
                                 'flags': flags, 'optional': optional, 'param_names': param_names})
        self.metadata = []
        for _ in range(self._u30()):
            name = self._u30()
            count = self._u30()
            keys = [self._u30() for _ in range(count)]
            values = [self._u30() for _ in range(count)]
            self.metadata.append((name, list(zip(keys, values))))
        self.instances = []
        class_count = self._u30()
        for _ in range(class_count):
            name = self._u30()
            super_name = self._u30()
            flags = self._u8()
            protected_ns = self._u30() if flags & 0x08 else 0
            interfaces = [self._u30() for _ in range(self._u30())]
            iinit = self._u30()
            self.instances.append({'name': name, 'super': super_name, 'flags': flags, 'protected_ns': protected_ns,
                                   'interfaces': interfaces, 'iinit': iinit, 'traits': self._traits()})
        self.classes = []
        for _ in range(class_count):
            cinit = self._u30()
            self.classes.append({'cinit': cinit, 'traits': self._traits()})
        self.scripts = []
        for _ in range(self._u30()):
            init = self._u30()
            self.scripts.append({'init': init, 'traits': self._traits()})
        self.bodies = []
        self.body_of = {}
        for _ in range(self._u30()):
            method = self._u30()
            max_stack = self._u30()
            local_count = self._u30()
            init_scope_depth = self._u30()
            max_scope_depth = self._u30()
            code_length = self._u30()
            code = bytes(d[self.p:self.p + code_length])
            if len(code) != code_length:
                raise SwfError('method body runs past the end of the ABC block')
            self.p += code_length
            exceptions = []
            for _ in range(self._u30()):
                exceptions.append(tuple(self._u30() for _ in range(5)))   # from, to, target, type, var name
            body = {'method': method, 'max_stack': max_stack, 'local_count': local_count,
                    'init_scope_depth': init_scope_depth, 'max_scope_depth': max_scope_depth, 'code': code,
                    'exceptions': exceptions, 'traits': self._traits()}
            if method in self.body_of:
                raise SwfError('two bodies for method %d' % method)
            self.body_of[method] = body
            self.bodies.append(body)
        self.complete = self.p == end        # True when the block was read exactly to its last byte

    # -- primitive readers
    def _u8(self):
        v = self.d[self.p]
        self.p += 1
        return v

    def _u16(self):
        v = self.d[self.p] | (self.d[self.p + 1] << 8)
        self.p += 2
        return v

    def _u30(self):
        result = 0
        shift = 0
        while True:
            b = self.d[self.p]
            self.p += 1
            result |= (b & 0x7F) << shift
            shift += 7
            if not b & 0x80 or shift >= 35:
                break
        return result & 0xFFFFFFFF

    def _s32(self):
        v = self._u30()
        return v - (1 << 32) if v & 0x80000000 else v

    def _traits(self):
        out = []
        for _ in range(self._u30()):
            name = self._u30()
            kind_byte = self._u8()
            kind = kind_byte & 0x0F
            t = {'name': name, 'kind': TRAIT_KINDS.get(kind), 'attrs': kind_byte >> 4}
            if kind in (0, 6):
                t['slot_id'] = self._u30()
                t['type'] = self._u30()
                t['value'] = self._u30()
                t['value_kind'] = self._u8() if t['value'] else 0
            elif kind == 4:
                t['slot_id'] = self._u30()
                t['class'] = self._u30()
            elif kind == 5:
                t['slot_id'] = self._u30()
                t['method'] = self._u30()
            elif kind in (1, 2, 3):
                t['disp_id'] = self._u30()
                t['method'] = self._u30()
            else:
                raise SwfError('unknown trait kind %d' % kind)
            t['metadata'] = [self._u30() for _ in range(self._u30())] if (kind_byte >> 4) & 0x04 else []
            out.append(t)
        return out

    # -- names
    def string(self, i):
        return self.strings[i] if 0 <= i < len(self.strings) else '?string%d' % i

    def namespace(self, i):
        """(kind name, name) of a namespace; ('*', '') for index 0."""
        if not 0 < i < len(self.namespaces):
            return '*', ''
        kind, name = self.namespaces[i]
        return NS_KINDS.get(kind, 'Ns%02x' % kind), self.string(name)

    def qname(self, i):
        """(namespace kind, namespace name, local name) of a QName multiname; None for any other kind."""
        if not 0 < i < len(self.multinames):
            return None
        m = self.multinames[i]
        if m[0] not in ('QName', 'QNameA'):
            return None
        kind, ns = self.namespace(m[1])
        return kind, ns, self.string(m[2])

    def local_name(self, i):
        """The plain name of a multiname, without namespaces ('*' when it has none)."""
        if not 0 < i < len(self.multinames):
            return '*'
        m = self.multinames[i]
        if m[0] in ('QName', 'QNameA'):
            return self.string(m[2])
        if m[0] in ('RTQName', 'RTQNameA', 'Multiname', 'MultinameA'):
            return self.string(m[1])
        if m[0] == 'TypeName':
            return '%s.<%s>' % (self.local_name(m[1]), ','.join(self.local_name(x) for x in m[2]))
        return '*'

    def dotted(self, i):
        """package.Name for a QName, the plain name for the other kinds."""
        q = self.qname(i)
        if q is None:
            return self.local_name(i)
        return q[1] + '.' + q[2] if q[1] and q[0] in ('PackageNamespace', 'PackageInternalNs') else q[2]


# ---------------------------------------------------------------------------------------------------
# AVM2 instructions. Operand letters: u = unsigned 30-bit, b = signed byte, B = unsigned byte,
# j = 24-bit jump offset, S = lookupswitch table, s = signed value stored as 30-bit (pushshort).

OPCODES = {
    0x01: ('bkpt', ''), 0x02: ('nop', ''), 0x03: ('throw', ''), 0x04: ('getsuper', 'u'), 0x05: ('setsuper', 'u'),
    0x06: ('dxns', 'u'), 0x07: ('dxnslate', ''), 0x08: ('kill', 'u'), 0x09: ('label', ''),
    0x0C: ('ifnlt', 'j'), 0x0D: ('ifnle', 'j'), 0x0E: ('ifngt', 'j'), 0x0F: ('ifnge', 'j'), 0x10: ('jump', 'j'),
    0x11: ('iftrue', 'j'), 0x12: ('iffalse', 'j'), 0x13: ('ifeq', 'j'), 0x14: ('ifne', 'j'), 0x15: ('iflt', 'j'),
    0x16: ('ifle', 'j'), 0x17: ('ifgt', 'j'), 0x18: ('ifge', 'j'), 0x19: ('ifstricteq', 'j'),
    0x1A: ('ifstrictne', 'j'), 0x1B: ('lookupswitch', 'S'), 0x1C: ('pushwith', ''), 0x1D: ('popscope', ''),
    0x1E: ('nextname', ''), 0x1F: ('hasnext', ''), 0x20: ('pushnull', ''), 0x21: ('pushundefined', ''),
    0x23: ('nextvalue', ''), 0x24: ('pushbyte', 'b'), 0x25: ('pushshort', 's'), 0x26: ('pushtrue', ''),
    0x27: ('pushfalse', ''), 0x28: ('pushnan', ''), 0x29: ('pop', ''), 0x2A: ('dup', ''), 0x2B: ('swap', ''),
    0x2C: ('pushstring', 'u'), 0x2D: ('pushint', 'u'), 0x2E: ('pushuint', 'u'), 0x2F: ('pushdouble', 'u'),
    0x30: ('pushscope', ''), 0x31: ('pushnamespace', 'u'), 0x32: ('hasnext2', 'uu'),
    0x35: ('li8', ''), 0x36: ('li16', ''), 0x37: ('li32', ''), 0x38: ('lf32', ''), 0x39: ('lf64', ''),
    0x3A: ('si8', ''), 0x3B: ('si16', ''), 0x3C: ('si32', ''), 0x3D: ('sf32', ''), 0x3E: ('sf64', ''),
    0x40: ('newfunction', 'u'), 0x41: ('call', 'u'), 0x42: ('construct', 'u'), 0x43: ('callmethod', 'uu'),
    0x44: ('callstatic', 'uu'), 0x45: ('callsuper', 'uu'), 0x46: ('callproperty', 'uu'), 0x47: ('returnvoid', ''),
    0x48: ('returnvalue', ''), 0x49: ('constructsuper', 'u'), 0x4A: ('constructprop', 'uu'),
    0x4C: ('callproplex', 'uu'), 0x4E: ('callsupervoid', 'uu'), 0x4F: ('callpropvoid', 'uu'),
    0x50: ('sxi1', ''), 0x51: ('sxi8', ''), 0x52: ('sxi16', ''), 0x53: ('applytype', 'u'),
    0x55: ('newobject', 'u'), 0x56: ('newarray', 'u'), 0x57: ('newactivation', ''), 0x58: ('newclass', 'u'),
    0x59: ('getdescendants', 'u'), 0x5A: ('newcatch', 'u'), 0x5D: ('findpropstrict', 'u'),
    0x5E: ('findproperty', 'u'), 0x5F: ('finddef', 'u'), 0x60: ('getlex', 'u'), 0x61: ('setproperty', 'u'),
    0x62: ('getlocal', 'u'), 0x63: ('setlocal', 'u'), 0x64: ('getglobalscope', ''), 0x65: ('getscopeobject', 'B'),
    0x66: ('getproperty', 'u'), 0x68: ('initproperty', 'u'), 0x6A: ('deleteproperty', 'u'),
    0x6C: ('getslot', 'u'), 0x6D: ('setslot', 'u'), 0x6E: ('getglobalslot', 'u'), 0x6F: ('setglobalslot', 'u'),
    0x70: ('convert_s', ''), 0x71: ('esc_xelem', ''), 0x72: ('esc_xattr', ''), 0x73: ('convert_i', ''),
    0x74: ('convert_u', ''), 0x75: ('convert_d', ''), 0x76: ('convert_b', ''), 0x77: ('convert_o', ''),
    0x78: ('checkfilter', ''), 0x80: ('coerce', 'u'), 0x81: ('coerce_b', ''), 0x82: ('coerce_a', ''),
    0x83: ('coerce_i', ''), 0x84: ('coerce_d', ''), 0x85: ('coerce_s', ''), 0x86: ('astype', 'u'),
    0x87: ('astypelate', ''), 0x88: ('coerce_u', ''), 0x89: ('coerce_o', ''), 0x90: ('negate', ''),
    0x91: ('increment', ''), 0x92: ('inclocal', 'u'), 0x93: ('decrement', ''), 0x94: ('declocal', 'u'),
    0x95: ('typeof', ''), 0x96: ('not', ''), 0x97: ('bitnot', ''), 0xA0: ('add', ''), 0xA1: ('subtract', ''),
    0xA2: ('multiply', ''), 0xA3: ('divide', ''), 0xA4: ('modulo', ''), 0xA5: ('lshift', ''), 0xA6: ('rshift', ''),
    0xA7: ('urshift', ''), 0xA8: ('bitand', ''), 0xA9: ('bitor', ''), 0xAA: ('bitxor', ''), 0xAB: ('equals', ''),
    0xAC: ('strictequals', ''), 0xAD: ('lessthan', ''), 0xAE: ('lessequals', ''), 0xAF: ('greaterthan', ''),
    0xB0: ('greaterequals', ''), 0xB1: ('instanceof', ''), 0xB2: ('istype', 'u'), 0xB3: ('istypelate', ''),
    0xB4: ('in', ''), 0xC0: ('increment_i', ''), 0xC1: ('decrement_i', ''), 0xC2: ('inclocal_i', 'u'),
    0xC3: ('declocal_i', 'u'), 0xC4: ('negate_i', ''), 0xC5: ('add_i', ''), 0xC6: ('subtract_i', ''),
    0xC7: ('multiply_i', ''), 0xD0: ('getlocal0', ''), 0xD1: ('getlocal1', ''), 0xD2: ('getlocal2', ''),
    0xD3: ('getlocal3', ''), 0xD4: ('setlocal0', ''), 0xD5: ('setlocal1', ''), 0xD6: ('setlocal2', ''),
    0xD7: ('setlocal3', ''), 0xEF: ('debug', 'BuBu'), 0xF0: ('debugline', 'u'), 0xF1: ('debugfile', 'u'),
    0xF2: ('bkptline', 'u'), 0xF3: ('timestamp', ''),
}

# Which constant an operand refers to, per instruction: m = multiname, s = string, i = int, U = uint,
# d = double, n = namespace, M = method, c = class, e = exception; anything else is a plain number.
OPERAND_MEANING = {
    'getsuper': 'm', 'setsuper': 'm', 'dxns': 's', 'pushstring': 's', 'pushint': 'i', 'pushuint': 'U',
    'pushdouble': 'd', 'pushnamespace': 'n', 'newfunction': 'M', 'callstatic': 'M-', 'callsuper': 'm-',
    'callproperty': 'm-', 'constructprop': 'm-', 'callproplex': 'm-', 'callsupervoid': 'm-',
    'callpropvoid': 'm-', 'newclass': 'c', 'getdescendants': 'm', 'newcatch': 'e', 'findpropstrict': 'm',
    'findproperty': 'm', 'finddef': 'm', 'getlex': 'm', 'setproperty': 'm', 'getproperty': 'm',
    'initproperty': 'm', 'deleteproperty': 'm', 'coerce': 'm', 'astype': 'm', 'istype': 'm',
    'debugfile': 's', 'debug': '-s--',
}


class Instruction:
    __slots__ = ('offset', 'name', 'operands', 'targets', 'size')

    def __init__(self, offset, name, operands, targets, size):
        self.offset = offset
        self.name = name
        self.operands = operands            # raw operand values, jump offsets excluded
        self.targets = targets              # absolute byte offsets this instruction can jump to
        self.size = size


def disassemble(code):
    """The instructions of one method body, in byte order. Raises SwfError on an unknown opcode."""
    out = []
    p = 0
    n = len(code)

    def u30():
        nonlocal p
        result = 0
        shift = 0
        while True:
            b = code[p]
            p += 1
            result |= (b & 0x7F) << shift
            shift += 7
            if not b & 0x80 or shift >= 35:
                break
        return result & 0xFFFFFFFF

    def s24():
        nonlocal p
        v = code[p] | (code[p + 1] << 8) | (code[p + 2] << 16)
        p += 3
        return v - (1 << 24) if v & 0x800000 else v

    while p < n:
        start = p
        op = code[p]
        p += 1
        if op not in OPCODES:
            raise SwfError('unknown opcode 0x%02x at offset %d' % (op, start))
        name, fmt = OPCODES[op]
        operands = []
        targets = []
        try:
            for f in fmt:
                if f == 'u':
                    operands.append(u30())
                elif f == 's':
                    v = u30()
                    operands.append(v - (1 << 32) if v & 0x80000000 else v)
                elif f == 'b':
                    v = code[p]
                    p += 1
                    operands.append(v - 256 if v & 0x80 else v)
                elif f == 'B':
                    operands.append(code[p])
                    p += 1
                elif f == 'j':
                    off = s24()
                    targets.append(p + off)             # relative to the next instruction
                elif f == 'S':
                    targets.append(start + s24())       # lookupswitch offsets count from the instruction
                    count = u30()
                    operands.append(count)
                    for _ in range(count + 1):
                        targets.append(start + s24())
        except IndexError:
            raise SwfError('instruction %s at offset %d runs past the end of the code' % (name, start))
        out.append(Instruction(start, name, operands, targets, p - start))
    return out


def script_files(abc):
    """One (script index, path, kind) per script: the package and name of its first public or
    package-internal definition, which is how a decompiler names the script's file.
    kind is the kind of that definition's trait: class, const, slot, method ... A script without such
    a definition gets the path None."""
    out = []
    for index, script in enumerate(abc.scripts):
        entry = (index, None, None)
        for t in script['traits']:
            q = abc.qname(t['name'])
            if q and q[0] in ('PackageNamespace', 'PackageInternalNs'):
                entry = (index, '/'.join(q[1].split('.') + [q[2]]) if q[1] else q[2], t['kind'])
                break
        out.append(entry)
    return out


def script_methods(abc, index):
    """The method indexes a script owns: its initialiser, its package-level methods, and for each of its
    classes the static initialiser, the constructor and every method, getter and setter."""
    script = abc.scripts[index]
    methods = [script['init']]
    for t in script['traits']:
        if 'method' in t:
            methods.append(t['method'])
        if t['kind'] == 'class':
            inst = abc.instances[t['class']]
            cls = abc.classes[t['class']]
            methods += [cls['cinit'], inst['iinit']]
            methods += [x['method'] for x in cls['traits'] + inst['traits'] if 'method' in x]
    return methods


def method_owners(abc):
    """Who owns each method: {method index: description}. A method no trait and no initialiser refers to
    is an anonymous function (created with newfunction) or dead; those are not in the result."""
    owners = {}

    def add(method, text):
        owners.setdefault(method, []).append(text)

    for index, (inst, cls) in enumerate(zip(abc.instances, abc.classes)):
        cname = abc.dotted(inst['name'])
        add(inst['iinit'], ('class', index, cname, 'constructor'))
        add(cls['cinit'], ('class', index, cname, 'static initialiser'))
        for static, traits in ((False, inst['traits']), (True, cls['traits'])):
            for t in traits:
                if 'method' in t:
                    add(t['method'], ('class', index, cname, '%s%s %s' % ('static ' if static else '', t['kind'],
                                                                         abc.local_name(t['name']))))
    for index, script in enumerate(abc.scripts):
        add(script['init'], ('script', index, '', 'script initialiser'))
        for t in script['traits']:
            if 'method' in t:
                add(t['method'], ('script', index, '', '%s %s' % (t['kind'], abc.dotted(t['name']))))
    return owners


# ---------------------------------------------------------------------------------------------------
# What each instruction does to the operand stack: (values taken, values left).

STACK_EFFECT = {
    'bkpt': (0, 0), 'nop': (0, 0), 'throw': (1, 0), 'dxns': (0, 0), 'dxnslate': (1, 0), 'kill': (0, 0),
    'label': (0, 0), 'ifnlt': (2, 0), 'ifnle': (2, 0), 'ifngt': (2, 0), 'ifnge': (2, 0), 'jump': (0, 0),
    'iftrue': (1, 0), 'iffalse': (1, 0), 'ifeq': (2, 0), 'ifne': (2, 0), 'iflt': (2, 0), 'ifle': (2, 0),
    'ifgt': (2, 0), 'ifge': (2, 0), 'ifstricteq': (2, 0), 'ifstrictne': (2, 0), 'lookupswitch': (1, 0),
    'pushwith': (1, 0), 'popscope': (0, 0), 'nextname': (2, 1), 'hasnext': (2, 1), 'pushnull': (0, 1),
    'pushundefined': (0, 1), 'nextvalue': (2, 1), 'pushbyte': (0, 1), 'pushshort': (0, 1), 'pushtrue': (0, 1),
    'pushfalse': (0, 1), 'pushnan': (0, 1), 'pop': (1, 0), 'dup': (1, 2), 'swap': (2, 2), 'pushstring': (0, 1),
    'pushint': (0, 1), 'pushuint': (0, 1), 'pushdouble': (0, 1), 'pushscope': (1, 0), 'pushnamespace': (0, 1),
    'hasnext2': (0, 1), 'li8': (1, 1), 'li16': (1, 1), 'li32': (1, 1), 'lf32': (1, 1), 'lf64': (1, 1),
    'si8': (2, 0), 'si16': (2, 0), 'si32': (2, 0), 'sf32': (2, 0), 'sf64': (2, 0), 'newfunction': (0, 1),
    'returnvoid': (0, 0), 'returnvalue': (1, 0), 'sxi1': (1, 1), 'sxi8': (1, 1), 'sxi16': (1, 1),
    'newactivation': (0, 1), 'newclass': (1, 1), 'newcatch': (0, 1), 'getlex': (0, 1), 'getlocal': (0, 1),
    'setlocal': (1, 0), 'getglobalscope': (0, 1), 'getscopeobject': (0, 1), 'getslot': (1, 1), 'setslot': (2, 0),
    'getglobalslot': (0, 1), 'setglobalslot': (1, 0), 'convert_s': (1, 1), 'esc_xelem': (1, 1),
    'esc_xattr': (1, 1), 'convert_i': (1, 1), 'convert_u': (1, 1), 'convert_d': (1, 1), 'convert_b': (1, 1),
    'convert_o': (1, 1), 'checkfilter': (1, 1), 'coerce': (1, 1), 'coerce_b': (1, 1), 'coerce_a': (1, 1),
    'coerce_i': (1, 1), 'coerce_d': (1, 1), 'coerce_s': (1, 1), 'astype': (1, 1), 'astypelate': (2, 1),
    'coerce_u': (1, 1), 'coerce_o': (1, 1), 'negate': (1, 1), 'increment': (1, 1), 'inclocal': (0, 0),
    'decrement': (1, 1), 'declocal': (0, 0), 'typeof': (1, 1), 'not': (1, 1), 'bitnot': (1, 1), 'add': (2, 1),
    'subtract': (2, 1), 'multiply': (2, 1), 'divide': (2, 1), 'modulo': (2, 1), 'lshift': (2, 1),
    'rshift': (2, 1), 'urshift': (2, 1), 'bitand': (2, 1), 'bitor': (2, 1), 'bitxor': (2, 1), 'equals': (2, 1),
    'strictequals': (2, 1), 'lessthan': (2, 1), 'lessequals': (2, 1), 'greaterthan': (2, 1),
    'greaterequals': (2, 1), 'instanceof': (2, 1), 'istype': (1, 1), 'istypelate': (2, 1), 'in': (2, 1),
    'increment_i': (1, 1), 'decrement_i': (1, 1), 'inclocal_i': (0, 0), 'declocal_i': (0, 0),
    'negate_i': (1, 1), 'add_i': (2, 1), 'subtract_i': (2, 1), 'multiply_i': (2, 1), 'getlocal0': (0, 1),
    'getlocal1': (0, 1), 'getlocal2': (0, 1), 'getlocal3': (0, 1), 'setlocal0': (1, 0), 'setlocal1': (1, 0),
    'setlocal2': (1, 0), 'setlocal3': (1, 0), 'debug': (0, 0), 'debugline': (0, 0), 'debugfile': (0, 0),
    'bkptline': (0, 0), 'timestamp': (0, 0),
}
# A name that is not fully known at compile time takes its missing parts from the stack.
RUNTIME_NAME_VALUES = {'RTQName': 1, 'RTQNameA': 1, 'MultinameL': 1, 'MultinameLA': 1, 'RTQNameL': 2,
                       'RTQNameLA': 2}
ENDS_A_PATH = ('returnvoid', 'returnvalue', 'throw', 'jump', 'lookupswitch')


def stack_effect(abc, ins):
    """(values taken from the operand stack, values left on it) for one instruction."""
    name = ins.name
    if name in STACK_EFFECT:
        return STACK_EFFECT[name]
    ops = ins.operands

    def runtime(multiname):
        m = abc.multinames[multiname] if 0 < multiname < len(abc.multinames) else None
        return RUNTIME_NAME_VALUES.get(m[0], 0) if m else 0

    if name == 'call':
        return ops[0] + 2, 1
    if name in ('construct', 'applytype'):
        return ops[0] + 1, 1
    if name in ('callmethod', 'callstatic'):
        return ops[1] + 1, 1
    if name in ('callsuper', 'callproperty', 'callproplex', 'constructprop'):
        return ops[1] + 1 + runtime(ops[0]), 1
    if name in ('callsupervoid', 'callpropvoid'):
        return ops[1] + 1 + runtime(ops[0]), 0
    if name == 'constructsuper':
        return ops[0] + 1, 0
    if name == 'newobject':
        return 2 * ops[0], 1
    if name == 'newarray':
        return ops[0], 1
    if name in ('getsuper', 'getproperty', 'deleteproperty', 'getdescendants'):
        return 1 + runtime(ops[0]), 1
    if name in ('setsuper', 'setproperty', 'initproperty'):
        return 2 + runtime(ops[0]), 0
    if name in ('findpropstrict', 'findproperty', 'finddef'):
        return runtime(ops[0]), 1
    raise SwfError('no stack effect known for %s' % name)


def simulate_stack(abc, body):
    """Follows every path through a method body and returns (states, instructions, highest stack).
    states is {offset: operand stack before that instruction} for every instruction that can run. A
    stack is a tuple that holds, for each value, the offset of the instruction that pushed it; -1 for
    the exception a catch block starts with, None where two paths bring different values.
    Raises SwfError if the code cannot be followed: the stack would go below empty, or two paths arrive
    at one instruction with stacks of different height."""
    instructions = disassemble(body['code'])
    index = {ins.offset: n for n, ins in enumerate(instructions)}
    states = {}
    highest = 0
    work = [(0, ())] + [(e[2], (-1,)) for e in body['exceptions']]
    while work:
        offset, stack = work.pop()
        while offset in index:
            old = states.get(offset)
            if old is not None:
                if len(old) != len(stack):
                    raise SwfError('offset %d is reached with %d and with %d values on the stack'
                                   % (offset, len(old), len(stack)))
                merged = tuple(a if a == b else None for a, b in zip(old, stack))
                if merged == old:
                    break
                stack = merged
            states[offset] = stack
            ins = instructions[index[offset]]
            pops, pushes = stack_effect(abc, ins)
            if pops > len(stack):
                raise SwfError('%s at offset %d takes %d values, the stack holds %d'
                               % (ins.name, offset, pops, len(stack)))
            if ins.name == 'dup':
                stack = stack + (stack[-1],)
            elif ins.name == 'swap':
                stack = stack[:-2] + (stack[-1], stack[-2])
            else:
                stack = stack[:len(stack) - pops] + (ins.offset,) * pushes
            highest = max(highest, len(stack))
            for target in ins.targets:
                work.append((target, stack))
            if ins.name in ENDS_A_PATH:
                break
            offset = ins.offset + ins.size
    return states, instructions, highest
