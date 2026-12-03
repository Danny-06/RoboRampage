// The asset format the pipeline writes (docs/asset-pipeline.md, "<swf>.json, format 1").
// Kept in step with tools/asset_build.py: FORMAT there and here must be equal.

export const FORMAT = 1;

/** [a, b, c, d, tx, ty]: x' = a·x + c·y + tx, y' = b·x + d·y + ty, in pixels. */
export type Matrix6 = [number, number, number, number, number, number];
/** [rMult, gMult, bMult, aMult, rAdd, gAdd, bAdd, aAdd]: multipliers 1.0 = 256/256, adds −255…255. */
export type ColorTransform8 = [number, number, number, number, number, number, number, number];

export interface Quad {
  tex: string;
  m: Matrix6;
  smooth: boolean;
  /** Part of the texture, in texture pixels: [x, y, w, h]. */
  crop?: [number, number, number, number];
}

export interface Glow {
  type: 'glow';
  color: [number, number, number, number];
  blurX: number;
  blurY: number;
  strength: number;
  passes: number;
  inner: boolean;
  knockout: boolean;
}

export interface PlaceOp {
  place: number;
  char?: number;
  move?: true;
  m?: Matrix6;
  cx?: ColorTransform8;
  name?: string;
  clip?: number;
  ratio?: number;
  blend?: number;
  filters?: Glow[];
}

export interface RemoveOp {
  remove: number;
}

export type FrameOp = PlaceOp | RemoveOp;

export interface ShapeChar {
  t: 'shape';
  bounds: [number, number, number, number];
  q: Quad[];
}

export interface BitmapChar {
  t: 'bitmap';
  tex: string | null;
  w: number;
  h: number;
}

export interface SpriteChar {
  t: 'sprite';
  frames: FrameOp[][];
  labels: Record<string, number>;
  /** Frames (from 0) whose frame script calls stop(). */
  stop?: number[];
  root?: boolean;
}

export interface MorphChar {
  t: 'morph';
  startBounds: [number, number, number, number];
  endBounds: [number, number, number, number];
  ratios: Record<string, Quad[]>;
}

export interface ButtonRecord {
  states: ('up' | 'over' | 'down' | 'hit')[];
  depth: number;
  char: number;
  m: Matrix6;
  cx?: ColorTransform8;
  blend?: number;
  filters?: Glow[];
}

export interface ButtonChar {
  t: 'button';
  trackAsMenu: boolean;
  records: ButtonRecord[];
}

export interface EditTextChar {
  t: 'edittext';
  bounds: [number, number, number, number];
  font?: number;
  size?: number;
  color?: [number, number, number, number];
  align?: number;
  text?: string;
  html: boolean;
  [flag: string]: unknown;
}

export interface FontChar {
  t: 'font';
  name: string;
  chars?: string;
  file?: string;
  [key: string]: unknown;
}

export interface SoundChar {
  t: 'sound';
  file: string;
  rate: number;
  channels: number;
  seek: number;
  samples: number;
  total: number;
  gapless?: [number, number];
}

export type Char =
  ShapeChar | BitmapChar | SpriteChar | MorphChar | ButtonChar | EditTextChar | FontChar | SoundChar;

export interface SwfDoc {
  format: number;
  swf: string;
  url: string;
  frameRate: number;
  pages: string[];
  /** key -> [page, x, y, w, h]: a frame inside a page, without its padding. */
  textures: Record<string, [number, number, number, number, number]>;
  /** key -> file name: textures that are separate image files. */
  images: Record<string, string>;
  chars: Record<string, Char>;
  symbols: Record<string, number>;
  exports: Record<string, number>;
}
