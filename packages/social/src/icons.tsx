import { forwardRef } from "react";
import type { SVGProps } from "react";
import { socialGlyphs } from "@aadi-ui/icons";

/**
 * Original line icons for social apps (not copies of any platform's marks).
 * 24×24 grid, 1.8 stroke, round joins. Icons with a `filled` variant use it for
 * active states (liked, saved, selected tab).
 */
interface Def {
  /** Outline paths. */
  o: string;
  /** Filled variant (drawn with fill, no stroke). Falls back to the outline. */
  f?: string;
  /** Extra outline detail drawn on top of the filled variant (e.g. a white tick). */
  fo?: string;
}

const D = socialGlyphs;

export type IconName = keyof typeof D;
export const iconNames = Object.keys(D) as IconName[];

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  /** Icon name from the social set (24 px grid). */
  name: IconName;
  /** Use the filled variant (active state). */
  filled?: boolean;
  /** Size in px. Default 24. */
  size?: number;
  /** Accessible label. Without it the icon is decorative (aria-hidden). */
  label?: string;
  /** Stroke width of the outline glyph on the 24 px grid. Default 1.8. */
  strokeWidth?: number;
}

export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon({ name, filled, size = 24, label, strokeWidth = 1.8, ...rest }, ref) {
  const d: Def = D[name];
  const useFill = filled && d.f;
  return (
    <svg
      ref={ref}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={useFill ? "currentColor" : "none"}
      stroke={useFill ? "none" : "currentColor"}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className="lks-icon"
      {...rest}
    >
      <path d={useFill ? d.f : d.o} fillRule={useFill ? "evenodd" : undefined} />
    </svg>
  );
});
