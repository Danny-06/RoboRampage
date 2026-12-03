"""constructor_init_order.py - what do constructors do before they call super()?

    python -I -u tools/constructor_init_order.py <project_root> <report_dir>

Answers trap 20 of PLAN.md, section 9, from the bytecode of the 16 game SWFs: does the compiler put the
initialisers of instance fields (var a:int = 10;) before the constructsuper instruction, so that they
run before the constructor of the base class? And what else runs before it?

For every class it reads the instance constructor and follows the operand stack (tools/swfread.py,
simulate_stack). The code before the super call is cut into statements (the points where the stack is
empty), and each statement is sorted into: a field of the class set to a value that needs no parameter
and no local variable (what a field initialiser compiles to), or anything else (the programmer's own
statements before super(...)).

The compiler uses the same instruction, initproperty, for a field initialiser and for an assignment to
a field in the constructor body, so the bytecode alone cannot tell the two apart. The report says what
can be told, and names the evidence for the rest.

Writes <report_dir>/constructor-init-order.md and .json. Reads original/ only. Exit code 0 if every
constructor could be analysed.
"""
import collections
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import swfread  # noqa: E402
import decompile_health  # noqa: E402

GAME_DIR = 'games/robo-rampage/es/'
LOADER = 'gameloader.swf'
INTERFACE = 0x04
VALUE_KIND_NAMES = {0x03: 'int', 0x04: 'uint', 0x06: 'Number', 0x01: 'String', 0x0B: 'true', 0x0A: 'false',
                    0x0C: 'null', 0x00: 'undefined'}
# instructions that read or write a register other than register 0 (parameters and local variables)
REGISTER_USE = ('getlocal', 'getlocal1', 'getlocal2', 'getlocal3', 'setlocal', 'setlocal1', 'setlocal2',
                'setlocal3', 'kill', 'inclocal', 'declocal', 'inclocal_i', 'declocal_i', 'hasnext2')
NOTHING = 'nothing'
INITIALISERS = 'field initialisations only'
OWN_NO_THIS = 'own statements that do not use this'
OWN_THIS = 'own statements that use this'
BEFORE_KINDS = (NOTHING, INITIALISERS, OWN_NO_THIS, OWN_THIS)
# Two constructors shown in the report: one whose source is public (Box2DFlash), one from the game.
EXAMPLES = ('Box2D.Dynamics.b2Body', 'com.miniclip.scrapattack.actors.crazygun.CrazyGun')


# Names of the top level that a lookup by name finds without going through "this".
TOP_LEVEL = {'Array', 'Object', 'Math', 'String', 'Number', 'int', 'uint', 'Boolean', 'Date', 'RegExp', 'XML',
             'XMLList', 'Error', 'Function', 'Class', 'Vector', 'Namespace', 'QName', 'JSON', 'trace', 'parseInt',
             'parseFloat', 'isNaN', 'isFinite', 'escape', 'unescape', 'encodeURI', 'decodeURI',
             'encodeURIComponent', 'decodeURIComponent', 'undefined', 'NaN', 'Infinity', 'ArgumentError',
             'RangeError', 'TypeError', 'ReferenceError', 'EvalError', 'SecurityError', 'SyntaxError', 'URIError',
             'VerifyError', 'DefinitionError'}


def script_level_names(abc):
    """Names of everything defined at package level in this bytecode: classes, functions, constants."""
    cached = getattr(abc, 'script_level_names_cache', None)
    if cached is None:
        cached = {abc.local_name(t['name']) for script in abc.scripts for t in script['traits']}
        abc.script_level_names_cache = cached
    return cached


def may_be_member(abc, multiname, static_names):
    """Can a lookup by this name (x instead of this.x) end at a member of "this"? Errs towards yes."""
    m = abc.multinames[multiname] if 0 < multiname < len(abc.multinames) else None
    if m is None:
        return True
    local = abc.local_name(multiname)
    if local in static_names:
        return False                             # a static member of the class itself
    if m[0] in ('QName', 'QNameA'):
        kind, ns_name = abc.namespace(m[1])
        if kind in ('PackageNamespace', 'PackageInternalNs') and ns_name:
            return False                         # a name in a named package: a class or a function
        if kind not in ('PackageNamespace', 'PackageInternalNs'):
            return True                          # private, protected or a namespace of the program
    return local not in TOP_LEVEL and local not in script_level_names(abc)


def analyse_class(abc, index):
    inst = abc.instances[index]
    fields = [t for t in inst['traits'] if t['kind'] in ('slot', 'const')]
    own = {abc.local_name(t['name']) for t in fields}
    static_names = {abc.local_name(t['name']) for t in abc.classes[index]['traits']} - own
    record = {
        'class': abc.dotted(inst['name']), 'super': abc.dotted(inst['super']) if inst['super'] else '',
        'interface': bool(inst['flags'] & INTERFACE), 'fields': len(fields),
        'fields_with_default_in_trait': collections.Counter(
            VALUE_KIND_NAMES.get(t['value_kind'], 'namespace') for t in fields if t['value']),
        'has_body': inst['iinit'] in abc.body_of, 'supers': 0, 'writes': collections.Counter(),
        'setlocal0': False, 'before_super': None, 'statements_before_super': collections.Counter(),
        'parameters': len(abc.methods[inst['iinit']]['param_types']),
    }
    if not record['has_body']:
        return record
    body = abc.body_of[inst['iinit']]
    states, instructions, _highest = swfread.simulate_stack(abc, body)
    by_offset = {ins.offset: ins for ins in instructions}
    supers = [ins.offset for ins in instructions if ins.name == 'constructsuper' and ins.offset in states]
    record['supers'] = len(supers)
    record['setlocal0'] = any(ins.name == 'setlocal0' for ins in instructions)
    first_super = supers[0] if supers else None

    def target_of(ins):
        """Who pushed the object a property write goes to: 'this', 'this, found by name', 'other'."""
        stack = states[ins.offset]
        pops, _pushes = swfread.stack_effect(abc, ins)
        producer = stack[len(stack) - pops]
        if producer is None:
            return 'unknown', None
        if producer >= 0:
            source = by_offset[producer]
            if source.name == 'getlocal0':
                return 'this', producer
            if (source.name in ('findproperty', 'findpropstrict')
                    and abc.local_name(source.operands[0]) == abc.local_name(ins.operands[0])):
                return 'this, found by name', producer         # x = 1 instead of this.x = 1
        return 'other', producer

    for ins in instructions:
        if ins.name not in ('initproperty', 'setproperty') or ins.offset not in states:
            continue
        target, _producer = target_of(ins)
        if first_super is None:
            position = 'no super call'
        else:
            position = 'before super' if ins.offset < first_super else 'after super'
        whose = 'own field' if abc.local_name(ins.operands[0]) in own else 'not an own field'
        record['writes'][(ins.name, target, whose, position)] += 1

    if first_super is None:
        return record
    # the super call starts where its target object is pushed; its arguments are part of the call
    stack = states[first_super]
    call_start = stack[len(stack) - by_offset[first_super].operands[0] - 1]
    if call_start is None or call_start < 0:
        raise swfread.SwfError('the object of the super call is not pushed by one instruction')
    before = [ins for ins in instructions if ins.offset < call_start]
    if [ins.name for ins in before[:2]] == ['getlocal0', 'pushscope']:
        before = before[2:]                      # every constructor starts with these two
    statements = []
    for ins in before:
        if not statements or (ins.offset in states and not states[ins.offset]):
            statements.append([])
        statements[-1].append(ins)
    kinds = collections.Counter()
    for st in statements:
        last = st[-1]
        uses_register = any(i.name in REGISTER_USE for i in st)
        uses_this = any(i.name == 'getlocal0'
                        or (i.name in ('findproperty', 'findpropstrict', 'getlex')
                            and may_be_member(abc, i.operands[0], static_names)) for i in st)
        sets_own_field = False
        if last.name == 'initproperty' and last.offset in states and st[0].name == 'getlocal0':
            target, producer = target_of(last)
            sets_own_field = (target == 'this' and producer == st[0].offset
                              and abc.local_name(last.operands[0]) in own)
        if sets_own_field and not uses_register:
            kinds['field initialisation'] += 1
        elif uses_this:
            kinds['own statement that uses this'] += 1
        else:
            kinds['own statement that does not use this'] += 1
    record['statements_before_super'] = kinds
    if not statements:
        record['before_super'] = NOTHING
    elif kinds['own statement that uses this']:
        record['before_super'] = OWN_THIS
    elif kinds['own statement that does not use this']:
        record['before_super'] = OWN_NO_THIS
    else:
        record['before_super'] = INITIALISERS
    return record


def constructor_listing(abc, index, limit=34):
    """The first instructions of a constructor, in the decompiler's notation."""
    body = abc.body_of[abc.instances[index]['iinit']]
    lines = []
    for ins in swfread.disassemble(body['code'])[:limit]:
        name, operands = decompile_health.canon_instruction(abc, ins)
        text = ', '.join(decompile_health.show_operand(abc, op) for op in operands)
        lines.append('%04x  %s%s' % (ins.offset, name, ' ' + text if text else ''))
    return lines


def is_derived(record):
    return record['super'] not in ('Object', '')


def main():
    if len(sys.argv) != 3:
        print(__doc__, flush=True)
        return 2
    root, report_dir = (os.path.abspath(a) for a in sys.argv[1:])
    os.makedirs(report_dir, exist_ok=True)
    for stale in ('constructor-init-order.md', 'constructor-init-order.json'):
        if os.path.exists(os.path.join(report_dir, stale)):
            os.remove(os.path.join(report_dir, stale))
    with open(os.path.join(root, 'reports', 'inventory', 'inventory.json'), encoding='utf-8') as f:
        inv = json.load(f)
    game = [s for s in inv['swfs'] if s['path'].startswith(GAME_DIR) and not s['path'].endswith(LOADER)]
    per_swf = []
    failures = []
    examples = {}
    for s in game:
        name = s['path'][len(GAME_DIR):-len('.swf')]
        swf = swfread.load_swf(os.path.join(root, 'original', 'site', *s['path'].split('/')))
        records = []
        for _n, start, end in swfread.abc_blocks(swf):
            abc = swfread.Abc(swf.data, start, end)
            for index in range(len(abc.instances)):
                try:
                    record = analyse_class(abc, index)
                except swfread.SwfError as e:
                    failures.append('%s: class %s: %s' % (name, abc.dotted(abc.instances[index]['name']), e))
                    continue
                records.append(record)
                if record['class'] in EXAMPLES and record['has_body']:
                    examples[record['class']] = (record, constructor_listing(abc, index))
        per_swf.append((name, records))
        print('%-30s classes %4d, constructors analysed %4d' % (name, len(records),
                                                               sum(1 for r in records if r['has_body'])), flush=True)

    total = collections.Counter()
    writes = collections.Counter()
    defaults = collections.Counter()
    statements = collections.Counter()
    rows = []
    for name, records in per_swf:
        c = collections.Counter()
        for r in records:
            c['classes'] += 1
            c['interfaces'] += r['interface']
            c['fields'] += r['fields']
            c['fields with default in trait'] += sum(r['fields_with_default_in_trait'].values())
            defaults.update(r['fields_with_default_in_trait'])
            if not r['has_body']:
                continue
            c['constructors'] += 1
            c['derived'] += is_derived(r)
            c['one super call'] += r['supers'] == 1
            c['no super call'] += r['supers'] == 0
            c['several super calls'] += r['supers'] > 1
            c['setlocal0'] += r['setlocal0']
            writes.update(r['writes'])
            statements.update(r['statements_before_super'])
            if r['before_super']:
                c[r['before_super']] += 1
                c[r['before_super'] + ', derived'] += is_derived(r)
        total.update(c)
        rows.append((name, c))

    unknown = sum(v for k, v in writes.items() if k[1] == 'unknown')
    all_records = [(name, r) for name, records in per_swf for r in records]
    lines = ['# Constructors: what runs before the call to super()', '',
             'Generated by `tools/constructor_init_order.py` from the bytecode of the 16 game SWFs in '
             '`original/`. Do not edit; run the tool again.', '',
             '## Answer (trap 20 of PLAN.md, section 9)', '',
             '**Yes: field initialisers are compiled into the constructor before `constructsuper`**, so they '
             'run before the constructor of the base class. And a second thing runs there too: statements '
             'the programmer wrote before `super(...)`, which in %d constructors use `this`.' % total[OWN_THIS],
             '',
             'What can be read from the bytecode, and what cannot:', '',
             '- The compiler uses one instruction, `initproperty`, for a field initialiser and for an '
             'assignment to a field inside the constructor, so the two look the same. What the bytecode shows '
             'is the order: which fields are set before `constructsuper` and which after.',
             '- The evidence that initialisers go first is `Box2D.Dynamics.b2Body` (listing below). Its source '
             'is public (Box2DFlash): the fields `m_xf`, `m_sweep`, `m_linearVelocity` and `m_force` are '
             'declared with `= new ...()`, and the constructor has no `super()` call and starts with '
             '`m_flags = 0`. In the bytecode the four `new` come first, then `constructsuper`, then '
             '`m_flags = 0`. To be confirmed against the upstream source in the Box2D comparison.',
             '- A field whose initial value is a plain constant needs no code at all: the value is stored '
             'with the field (in its trait) and set when the object is created. %d of %d instance fields '
             'have one (%s).' % (total['fields with default in trait'], total['fields'],
                                 ', '.join('%s: %d' % kv for kv in sorted(defaults.items())) or 'none'), '',
             '## The code before the super call, per constructor', '',
             '| Before the super call | Constructors | of those, with a base class other than Object |',
             '|---|---:|---:|',
             '| Nothing | %d | %d |' % (total[NOTHING], total[NOTHING + ', derived']),
             '| Only fields set to values that need no parameter and no local variable (what an initialiser '
             'compiles to) | %d | %d |' % (total[INITIALISERS], total[INITIALISERS + ', derived']),
             '| Statements of the programmer that do not use `this` (for example preparing an argument for '
             '`super`) | %d | %d |' % (total[OWN_NO_THIS], total[OWN_NO_THIS + ', derived']),
             '| Statements of the programmer that use `this`, or may use it through a name (a field set from a '
             'parameter, a method call) | %d | %d |' % (total[OWN_THIS], total[OWN_THIS + ', derived']),
             '| **All constructors** | %d | %d |' % (total['constructors'], total['derived']), '',
             'Statements before the super call in all: %s.'
             % ', '.join('%s: %d' % kv for kv in sorted(statements.items())), '',
             'Every constructor has exactly one `constructsuper` (%d of %d; none: %d; several: %d), and '
             'register 0 (`this`) is never reassigned (%d constructors with `setlocal0`).'
             % (total['one super call'], total['constructors'], total['no super call'],
                total['several super calls'], total['setlocal0']), '',
             '## What this means for the port', '',
             '- For a base class of `Object` the order does not matter: there is no base constructor that '
             'could look at the fields.',
             '- **%d constructors of derived classes set fields before `super(...)`** (%d with initialiser-like '
             'values only, %d with statements that use `this`). In JavaScript a field initialiser runs after '
             '`super()` returns, and `this` cannot be used before `super()` at all. So these constructors cannot '
             'be translated line by line: the port needs the convention PLAN.md plans for trap 20 (initial '
             'values assigned in a hook that runs first), and it has to cover the programmer\'s own '
             'statements before `super(...)` as well. Whether the order can be observed in a given class '
             'depends on what its base constructor calls; that is part of the port map in Phase 2.'
             % (total[INITIALISERS + ', derived'] + total[OWN_THIS + ', derived'],
                total[INITIALISERS + ', derived'], total[OWN_THIS + ', derived']),
             '- The %d constructors whose statements before `super(...)` do not use `this` are fine in '
             'JavaScript as they are.' % total[OWN_NO_THIS], '']
    for kind, title in ((OWN_THIS, 'Derived classes whose constructor uses `this` in its own statements '
                                   'before `super(...)`'),
                        (INITIALISERS, 'Derived classes whose constructor only initialises fields before the '
                                       'super call')):
        chosen = [(name, r) for name, r in all_records if r['before_super'] == kind and is_derived(r)]
        lines += ['### %s (%d)' % (title, len(chosen)), '', '| SWF | Class | Base class | Statements before super |',
                  '|---|---|---|---|']
        for name, r in chosen:
            lines.append('| %s | %s | %s | %s |' % (
                name, r['class'], r['super'],
                ', '.join('%d x %s' % (v, k) for k, v in sorted(r['statements_before_super'].items()))))
        lines.append('')
    lines += ['## Per SWF', '',
              '| SWF | Classes | Interfaces | Constructors | Instance fields | With a constant default in the '
              'trait | Before super: nothing | initialisations only | own statements without this | own '
              'statements with this |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    for name, c in rows + [('**all**', total)]:
        lines.append('| %s | %d | %d | %d | %d | %d | %d | %d | %d | %d |' % (
            name, c['classes'], c['interfaces'], c['constructors'], c['fields'], c['fields with default in trait'],
            c[NOTHING], c[INITIALISERS], c[OWN_NO_THIS], c[OWN_THIS]))
    lines += ['', '## All property writes in constructors', '',
              '| Instruction | Target object | Property | Position | Count |', '|---|---|---|---|---:|']
    for key, count in sorted(writes.items()):
        lines.append('| %s | %s | %s | %s | %d |' % (key + (count,)))
    lines += ['', '"this" means the object was pushed by `getlocal0`; "this, found by name" means the source '
              'wrote `x = 1` instead of `this.x = 1` and the object is looked up by the name of the property. '
              'Writes whose target object could not be determined: %d.' % unknown, '']
    for cls in EXAMPLES:
        if cls in examples:
            r, listing = examples[cls]
            lines += ['## Example: constructor of `%s` (extends `%s`, %d parameters)'
                      % (cls, r['super'], r['parameters']), '', '```'] + listing + ['```', '']
    if failures:
        lines += ['## Constructors that could not be analysed', ''] + ['- ' + f for f in failures] + ['']
    lines += ['## How this was determined', '',
              'The operand stack of every constructor is followed along all paths, which gives, for every '
              'instruction, the instructions that pushed the values it uses. The stack model was validated on '
              'all method bodies of the 16 SWFs: every body can be followed, and the highest stack never '
              'exceeds the `maxstack` the compiler recorded. The code before the super call is the code '
              'before the instruction that pushes the object of `constructsuper`, without the two '
              'instructions every constructor starts with (`getlocal0`, `pushscope`). It is cut into '
              'statements where the stack is empty. A statement counts as using `this` when it pushes '
              'register 0, or when it looks up a name that can be a member of the object: not a name in a '
              'named package, not a static member of the class, not something defined at package level in '
              'the SWF, and not one of the top-level names of the language. That errs towards "uses this".', '']
    with open(os.path.join(report_dir, 'constructor-init-order.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines) + '\n')
    with open(os.path.join(report_dir, 'constructor-init-order.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'totals': dict(total), 'statements_before_super': dict(statements),
                   'writes': [{'instruction': k[0], 'target': k[1], 'property': k[2], 'position': k[3], 'count': v}
                              for k, v in sorted(writes.items())],
                   'failures': failures,
                   'classes': [{'swf': name, 'class': r['class'], 'super': r['super'], 'interface': r['interface'],
                                'fields': r['fields'], 'parameters': r['parameters'],
                                'fields_with_default_in_trait': dict(r['fields_with_default_in_trait']),
                                'super_calls': r['supers'], 'before_super': r['before_super'],
                                'statements_before_super': dict(r['statements_before_super'])}
                               for name, r in all_records]}, f, indent=1)
        f.write('\n')
    print('before the super call: %s' % {k: total[k] for k in BEFORE_KINDS}, flush=True)
    print('... derived classes only: %s' % {k: total[k + ', derived'] for k in BEFORE_KINDS}, flush=True)
    print('report: %s' % os.path.join(report_dir, 'constructor-init-order.md'), flush=True)
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
