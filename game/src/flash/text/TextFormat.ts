// flash.text.TextFormat: every property null means "not set" (a format applied with setTextFormat only changes the
// properties it sets).
export class TextFormat {
  font: string | null;
  size: number | null;
  color: number | null;
  bold: boolean | null;
  italic: boolean | null;
  underline: boolean | null;
  url: string | null;
  target: string | null;
  align: string | null;
  leftMargin: number | null;
  rightMargin: number | null;
  indent: number | null;
  leading: number | null;
  letterSpacing: number | null = null;
  kerning: boolean | null = null;
  blockIndent: number | null = null;

  constructor(
    font: string | null = null,
    size: number | null = null,
    color: number | null = null,
    bold: boolean | null = null,
    italic: boolean | null = null,
    underline: boolean | null = null,
    url: string | null = null,
    target: string | null = null,
    align: string | null = null,
    leftMargin: number | null = null,
    rightMargin: number | null = null,
    indent: number | null = null,
    leading: number | null = null,
  ) {
    this.font = font;
    this.size = size;
    this.color = color;
    this.bold = bold;
    this.italic = italic;
    this.underline = underline;
    this.url = url;
    this.target = target;
    this.align = align;
    this.leftMargin = leftMargin;
    this.rightMargin = rightMargin;
    this.indent = indent;
    this.leading = leading;
  }

  clone(): TextFormat {
    const f = new TextFormat();
    f.mergeFrom(this);
    return f;
  }

  /** Copies the properties that are set in `o`. @internal */
  mergeFrom(o: TextFormat): void {
    for (const k of KEYS) {
      const v = o[k];
      if (v !== null) (this as unknown as Record<string, unknown>)[k] = v;
    }
  }

  /** True when every property equals `o`'s. @internal */
  sameAs(o: TextFormat): boolean {
    return KEYS.every((k) => this[k] === o[k]);
  }
}

export const KEYS = [
  'font',
  'size',
  'color',
  'bold',
  'italic',
  'underline',
  'url',
  'target',
  'align',
  'leftMargin',
  'rightMargin',
  'indent',
  'leading',
  'letterSpacing',
  'kerning',
  'blockIndent',
] as const;

/** A new TextField's format in Flash. */
export function defaultFieldFormat(): TextFormat {
  const f = new TextFormat('Times New Roman', 12, 0, false, false, false, '', '', 'left', 0, 0, 0, 0);
  f.letterSpacing = 0;
  f.kerning = false;
  f.blockIndent = 0;
  return f;
}
