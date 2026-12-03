"""import_originals.py - build and verify the read-only original/ folder.

    python -I -u tools/import_originals.py import <first.zip> <second.zip> <project_root>
    python -I -u tools/import_originals.py verify <project_root>

import  copies, byte for byte and without overwriting anything:
          every file of the first zip           -> original/site/<same path>
          assets/waves.json of the second zip   -> original/site/games/robo-rampage/es/assets/waves.json
          00_A.png and 00_B.png of the second   -> original/archive-item/
        and then hashes every file under original/ (all but README.md) into original/SHA256SUMS.
        It stops before writing anything if original/site, original/archive-item or SHA256SUMS exists,
        if either zip is not the archive that was inventoried (checksums below), or if the game SWFs of
        the two zips are not byte-identical.
verify  re-hashes every file under original/ and compares with SHA256SUMS. Missing files and files that
        are not listed are errors too. Exit code 0 only when everything matches.

Archive member names are validated before they are used as paths. Nothing from the archives is run.
"""
import hashlib
import json
import os
import re
import sys
import zipfile

GAME_DIR = 'games/robo-rampage/es/'
SAFE_NAME = re.compile(r'^[A-Za-z0-9_./ -]+$')
MAX_FILE = 64 * 1024 * 1024
SUMS = 'SHA256SUMS'
NOT_HASHED = (SUMS, 'README.md')   # the two files that describe the folder; everything else is original

# What was inventoried and described in PLAN.md section 2. Anything else is not imported.
FIRST_ZIP_SHA256 = '3dc0240f59f47dd70a63e54b82ebe665b0b7cf840e7ad9c3eb307ea13c34b0fa'
SECOND_ZIP_SHA256 = 'e86d401def69d3056ad81b1cf2b46037a9dc5cf3bcccfd8e7644cadb288b1449'
WAVES_SHA256 = 'f4b1b3cf3edf3824473588e26f1bdb5745d6bc261ef6bb5d539f151d63642f13'
GAME_SWFS = 16                     # main SWF + 15 asset SWFs, present in both zips


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def safe_parts(name):
    parts = name.split('/')
    if not SAFE_NAME.match(name) or any(p in ('', '.', '..') for p in parts):
        raise ValueError('unsafe archive member name: %r' % name)
    return parts


def inside(root, *parts):
    root = os.path.abspath(root)
    path = os.path.abspath(os.path.join(root, *parts))
    if os.path.commonpath([root, path]) != root:
        raise ValueError('path leaves the target folder: %r' % (parts,))
    return path


def read_zip(path):
    out = {}
    with zipfile.ZipFile(path) as z:
        bad = z.testzip()
        if bad is not None:
            raise ValueError('%s: CRC error in member %s' % (path, bad))
        for m in z.infolist():
            if m.is_dir():
                continue
            if m.file_size > MAX_FILE:
                raise ValueError('%s: member %s is larger than expected' % (path, m.filename))
            out[m.filename] = z.read(m)
    return out


def list_files(orig):
    found = []
    for base, _dirs, files in os.walk(orig):
        for f in files:
            rel = os.path.relpath(os.path.join(base, f), orig).replace(os.sep, '/')
            if rel not in NOT_HASHED:
                found.append(rel)
    return sorted(found)


def hash_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def do_import(first, second, root):
    orig = os.path.join(root, 'original')
    for existing in ('site', 'archive-item', SUMS):
        if os.path.exists(os.path.join(orig, existing)):
            print('ERROR: original/%s already exists; nothing was written' % existing, flush=True)
            return 2
    for p, expected in ((first, FIRST_ZIP_SHA256), (second, SECOND_ZIP_SHA256)):
        if not os.path.isfile(p) or not zipfile.is_zipfile(p):
            print('ERROR: not a zip archive: %s' % p, flush=True)
            return 2
        if hash_file(p) != expected:
            print('ERROR: %s is not the archive that was inventoried (sha256 differs); nothing was written'
                  % p, flush=True)
            return 2
    print('both archives match the checksums recorded in PLAN.md', flush=True)
    a = read_zip(first)
    b = read_zip(second)

    # the two copies must carry the same game before they are merged into one tree
    same = 0
    for name, data in b.items():
        if not name.endswith('.swf'):
            continue
        twin = GAME_DIR + ('roborampage_original.swf' if name == 'A-roborampage_original.swf' else name)
        if twin not in a or sha256(a[twin]) != sha256(data):
            print('ERROR: %s in the second zip differs from %s in the first; nothing was written'
                  % (name, twin), flush=True)
            return 2
        same += 1
    if same != GAME_SWFS:
        print('ERROR: expected %d game SWFs in the second zip, found %d; nothing was written'
              % (GAME_SWFS, same), flush=True)
        return 2

    plan = []
    for name, data in a.items():
        plan.append((inside(orig, 'site', *safe_parts(name)), data, 'first zip: ' + name))
    waves = 'assets/waves.json'
    if waves not in b or (GAME_DIR + waves) in a or sha256(b[waves]) != WAVES_SHA256:
        print('ERROR: %s is missing, already in the first zip, or not the file that was checked; '
              'nothing was written' % waves, flush=True)
        return 2
    plan.append((inside(orig, 'site', *safe_parts(GAME_DIR + waves)), b[waves], 'second zip: ' + waves))
    for name in ('00_A.png', '00_B.png'):
        if name not in b:
            print('ERROR: %s is not in the second zip; nothing was written' % name, flush=True)
            return 2
        plan.append((inside(orig, 'archive-item', name), b[name], 'second zip: ' + name))
    targets = [p for p, _d, _s in plan]
    if len(set(t.lower() for t in targets)) != len(targets):
        print('ERROR: two members map to the same file name; nothing was written', flush=True)
        return 2

    for path, data, _src in plan:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'xb') as f:   # 'x': never overwrite
            f.write(data)
    bad = [src for path, data, src in plan if hash_file(path) != sha256(data)]
    if bad:
        print('ERROR: read-back mismatch for: %s' % ', '.join(bad), flush=True)
        return 1
    print('wrote %d files (%d from the first zip, %d from the second); read-back identical'
          % (len(plan), len(a), len(plan) - len(a)), flush=True)
    print('game SWFs identical in both zips: %d' % same, flush=True)

    inv_path = os.path.join(root, 'reports', 'inventory', 'inventory.json')
    if os.path.isfile(inv_path):
        with open(inv_path, encoding='utf-8') as f:
            inv = json.load(f)
        if inv['archive_sha256'] != FIRST_ZIP_SHA256 or len(inv['swfs']) != len(a):
            print('ERROR: the inventory describes a different archive or a different number of files',
                  flush=True)
            return 1
        ok = wrong = 0
        for s in inv['swfs']:
            path = inside(orig, 'site', *safe_parts(s['path']))
            if os.path.isfile(path) and hash_file(path) == s['sha256']:
                ok += 1
            else:
                wrong += 1
                print('  inventory mismatch: %s' % s['path'], flush=True)
        print('inventory cross-check: %d match, %d do not' % (ok, wrong), flush=True)
        if wrong:
            return 1
    else:
        print('inventory cross-check skipped: %s not found' % inv_path, flush=True)

    files = list_files(orig)
    with open(os.path.join(orig, SUMS), 'x', encoding='utf-8', newline='\n') as f:
        for rel in files:
            f.write('%s *%s\n' % (hash_file(os.path.join(orig, rel)), rel))
    print('wrote original/%s with %d entries' % (SUMS, len(files)), flush=True)
    return 0


def do_verify(root):
    orig = os.path.join(root, 'original')
    sums = os.path.join(orig, SUMS)
    if not os.path.isfile(sums):
        print('ERROR: %s not found' % sums, flush=True)
        return 2
    listed = {}
    with open(sums, encoding='utf-8') as f:
        for line in f:
            line = line.rstrip('\n')
            if line:
                digest, rel = line.split(' *', 1)
                listed[rel] = digest
    ok = 0
    problems = []
    for rel, digest in sorted(listed.items()):
        path = inside(orig, *rel.split('/'))
        if not os.path.isfile(path):
            problems.append('missing: ' + rel)
        elif hash_file(path) != digest:
            problems.append('CHANGED: ' + rel)
        else:
            ok += 1
    for rel in list_files(orig):
        if rel not in listed:
            problems.append('not listed: ' + rel)
    print('%d of %d listed files match' % (ok, len(listed)), flush=True)
    for p in problems:
        print('  ' + p, flush=True)
    return 1 if problems else 0


def main():
    args = sys.argv[1:]
    if len(args) == 4 and args[0] == 'import':
        return do_import(args[1], args[2], args[3])
    if len(args) == 2 and args[0] == 'verify':
        return do_verify(args[1])
    print(__doc__, flush=True)
    return 2


if __name__ == '__main__':
    sys.exit(main())
