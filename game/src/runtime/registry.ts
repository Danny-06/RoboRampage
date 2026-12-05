// Classes by their ActionScript name ("assets.BgSlice01", "com.miniclip.scrapattack.actors.junk.JunkRobot"):
// what getDefinitionByName and ApplicationDomain.getDefinition find. Asset symbols are registered when their
// SWF's library loads; game classes register themselves (docs/port-conventions.md, "Statics and imports").
// Names are written out, never taken from constructor.name, which a minifier changes.
type AnyClass = abstract new (...args: never[]) => unknown;

const classes = new Map<string, AnyClass>();

export function registerClass(name: string, cls: AnyClass): void {
  const had = classes.get(name);
  if (had && had !== cls) throw new Error(`class ${name} registered twice`);
  classes.set(name, cls);
}

export function findClass(name: string): AnyClass | null {
  return classes.get(name) ?? null;
}

/** All registered names (tests, the asset test page). */
export function registeredNames(): string[] {
  return [...classes.keys()];
}

// Embedded bitmaps and sounds: a class linked to one gets its pixels or samples when constructed, at the end of
// BitmapData's or Sound's constructor (runtime/assets.ts links them). A subclass of a linked class gets them too.
const assetInits = new Map<AnyClass, (o: never) => void>();

export function linkAsset<T>(cls: abstract new (...args: never[]) => T, init: (o: T) => void): void {
  assetInits.set(cls, init);
}

// The size of a linked bitmap. Flash makes an instance of an embedded bitmap's class at the library image's size
// whatever width and height its constructor passes on (the usual `new LibraryBitmap(0, 0)`; TerrainSpriteCtrl).
const assetSizes = new Map<AnyClass, { w: number; h: number }>();

export function linkAssetSize(cls: AnyClass, w: number, h: number): void {
  assetSizes.set(cls, { w, h });
}

/** The size of the nearest linked class from `cls` up to (not including) `stopAt`, or null. */
export function linkedAssetSize(cls: AnyClass, stopAt: AnyClass): { w: number; h: number } | null {
  for (let c: AnyClass | null = cls; c && c !== stopAt; c = Object.getPrototypeOf(c) as AnyClass | null) {
    const size = assetSizes.get(c);
    if (size) return size;
  }
  return null;
}

/** Runs the init of the nearest linked class from `cls` up to (not including) `stopAt`. */
export function initLinkedAsset(o: object, cls: AnyClass, stopAt: AnyClass): void {
  for (let c: AnyClass | null = cls; c && c !== stopAt; c = Object.getPrototypeOf(c) as AnyClass | null) {
    const init = assetInits.get(c);
    if (init) {
      (init as (o: object) => void)(o);
      return;
    }
  }
}
