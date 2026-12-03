// Phase 2 spike: a SWF timeline player on PixiJS 8. Throwaway code; it answers whether PixiJS can play the
// game's timelines faithfully enough. Uses the global PIXI from pixi.js (IIFE build) and advanced-blend-modes.
//
// Model (Flash's display list):
//   - A Clip owns a map depth -> instance. Each frame's tags place, move, replace or remove instances.
//   - A placed sprite is a new Clip that plays its own timeline from frame 0, one frame per tick (lockstep).
//   - clipDepth: the object at depth d masks depths d+1 .. clipDepth.
//   - Going backwards rebuilds from frame 0, as Flash does.
/* global PIXI */
'use strict';

const BLEND = { 3: 'multiply', 4: 'screen', 5: 'lighten', 6: 'darken', 7: 'difference', 8: 'add', 9: 'subtract',
  13: 'overlay', 14: 'hard-light', 12: 'erase' };

// Flash GlowFilter: box blur of the source alpha (blurX x blurY, 1 pass), times strength, in the glow colour,
// under the source (or alone outside the source with knockout). One pass, 2D loop: slow, fine for a spike.
const GLOW_FRAG = `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uInputClamp;
uniform vec4 uColor;
uniform vec2 uBlur;
uniform float uStrength;
uniform float uKnockout;
uniform float uInner;
void main(void) {
  vec4 src = texture(uTexture, vTextureCoord);
  float sum = 0.0; float n = 0.0;
  vec2 r = floor(uBlur * 0.5);
  for (float y = -20.0; y <= 20.0; y += 1.0) {
    if (abs(y) > r.y) continue;
    for (float x = -20.0; x <= 20.0; x += 1.0) {
      if (abs(x) > r.x) continue;
      vec2 uv = clamp(vTextureCoord + vec2(x, y) * uInputSize.zw, uInputClamp.xy, uInputClamp.zw);
      sum += texture(uTexture, uv).a; n += 1.0;
    }
  }
  float a = sum / max(n, 1.0);
  if (uInner > 0.5) a = 1.0 - a;
  a = clamp(a * uStrength, 0.0, 1.0) * uColor.a;
  vec4 glow = vec4(uColor.rgb * a, a);
  if (uInner > 0.5) {
    glow *= src.a;
    finalColor = uKnockout > 0.5 ? glow : glow + src * (1.0 - glow.a);
  } else {
    finalColor = uKnockout > 0.5 ? glow * (1.0 - src.a) : src + glow * (1.0 - src.a);
  }
}`;

function glowFilter(f) {
  const c = f.color || [0, 0, 0, 255];
  const blurX = Math.min(f.blurX ?? 4, 40), blurY = Math.min(f.blurY ?? 4, 40);
  const filter = new PIXI.Filter({
    glProgram: PIXI.GlProgram.from({ vertex: PIXI.defaultFilterVert, fragment: GLOW_FRAG, name: 'flash-glow' }),
    resources: {
      glow: {
        uColor: { value: new Float32Array([c[0] / 255, c[1] / 255, c[2] / 255, c[3] / 255]), type: 'vec4<f32>' },
        uBlur: { value: new Float32Array([blurX, blurY]), type: 'vec2<f32>' },
        uStrength: { value: f.strength ?? 1, type: 'f32' },
        uKnockout: { value: f.knockout ? 1 : 0, type: 'f32' },
        uInner: { value: f.innerGlow ? 1 : 0, type: 'f32' },
      },
    },
    padding: Math.ceil(Math.max(blurX, blurY) / 2) + 2,
  });
  return filter;
}

function cxFilter(cx) {
  const [rm, gm, bm, am, ra, ga, ba, aa] = cx;
  const f = new PIXI.ColorMatrixFilter();
  f.matrix = [rm, 0, 0, 0, ra / 255, 0, gm, 0, 0, ga / 255, 0, 0, bm, 0, ba / 255, 0, 0, 0, am, aa / 255];
  return f;
}

class Library {
  constructor(doc, base) {
    this.doc = doc;
    this.base = base; // URL of the extracted SWF folder, ending in '/'
    this.textures = new Map();
    this.stats = { unknownChar: 0, filters: 0, glow: 0, otherFilters: 0, blends: {}, masks: 0, cx: 0 };
  }

  async preload(resolution = 1, scaleMode = 'linear') {
    const ids = Object.keys(this.doc.shapes);
    await Promise.all(ids.map(async (id) => {
      const s = this.doc.shapes[id];
      const tex = await PIXI.Assets.load({ src: this.base + s.svg, data: { resolution } });
      tex.source.scaleMode = scaleMode;
      this.textures.set(Number(id), tex);
    }));
  }

  create(charId) {
    const shape = this.doc.shapes[charId];
    if (shape) {
      const sp = new PIXI.Sprite(this.textures.get(charId));
      sp.position.set(shape.x, shape.y);
      const wrap = new PIXI.Container();
      wrap.addChild(sp);
      wrap.charId = charId;
      return wrap;
    }
    const def = this.doc.sprites[charId];
    if (def) return new Clip(this, def, charId);
    this.stats.unknownChar++;
    const empty = new PIXI.Container();
    empty.charId = charId;
    return empty;
  }
}

class Clip extends PIXI.Container {
  constructor(lib, def, charId) {
    super();
    this.lib = lib;
    this.def = def;
    this.charId = charId;
    this.frame = -1;
    this.playing = true;
    this.layers = new Map(); // depth -> {obj, clip?, m?, cx?, blend?, filters?, name?}
    this.gotoFrame(0);
  }

  get totalFrames() { return this.def.frames.length; }

  // Flash order per tick: existing child clips advance, then this timeline moves to its next frame
  // (children placed by that frame start at their frame 0).
  tick() {
    for (const l of this.layers.values()) if (l.obj instanceof Clip) l.obj.tick();
    if (this.playing && this.totalFrames > 1) {
      const next = this.frame + 1 >= this.totalFrames ? 0 : this.frame + 1;
      this.gotoFrame(next);
    }
  }

  gotoFrame(n) {
    if (n === this.frame) return;
    if (n < this.frame) {
      for (const l of this.layers.values()) l.obj.destroy({ children: true });
      this.layers.clear();
      this.frame = -1;
    }
    for (let f = this.frame + 1; f <= n; f++) this.applyFrame(f);
    this.frame = n;
    this.rebuild();
  }

  applyFrame(f) {
    for (const op of this.def.frames[f] || []) {
      if ('remove' in op) {
        const l = this.layers.get(op.remove);
        if (l) { l.obj.destroy({ children: true }); this.layers.delete(op.remove); }
        continue;
      }
      const depth = op.place;
      let l = this.layers.get(depth);
      if (!op.move || !l) {
        if (l) l.obj.destroy({ children: true });
        l = { obj: this.lib.create(op.char) };
        this.layers.set(depth, l);
      } else if (op.char !== undefined && op.char !== l.obj.charId) {
        l.obj.destroy({ children: true });
        l.obj = this.lib.create(op.char); // replaced character keeps matrix, colour etc. of the layer
      }
      for (const k of ['m', 'cx', 'clip', 'blend', 'filters', 'name']) if (op[k] !== undefined) l[k] = op[k];
      this.style(l);
    }
  }

  style(l) {
    const o = l.obj;
    const m = l.m || [1, 0, 0, 1, 0, 0];
    o.setFromMatrix(new PIXI.Matrix(m[0], m[1], m[2], m[3], m[4], m[5]));
    const filters = [];
    const dbg = window.SPIKE_DEBUG || {};
    o.alpha = 1;
    if (l.cx && !dbg.noCx) {
      const [rm, gm, bm, am, ra, ga, ba, aa] = l.cx;
      if (rm === 1 && gm === 1 && bm === 1 && ra === 0 && ga === 0 && ba === 0 && aa === 0) o.alpha = am;
      else { filters.push(cxFilter(l.cx)); this.lib.stats.cx++; }
    }
    if (l.filters && !dbg.noFilters) {
      for (const f of l.filters) {
        this.lib.stats.filters++;
        if (f.type === 'GLOWFILTER') { filters.push(glowFilter(f)); this.lib.stats.glow++; }
        else this.lib.stats.otherFilters++;
      }
    }
    o.filters = filters.length ? filters : null;
    if (l.blend && BLEND[l.blend] && !dbg.noBlend) {
      o.blendMode = BLEND[l.blend];
      this.lib.stats.blends[BLEND[l.blend]] = (this.lib.stats.blends[BLEND[l.blend]] || 0) + 1;
    } else o.blendMode = 'normal';
    if (l.name) o.label = l.name;
  }

  // Lay the layers out in depth order; a clipping layer becomes the mask of a group holding the layers it clips.
  rebuild() {
    for (const c of this.children.slice()) {
      if (c.isMaskGroup) { c.removeChildren(); c.mask = null; c.destroy(); } else this.removeChild(c);
    }
    const depths = [...this.layers.keys()].sort((a, b) => a - b);
    for (let i = 0; i < depths.length; i++) {
      const l = this.layers.get(depths[i]);
      if (l.clip && (window.SPIKE_DEBUG || {}).noMask) { this.addChild(l.obj); l.obj.visible = false; continue; }
      if (l.clip) {
        const group = new PIXI.Container();
        group.isMaskGroup = true;
        this.addChild(l.obj);
        while (i + 1 < depths.length && depths[i + 1] <= l.clip) group.addChild(this.layers.get(depths[++i]).obj);
        group.mask = l.obj;
        this.addChild(group);
        this.lib.stats.masks++;
      } else this.addChild(l.obj);
    }
  }
}

window.Spike = { Library, Clip, BLEND };
