"""Small readers for the media files the pipeline copies: MP3 frame headers and TrueType character maps.

No audio or font library is installed, and the pipeline only needs facts, not decoding:
- `mp3_info(data)`: frame count, samples per frame, rate, channels, and the gapless trim a LAME/Xing header asks for;
- `ttf_codepoints(data)`: the set of characters a TrueType font maps to glyphs.

Both raise ValueError on anything they do not expect.
"""
import struct

_BITRATES = {
    True: (0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320),   # MPEG-1 layer III
    False: (0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160),      # MPEG-2 and 2.5 layer III
}
_RATES = {3: (44100, 48000, 32000), 2: (22050, 24000, 16000), 0: (11025, 12000, 8000)}

# A decoder's output lags its input by 529 samples. Gapless players skip the encoder delay from the LAME header
# plus these 529, and drop the padding minus 529 at the end. Chromium and ffmpeg both do (checked 3 December 2026).
DECODER_DELAY = 529


def mp3_info(data):
    """Facts about a raw MP3 stream made only of layer III frames (no ID3 tags, nothing after the last frame)."""
    i, frames, first = 0, 0, None
    while i < len(data):
        if i + 4 > len(data):
            raise ValueError('%d stray bytes at the end' % (len(data) - i))
        h = int.from_bytes(data[i:i + 4], 'big')
        ver, layer = (h >> 19) & 3, (h >> 17) & 3
        if (h >> 21) & 0x7FF != 0x7FF or layer != 1 or ver == 1:
            raise ValueError('no MPEG layer III frame header at byte %d' % i)
        br_i, sr_i = (h >> 12) & 15, (h >> 10) & 3
        if br_i in (0, 15) or sr_i == 3:
            raise ValueError('free or invalid bitrate or rate at byte %d' % i)
        rate = _RATES[ver][sr_i]
        spf = 1152 if ver == 3 else 576
        size = (144 if ver == 3 else 72) * _BITRATES[ver == 3][br_i] * 1000 // rate + ((h >> 9) & 1)
        fmt = (rate, spf, 1 if (h >> 6) & 3 == 3 else 2)
        if first is None:
            first = (fmt, data[i:i + size])
        elif fmt != first[0]:
            raise ValueError('frame at byte %d changes rate or channels' % i)
        frames += 1
        i += size
    if first is None:
        raise ValueError('no frames')
    (rate, spf, channels), head = first
    info = {'rate': rate, 'channels': channels, 'frames': frames, 'samplesPerFrame': spf, 'total': frames * spf}
    for tag in (b'Xing', b'Info'):
        if tag in head:
            info['header'] = tag.decode()
            j = head.find(b'LAME')
            if j >= 0:
                d = int.from_bytes(head[j + 21:j + 24], 'big')
                delay, padding = d >> 12, d & 0xFFF
                # The header frame decodes to silence and is skipped too.
                info['gapless'] = [spf + delay + DECODER_DELAY, padding - DECODER_DELAY]
    return info


def ttf_codepoints(data):
    """Characters mapped by the font's Unicode BMP 'cmap' subtable (platform 3/1 or 0/x, format 4)."""
    if data[:4] not in (b'\x00\x01\x00\x00', b'true'):
        raise ValueError('not a TrueType font')
    num = struct.unpack_from('>H', data, 4)[0]
    tables = {}
    for k in range(num):
        tag, _, off, length = struct.unpack_from('>4sIII', data, 12 + 16 * k)
        tables[tag] = (off, length)
    if b'cmap' not in tables:
        raise ValueError('no cmap table')
    base = tables[b'cmap'][0]
    n = struct.unpack_from('>H', data, base + 2)[0]
    sub = None
    for k in range(n):
        plat, enc, off = struct.unpack_from('>HHI', data, base + 4 + 8 * k)
        if (plat, enc) == (3, 1) or plat == 0:
            if struct.unpack_from('>H', data, base + off)[0] == 4:
                sub = base + off
                break
    if sub is None:
        raise ValueError('no format 4 Unicode cmap subtable')
    seg2 = struct.unpack_from('>H', data, sub + 6)[0]
    ends = struct.unpack_from('>%dH' % (seg2 // 2), data, sub + 14)
    starts = struct.unpack_from('>%dH' % (seg2 // 2), data, sub + 16 + seg2)
    deltas = struct.unpack_from('>%dh' % (seg2 // 2), data, sub + 16 + 2 * seg2)
    ro_at = sub + 16 + 3 * seg2
    offsets = struct.unpack_from('>%dH' % (seg2 // 2), data, ro_at)
    out = set()
    for s, (start, end, delta, ro) in enumerate(zip(starts, ends, deltas, offsets)):
        for c in range(start, end + 1):
            if c == 0xFFFF:
                continue
            if ro == 0:
                g = (c + delta) & 0xFFFF
            else:
                g = struct.unpack_from('>H', data, ro_at + 2 * s + ro + 2 * (c - start))[0]
                g = (g + delta) & 0xFFFF if g else 0
            if g:
                out.add(c)
    return out
