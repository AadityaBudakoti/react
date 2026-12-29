/** One icon on the 24 × 24 grid. `o` is stroked, `f` (optional) is the filled drawing. */
export interface Glyph {
  /** Outline paths. */
  o: string;
  /** Filled variant (drawn with fill, no stroke). Falls back to the outline. */
  f?: string;
  /** Extra outline detail drawn on top of the filled variant. */
  fo?: string;
}

/** Media kit glyphs: `d` is stroked, `f` is filled, and a glyph may use both. */
export type MediaGlyph = { d?: string; f?: string; sw?: number };

export type IconGroup =
  | "interface"
  | "arrows"
  | "communication"
  | "people"
  | "media"
  | "files"
  | "shopping"
  | "payments"
  | "travel"
  | "maps"
  | "weather"
  | "health"
  | "civic"
  | "devices"
  | "lifestyle";

export interface IconEntry extends Glyph {
  /** Catalogue group. */
  g: IconGroup;
  /** Extra search words. */
  k?: string;
}
