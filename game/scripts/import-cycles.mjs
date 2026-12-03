// Trap 14 (PLAN.md section 9): no import cycles between modules that run code.
//
// ActionScript initialises a class's statics when the class is first used; ES modules run them at import time, in
// dependency order. In a cycle one module sees another's exports before they exist (undefined, or a
// ReferenceError for a class). Type-only imports (`import type`, `import { type X }`) are removed by the compiler
// and cannot cause that, so they are ignored. Everything else that resolves to a file under src/ is an edge.
//
// Usage: node scripts/import-cycles.mjs   (exit code 1 when there is a cycle)
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..', 'src');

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

/** The modules a file imports at run time. */
function runtimeImports(file) {
  const src = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, false);
  const deps = new Set();
  for (const st of src.statements) {
    let spec = null;
    if (ts.isImportDeclaration(st)) {
      const clause = st.importClause;
      if (clause?.isTypeOnly) continue;
      const named = clause?.namedBindings;
      const onlyTypes =
        clause &&
        !clause.name &&
        named &&
        ts.isNamedImports(named) &&
        named.elements.length > 0 &&
        named.elements.every((e) => e.isTypeOnly);
      if (onlyTypes) continue;
      spec = st.moduleSpecifier.text;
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
      spec = st.moduleSpecifier.text;
    }
    if (spec === null) continue;
    const dep = resolveImport(file, spec);
    if (dep) deps.add(dep);
  }
  return [...deps];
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
  for (const w of graph.get(v) ?? []) {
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
    if (comp.length > 1 || (graph.get(v) ?? []).includes(v)) cycles.push(comp);
  }
}
for (const f of files) if (!idx.has(f)) connect(f);

if (cycles.length) {
  console.error(`import cycles between modules that run code: ${cycles.length}`);
  for (const c of cycles)
    console.error(
      `  ${c
        .map((f) => path.relative(root, f).replaceAll('\\', '/'))
        .sort()
        .join(', ')}`,
    );
  console.error(
    'Break each one: make the imports type-only where possible, or move the shared part to its own module.',
  );
  process.exit(1);
}
console.log(`import cycles: none (${files.length} modules)`);
