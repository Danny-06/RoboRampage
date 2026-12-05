// Masks as Flash draws them: by the mask's coverage. PixiJS gives a Container mask a stencil, which keeps every
// pixel under each sprite's rectangle, so a rasterised shape (its quads carry the shape in their alpha) masked
// as its bounding box: the energy bar's morph mask kept the whole bar. A Sprite mask masks by the sprite's alpha,
// so a mask whose view holds one quad masks with that quad. A view of several quads, or with scripted graphics,
// keeps the stencil (rectangles). PixiJS's render-to-texture alpha mask for a Container drew nothing here.
// A morph shape swaps its quad when its ratio changes: it asks its parent to rebuild the mask groups.
import { Sprite, type Container } from 'pixi.js';

/** Masks `target` by `mask`'s view, by alpha where it can, or removes the mask when `mask` is null. @internal */
export function setFlashMask(target: Container, mask: Container | null): void {
  const old = target.mask;
  const next = mask ? maskSource(mask) : null;
  if (old === next) return;
  target.mask = next;
  // A Sprite mask is made unrenderable by PixiJS; give it back when it stops masking.
  if (old instanceof Sprite && old !== next) old.renderable = true;
}

function maskSource(view: Container): Container {
  const kids = view.children;
  return kids.length === 1 && kids[0] instanceof Sprite ? kids[0] : view;
}
