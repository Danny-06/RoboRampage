// The asset registry: the classes of a loaded SWF's symbols under their ActionScript names ("assets.MainHud",
// "assets.audio.BazookaPreparing"), for getDefinitionByName and ApplicationDomain.getDefinition.
//
// A game class already registered under a symbol's name is linked to the symbol: its instances get the symbol's
// timeline (MovieClip, Sprite), pixels (BitmapData) or samples (Sound). Every other symbol gets a generic class
// of its kind, as the Flash compiler would make for a symbol without a class file:
//   sprite -> MovieClip subclass   button -> SimpleButton subclass   bitmap -> BitmapData subclass (w, h)
//   sound  -> Sound subclass       font   -> Font subclass with the font's name
// A timeline that places a symbol with a class makes an instance of that class (SwfLibrary.create).
import { BitmapData } from '../flash/display/BitmapData';
import type { DisplayObject } from '../flash/display/DisplayObject';
import { MovieClip } from '../flash/display/MovieClip';
import { SimpleButton } from '../flash/display/SimpleButton';
import { Sprite } from '../flash/display/Sprite';
import { linkTimeline } from '../flash/display/timelineLinks';
import { Sound } from '../flash/media/Sound';
import { Font } from '../flash/text/Font';
import { decodeFlashSound } from './audio/audio';
import { reportError } from './errors';
import { findClass, linkAsset, linkAssetSize, registerClass } from './registry';
import { SwfLibrary } from './timeline/library';

type AnyClass = abstract new (...args: never[]) => unknown;

function extendsClass(cls: AnyClass, base: AnyClass): boolean {
  return cls === base || cls.prototype instanceof base;
}

/** Gives a generic class its symbol's short name, for error messages and the development tools. */
function named<T extends AnyClass>(cls: T, symbol: string): T {
  Object.defineProperty(cls, 'name', { value: symbol.slice(symbol.lastIndexOf('.') + 1) });
  return cls;
}

/** Decodes every sound that has a class. Without Web Audio (unit tests) the sounds stay silent. */
async function decodeSounds(lib: SwfLibrary): Promise<Map<number, AudioBuffer>> {
  const out = new Map<number, AudioBuffer>();
  if (typeof OfflineAudioContext === 'undefined') return out;
  await Promise.all(
    Object.entries(lib.doc.symbols).map(async ([name, id]) => {
      const ch = lib.char(id);
      if (ch.t !== 'sound') return;
      try {
        const res = await fetch(lib.base + ch.file);
        if (!res.ok) throw new Error(`${ch.file}: HTTP ${res.status}`);
        out.set(id, await decodeFlashSound(await res.arrayBuffer(), ch, name));
      } catch (e) {
        reportError(e, `sound ${name}`);
      }
    }),
  );
  return out;
}

/** Registers (or links) the classes of every symbol of a loaded SWF. Returns the names registered. */
export async function registerLibrarySymbols(lib: SwfLibrary): Promise<string[]> {
  const sounds = await decodeSounds(lib);
  const names: string[] = [];
  for (const [name, id] of Object.entries(lib.doc.symbols)) {
    const ch = lib.char(id);
    const had = findClass(name);
    const wrong = (kind: string) =>
      reportError(new Error(`class ${name} is not a ${kind}, but its symbol is one`), 'assets');
    switch (ch.t) {
      case 'sprite': {
        if (had && !extendsClass(had, Sprite)) {
          wrong('Sprite');
          continue;
        }
        const cls = (had ?? named(class extends MovieClip {}, name)) as new () => DisplayObject;
        linkTimeline(cls, lib, ch);
        lib.classes.set(id, cls);
        if (!had) registerClass(name, cls);
        break;
      }
      case 'button': {
        if (had) {
          wrong('generic button (a game class for a button symbol is not supported)');
          continue;
        }
        const cls = named(
          class extends SimpleButton {
            constructor() {
              const s = lib.buttonStates(id);
              super(s.up, s.over, s.down, s.hit);
              this.trackAsMenu = s.trackAsMenu;
            }
          },
          name,
        );
        lib.classes.set(id, cls);
        registerClass(name, cls);
        break;
      }
      case 'bitmap': {
        if (had && !extendsClass(had, BitmapData)) {
          wrong('BitmapData');
          continue;
        }
        const { tex, w, h } = ch;
        const cls =
          had ??
          named(
            class extends BitmapData {
              constructor(width = w, height = h) {
                super(width, height);
              }
            },
            name,
          );
        linkAssetSize(cls, w, h);
        linkAsset(cls as abstract new () => BitmapData, (bd) => {
          if (tex) {
            const p = lib.texturePixels(tex);
            bd._setImage(p.bitmap, p.x, p.y, p.w, p.h);
          } else bd.fillRect(bd.rect, 0); // a bitmap with no pixels: transparent
        });
        if (!had) registerClass(name, cls);
        break;
      }
      case 'sound': {
        if (had && !extendsClass(had, Sound)) {
          wrong('Sound');
          continue;
        }
        const cls = had ?? named(class extends Sound {}, name);
        const buffer = sounds.get(id) ?? null;
        linkAsset(cls as abstract new () => Sound, (s) => {
          s._buffer = buffer;
        });
        if (!had) registerClass(name, cls);
        break;
      }
      case 'font': {
        if (had) {
          wrong('generic font');
          continue;
        }
        const fontName = ch.name;
        registerClass(
          name,
          named(
            class extends Font {
              constructor() {
                super(fontName);
              }
            },
            name,
          ),
        );
        break;
      }
      default:
        reportError(new Error(`symbol ${name}: a ${ch.t} cannot have a class`), 'assets');
        continue;
    }
    names.push(name);
  }
  return names;
}

/** The root timeline of a SWF (character 0, or the sprite marked as root). */
export function rootSprite(lib: SwfLibrary): number | null {
  for (const [id, ch] of Object.entries(lib.doc.chars)) if (ch.t === 'sprite' && ch.root) return Number(id);
  return null;
}

/**
 * Where the pipeline put a SWF's assets: "assets/weapons/bazooka.swf" -> base "assets/weapons/bazooka/", name
 * "bazooka" (public/assets-manifest.json). Query strings are dropped.
 */
export function assetLocation(url: string): { base: string; name: string } {
  const path = url.split(/[?#]/)[0].replace(/\\/g, '/');
  const m = /^(.*?)([^/]+)\.swf$/i.exec(path);
  if (!m) throw new Error(`not a SWF: ${url}`);
  return { base: `${m[1]}${m[2]}/`, name: m[2] };
}

const loaded = new Map<string, Promise<SwfLibrary>>();

/** Loads a SWF's assets and registers its symbols, once per SWF. `root` is prefixed to the asset path. */
export function loadSwf(url: string, root = import.meta.env.BASE_URL): Promise<SwfLibrary> {
  // An absolute URL (the game's absoluteURI makes them) is taken from its path on this site.
  const absolute = /^[a-z][a-z0-9+.-]*:/i.test(url);
  const { base, name } = assetLocation(absolute ? new URL(url).pathname : url);
  const key = absolute ? base : root + base;
  let p = loaded.get(key);
  if (!p) {
    p = SwfLibrary.load(key, name).then(async (lib) => {
      await registerLibrarySymbols(lib);
      return lib;
    });
    p.catch(() => loaded.delete(key)); // a failed load can be tried again
    loaded.set(key, p);
  }
  return p;
}
