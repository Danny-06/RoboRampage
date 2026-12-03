// A timeline's dynamic text field (DefineEditText) as a flash.text.TextField.
import { TextField } from '../../flash/text/TextField';
import { TextFormat } from '../../flash/text/TextFormat';
import { embeddedFamily } from '../text/fonts';
import type { EditTextChar, FontChar } from './format';

interface LibraryLike {
  readonly doc: { swf: string };
  char(id: number): unknown;
}

const ALIGN = ['left', 'right', 'center', 'justify'];

export function createTextField(lib: LibraryLike, ch: EditTextChar): TextField {
  const t = new TextField();
  const [x0, y0, x1, y1] = ch.bounds;
  t._setBox(x0, y0, x1 - x0, y1 - y0);
  const fmt = new TextFormat();
  if (ch.font !== undefined) {
    const font = lib.char(ch.font) as FontChar;
    fmt.font = font.name || `font${ch.font}`;
    if (font.file) t._ownFonts.set(fmt.font, embeddedFamily(lib.doc.swf, ch.font));
  }
  if (ch.size !== undefined) fmt.size = ch.size;
  if (ch.color) fmt.color = (ch.color[0] << 16) | (ch.color[1] << 8) | ch.color[2];
  if (ch.align !== undefined) fmt.align = ALIGN[ch.align] ?? 'left';
  for (const k of ['leftMargin', 'rightMargin', 'indent', 'leading'] as const) {
    const v = ch[k];
    if (typeof v === 'number') fmt[k] = v;
  }
  t.defaultTextFormat = fmt;
  t.embedFonts = ch.useOutlines === true;
  t.multiline = ch.multiline === true;
  t.wordWrap = ch.wordWrap === true;
  t.selectable = ch.noSelect !== true;
  t.border = ch.border === true;
  if (ch.autoSize === true) t.autoSize = 'left';
  const text = ch.text ?? '';
  if (ch.html) {
    // The initial text's face names a font; an empty face means the field's own font.
    t.htmlText = text.replace(/face=""/g, `face="${fmt.font ?? ''}"`);
    // A field keeps the format of its first character for text set later (Flash's behaviour for authored fields).
    if (t.length > 0) t.defaultTextFormat = t.getTextFormat(0, 1);
  } else t.text = text;
  return t;
}
