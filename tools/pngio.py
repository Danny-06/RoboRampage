"""Minimal PNG reading and writing for the asset pipeline: 8-bit RGBA, non-interlaced, which is every bitmap the
decompiler exported (1,068 of 1,068; Phase 3 survey). Anything else is refused with an error, never guessed.

No image library is installed on this PC, and the pipeline needs exact pixels (no premultiplying, no colour
management), so this is plain zlib plus the five PNG row filters.

  read(path)  -> (width, height, bytearray of width*height*4 RGBA bytes, straight alpha)
  write(path, width, height, rgba)  writes RGBA with filter 'Sub' or 'Up' per row (whichever compresses smaller is
                                    not tried: 'Up' everywhere except the first row; deterministic output)
"""
import struct
import zlib

SIGNATURE = b'\x89PNG\r\n\x1a\n'


def _chunks(data):
    pos = 8
    while pos < len(data):
        length, kind = struct.unpack('>I4s', data[pos:pos + 8])
        body = data[pos + 8:pos + 8 + length]
        crc = struct.unpack('>I', data[pos + 8 + length:pos + 12 + length])[0]
        if zlib.crc32(kind + body) & 0xFFFFFFFF != crc:
            raise ValueError('PNG chunk %r: CRC mismatch' % kind)
        yield kind, body
        pos += 12 + length


def read(path):
    with open(path, 'rb') as fh:
        data = fh.read()
    if data[:8] != SIGNATURE:
        raise ValueError('%s: not a PNG' % path)
    width = height = None
    idat = []
    for kind, body in _chunks(data):
        if kind == b'IHDR':
            width, height, depth, ctype, comp, filt, inter = struct.unpack('>IIBBBBB', body)
            if (depth, ctype, comp, filt, inter) != (8, 6, 0, 0, 0):
                raise ValueError('%s: PNG kind %r not supported (only 8-bit RGBA, not interlaced)'
                                 % (path, (depth, ctype, comp, filt, inter)))
        elif kind == b'IDAT':
            idat.append(body)
        elif kind == b'IEND':
            break
    raw = zlib.decompress(b''.join(idat))
    stride = width * 4
    if len(raw) != height * (stride + 1):
        raise ValueError('%s: image data is %d bytes, expected %d' % (path, len(raw), height * (stride + 1)))
    out = bytearray(height * stride)
    prev = bytearray(stride)
    for y in range(height):
        f = raw[y * (stride + 1)]
        line = bytearray(raw[y * (stride + 1) + 1:(y + 1) * (stride + 1)])
        if f == 0:
            pass
        elif f == 1:
            for i in range(4, stride):
                line[i] = (line[i] + line[i - 4]) & 0xFF
        elif f == 2:
            for i in range(stride):
                line[i] = (line[i] + prev[i]) & 0xFF
        elif f == 3:
            for i in range(stride):
                left = line[i - 4] if i >= 4 else 0
                line[i] = (line[i] + ((left + prev[i]) >> 1)) & 0xFF
        elif f == 4:
            for i in range(stride):
                a = line[i - 4] if i >= 4 else 0
                b = prev[i]
                c = prev[i - 4] if i >= 4 else 0
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                if pa <= pb and pa <= pc:
                    pr = a
                elif pb <= pc:
                    pr = b
                else:
                    pr = c
                line[i] = (line[i] + pr) & 0xFF
        else:
            raise ValueError('%s: row %d has unknown filter %d' % (path, y, f))
        out[y * stride:(y + 1) * stride] = line
        prev = line
    return width, height, out


def write(path, width, height, rgba, level=9):
    stride = width * 4
    if len(rgba) != height * stride:
        raise ValueError('write %s: %d bytes for %dx%d' % (path, len(rgba), width, height))
    rows = bytearray()
    prev = None
    mv = memoryview(rgba)
    for y in range(height):
        line = mv[y * stride:(y + 1) * stride]
        if prev is None:
            rows.append(0)
            rows += line
        else:
            rows.append(2)  # Up: difference to the row above
            rows += bytes((a - b) & 0xFF for a, b in zip(line, prev))
        prev = line
    body = zlib.compress(bytes(rows), level)

    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xFFFFFFFF)

    png = (SIGNATURE + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0))
           + chunk(b'IDAT', body) + chunk(b'IEND', b''))
    with open(path, 'wb') as fh:
        fh.write(png)
    return len(png)
