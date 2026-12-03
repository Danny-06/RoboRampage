// flash.display constants the game uses (API census), with Flash's string values.
export const BlendMode = {
  ADD: 'add',
  LAYER: 'layer',
  LIGHTEN: 'lighten',
  MULTIPLY: 'multiply',
  NORMAL: 'normal',
  OVERLAY: 'overlay',
  SCREEN: 'screen',
} as const;
export const CapsStyle = { NONE: 'none', ROUND: 'round', SQUARE: 'square' } as const;
export const JointStyle = { BEVEL: 'bevel', MITER: 'miter', ROUND: 'round' } as const;
export const LineScaleMode = {
  HORIZONTAL: 'horizontal',
  NONE: 'none',
  NORMAL: 'normal',
  VERTICAL: 'vertical',
} as const;
export const PixelSnapping = { ALWAYS: 'always', AUTO: 'auto', NEVER: 'never' } as const;
export const StageAlign = { TOP_LEFT: 'TL' } as const;
export const StageQuality = { BEST: 'best', HIGH: 'high', LOW: 'low', MEDIUM: 'medium' } as const;
export const StageScaleMode = { NO_SCALE: 'noScale', SHOW_ALL: 'showAll' } as const;
