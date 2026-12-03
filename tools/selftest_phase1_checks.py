"""selftest_phase1_checks.py - show that the Phase 1 checks report a fault when there is one.

    python -I -u tools/selftest_phase1_checks.py <project_root> <extracted_dir> <scratch_dir> <report_dir>

A check that has only ever said "all fine" proves little. This tool copies the extraction to
<scratch_dir> (a new folder below a folder named "scratch", inside the project), plants known faults
in the copy, runs the checks on it and tests that every fault is reported by the check meant for it:

    tools/reconcile_extraction.py           a missing, cut, altered or surplus file of each kind
    tools/decompile_health.py               a failed, timed-out or unstructured method, altered P-code,
                                            a lost string or number
    tools/extract_swfs.py verify, compare   a changed, a missing and a surplus file

Writes <report_dir>/selftest.md. Exit code 0 only if every planted fault was reported.
The copy is deleted at the end (keep it with --keep as a fifth argument). The extraction itself is
only read.
"""
import json
import os
import re
import shutil
import subprocess
import sys

TOOLS = os.path.dirname(os.path.abspath(__file__))
MAIN = 'roborampage_original'
TOOL_TIMEOUT = 1500          # seconds for one run of a check


def say(text):
    print(text, flush=True)


def edit(path, change):
    """Rewrite a text file through change(text); it is an error if nothing changes."""
    with open(path, 'rb') as f:
        text = f.read().decode('utf-8')
    new = change(text)
    if new == text:
        raise RuntimeError('fault could not be planted: nothing to change in %s' % path)
    with open(path, 'wb') as f:
        f.write(new.encode('utf-8'))


def edit_bytes(path, change):
    with open(path, 'rb') as f:
        data = f.read()
    new = change(data)
    if new == data:
        raise RuntimeError('fault could not be planted: nothing to change in %s' % path)
    with open(path, 'wb') as f:
        f.write(new)


METHOD_OPEN = re.compile(r'\r?\n {6}(?:[a-z_]+ )*function [^\r\n]*\r?\n {6}\{\r?\n')


def into_first_method(lines):
    """A change that inserts lines at the start of the first method of a class file."""
    def change(text):
        m = METHOD_OPEN.search(text)
        if not m:
            return text
        eol = '\r\n' if '\r\n' in text else '\n'
        return text[:m.end()] + ''.join('         ' + line + eol for line in lines) + text[m.end():]
    return change


def sub_once(pattern, replacement):
    def change(text):
        return re.sub(pattern, replacement, text, count=1)
    return change


def first_entry(folder):
    return sorted(os.listdir(folder))[0]


def plant(copy):
    """Plants every fault. Returns a list of dicts: what was planted, which check has to report it and
    a function that looks for it in that check's result."""
    def p(*parts):
        return os.path.join(copy, *parts)

    main_as = (MAIN, 'as', 'scripts')
    main_pcode = (MAIN, 'pcode', 'scripts')
    faults = []

    def reconcile(text, swf, check, note=None):
        def reported(results):
            for row in results['reconcile']['rows']:
                if (row['status'] == 'MISMATCH' and row['swf'] == swf and check in row['check']
                        and (note is None or note in row['note'])):
                    return True
            return False
        faults.append({'fault': text, 'check': 'reconciliation: %s, "%s"' % (swf, check), 'reported': reported})

    def health(text, what, test):
        def reported(results):
            main = [r for r in results['health']['swfs'] if r['swf'] == MAIN][0]
            return bool(test(main))
        faults.append({'fault': text, 'check': 'health report: %s' % what, 'reported': reported})

    def in_list(key, path, **want):
        def test(main):
            return [e for e in main[key] if e.get('file') == path
                    and all(v in str(e.get(k, '')) for k, v in want.items())]
        return test

    def problem(*needles):
        def test(main):
            return [x for x in main['pcode_problems'] if all(n in x for n in needles)]
        return test

    # ---- faults for the reconciliation ---------------------------------------------------------------
    victim = first_entry(p('assets', 'blimp', 'assets', 'images'))
    os.remove(p('assets', 'blimp', 'assets', 'images', victim))
    reconcile('assets/blimp: bitmap %s deleted' % victim, 'assets/blimp', 'images: one valid PNG per bitmap',
              'missing')

    edit_bytes(p('assets', 'boss', 'frames', 'DefineSprite_17_assets.Boss.PoopEnemiesRetracting', '5.png'),
               lambda d: d[:len(d) // 2])
    reconcile('assets/boss: frame 5 of sprite 17 cut in half', 'assets/boss',
              'sprite frames: one valid PNG per frame', '5.png')

    def flip(d):
        d = bytearray(d)
        d[len(d) // 2] ^= 0x01
        return bytes(d)
    edit_bytes(p('assets', 'audio', 'assets', 'sounds', '2_assets.audio.VoiceWarning.mp3'), flip)
    reconcile('assets/audio: one bit flipped in sound 2', 'assets/audio', 'sounds: one MP3 per sound', 'differs')

    edit(p(*main_as, 'InputManager.as'),
         sub_once(r'      public static function init\(', '      public static function_gone init('))
    reconcile('main SWF: declaration of InputManager.init made unrecognisable', MAIN,
              'class members: kind, count and names per class', 'InputManager')

    with open(p('assets', 'junk', 'assets', 'images', 'extra.png'), 'wb') as f:
        f.write(b'not a png')
    reconcile('assets/junk: surplus file assets/images/extra.png', 'assets/junk', 'files nobody expects',
              'extra.png')

    os.remove(p(*main_as, 'com', 'miniclip', 'gameutils', 'waves', 'WaveLoader.as'))
    reconcile('main SWF: WaveLoader.as deleted', MAIN, '.as files = scripts of the bytecode', 'WaveLoader')
    reconcile('main SWF: WaveLoader.as deleted (seen again as a class that is not declared)', MAIN,
              'classes: inventory vs declarations', 'WaveLoader')

    def rename_first_symbol(text):
        first_line = text.split('\r\n')[0]
        return text.replace(first_line, first_line.replace('"', '"X', 1), 1)
    edit(p('assets', 'robome', 'assets', 'symbolClass', 'symbols.csv'), rename_first_symbol)
    reconcile('assets/robome: first name of the symbol table changed', 'assets/robome', 'symbol table rows')

    folder = p('assets', 'weapons', 'tazer', 'frames')
    sprite = sorted(d for d in os.listdir(folder) if len(os.listdir(os.path.join(folder, d))) > 3)[0]
    os.remove(os.path.join(folder, sprite, '2.png'))
    reconcile('assets/weapons/tazer: frame 2 of %s deleted' % sprite, 'assets/weapons/tazer',
              'sprite frames: one valid PNG per frame', 'frame files')

    edit(p('assets', 'effects', 'effects.xml'), sub_once(r'codeBytes="d0', 'codeBytes="d1'))
    reconcile('assets/effects: one byte of the first method body in the XML changed', 'assets/effects',
              'XML: bytecode of every method body equals the SWF')

    os.remove(p('assets', 'instructions', 'text', 'plain', '9.txt'))
    reconcile('assets/instructions: text/plain/9.txt deleted', 'assets/instructions',
              'texts: one plain text file each', '9.txt')

    folder = p('assets', 'crazygun', 'pcode', 'scripts', 'assets')
    victim = first_entry(folder)
    os.remove(os.path.join(folder, victim))
    reconcile('assets/crazygun: %s deleted' % victim, 'assets/crazygun', '.pcode files = scripts of the bytecode',
              'missing')

    folder = p('assets', 'dronebopper', 'vector', 'shapes')
    victim = first_entry(folder)
    edit_bytes(os.path.join(folder, victim), lambda d: d[:len(d) - 20])
    reconcile('assets/dronebopper: shape %s cut short' % victim, 'assets/dronebopper',
              'shapes: one well-formed SVG per shape', victim)

    fonts = p(MAIN, 'assets', 'fonts')
    shutil.copyfile(os.path.join(fonts, '57_Arial.ttf'), os.path.join(fonts, '27_Impact.ttf'))
    reconcile('main SWF: 27_Impact.ttf replaced by the Arial file, which has fewer characters', MAIN,
              'fonts: one TTF per font with glyphs', 'characters missing')

    images = p('assets', 'insanesaw', 'assets', 'images')
    names = sorted(os.listdir(images), key=lambda n: (os.path.getsize(os.path.join(images, n)), n))
    shutil.copyfile(os.path.join(images, names[0]), os.path.join(images, names[-1]))
    reconcile('assets/insanesaw: bitmap %s replaced by %s, which has another size' % (names[-1], names[0]),
              'assets/insanesaw', 'images: one valid PNG per bitmap', 'inventory')

    reconcile('all of the above, seen as files that no longer match the checksum list', '(all)',
              'files match the extraction\'s own SHA256SUMS', 'changed or not listed')
    reconcile('the deleted files, seen as files missing from the checksum list', '(all)',
              'files match the extraction\'s own SHA256SUMS', 'missing: ')

    # ---- faults for the decompile health report ------------------------------------------------------
    path = 'com/miniclip/scrapattack/actors/crazygun/CrazyGun'
    edit(p(*main_as, *path.split('/')) + '.as', into_first_method(['§§goto(addr12);']))
    health('main SWF: a §§goto line put into the first method of CrazyGun.as',
           'unstructured, with class and method', in_list('unstructured', path, **{'class': 'CrazyGun',
                                                                                  'member': 'function'}))

    path = 'Box2D/Dynamics/b2Body'
    edit(p(*main_as, *path.split('/')) + '.as', into_first_method([
        '/*', ' * Decompilation error', ' * Code may be obfuscated', ' * Error type: IndexOutOfBoundsException',
        ' */', 'throw new flash.errors.IllegalOperationError("Not decompiled due to error");']))
    health('main SWF: the decompiler\'s error text put into the first method of b2Body.as',
           'failed, with class and method', in_list('failed', path, **{'class': 'b2Body', 'member': 'function',
                                                                      'marker': 'Decompilation error'}))

    path = 'Box2D/Dynamics/b2Island'
    edit(p(*main_as, *path.split('/')) + '.as', into_first_method([
        '/*', ' * Timeout (1 minute) was reached', ' */',
        'throw new flash.errors.IllegalOperationError("Not decompiled due to timeout");']))
    health('main SWF: the decompiler\'s timeout text put into the first method of b2Island.as',
           'timed out, with class and method', in_list('timed out', path, **{'class': 'b2Island',
                                                                            'member': 'function'}))

    path = 'Box2D/Dynamics/b2Fixture'
    edit(p(*main_as, *path.split('/')) + '.as', into_first_method(['// a remark of the decompiler',
                                                                   'loop0:', 'break loop0;']))
    health('main SWF: a comment put into b2Fixture.as', 'comment', in_list('comments', path))
    health('main SWF: a label put into b2Fixture.as', 'label', in_list('labels', path))
    health('main SWF: a jump to a label put into b2Fixture.as', 'jump to a label', in_list('labelled_jumps', path))

    path = 'com/miniclip/scrapattack/actors/crazygun/CrazyGunBuilder'
    edit(p(*main_as, *path.split('/')) + '.as', lambda t: t.replace('0.53', '0.54'))
    health('main SWF: the number 0.53 changed to 0.54 in CrazyGunBuilder.as', 'number not in the source',
           in_list('numbers_missing', path, number='0.53'))

    path = 'com/miniclip/gameutils/gamemenus/MainMenu'
    found = {}

    def change_a_string(text):
        for m in re.finditer(r'"([A-Za-z_]{4,})"', text):
            if text.count(m.group(0)) == 1:
                found['string'] = m.group(1)
                return text[:m.start()] + '"%sX"' % m.group(1) + text[m.end():]
        return text
    edit(p(*main_as, *path.split('/')) + '.as', change_a_string)
    health('main SWF: the string "%s" changed in MainMenu.as' % found['string'], 'string not in the source',
           in_list('strings_missing', path, string=found['string']))

    edit(p(*main_pcode, 'InputManager.pcode'),
         lambda t: re.sub(r'pushbyte (\d+)', lambda m: 'pushbyte %d' % (int(m.group(1)) + 1), t, count=1))
    health('main SWF: one pushbyte operand changed in InputManager.pcode', 'P-code differs from the bytes',
           problem('InputManager: method', 'has no identical body'))

    edit(p(*main_pcode, 'com', 'miniclip', 'gameutils', 'gamemenus', 'MainMenu.pcode'),
         lambda t: re.sub(r'(\n\s*)ofs([0-9a-f]{4}):', lambda m: '%sofs%04x:' % (m.group(1), int(m.group(2), 16) + 1),
                          t, count=1))
    health('main SWF: one label moved by a byte in MainMenu.pcode', 'P-code differs from the bytes',
           problem('gamemenus/MainMenu: method', 'has no identical body'))

    def drop_first_body(text):
        m = re.search(r'\n[ \t]*body\r?\n.*?\n[ \t]*end ; body\r?\n', text, re.S)
        return text[:m.start() + 1] + text[m.end():] if m else text
    edit(p(*main_pcode, 'Box2D', 'Common', 'Math', 'b2Vec2.pcode'), drop_first_body)
    health('main SWF: one method body removed from b2Vec2.pcode', 'P-code body missing',
           problem('Box2D/Common/Math/b2Vec2: method', 'has no identical body'))

    edit(p(*main_pcode, 'Box2D', 'Dynamics', 'b2World.pcode'),
         sub_once(r'PrivateNamespace\(null,"(\d+)"\)', lambda m: 'PrivateNamespace(null,"%d")' % (int(m.group(1)) + 1)))
    health('main SWF: one namespace number changed in b2World.pcode', 'P-code differs from the bytes',
           problem('Box2D/Dynamics/b2World: method', 'has no identical body'))

    def cut_inside_body(text):
        at = text.find('end ; code')
        return text[:at] if at > 0 else text
    edit(p(*main_pcode, 'Box2D', 'Collision', 'b2AABB.pcode'), cut_inside_body)
    health('main SWF: b2AABB.pcode cut off inside a method body', 'P-code file cannot be read',
           problem('Box2D/Collision/b2AABB.pcode', 'cannot be read'))

    os.remove(p(*main_pcode, 'Box2D', 'Collision', 'b2Manifold.pcode'))
    health('main SWF: b2Manifold.pcode deleted', 'P-code file missing',
           problem('Box2D/Collision/b2Manifold', 'no .pcode file'))
    return faults


def run_tool(script, args, log_path):
    """Runs one of the tools; returns (exit code, output)."""
    done = subprocess.run([sys.executable, '-I', '-u', os.path.join(TOOLS, script)] + args,
                          stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                          timeout=TOOL_TIMEOUT)
    text = done.stdout.decode('utf-8', 'replace')
    with open(log_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    return done.returncode, text


def main():
    args = sys.argv[1:]
    keep = len(args) == 5 and args[4] == '--keep'
    if len(args) not in (4, 5) or (len(args) == 5 and not keep):
        say(__doc__)
        return 2
    root, extracted, scratch, report_dir = (os.path.abspath(a) for a in args[:4])
    parts = os.path.normcase(scratch).replace('\\', '/').split('/')
    inside = os.path.normcase(scratch).startswith(os.path.normcase(root) + os.sep)
    if 'scratch' not in parts or not inside or os.path.exists(scratch):
        say('ERROR: the scratch folder has to be a new folder below a folder named "scratch" inside the project')
        return 2
    if not os.path.isfile(os.path.join(extracted, 'EXTRACTION.json')):
        say('ERROR: %s is not an extraction (no EXTRACTION.json)' % extracted)
        return 2
    os.makedirs(report_dir, exist_ok=True)
    report_path = os.path.join(report_dir, 'selftest.md')
    if os.path.exists(report_path):
        os.remove(report_path)                      # no old report may pass for a new one
    copy = os.path.join(scratch, 'faulty')
    logs = os.path.join(scratch, 'logs')
    os.makedirs(logs)
    try:
        say('copying %s ...' % extracted)
        shutil.copytree(extracted, copy)
        faults = plant(copy)
        say('%d faults planted' % len(faults))

        runs = []           # (what, exit code wanted, exit code found)
        results = {}
        code, _ = run_tool('reconcile_extraction.py', [root, copy, os.path.join(scratch, 'reconcile')],
                           os.path.join(logs, 'reconcile.txt'))
        runs.append(('reconcile_extraction.py on the faulty copy', 1, code))
        with open(os.path.join(scratch, 'reconcile', 'reconciliation.json'), encoding='utf-8') as f:
            results['reconcile'] = json.load(f)
        code, _ = run_tool('decompile_health.py', [root, copy, os.path.join(scratch, 'health')],
                           os.path.join(logs, 'health.txt'))
        runs.append(('decompile_health.py on the faulty copy', 1, code))
        with open(os.path.join(scratch, 'health', 'health.json'), encoding='utf-8') as f:
            results['health'] = json.load(f)

        rows = []
        for fault in faults:
            rows.append((fault['fault'], fault['check'], fault['reported'](results)))

        # the checksum checks: a changed, a missing and a surplus file each have to be named
        code, text = run_tool('extract_swfs.py', ['verify', copy], os.path.join(logs, 'verify-faulty.txt'))
        runs.append(('extract_swfs.py verify on the faulty copy', 1, code))
        for word in ('CHANGED: ', 'missing: ', 'not listed: '):
            rows.append(('a file that is %s' % {'CHANGED: ': 'changed', 'missing: ': 'deleted',
                                                'not listed: ': 'surplus'}[word],
                         'extract_swfs.py verify: a line "%s..."' % word, word in text))
        code, text = run_tool('extract_swfs.py', ['compare', extracted, copy], os.path.join(logs, 'compare.txt'))
        runs.append(('extract_swfs.py compare of the extraction with the faulty copy', 1, code))
        for word in ('different: ', 'only in the first: ', 'only in the second: '):
            rows.append(('a file that is %s' % {'different: ': 'changed', 'only in the first: ': 'deleted',
                                                'only in the second: ': 'surplus'}[word],
                         'extract_swfs.py compare: a line "%s..."' % word, ('  ' + word) in text))
        code, _ = run_tool('extract_swfs.py', ['verify', extracted], os.path.join(logs, 'verify-clean.txt'))
        runs.append(('extract_swfs.py verify on the extraction itself', 0, code))
        code, _ = run_tool('extract_swfs.py', ['compare', extracted, extracted], os.path.join(logs, 'same.txt'))
        runs.append(('extract_swfs.py compare of the extraction with itself', 0, code))
    finally:
        if not keep:
            shutil.rmtree(scratch, ignore_errors=True)

    missed = [r for r in rows if not r[2]]
    wrong_code = [r for r in runs if r[1] != r[2]]
    ok = not missed and not wrong_code
    lines = ['# Self-test of the Phase 1 checks', '',
             'Generated by `tools/selftest_phase1_checks.py`. Do not edit; run the tool again.', '',
             'The extraction in `%s` was copied, faults were planted in the copy, and the checks were run on '
             'the copy. Each of the %d rows names a fault and the check that has to report it; some faults '
             'have to be reported by more than one check.'
             % (os.path.relpath(extracted, root).replace(os.sep, '/'), len(rows)), '',
             '**Result: %s**' % ('every planted fault was reported, and every run ended with the expected exit '
                                 'code' if ok else 'FAILED: %d faults were not reported, %d runs ended with '
                                 'an unexpected exit code' % (len(missed), len(wrong_code))), '',
             '| # | Fault planted in the copy | Has to be reported by | Reported |', '|---:|---|---|---|']
    for n, (fault, check, reported) in enumerate(rows, 1):
        lines.append('| %d | %s | %s | %s |' % (n, fault, check.replace('|', '/'), 'yes' if reported else '**NO**'))
    lines += ['', '| Run | Exit code expected | Exit code |', '|---|---:|---:|']
    for what, want, got in runs:
        lines.append('| %s | %d | %s |' % (what, want, got if got == want else '**%d**' % got))
    lines.append('')
    with open(report_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines) + '\n')
    for n, (fault, check, reported) in enumerate(rows, 1):
        say('%-3d %-8s %s' % (n, 'reported' if reported else 'MISSED', fault))
    for what, want, got in runs:
        say('exit code %d (expected %d): %s' % (got, want, what))
    say('result: %s; report: %s' % ('PASS' if ok else 'FAIL', report_path))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
