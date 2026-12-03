"""extract_swfs.py - run the JPEXS decompiler over the 16 game SWFs (PLAN.md, Phase 1).

    python -I -u tools/extract_swfs.py extract <project_root> <out_dir> <log_dir>
    python -I -u tools/extract_swfs.py verify  <dir>
    python -I -u tools/extract_swfs.py compare <dir_a> <dir_b>

extract  reads original/site/games/robo-rampage/es/roborampage_original.swf and the 15 SWFs under
         assets/, and writes for each of them, under <out_dir>/<path of the SWF without ".swf">/ :
             as/scripts/...        decompiled ActionScript 3, one file per script
             pcode/scripts/...     the same scripts as AVM2 P-code
             assets/images/        bitmaps as PNG              assets/sounds/   sounds as MP3
             assets/fonts/         fonts as TTF                assets/symbolClass/symbols.csv
             vector/shapes|texts|morphshapes|buttons/          SVG
             text/formatted|plain/ static and dynamic text as text (characters and layout)
             frames/DefineSprite_<id>[_<class>]/<n>.png        every frame of every sprite
             <name>.xml            the whole tag structure
         then <out_dir>/EXTRACTION.json (what was run, on what) and <out_dir>/SHA256SUMS (every file).
         <out_dir> must not exist or must be empty, so no file of an earlier run can survive.
         <log_dir> receives extract-log.txt (one line per decompiler run) and raw/ (its full output).
         Neither file inside <out_dir> contains a date, a duration or an absolute path: two runs on the
         same machine have to produce identical folders, and "compare" checks exactly that.
verify   re-hashes every file under <dir> and compares with <dir>/SHA256SUMS.
compare  hashes both folders and lists every file that is missing, extra or different.

Every decompiler run has a time limit, its exit code is checked, and anything on its error stream,
a missing final "OK", or a new entry in the decompiler's own log file stops the extraction.
The decompiler's settings are read back first; the extraction refuses to start unless every setting
that influences the output has the value written down in SETTINGS below.

The originals are only read. Nothing from the SWFs or from the decompiler's output is executed.
"""
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time

GAME_DIR = 'site/games/robo-rampage/es/'
MAIN_SWF = 'roborampage_original.swf'
EXPECTED_SWFS = 16
JPEXS_DIR = ('.tools', 'jpexs', '26.6.0')
JPEXS_HOME = ('.tools', 'jpexs', 'home')
JPEXS_TMP = ('.tools', 'jpexs', 'tmp')
JPEXS_LOG = JPEXS_HOME + ('JPEXS', 'FFDec', 'logs', 'log.txt')
SUMS = 'SHA256SUMS'
MANIFEST = 'EXTRACTION.json'

# Options for the Java process. The last three are the ones JPEXS's own launcher (ffdec.bat) passes,
# and so is the heap size.
JAVA_OPTIONS = ['-Xmx1024m', '-XX:-UsePerfData', '-Djava.awt.headless=true', '-Djava.io.tmpdir={tmp}',
                '-Djava.net.preferIPv4Stack=true', '-Djna.nosys=true',
                '-Djava.util.Arrays.useLegacyMergeSort=true']

# The one setting that differs from the decompiler's default: scripts are decompiled one after the
# other. (Parallel export gave the same files in a trial; sequential is used because it cannot depend
# on thread timing.)
OVERRIDES = {'parallelSpeedUp': 'false'}

# Limits passed to every export: seconds per method, per class file and per export run.
EXPORT_LIMITS = ['-timeout', '60', '-exportFileTimeout', '300', '-exportTimeout', '1800']
PROCESS_TIMEOUT = 2400          # seconds; the decompiler's own limit (1800) should always hit first

# Settings that influence what is written, with the values of JPEXS 26.6.0's defaults. They are read
# back with -listconfigs before anything is extracted. (-config can set only yes/no and text values:
# numbers given to it are ignored without a message, which is why the values are checked, not set.)
SETTINGS = {
    # decompiler
    'decompile': 'true', 'autoDeobfuscate': 'false', 'autoDeobfuscateIdentifiers': 'false',
    'autoRenameIdentifiers': 'false', 'resolveConstants': 'true', 'simplifyExpressions': 'false',
    'smartNumberFormatting': 'false', 'useRegExprLiteral': 'true', 'useHexColorFormat': 'false',
    'showMethodBodyId': 'false', 'displayDupInstructions': 'false', 'getLocalNamesFromDebugInfo': 'true',
    'paramNamesEnable': 'false', 'registerNameFormat': '_loc%d_', 'handleSkinPartsAutomatically': 'true',
    'ignoreCLikePackages': 'false', 'skipDetectionOfUninitializedClassFields': 'false',
    'as3QNameObfuscatedPropsInSquareBrackets': 'false', 'sublimiter': '500',
    'decompilationTimeoutSingleMethod': '60', 'decompilationTimeoutFile': '300', 'exportTimeout': '1800',
    # source formatting
    'formatting.indent.size': '3', 'formatting.indent.useTabs': 'false', 'formatting.tab.size': '3',
    'beginBlockOnNewLine': 'true',
    # P-code formatting
    'padAs3PCodeInstructionName': 'false', 'indentAs3PCode': 'true', 'labelOnSeparateLineAs3PCode': 'true',
    'useOldStyleGetSetLocalsAs3PCode': 'false', 'useOldStyleLookupSwitchAs3PCode': 'false',
    'showAllAddresses': 'false', 'decimalAddress': 'false', 'limitSameChars': '20',
    'limitAs3PCodeOffsetMatching': '20000',
    # export layout and names
    'scriptExportSingleFile': 'false', 'textExportSingleFile': 'false', 'overwriteExistingFiles': 'true',
    'as3ExportNamesUseClassNamesOnly': 'false', 'linkAllClasses': 'false', 'overrideTextExportFileName': '',
    'textExportExportFontFace': 'false', 'setFFDecVersionInExportedFont': 'true',
    # vector and frame rendering
    'svgRetainBounds': 'false', 'svgExportGaussianBlur': 'true', 'disableBitmapSmoothing': 'false',
    'useMinimumStrokeWidth1Px': 'true', 'useMsaaForExport': 'false', 'msaaGridForExport': '4',
    'animateSubsprites': 'true', 'boxBlurPixelsLimit': '1000', 'export.zoom': '1.0',
    'cacheOnDisk': 'false', 'cacheImages': 'false', 'useFrameCache': 'true',
    # messages
    'locale': 'en', 'useDetailedLogging': 'false', 'dumpTags': 'false',
    # overridden per run, see OVERRIDES
    'parallelSpeedUp': 'true',
}

# name, arguments. {out} is the SWF's output folder, {swf} the SWF, {name} its file name without ".swf".
STEPS = [
    ('as', ['-format', 'script:as', '-export', 'script', '{out}/as', '{swf}']),
    ('pcode', ['-format', 'script:pcode', '-export', 'script', '{out}/pcode', '{swf}']),
    ('assets', ['-format', 'image:png,sound:mp3_wav_flv,font:ttf', '-export', 'image,sound,font,symbolClass',
                '{out}/assets', '{swf}']),
    ('vector', ['-format', 'shape:svg,text:svg,morphshape:svg,button:svg', '-export',
                'shape,text,morphshape,button', '{out}/vector', '{swf}']),
    ('text-formatted', ['-format', 'text:formatted', '-export', 'text', '{out}/text/formatted', '{swf}']),
    ('text-plain', ['-format', 'text:plain', '-export', 'text', '{out}/text/plain', '{swf}']),
    ('frames', ['-format', 'sprite:png', '-export', 'sprite', '{out}/frames', '{swf}']),
    ('xml', ['-swf2xml', '{swf}', '{out}/{name}.xml']),
]
EXPORTED_LINE = re.compile(r'^Exported (script|image|shape|morphshape|font|frame|sound|text|button) \d+/\d+ ')
ROUTINE_LINES = re.compile(r'^(JPEXS Free Flash Decompiler v\.[0-9.]+|-{10,}|Config \S+ set to .*|'
                           r'Exporting [A-Za-z]+\.\.\.|Export finished\. Total export time: [0-9:.]+|OK)$')
CONFIG_LINE = re.compile(r'^([^\[\]]+)\[(.*)\]-([a-z]+)$')
VERSION_LINE = re.compile(r'^JPEXS Free Flash Decompiler v\.([0-9.]+)$')


class Stop(Exception):
    """The extraction cannot continue; the message says why."""


def say(text):
    print(text, flush=True)


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def list_files(folder):
    """Relative paths (forward slashes) of every file under folder, sorted."""
    found = []
    for base, dirs, files in os.walk(folder):
        dirs.sort()
        for f in files:
            found.append(os.path.relpath(os.path.join(base, f), folder).replace(os.sep, '/'))
    return sorted(found)


def hash_tree(folder, skip=()):
    return {rel: sha256_file(os.path.join(folder, *rel.split('/')))
            for rel in list_files(folder) if rel not in skip}


def read_sums(path):
    listed = {}
    with open(path, encoding='utf-8') as f:
        for line in f:
            line = line.rstrip('\n')
            if line:
                digest, rel = line.split(' *', 1)
                listed[rel] = digest
    return listed


def is_inside(folder, path):
    folder = os.path.abspath(folder)
    path = os.path.abspath(path)
    return os.path.commonpath([folder, path]) == folder


def game_swfs(root):
    """The 16 game SWFs as (path under original/, sha256), checked against original/SHA256SUMS."""
    orig = os.path.join(root, 'original')
    sums_path = os.path.join(orig, SUMS)
    if not os.path.isfile(sums_path):
        raise Stop('%s not found' % sums_path)
    listed = read_sums(sums_path)
    swfs = sorted(rel for rel in listed
                  if rel == GAME_DIR + MAIN_SWF or (rel.startswith(GAME_DIR + 'assets/') and rel.endswith('.swf')))
    if len(swfs) != EXPECTED_SWFS:
        raise Stop('expected %d game SWFs in original/%s, found %d' % (EXPECTED_SWFS, SUMS, len(swfs)))
    out = []
    for rel in swfs:
        path = os.path.join(orig, *rel.split('/'))
        if not os.path.isfile(path):
            raise Stop('missing original: %s' % rel)
        digest = sha256_file(path)
        if digest != listed[rel]:
            raise Stop('original/%s does not match original/%s' % (rel, SUMS))
        out.append((rel, digest))
    return out


class Jpexs:
    def __init__(self, root, log_dir):
        self.root = root
        self.jar = os.path.join(root, *JPEXS_DIR, 'ffdec.jar')
        self.lib = os.path.join(root, *JPEXS_DIR, 'lib', 'ffdec_lib.jar')
        self.home = os.path.join(root, *JPEXS_HOME)
        self.tmp = os.path.join(root, *JPEXS_TMP)
        self.own_log = os.path.join(root, *JPEXS_LOG)
        self.raw_dir = os.path.join(log_dir, 'raw')
        self.java = shutil.which('java')
        self.runs = 0
        for needed in (self.jar, self.lib):
            if not os.path.isfile(needed):
                raise Stop('decompiler file not found: %s' % needed)
        if not self.java:
            raise Stop('java was not found on PATH')
        os.makedirs(self.home, exist_ok=True)
        os.makedirs(self.tmp, exist_ok=True)
        os.makedirs(self.raw_dir, exist_ok=True)
        self.env = dict(os.environ)
        self.env['APPDATA'] = self.home        # JPEXS keeps its settings and log under APPDATA

    def own_log_size(self):
        return os.path.getsize(self.own_log) if os.path.isfile(self.own_log) else 0

    def java_version(self):
        p = subprocess.run([self.java, '-version'], stdin=subprocess.DEVNULL, capture_output=True, timeout=60)
        if p.returncode != 0:
            raise Stop('java -version failed with exit code %d' % p.returncode)
        return (p.stderr or p.stdout).decode('utf-8', 'replace').strip().splitlines()

    def run(self, label, args, timeout=PROCESS_TIMEOUT):
        """Run the decompiler once. Returns (stdout lines, seconds). Raises Stop on any sign of trouble."""
        self.runs += 1
        java_options = [o.replace('{tmp}', self.tmp) for o in JAVA_OPTIONS]
        cmd = [self.java] + java_options + ['-jar', self.jar] + args
        before = self.own_log_size()
        start = time.monotonic()
        try:
            p = subprocess.run(cmd, cwd=self.root, env=self.env, stdin=subprocess.DEVNULL,
                               capture_output=True, timeout=timeout)
        except subprocess.TimeoutExpired:
            raise Stop('%s: no result after %d seconds, stopped' % (label, timeout))
        seconds = time.monotonic() - start
        out = p.stdout.decode('utf-8', 'replace')
        err = p.stderr.decode('utf-8', 'replace')
        stem = os.path.join(self.raw_dir, '%03d_%s' % (self.runs, re.sub(r'[^A-Za-z0-9_.-]', '_', label)))
        with open(stem + '.stdout.txt', 'w', encoding='utf-8', newline='\n') as f:
            f.write(out.replace('\r\n', '\n'))
        with open(stem + '.stderr.txt', 'w', encoding='utf-8', newline='\n') as f:
            f.write(err.replace('\r\n', '\n'))
        if p.returncode != 0:
            raise Stop('%s: exit code %d\n%s' % (label, p.returncode, err[:3000]))
        if err.strip():
            raise Stop('%s: the decompiler wrote to its error stream:\n%s' % (label, err[:3000]))
        if self.own_log_size() != before:
            raise Stop('%s: the decompiler added to its log file %s' % (label, self.own_log))
        return out.replace('\r\n', '\n').split('\n'), seconds

    def settings(self):
        """Version and settings as the decompiler reports them (-listconfigs)."""
        lines, _ = self.run('listconfigs', ['-listconfigs'], timeout=300)
        version = None
        values = {}
        for line in lines:
            m = VERSION_LINE.match(line)
            if m:
                version = m.group(1)
            m = CONFIG_LINE.match(line)
            if m:
                values[m.group(1)] = m.group(2)
        if version is None:
            raise Stop('the decompiler did not report its version')
        return version, values


def check_export_output(label, lines, is_export):
    """What a clean run prints is known; anything else is returned so it can be shown and judged."""
    odd = [l for l in lines if l and not EXPORTED_LINE.match(l) and not ROUTINE_LINES.match(l)]
    for key, value in OVERRIDES.items():
        if 'Config %s set to %s' % (key, value) not in lines:
            raise Stop('%s: the decompiler did not confirm the setting %s=%s' % (label, key, value))
    if is_export:
        tail = [l for l in lines if l]
        if not tail or tail[-1] != 'OK':
            raise Stop('%s: the export did not end with "OK"' % label)
    return odd


def count_by_kind(out_dir):
    """Number of files per first two folder levels of one SWF's output (for the manifest and the log)."""
    counts = {}
    for rel in list_files(out_dir):
        parts = rel.split('/')
        if len(parts) == 1:
            key = 'xml' if rel.endswith('.xml') else rel
        elif parts[0] in ('as', 'pcode', 'frames') or len(parts) == 2:
            key = parts[0]
        else:
            key = parts[0] + '/' + parts[1]
        counts[key] = counts.get(key, 0) + 1
    return dict(sorted(counts.items()))


def do_extract(root, out_dir, log_dir):
    root = os.path.abspath(root)
    out_dir = os.path.abspath(out_dir)
    log_dir = os.path.abspath(log_dir)
    if not is_inside(root, out_dir) or is_inside(os.path.join(root, 'original'), out_dir):
        raise Stop('the output folder has to be inside the project and outside original/')
    if is_inside(out_dir, log_dir):
        raise Stop('the log folder must not be inside the output folder')
    if os.path.exists(out_dir) and os.listdir(out_dir):
        raise Stop('%s is not empty; remove it first so that no old file survives' % out_dir)
    swfs = game_swfs(root)
    say('originals: %d game SWFs match original/%s' % (len(swfs), SUMS))

    os.makedirs(log_dir, exist_ok=True)
    log_path = os.path.join(log_dir, 'extract-log.txt')
    if os.path.exists(log_path):
        os.remove(log_path)                    # a failed run must not leave an old log that looks current
    jp = Jpexs(root, log_dir)
    java_version = jp.java_version()
    version, values = jp.settings()
    wrong = ['%s is %r, expected %r' % (k, values.get(k), v) for k, v in sorted(SETTINGS.items())
             if values.get(k) != v]
    if wrong:
        raise Stop('decompiler settings differ from the ones this extraction is defined with:\n  '
                   + '\n  '.join(wrong))
    if version != JPEXS_DIR[-1]:
        raise Stop('the decompiler reports version %s, expected %s' % (version, JPEXS_DIR[-1]))
    say('decompiler: JPEXS %s, %d settings checked, java: %s' % (version, len(SETTINGS), java_version[0]))

    pre = ['-config', ','.join('%s=%s' % kv for kv in sorted(OVERRIDES.items())), '-onerror', 'abort']
    log = ['Extraction log', 'started: %s' % datetime.datetime.now().isoformat(timespec='seconds'),
           'project: %s' % root, 'output: %s' % out_dir,
           'decompiler: JPEXS %s (%s)' % (version, jp.jar), 'java: %s (%s)' % (' / '.join(java_version), jp.java),
           'java options: %s' % ' '.join(JAVA_OPTIONS), 'options for every run: %s' % ' '.join(pre),
           'export limits: %s' % ' '.join(EXPORT_LIMITS), '']
    sources = []
    odd_total = 0
    started = time.monotonic()
    os.makedirs(out_dir, exist_ok=True)
    for rel, digest in swfs:
        swf_path = os.path.join(root, 'original', *rel.split('/'))
        inner = rel[len(GAME_DIR):-len('.swf')]               # e.g. assets/weapons/bazooka
        name = inner.rsplit('/', 1)[-1]
        swf_out = os.path.join(out_dir, *inner.split('/'))
        os.makedirs(swf_out, exist_ok=True)
        log.append('%s  (%d bytes, sha256 %s)' % (rel, os.path.getsize(swf_path), digest))
        for step, template in STEPS:
            args = [a.replace('{out}', swf_out).replace('{swf}', swf_path).replace('{name}', name)
                    for a in template]
            is_export = '-export' in args
            label = '%s %s' % (inner, step)
            lines, seconds = jp.run(label, pre + (EXPORT_LIMITS if is_export else []) + args)
            odd = check_export_output(label, lines, is_export)
            exported = sum(1 for l in lines if EXPORTED_LINE.match(l))
            log.append('  %-15s exit 0, %6.1f s, %5d items reported, error stream empty%s'
                       % (step, seconds, exported, '' if not odd else ', %d unexpected lines:' % len(odd)))
            for l in odd:
                log.append('      | ' + l)
            odd_total += len(odd)
        counts = count_by_kind(swf_out)
        log.append('  files: ' + ', '.join('%s %d' % kv for kv in counts.items()))
        sources.append({'original': rel, 'sha256': digest, 'bytes': os.path.getsize(swf_path),
                        'output': inner, 'files': counts})
        say('%-32s %s' % (inner, ', '.join('%s %d' % kv for kv in counts.items())))

    manifest = {
        'what': 'Output of JPEXS Free Flash Decompiler for the 16 game SWFs. Generated by '
                'tools/extract_swfs.py. Never edit by hand; regenerate instead.',
        'decompiler': {'name': 'JPEXS Free Flash Decompiler', 'version': version,
                       'ffdec.jar sha256': sha256_file(jp.jar), 'lib/ffdec_lib.jar sha256': sha256_file(jp.lib)},
        'java': java_version,
        'java_options': JAVA_OPTIONS,
        'options_for_every_run': pre,
        'export_limits': EXPORT_LIMITS,
        'settings_checked': dict(sorted(SETTINGS.items())),
        'settings_overridden': dict(sorted(OVERRIDES.items())),
        'steps': [{'name': s, 'arguments': a} for s, a in STEPS],
        'sources': sources,
    }
    with open(os.path.join(out_dir, MANIFEST), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(manifest, f, indent=1, sort_keys=False)
        f.write('\n')
    digests = hash_tree(out_dir, skip=(SUMS,))
    with open(os.path.join(out_dir, SUMS), 'w', encoding='utf-8', newline='\n') as f:
        for rel in sorted(digests):
            f.write('%s *%s\n' % (digests[rel], rel))
    total_bytes = sum(os.path.getsize(os.path.join(out_dir, *rel.split('/'))) for rel in digests)
    log += ['', 'decompiler runs: %d, all with exit code 0 and an empty error stream' % jp.runs,
            'unexpected output lines: %d' % odd_total,
            'files written: %d (%d bytes) plus %s' % (len(digests), total_bytes, SUMS),
            'decompiler log file %s: %d bytes' % (jp.own_log, jp.own_log_size()),
            'finished: %s, %.0f seconds' % (datetime.datetime.now().isoformat(timespec='seconds'),
                                            time.monotonic() - started)]
    with open(log_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(log) + '\n')
    say('wrote %d files (%.1f MB) and %s; %d decompiler runs; %d unexpected output lines; log: %s'
        % (len(digests), total_bytes / 1e6, SUMS, jp.runs, odd_total, log_path))
    return 0


def do_verify(folder):
    sums = os.path.join(folder, SUMS)
    if not os.path.isfile(sums):
        raise Stop('%s not found' % sums)
    listed = read_sums(sums)
    actual = hash_tree(folder, skip=(SUMS,))
    problems = []
    ok = 0
    for rel in sorted(listed):
        if rel not in actual:
            problems.append('missing: ' + rel)
        elif actual[rel] != listed[rel]:
            problems.append('CHANGED: ' + rel)
        else:
            ok += 1
    problems += ['not listed: ' + rel for rel in sorted(actual) if rel not in listed]
    say('%d of %d listed files match' % (ok, len(listed)))
    for p in problems[:200]:
        say('  ' + p)
    if len(problems) > 200:
        say('  ... and %d more' % (len(problems) - 200))
    return 1 if problems else 0


def do_compare(a, b):
    for folder in (a, b):
        if not os.path.isdir(folder):
            raise Stop('not a folder: %s' % folder)
    ha = hash_tree(a)
    hb = hash_tree(b)
    only_a = sorted(set(ha) - set(hb))
    only_b = sorted(set(hb) - set(ha))
    differ = sorted(rel for rel in set(ha) & set(hb) if ha[rel] != hb[rel])
    say('first:  %s (%d files)' % (os.path.abspath(a), len(ha)))
    say('second: %s (%d files)' % (os.path.abspath(b), len(hb)))
    say('identical: %d, different: %d, only in the first: %d, only in the second: %d'
        % (len(set(ha) & set(hb)) - len(differ), len(differ), len(only_a), len(only_b)))
    for title, items in (('different', differ), ('only in the first', only_a), ('only in the second', only_b)):
        for rel in items[:200]:
            say('  %s: %s' % (title, rel))
        if len(items) > 200:
            say('  ... and %d more %s' % (len(items) - 200, title))
    return 1 if (only_a or only_b or differ) else 0


def main():
    args = sys.argv[1:]
    try:
        if len(args) == 4 and args[0] == 'extract':
            return do_extract(args[1], args[2], args[3])
        if len(args) == 2 and args[0] == 'verify':
            return do_verify(args[1])
        if len(args) == 3 and args[0] == 'compare':
            return do_compare(args[1], args[2])
    except Stop as e:
        say('ERROR: %s' % e)
        return 2
    say(__doc__)
    return 2


if __name__ == '__main__':
    sys.exit(main())
