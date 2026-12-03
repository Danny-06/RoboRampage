/** Size of the original Flash stage in pixels. Every coordinate in the game is in this space. */
export const STAGE_WIDTH = 600;
export const STAGE_HEIGHT = 600;

/** Where and how large the stage is shown inside a window. All values are CSS pixels. */
export interface StageFit {
  /** CSS pixels per stage pixel. */
  scale: number;
  width: number;
  height: number;
  left: number;
  top: number;
}

/**
 * The largest size at which the whole stage fits in a window while keeping its shape, centred.
 * This is what Flash calls the "showAll" scale mode.
 */
export function fitStage(windowWidth: number, windowHeight: number): StageFit {
  const scale = Math.max(0, Math.min(windowWidth / STAGE_WIDTH, windowHeight / STAGE_HEIGHT));
  const width = STAGE_WIDTH * scale;
  const height = STAGE_HEIGHT * scale;
  return { scale, width, height, left: (windowWidth - width) / 2, top: (windowHeight - height) / 2 };
}
