"""Phase 3: pack textures into atlas pages and write the runtime files of docs/asset-pipeline.md.

usage: python -I -u tools/asset_build.py <convert folder> <raster folder> <out folder>
       (the pipeline uses build/assets/convert, build/assets/raster and game/public)

For each SWF, at <out>/<swf url without .swf>/ (main SWF: roborampage_original/, asset SWFs: assets/boss/ ...):
  <name>.json         characters, textures, symbols (format 1)
  atlas-<n>.png       atlas pages: MaxRects, best short side fit, 2 px padding filled by repeating the edge pixels
  image-<id>.png      bitmaps kept as separate files (the background slices), copied byte for byte
  sound-<id>.mp3      sounds, copied byte for byte from extracted/
  font-<id>.ttf       fonts, copied byte for byte from extracted/
and <out>/assets-manifest.json: every linkage name -> SWF url, character id, kind.
Every file it writes is listed with its SHA-256 in <out>/assets-SHA256SUMS. Files from an earlier run that are no
longer produced are deleted (only inside the folders this script owns).
"""
import hashlib
import json
import os
import shutil
import sys

sys.path.insert(0, r"E:\Claude\.claude\skills\python-safe-scripts\scripts")
import memguard  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pngio  # noqa: E402
import swfxml as sx  # noqa: E402

PAGE = 2048
PAD = 2
FORMAT = 1


class MaxRects:
    """MaxRects bin packing with the best-short-side-fit rule, deterministic for a given input order."""

    def __init__(self, w, h):
        self.free = [(0, 0, w, h)]
        self.used_w = self.used_h = 0

    def insert(self, w, h):
        best = None
        for fx, fy, fw, fh in self.free:
            if w <= fw and h <= fh:
                short, long_ = min(fw - w, fh - h), max(fw - w, fh - h)
                cand = (short, long_, fy, fx)
                if best is None or cand < best[0]:
                    best = (cand, (fx, fy))
        if best is None:
            return None
        x, y = best[1]
        self._place((x, y, w, h))
        self.used_w, self.used_h = max(self.used_w, x + w), max(self.used_h, y + h)
        return x, y

    def _place(self, r):
        rx, ry, rw, rh = r
        out = []
        for f in self.free:
            fx, fy, fw, fh = f
            if rx >= fx + fw or rx + rw <= fx or ry >= fy + fh or ry + rh <= fy:
                out.append(f)
                continue
            if rx > fx:
                out.append((fx, fy, rx - fx, fh))
            if rx + rw < fx + fw:
                out.append((rx + rw, fy, fx + fw - rx - rw, fh))
            if ry > fy:
                out.append((fx, fy, fw, ry - fy))
            if ry + rh < fy + fh:
                out.append((fx, ry + rh, fw, fy + fh - ry - rh))
        # drop free rectangles contained in another one
        out = sorted(set(out))
        keep = []
        for i, a in enumerate(out):
            if not any(j != i and b[0] <= a[0] and b[1] <= a[1] and a[0] + a[2] <= b[0] + b[2]
                       and a[1] + a[3] <= b[1] + b[3] for j, b in enumerate(out)):
                keep.append(a)
        self.free = keep


def blit_padded(page, pw, src, w, h, x, y):
    """Copy a w x h RGBA image to (x+PAD, y+PAD) of the page and fill the PAD border with its edge pixels."""
    mv = memoryview(src)
    for yy in range(-PAD, h + PAD):
        sy = min(max(yy, 0), h - 1)
        row = mv[sy * w * 4:(sy + 1) * w * 4]
        left = bytes(row[0:4]) * PAD
        right = bytes(row[(w - 1) * 4:w * 4]) * PAD
        start = ((y + PAD + yy) * pw + x) * 4
        page[start:start + (w + 2 * PAD) * 4] = left + bytes(row) + right


def sha(path):
    with open(path, 'rb') as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def swf_url(folder):
    return os.path.relpath(folder, sx.EXTRACTED).replace('\\', '/')


def build_swf(doc, url, raster_index, out_root, written):
    name = doc['swf']
    out_dir = os.path.join(out_root, *url.split('/'))
    os.makedirs(out_dir, exist_ok=True)
    textures, images = {}, {}
    sources = []                      # (key, w, h, loader)
    for key, b in sorted(doc['bitmaps'].items()):
        if not b['used']:
            continue
        if b['separate']:
            fname = 'image-%s.png' % key[1:]
            shutil.copyfile(os.path.join(sx.ROOT, b['png']), os.path.join(out_dir, fname))
            written.append(os.path.join(out_dir, fname))
            images[key] = fname
        else:
            sources.append((key, b['w'], b['h'], os.path.join(sx.ROOT, b['png'])))
    for key, r in sorted(doc['rasters'].items()):
        info = raster_index['%s/%s' % (name, key)]
        sources.append((key, info['w'], info['h'], os.path.join(sx.ROOT, info['png'])))
    # Largest first, then by key: a fixed order gives the same pages on every run.
    sources.sort(key=lambda s: (-max(s[1], s[2]), -s[1] * s[2], s[0]))
    for key, w, h, path in sources:
        if w + 2 * PAD > PAGE or h + 2 * PAD > PAGE:
            raise ValueError('%s %s: %dx%d does not fit a %d page' % (name, key, w, h, PAGE))
    pages = pack_one_page(sources)
    if pages is None:
        pages = []
        for key, w, h, path in sources:
            pw, ph = w + 2 * PAD, h + 2 * PAD
            for i, (packer, items) in enumerate(pages):
                pos = packer.insert(pw, ph)
                if pos:
                    items.append((key, w, h, path, pos))
                    break
            else:
                packer = MaxRects(PAGE, PAGE)
                pos = packer.insert(pw, ph)
                pages.append((packer, [(key, w, h, path, pos)]))
    page_files = []
    for i, (packer, items) in enumerate(pages):
        pw = (packer.used_w + 3) // 4 * 4
        ph = (packer.used_h + 3) // 4 * 4
        page = bytearray(pw * ph * 4)
        for key, w, h, path, (x, y) in items:
            iw, ih, rgba = pngio.read(path)
            if (iw, ih) != (w, h):
                raise ValueError('%s %s: PNG is %dx%d, expected %dx%d' % (name, key, iw, ih, w, h))
            blit_padded(page, pw, rgba, w, h, x, y)
            textures[key] = [i, x + PAD, y + PAD, w, h]
        fname = 'atlas-%d.png' % i
        pngio.write(os.path.join(out_dir, fname), pw, ph, page)
        written.append(os.path.join(out_dir, fname))
        page_files.append(fname)
    chars = {}
    for cid, ch in doc['chars'].items():
        ch = dict(ch)
        if ch['t'] == 'shape':
            ch['q'] = [finish_quad(q, doc, raster_index, name) for q in ch['q']]
            ch.pop('raster', None)
            ch.pop('rasterBitmaps', None)
        elif ch['t'] == 'morph':
            ch['ratios'] = {r: [finish_quad(q, doc, raster_index, name) for q in qs] for r, qs in ch['ratios'].items()}
        elif ch['t'] == 'sound':
            fname = 'sound-%s.mp3' % cid
            shutil.copyfile(os.path.join(sx.ROOT, ch.pop('mp3')), os.path.join(out_dir, fname))
            written.append(os.path.join(out_dir, fname))
            ch['file'] = fname
        elif ch['t'] == 'font' and 'ttf' in ch:
            fname = 'font-%s.ttf' % cid
            shutil.copyfile(os.path.join(sx.ROOT, ch.pop('ttf')), os.path.join(out_dir, fname))
            written.append(os.path.join(out_dir, fname))
            ch['file'] = fname
        chars[cid] = ch
    missing = sorted({q['tex'] for ch in chars.values() for q in quads_of(ch)} - set(textures) - set(images))
    missing += sorted({ch['tex'] for ch in chars.values() if ch['t'] == 'bitmap' and doc['bitmaps'][ch['tex']]['used']}
                      - set(textures) - set(images))
    if missing:
        raise ValueError('%s: textures used but not packed: %s' % (name, missing))
    for ch in chars.values():       # a BitmapData class nobody links and no shape uses: no texture shipped
        if ch['t'] == 'bitmap' and ch['tex'] not in textures and ch['tex'] not in images:
            ch['tex'] = None
    out = {'format': FORMAT, 'swf': name, 'url': url + '.swf', 'frameRate': doc['frameRate'],
           'pages': page_files, 'textures': textures, 'images': images, 'chars': chars,
           'symbols': doc['symbols'], 'exports': doc['exports'], 'scenes': doc['scenes']}
    jpath = os.path.join(out_dir, os.path.basename(url) + '.json')
    with open(jpath, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(out, fh, separators=(',', ':'), sort_keys=True)
    written.append(jpath)
    area = sum(w * h for _, w, h, _ in sources)
    page_area = sum(((p.used_w + 3) // 4 * 4) * ((p.used_h + 3) // 4 * 4) for p, _ in pages)
    return out, {'pages': len(pages), 'textures': len(textures), 'images': len(images),
                 'fill': (area / page_area) if page_area else 0.0}


def pack_one_page(sources):
    """All textures on the smallest single page (sizes in steps of 128, smallest area first), or None."""
    if not sources:
        return []
    need = sum((w + 2 * PAD) * (h + 2 * PAD) for _, w, h, _ in sources)
    widest = max(w for _, w, _, _ in sources) + 2 * PAD
    tallest = max(h for _, _, h, _ in sources) + 2 * PAD
    sizes = sorted(((pw, ph) for pw in range(128, PAGE + 1, 128) for ph in range(128, PAGE + 1, 128)
                    if pw * ph >= need and pw >= widest and ph >= tallest and max(pw, ph) <= 2 * min(pw, ph)),
                   key=lambda s: (s[0] * s[1], max(s), s))
    for pw, ph in sizes:
        packer = MaxRects(pw, ph)
        items = []
        for key, w, h, path in sources:
            pos = packer.insert(w + 2 * PAD, h + 2 * PAD)
            if pos is None:
                break
            items.append((key, w, h, path, pos))
        else:
            return [(packer, items)]
    return None


def quads_of(ch):
    if ch['t'] == 'shape':
        return ch['q']
    if ch['t'] == 'morph':
        return [q for qs in ch['ratios'].values() for q in qs]
    return []


def finish_quad(q, doc, raster_index, name):
    if not q.get('raster'):
        return q
    key = q['tex']
    r = doc['rasters'][key]
    s = raster_index['%s/%s' % (name, key)]['scale']
    return {'tex': key, 'm': [1.0 / s, 0.0, 0.0, 1.0 / s, r['x0'], r['y0']], 'smooth': True}


def main():
    memguard.limit(max_mb=2500, max_seconds=1200)
    conv, raster, out_root = sys.argv[1], sys.argv[2], os.path.abspath(sys.argv[3])
    with open(os.path.join(raster, 'rasters.json'), encoding='utf-8') as fh:
        raster_index = json.load(fh)
    written, manifest = [], {}
    owned = set()
    for name, folder, _ in sx.swfs():
        url = swf_url(folder)
        owned.add(os.path.join(out_root, *url.split('/')))
        with open(os.path.join(conv, name + '.json'), encoding='utf-8') as fh:
            doc = json.load(fh)
        out, st = build_swf(doc, url, raster_index, out_root, written)
        print('%-22s %-28s %d page(s), %d textures (fill %.0f%%), %d separate images' % (
            name, url, st['pages'], st['textures'], st['fill'] * 100, st['images']), flush=True)
        for kind, table in (('class', doc['symbols']), ('export', doc['exports'])):
            for n, cid in table.items():
                entry = manifest.setdefault(n, {'swf': url + '.swf', 'id': cid, 'kind': out['chars'][str(cid)]['t'],
                                                'via': []})
                if entry['id'] != cid or entry['swf'] != url + '.swf':
                    raise ValueError('linkage name %s on two characters: %r and %s/%d' % (n, entry, url, cid))
                entry['via'].append(kind)
    # waves.json is loaded by URL "assets/waves.json" next to the game, as on the original site.
    waves = os.path.join(out_root, 'assets', 'waves.json')
    shutil.copyfile(os.path.join(sx.ROOT, 'original', 'site', 'games', 'robo-rampage', 'es', 'assets', 'waves.json'),
                    waves)
    written.append(waves)
    mpath = os.path.join(out_root, 'assets-manifest.json')
    with open(mpath, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(manifest, fh, indent=1, sort_keys=True)
    written.append(mpath)
    # Remove files of an earlier run that this run did not write, inside the SWF folders only.
    keep = {os.path.normcase(os.path.abspath(p)) for p in written}
    stale = []
    for d in owned:
        for f in os.listdir(d):
            p = os.path.join(d, f)
            if os.path.isfile(p) and os.path.normcase(os.path.abspath(p)) not in keep:
                stale.append(p)
    for p in stale:
        os.remove(p)
    sums = os.path.join(out_root, 'assets-SHA256SUMS')
    with open(sums, 'w', encoding='utf-8', newline='\n') as fh:
        for p in sorted(written, key=lambda p: os.path.relpath(p, out_root).replace('\\', '/')):
            fh.write('%s  %s\n' % (sha(p), os.path.relpath(p, out_root).replace('\\', '/')))
    total = sum(os.path.getsize(p) for p in written)
    print('wrote %d files, %.1f MB; %d linkage names; %d stale files removed; memory peak %.0f MB' % (
        len(written), total / 1e6, len(manifest), len(stale), memguard.tree_mb()))


if __name__ == '__main__':
    main()
