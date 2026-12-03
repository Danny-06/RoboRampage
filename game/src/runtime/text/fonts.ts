// Fonts: the SWFs' embedded fonts (the pipeline's TTFs) and the device fonts the game names.
//
// Each embedded font becomes its own browser font family, `swf-<swf>-<id>`, so a text field shows only the glyphs
// its SWF embedded, as in Flash. Fonts are also registered under their SWF name (`f0`, `Impact`, ...) for code
// that sets TextFormat.font; for a name embedded several times the last one loaded wins.
const byName = new Map<string, string>();
const loading: Promise<void>[] = [];

export function embeddedFamily(swf: string, charId: number): string {
  return `swf-${swf.replace(/[^A-Za-z0-9_-]/g, '_')}-${charId}`;
}

/** Loads a TTF as a browser font family. Resolves when the font can be drawn. */
export function loadEmbeddedFont(
  family: string,
  name: string,
  url: string,
  bold: boolean,
  italic: boolean,
): Promise<void> {
  const face = new FontFace(family, `url(${JSON.stringify(url)})`, {
    weight: bold ? 'bold' : 'normal',
    style: italic ? 'italic' : 'normal',
  });
  const p = face.load().then((f) => {
    document.fonts.add(f);
    if (name) byName.set(name, family);
  });
  loading.push(p);
  return p;
}

/** Waits for every font load started so far. */
export async function fontsReady(): Promise<void> {
  await Promise.all(loading);
}

/** The family for an embedded font name, or null if no SWF embeds it. */
export function embeddedFamilyByName(name: string): string | null {
  return byName.get(name) ?? null;
}

/** CSS font-family for a device font name (Flash's `_sans`, `_serif`, `_typewriter`, or a system font). */
export function deviceFamily(name: string): string {
  switch (name) {
    case '_sans':
      return 'sans-serif';
    case '_serif':
      return 'serif';
    case '_typewriter':
      return 'monospace';
    default:
      return `${JSON.stringify(name)}, sans-serif`;
  }
}

/** All embedded font names registered (Font.enumerateFonts, tests). */
export function embeddedNames(): string[] {
  return [...byName.keys()];
}
