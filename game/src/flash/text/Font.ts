// flash.text.Font. Embedded fonts are registered when their SWF's library loads (runtime/text/fonts.ts), so
// registerFont only checks that the font is there.
import { embeddedFamilyByName, embeddedNames } from '../../runtime/text/fonts';
import { reportError } from '../../runtime/errors';

export class Font {
  readonly fontName: string;
  readonly fontStyle = 'regular';
  readonly fontType = 'embedded';
  constructor(fontName = '') {
    this.fontName = fontName;
  }
  /** `cls` is a font class (an asset class whose instances have a fontName). */
  static registerFont(cls: new () => Font): void {
    const name = new cls().fontName;
    if (!embeddedFamilyByName(name))
      reportError(new Error(`embedded font '${name}' is not loaded`), 'Font.registerFont');
  }
  static enumerateFonts(_enumerateDeviceFonts = false): Font[] {
    return embeddedNames().map((n) => new Font(n));
  }
}
