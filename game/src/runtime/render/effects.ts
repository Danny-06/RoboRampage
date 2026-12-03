// Flash's per-object effects on PixiJS: blend modes, colour transforms and the glow filter.
import {
  type BLEND_MODES,
  BlendModeFilter,
  ColorMatrixFilter,
  type Container,
  ExtensionType,
  Filter,
  type FilterSystem,
  GlProgram,
  type RenderSurface,
  Texture,
  TexturePool,
  UniformGroup,
  extensions,
} from 'pixi.js';
import type { ColorTransform } from '../../flash/geom/ColorTransform';

// Blend modes drawn by a filter instead of the GPU's blend unit, with the W3C compositing formulas in
// premultiplied terms. Over a transparent backdrop (a sprite drawn on its own, a render texture, an empty part of
// the stage) Flash keeps the source where there is no backdrop; the GPU's multiply and PixiJS's own overlay do not
// (overlay turns dark, multiply draws nothing). Over an opaque backdrop all three agree.
//   colour = front·(1 − αb) + back·(1 − αf) + αf·αb·B(Cb, Cf),  alpha = αf + αb·(1 − αf)
const UNPREMULTIPLY = `
  vec3 unpremultiply(vec4 c) {
    return c.a > 0.0 ? c.rgb / c.a : vec3(0.0);
  }`;

class OverlayBlend extends BlendModeFilter {
  static extension = { name: 'overlay', type: ExtensionType.BlendMode };
  constructor() {
    super({
      gl: {
        functions: `
          float overlay(float base, float blend) {
            return (base < 0.5) ? (2.0 * base * blend) : (1.0 - 2.0 * (1.0 - base) * (1.0 - blend));
          }
          ${UNPREMULTIPLY}`,
        main: `
          vec3 cb = unpremultiply(back);
          vec3 cf = unpremultiply(front);
          vec3 mixed = vec3(overlay(cb.r, cf.r), overlay(cb.g, cf.g), overlay(cb.b, cf.b));
          vec3 rgb = front.rgb * (1.0 - back.a) + back.rgb * (1.0 - front.a) + front.a * back.a * mixed;
          finalColor = vec4(rgb, blendedAlpha) * uBlend;`,
      },
    });
  }
}

// Registered under its own name: under PixiJS's 'multiply' the object is also drawn with the GPU's multiply into
// the filter's empty buffer, which leaves it black (the parity self-test gave 0 for 48).
class MultiplyBlend extends BlendModeFilter {
  static extension = { name: 'flash-multiply', type: ExtensionType.BlendMode };
  constructor() {
    super({
      gl: {
        functions: '',
        main: `
          vec3 rgb = front.rgb * (1.0 - back.a) + back.rgb * (1.0 - front.a) + front.rgb * back.rgb;
          finalColor = vec4(rgb, blendedAlpha) * uBlend;`,
      },
    });
  }
}

class LightenBlend extends BlendModeFilter {
  static extension = { name: 'lighten', type: ExtensionType.BlendMode };
  constructor() {
    super({
      gl: {
        functions: '',
        main: `
          vec3 rgb = front.rgb * (1.0 - back.a) + back.rgb * (1.0 - front.a) + max(front.rgb * back.a, back.rgb * front.a);
          finalColor = vec4(rgb, blendedAlpha) * uBlend;`,
      },
    });
  }
}

let registered = false;
/** Registers the blend filters. The renderer must be created with `useBackBuffer: true` for them. */
export function registerEffects(): void {
  if (registered) return;
  extensions.add(OverlayBlend, MultiplyBlend, LightenBlend);
  registered = true;
}

/** A PixiJS blend mode name, including the ones registered here. */
export type BlendName = BLEND_MODES;
const FLASH_MULTIPLY = 'flash-multiply' as BLEND_MODES;

/**
 * SWF blend mode numbers (PlaceObject3) to PixiJS names: the ones the game's SWFs use (asset_convert BLEND_OK).
 * Normal is 'inherit', not 'normal': in Flash a clip's blend mode applies to everything inside it, and in PixiJS
 * a child only takes its parent's mode while its own is 'inherit'. An explicit 'normal' on the shape inside a
 * screen-blended clip drew the HUD bars' flames as an opaque block (found by the parity test).
 */
const SWF_BLEND: Record<number, BlendName> = {
  0: 'inherit',
  1: 'inherit',
  2: 'inherit', // layer
  3: FLASH_MULTIPLY,
  4: 'screen',
  5: 'lighten',
  8: 'add',
  13: 'overlay',
};

export function blendNameFromSwf(n: number | undefined): BlendName {
  if (n === undefined) return 'inherit';
  const name = SWF_BLEND[n];
  if (!name) throw new Error(`blend mode ${n} is not supported`);
  return name;
}

/** flash.display.BlendMode strings to PixiJS names. The game's code sets ADD and LIGHTEN (API census). */
const FLASH_BLEND: Record<string, BlendName> = {
  normal: 'inherit',
  layer: 'inherit',
  multiply: FLASH_MULTIPLY,
  screen: 'screen',
  lighten: 'lighten',
  add: 'add',
  overlay: 'overlay',
};

export function blendNameFromFlash(s: string): BlendName {
  const name = FLASH_BLEND[s];
  if (!name) throw new Error(`blend mode '${s}' is not supported`);
  return name;
}

/**
 * Applies a colour transform to a PixiJS object. Flash concatenates colour transforms down the display tree and
 * applies them to each shape; PixiJS's tint and alpha are inherited the same way, so a transform that only
 * multiplies by at most 1 is exact as tint and alpha. Anything else needs a filter, which draws the object as one
 * group. Returns the filter, or null.
 */
export function colorTransformFilter(view: Container, cx: ColorTransform | null): Filter | null {
  view.alpha = 1;
  view.tint = 0xffffff;
  if (!cx) return null;
  const [rm, gm, bm, am, ra, ga, ba, aa] = cx.toArray();
  if (ra === 0 && ga === 0 && ba === 0 && aa === 0 && rm <= 1 && gm <= 1 && bm <= 1 && am <= 1) {
    const c = (v: number) => Math.round(Math.max(0, v) * 255);
    view.tint = (c(rm) << 16) | (c(gm) << 8) | c(bm);
    view.alpha = Math.max(0, am);
    return null;
  }
  const f = new ColorMatrixFilter();
  f.matrix = [rm, 0, 0, 0, ra / 255, 0, gm, 0, 0, ga / 255, 0, 0, bm, 0, ba / 255, 0, 0, 0, am, aa / 255];
  return f;
}

// PixiJS's standard filter vertex shader (its `defaultFilterVert`, which the bundled types do not declare).
const FILTER_VERT = `
in vec2 aPosition;
out vec2 vTextureCoord;
uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;
vec4 filterVertexPosition(void) {
  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  return vec4(position, 0.0, 1.0);
}
vec2 filterTextureCoord(void) {
  return aPosition * (uOutputFrame.zw * uInputSize.zw);
}
void main(void) {
  gl_Position = filterVertexPosition();
  vTextureCoord = filterTextureCoord();
}`;

// Box blur of the alpha channel along one axis. Flash blurs with a box `size` pixels wide; a fractional size
// weights the two outermost taps by the fraction.
const BOX_FRAG = `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uInputClamp;
uniform vec2 uDir;
uniform float uSize;
void main(void) {
  float half_ = (uSize - 1.0) * 0.5;
  float whole = floor(half_);
  float frac_ = half_ - whole;
  float reach = whole + (frac_ > 0.0 ? 1.0 : 0.0);
  float sum = 0.0;
  for (float i = -128.0; i <= 128.0; i += 1.0) {
    if (abs(i) > reach) continue;
    float w = abs(i) > whole ? frac_ : 1.0;
    vec2 uv = clamp(vTextureCoord + uDir * i * uInputSize.zw, uInputClamp.xy, uInputClamp.zw);
    sum += texture(uTexture, uv).a * w;
  }
  float a = sum / max(uSize, 1.0);
  finalColor = vec4(a, a, a, a);
}`;

const GLOW_FRAG = `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform sampler2D uBlurTexture;
uniform vec4 uColor;
uniform float uStrength;
uniform float uInner;
uniform float uKnockout;
void main(void) {
  vec4 src = texture(uTexture, vTextureCoord);
  float b = texture(uBlurTexture, vTextureCoord).a;
  if (uInner > 0.5) b = 1.0 - b;
  float a = clamp(b * uStrength, 0.0, 1.0) * uColor.a;
  vec4 glow = vec4(uColor.rgb * a, a);
  if (uInner > 0.5) {
    glow *= src.a;
    finalColor = uKnockout > 0.5 ? glow : glow + src * (1.0 - glow.a);
  } else {
    finalColor = uKnockout > 0.5 ? glow * (1.0 - src.a) : src + glow * (1.0 - src.a);
  }
}`;

class BoxPass extends Filter {
  constructor() {
    super({
      glProgram: GlProgram.from({ vertex: FILTER_VERT, fragment: BOX_FRAG, name: 'flash-box-blur' }),
      resources: {
        box: new UniformGroup({
          uDir: { value: new Float32Array([1, 0]), type: 'vec2<f32>' },
          uSize: { value: 1, type: 'f32' },
        }),
      },
    });
  }
  set(dirX: number, dirY: number, size: number): void {
    const u = (this.resources.box as UniformGroup).uniforms as { uDir: Float32Array; uSize: number };
    u.uDir[0] = dirX;
    u.uDir[1] = dirY;
    u.uSize = size;
  }
}

/** A glow as the timeline format stores it (`format.ts` Glow) and GlowFilter hands it over. */
export interface GlowParams {
  type: 'glow';
  color: [number, number, number, number];
  blurX: number;
  blurY: number;
  strength: number;
  passes: number;
  inner: boolean;
  knockout: boolean;
}

/**
 * Flash's GlowFilter: the source's alpha box-blurred `passes` times (blurX by blurY), times strength, in the glow
 * colour, under the source (outer), inside it (inner), or alone (knockout).
 */
export class FlashGlowFilter extends Filter {
  private readonly box = new BoxPass();
  private readonly glow: GlowParams;

  constructor(glow: GlowParams) {
    const c = glow.color;
    super({
      glProgram: GlProgram.from({ vertex: FILTER_VERT, fragment: GLOW_FRAG, name: 'flash-glow' }),
      resources: {
        glowUniforms: new UniformGroup({
          uColor: {
            value: new Float32Array([c[0] / 255, c[1] / 255, c[2] / 255, c[3] / 255]),
            type: 'vec4<f32>',
          },
          uStrength: { value: glow.strength, type: 'f32' },
          uInner: { value: glow.inner ? 1 : 0, type: 'f32' },
          uKnockout: { value: glow.knockout ? 1 : 0, type: 'f32' },
        }),
        uBlurTexture: Texture.WHITE.source, // replaced by the blurred alpha in apply()
      },
      padding: glow.inner
        ? 0
        : Math.ceil((Math.max(glow.blurX, glow.blurY) * Math.max(glow.passes, 1)) / 2) + 2,
    });
    this.glow = glow;
  }

  override apply(
    filterManager: FilterSystem,
    input: Texture,
    output: RenderSurface,
    clearMode: boolean,
  ): void {
    const passes = Math.max(this.glow.passes, 1);
    let src = input;
    const temps: Texture[] = [];
    for (let p = 0; p < passes; p++) {
      for (const [dx, dy, size] of [
        [1, 0, this.glow.blurX],
        [0, 1, this.glow.blurY],
      ] as const) {
        const dst = TexturePool.getSameSizeTexture(input);
        temps.push(dst);
        this.box.set(dx, dy, Math.max(size, 1));
        this.box.apply(filterManager, src, dst, true);
        src = dst;
      }
    }
    this.resources.uBlurTexture = src.source;
    filterManager.applyFilter(this, input, output, clearMode);
    for (const t of temps) TexturePool.returnTexture(t);
  }
}
