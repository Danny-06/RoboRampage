// Trap 14 (PLAN.md section 9): no module may use another module of its own import cycle while the modules load.
//
// ActionScript initialises a class's statics when the class is first used; ES modules run them at import time, in
// dependency order. In a cycle one module can run before another it uses has run, and then sees its exports before
// they exist (undefined, or a ReferenceError for a class).
//
// What can see that is code that runs while the module loads: a class's `extends` clause, static initialisers and
// static blocks, computed member names, decorators, and statements at the top level (`implement(...)`,
// `registerClass(...)`). Code inside a function, method, constructor, accessor or instance field initialiser runs
// later, when every module has loaded. So:
//
// - Type-only imports (`import type`, `import { type X }`) are removed by the compiler and are not edges.
// - Every other import of a file under src/ is an edge. It is a load-time edge when one of the names it brings in
//   is used by load-time code (or it brings in no names: `import './x'`, `export ... from`).
// - Modules may form cycles (the original's level-12 group of robots, builders, states and weapons needs that, see
//   docs/port-map.md), but no load-time edge may join two modules of the same cycle.
//
// Not seen: a load-time call to a function of the same module that uses an imported name inside its body (a static
// initialiser that calls a static method). The conventions keep other game classes out of static initialisers
// (docs/port-conventions.md, "Statics and imports").
//
// Usage: node scripts/import-cycles.mjs [folder]   (default src/; exit code 1 when a load-time edge closes a cycle)
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(import.meta.dirname, '..', 'src');

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.ts$/.test(e.name) && !/\.d\.ts$/.test(e.name)) out.push(p);
  }
  return out;
}

function resolveImport(from, spec) {
  if (!spec.startsWith('.')) return null; // packages are outside the check
  const base = path.resolve(path.dirname(from), spec);
  for (const c of [base, `${base}.ts`, path.join(base, 'index.ts')]) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  throw new Error(`${path.relative(root, from)}: cannot resolve '${spec}'`);
}

/** True when `node` is inside a type (erased by the compiler). */
function inType(node) {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isTypeNode(p) && !ts.isExpressionWithTypeArguments(p)) return true;
    if (ts.isInterfaceDeclaration(p) || ts.isTypeAliasDeclaration(p)) return true;
    if (ts.isHeritageClause(p) && p.token === ts.SyntaxKind.ImplementsKeyword) return true;
  }
  return false;
}

const isStatic = (n) => (ts.getModifiers(n) ?? []).some((m) => m.kind === ts.SyntaxKind.StaticKeyword);

/** True when the code at `node` runs while its module loads (see the header). */
function runsAtLoad(node) {
  for (let child = node, p = node.parent; p; child = p, p = p.parent) {
    if (ts.isHeritageClause(p)) return true; // `extends X`
    if (ts.isDecorator(p) || ts.isComputedPropertyName(p)) return true;
    if (ts.isClassStaticBlockDeclaration(p)) return true;
    if (ts.isPropertyDeclaration(p) && child === p.initializer) return isStatic(p);
    if (
      ts.isFunctionDeclaration(p) ||
      ts.isFunctionExpression(p) ||
      ts.isArrowFunction(p) ||
      ts.isMethodDeclaration(p) ||
      ts.isConstructorDeclaration(p) ||
      ts.isGetAccessorDeclaration(p) ||
      ts.isSetAccessorDeclaration(p)
    )
      return false;
  }
  return true; // top level
}

/** Names this import brings in at run time; null for a type-only import. */
function runtimeNames(st) {
  const clause = st.importClause;
  if (!clause) return []; // `import './x'`
  if (clause.isTypeOnly) return null;
  const names = [];
  if (clause.name) names.push(clause.name.text);
  const named = clause.namedBindings;
  if (named && ts.isNamespaceImport(named)) names.push(named.name.text);
  if (named && ts.isNamedImports(named))
    for (const e of named.elements) if (!e.isTypeOnly) names.push(e.name.text);
  if (names.length === 0 && named && ts.isNamedImports(named) && named.elements.length > 0) return null;
  return names;
}

/** Identifiers of `src` used at load time, by name, with the first line of such a use. */
function loadTimeUses(src) {
  const uses = new Map();
  const visit = (node) => {
    if (ts.isImportDeclaration(node)) return;
    if (ts.isIdentifier(node)) {
      const p = node.parent;
      const isMemberName =
        (ts.isPropertyAccessExpression(p) && p.name === node) ||
        (ts.isPropertyAssignment(p) && p.name === node) ||
        ((ts.isMethodDeclaration(p) || ts.isPropertyDeclaration(p) || ts.isClassDeclaration(p)) &&
          p.name === node);
      if (!isMemberName && !inType(node) && runsAtLoad(node) && !uses.has(node.text)) {
        uses.set(node.text, src.getLineAndCharacterOfPosition(node.getStart(src)).line + 1);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(src);
  return uses;
}

/** The modules a file imports at run time: dependency → load-time reason, or null when every use is deferred. */
function runtimeImports(file) {
  const src = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const uses = loadTimeUses(src);
  const deps = new Map();
  const add = (dep, reason) => {
    if (!deps.has(dep) || (deps.get(dep) === null && reason !== null)) deps.set(dep, reason);
  };
  for (const st of src.statements) {
    if (ts.isImportDeclaration(st)) {
      const names = runtimeNames(st);
      if (names === null) continue;
      const dep = resolveImport(file, st.moduleSpecifier.text);
      if (!dep) continue;
      if (names.length === 0) {
        add(dep, 'side-effect import');
        continue;
      }
      const used = names.filter((n) => uses.has(n));
      add(dep, used.length ? used.map((n) => `${n} (line ${uses.get(n)})`).join(', ') : null);
    } else if (ts.isExportDeclaration(st) && st.moduleSpecifier) {
      if (st.isTypeOnly) continue;
      const named = st.exportClause;
      if (
        named &&
        ts.isNamedExports(named) &&
        named.elements.length > 0 &&
        named.elements.every((e) => e.isTypeOnly)
      )
        continue;
      const dep = resolveImport(file, st.moduleSpecifier.text);
      if (dep) add(dep, 're-export');
    }
  }
  return deps;
}

const files = walk(root);
const graph = new Map(files.map((f) => [f, runtimeImports(f)]));

// Tarjan's strongly connected components.
let index = 0;
const idx = new Map();
const low = new Map();
const stack = [];
const onStack = new Set();
const cycles = [];
function connect(v) {
  idx.set(v, index);
  low.set(v, index);
  index++;
  stack.push(v);
  onStack.add(v);
  for (const w of graph.get(v)?.keys() ?? []) {
    if (!idx.has(w)) {
      connect(w);
      low.set(v, Math.min(low.get(v), low.get(w)));
    } else if (onStack.has(w)) low.set(v, Math.min(low.get(v), idx.get(w)));
  }
  if (low.get(v) === idx.get(v)) {
    const comp = [];
    let w;
    do {
      w = stack.pop();
      onStack.delete(w);
      comp.push(w);
    } while (w !== v);
    if (comp.length > 1 || graph.get(v)?.has(v)) cycles.push(comp);
  }
}
for (const f of files) if (!idx.has(f)) connect(f);

const rel = (f) => path.relative(root, f).replaceAll('\\', '/');
const bad = [];
for (const comp of cycles) {
  const inComp = new Set(comp);
  for (const from of comp) {
    for (const [to, reason] of graph.get(from)) {
      if (inComp.has(to) && reason !== null) bad.push(`  ${rel(from)} -> ${rel(to)}: ${reason}`);
    }
  }
}

if (bad.length) {
  console.error(`load-time uses inside import cycles: ${bad.length}`);
  for (const b of bad.sort()) console.error(b);
  console.error(
    'Each of these runs while the modules load and can see the other module before it has run. Make the import ' +
      'type-only, move the use into a function, or move the shared part to its own module.',
  );
  process.exit(1);
}
const largest = cycles.reduce((m, c) => Math.max(m, c.length), 0);
console.log(
  `import cycles: ${cycles.length} (largest ${largest} modules), none used while loading (${files.length} modules)`,
);
