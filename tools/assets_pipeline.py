"""Phase 3: run the whole asset pipeline, or check that it is repeatable.

usage: python -I -u tools/assets_pipeline.py build     convert, rasterise, pack into game/public, check
       python -I -u tools/assets_pipeline.py check     run it again into build/assets-check/ and compare every file
                                                        with game/public/assets-SHA256SUMS

Intermediate files go to build/assets/ (git-ignored). Each step is its own script; this one only runs them in order
and stops at the first that fails.
"""
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PY = [sys.executable, '-I', '-u']


def run(args, timeout):
    print('>', ' '.join(os.path.relpath(a, ROOT) if os.path.isabs(a) else a for a in args[3:]), flush=True)
    res = subprocess.run(args, cwd=ROOT, timeout=timeout)
    if res.returncode != 0:
        print('step failed with exit code %d' % res.returncode)
        sys.exit(1)


def pipeline(work, out):
    conv, raster = os.path.join(work, 'convert'), os.path.join(work, 'raster')
    run(PY + [os.path.join(ROOT, 'tools', 'asset_convert.py'), conv], 900)
    run(PY + [os.path.join(ROOT, 'tools', 'asset_raster.py'), conv, raster], 1800)
    run(PY + [os.path.join(ROOT, 'tools', 'asset_build.py'), conv, raster, out], 1800)
    run(PY + [os.path.join(ROOT, 'tools', 'asset_check.py'), out], 900)


def read_sums(path):
    with open(path, encoding='utf-8') as fh:
        return dict(reversed(line.rstrip('\n').split('  ', 1)) for line in fh if line.strip())


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'build':
        pipeline(os.path.join(ROOT, 'build', 'assets'), os.path.join(ROOT, 'game', 'public'))
    elif cmd == 'check':
        work = os.path.join(ROOT, 'build', 'assets-check')
        if os.path.isdir(work):
            shutil.rmtree(work)
        pipeline(os.path.join(work, 'work'), os.path.join(work, 'public'))
        a = read_sums(os.path.join(ROOT, 'game', 'public', 'assets-SHA256SUMS'))
        b = read_sums(os.path.join(work, 'public', 'assets-SHA256SUMS'))
        diff = sorted(k for k in set(a) | set(b) if a.get(k) != b.get(k))
        print('repeatability: %d files in game/public, %d in the second run, %d differ' % (len(a), len(b), len(diff)))
        for k in diff[:40]:
            print('  differs: %s' % k)
        if diff:
            sys.exit(1)
        shutil.rmtree(work)
        print('identical')
    else:
        print(__doc__)
        sys.exit(2)


if __name__ == '__main__':
    main()
