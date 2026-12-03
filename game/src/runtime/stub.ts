// A Flash API or game method that is not ported yet (docs/port-conventions.md, "Not yet ported"). It reports once
// per name, so the development overlay shows it and a missing piece is never silent.
import { reportError } from './errors';

const seen = new Set<string>();

export function stub(name: string): void {
  if (seen.has(name)) return;
  seen.add(name);
  reportError(new Error(`not implemented: ${name}`), 'stub');
}

/** Names reported so far (tests, overlay). */
export function stubsSeen(): string[] {
  return [...seen];
}

/** Tests only. */
export function clearStubs(): void {
  seen.clear();
}
