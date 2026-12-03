// Work that must be done before anything is drawn: graphics turned into PixiJS geometry, text fields laid out.
// Modules register their step when they load; the player runs them before each render and BitmapData.draw before
// it draws. This keeps the drawing modules from importing each other.
const steps: (() => void)[] = [];

export function onPrepare(step: () => void): void {
  steps.push(step);
}

export function prepareForRender(): void {
  for (const s of steps) s();
}
