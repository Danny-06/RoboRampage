import { describe, expect, it } from 'vitest';

// Trap 20: code registered with preSuper runs only when the family's base-most constructor calls runPreSuper.
// AS3Object (and so EventDispatcher, every display object and BitmapData) and FixtureDefinition do. In any other
// family the registered code never runs and the fields it sets stay undefined, which is how DroneBopperBuilder lost
// its factory. This reads the sources and checks every class that registers pre-super code.
const sources = import.meta.glob<string>('../../src/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const ROOTS_THAT_RUN_IT = new Set(['AS3Object', 'FixtureDefinition']);

const parentOf = new Map<string, string | null>();
const users: { cls: string; file: string }[] = [];
for (const [file, src] of Object.entries(sources)) {
  const classes = [...src.matchAll(/export (?:abstract )?class (\w+)(?:<[^>]*>)?(?: extends (\w+))?/g)];
  for (const m of classes) parentOf.set(m[1], m[2] ?? null);
  if (file.endsWith('/flash/as3.ts')) continue;
  if (/\bpreSuper\(new\.target/.test(src)) for (const m of classes) users.push({ cls: m[1], file });
}

function rootChain(cls: string): string[] {
  const chain = [cls];
  let c: string | null | undefined = cls;
  while (c && !ROOTS_THAT_RUN_IT.has(c)) {
    c = parentOf.get(c);
    if (c) chain.push(c);
  }
  return chain;
}

describe('pre-super code (trap 20)', () => {
  it('finds the classes that use it', () => {
    expect(users.length).toBeGreaterThan(40);
  });

  it('is only registered in families whose root runs it', () => {
    const bad = users
      .map(({ cls, file }) => ({ chain: rootChain(cls), file }))
      .filter(({ chain }) => !ROOTS_THAT_RUN_IT.has(chain[chain.length - 1]))
      .map(({ chain, file }) => `${chain.join(' < ')} (${file})`);
    expect(bad).toEqual([]);
  });
});
