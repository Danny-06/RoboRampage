// The one PixiJS renderer the game draws with. The player sets it at start; BitmapData.draw renders through it.
import type { Renderer } from 'pixi.js';

let current: Renderer | null = null;

export function setRenderer(r: Renderer | null): void {
  current = r;
}

/** The renderer, or an error if none is set yet (BitmapData.draw before the player starts). */
export function renderer(): Renderer {
  if (!current) throw new Error('no renderer: the player has not started');
  return current;
}

export function hasRenderer(): boolean {
  return current !== null;
}
