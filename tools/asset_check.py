"""Phase 3, step 4: check the built assets against sources the build did not use.

usage: python -I -u tools/asset_check.py <public folder>          (the pipeline checks game/public)

- The asset manifest must equal the SWFs' symbol tables. These come from the decompiler's separate `symbolClass`
  export (extracted/**/assets/symbolClass/symbols.csv), not from the XML the converter reads.
- Every manifest entry must name a character of its SWF's <name>.json, of the kind it says.
- Every page, image, sound and font file a <name>.json names must exist; every texture key a quad, bitmap or morph
  uses must be in "textures" or "images"; every texture must lie inside its page.
- assets-SHA256SUMS must list exactly the files on disk under the SWF folders (plus the manifest and waves.json),
  with matching hashes.

Exits 1 with every difference listed.
"""
import csv
import hashlib
import json
import os
import sys

sys.path.insert(0, r"E:\Claude\.claude\skills\python-safe-scripts\scripts")
import memguard  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pngio  # noqa: E402
import swfxml as sx  # noqa: E402


def swf_url(folder):
    return os.path.relpath(folder, sx.EXTRACTED).replace('\\', '/')


def symbol_tables():
    """(swf url, linkage name) -> character id, from every symbols.csv."""
    out = {}
    for _, folder, _ in sx.swfs():
        path = os.path.join(folder, 'assets', 'symbolClass', 'symbols.csv')
        with open(path, encoding='utf-8', newline='') as fh:
            for row in csv.reader(fh, delimiter=';'):
                if not row:
                    continue
                cid, name = int(row[0]), row[1]
                key = (swf_url(folder) + '.swf', name)
                if out.setdefault(key, cid) != cid:
                    raise ValueError('%s: %s on two characters' % key)
    return out


def tex_keys(ch):
    if ch['t'] == 'shape':
        return [q['tex'] for q in ch['q']]
    if ch['t'] == 'morph':
        return [q['tex'] for qs in ch['ratios'].values() for q in qs]
    if ch['t'] == 'bitmap':
        return [ch['tex']]
    return []


def main():
    memguard.limit(max_mb=1500, max_seconds=600)
    if len(sys.argv) != 2 or not os.path.isdir(sys.argv[1]):
        print(__doc__)
        sys.exit(2)
    public = os.path.abspath(sys.argv[1])
    problems = []
    with open(os.path.join(public, 'assets-manifest.json'), encoding='utf-8') as fh:
        manifest = json.load(fh)
    tables = symbol_tables()
    built = {(e['swf'], n): e['id'] for n, e in manifest.items()}
    for key in sorted(set(tables) | set(built)):
        if tables.get(key) != built.get(key):
            problems.append('manifest %s in %s: built %s, symbol table %s' % (key[1], key[0], built.get(key),
                                                                             tables.get(key)))
    docs = {}
    for _, folder, _ in sx.swfs():
        url = swf_url(folder)
        path = os.path.join(public, *url.split('/'), os.path.basename(url) + '.json')
        with open(path, encoding='utf-8') as fh:
            docs[url + '.swf'] = (os.path.dirname(path), json.load(fh))
    for n, e in sorted(manifest.items()):
        ch = docs[e['swf']][1]['chars'].get(str(e['id']))
        if ch is None or ch['t'] != e['kind']:
            problems.append('manifest %s: %s/%d is %s, manifest says %s' % (n, e['swf'], e['id'],
                                                                             ch and ch['t'], e['kind']))
    files = 0
    for swf, (d, doc) in sorted(docs.items()):
        sizes = []
        for p in doc['pages']:
            w, h, _ = pngio.read(os.path.join(d, p))
            sizes.append((w, h))
            files += 1
        for key, (page, x, y, w, h) in doc['textures'].items():
            pw, ph = sizes[page]
            if x < 0 or y < 0 or x + w > pw or y + h > ph:
                problems.append('%s: texture %s outside page %d' % (swf, key, page))
        for key, f in doc['images'].items():
            if not os.path.isfile(os.path.join(d, f)):
                problems.append('%s: image %s missing' % (swf, f))
            files += 1
        linked = set(doc['symbols'].values()) | set(doc['exports'].values())
        for cid, ch in doc['chars'].items():
            for key in tex_keys(ch):
                if key is None and ch['t'] == 'bitmap' and int(cid) not in linked:
                    continue        # drawn only inside rasterised shapes: no texture of its own
                if key not in doc['textures'] and key not in doc['images']:
                    problems.append('%s: char %s uses texture %s, which is nowhere' % (swf, cid, key))
            if 'file' in ch:
                files += 1
                if not os.path.isfile(os.path.join(d, ch['file'])):
                    problems.append('%s: char %s file %s missing' % (swf, cid, ch['file']))
    sums = {}
    with open(os.path.join(public, 'assets-SHA256SUMS'), encoding='utf-8') as fh:
        for line in fh:
            digest, rel = line.rstrip('\n').split('  ', 1)
            sums[rel] = digest
    on_disk = {'assets-manifest.json', 'assets/waves.json'}
    for _, (d, _) in docs.items():
        for f in os.listdir(d):
            if os.path.isfile(os.path.join(d, f)):
                on_disk.add(os.path.relpath(os.path.join(d, f), public).replace('\\', '/'))
    for rel in sorted(set(sums) | on_disk):
        if rel not in sums or rel not in on_disk:
            problems.append('SHA256SUMS: %s %s' % (rel, 'not listed' if rel not in sums else 'not on disk'))
            continue
        with open(os.path.join(public, rel), 'rb') as fh:
            if hashlib.sha256(fh.read()).hexdigest() != sums[rel]:
                problems.append('SHA256SUMS: %s differs' % rel)
    kinds = {}
    for e in manifest.values():
        kinds[e['kind']] = kinds.get(e['kind'], 0) + 1
    print('manifest: %d linkage names in %d SWFs (%s); symbol tables: %d' % (
        len(manifest), len({e['swf'] for e in manifest.values()}),
        ', '.join('%s %d' % kv for kv in sorted(kinds.items())), len(tables)))
    print('files named by the SWF documents: %d; listed in SHA256SUMS: %d' % (files, len(sums)))
    if problems:
        print('\n%d PROBLEMS:' % len(problems))
        for p in problems:
            print('  ' + p)
        sys.exit(1)
    print('no problems')


if __name__ == '__main__':
    main()
