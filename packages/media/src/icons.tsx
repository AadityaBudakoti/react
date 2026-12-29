/** Original media icons on the kit's 24 px grid (no platform or brand look-alikes). */
import type { SVGProps } from "react";
import { mediaGlyphs } from "@aadi-ui/icons";

type Glyph = { d?: string; f?: string; sw?: number };
const P = mediaGlyphs;

/** Names of the icons in `MediaIcon`. */
export type MediaIconName = keyof typeof P;
export const mediaIconNames = Object.keys(P) as MediaIconName[];

/** Props for `MediaIcon`. */
export interface MediaIconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  /** Which icon. */
  name: MediaIconName;
  /** Size in px. Default 24. */
  size?: number;
}

/** Media icon (decorative: `aria-hidden`). Stroke 1.8 like the other kits' icons. */
export function MediaIcon({ name, size = 24, ...rest }: MediaIconProps) {
  const p: Glyph = (P as Record<string, Glyph>)[name] ?? {};
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false" {...rest}>
      {p.d && <path d={p.d} fill="none" stroke="currentColor" strokeWidth={p.sw ?? 1.8} strokeLinecap="round" strokeLinejoin="round" />}
      {p.f && <path d={p.f} fill="currentColor" />}
    </svg>
  );
}
