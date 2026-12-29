import { forwardRef } from "react";
import type { SVGProps } from "react";
import { datingGlyphs } from "@aadi-ui/icons";
import { Icon as SocialIcon, iconNames as socialNames } from "@aadi-ui/social";
import type { IconName as SocialIconName } from "@aadi-ui/social";

type Def = { o: string; f?: string };

/** Dating glyphs, same 24 px grid and 1.8 stroke as @aadi-ui/social. */
const D = datingGlyphs;

export type DatingIconName = keyof typeof D | SocialIconName;
export const datingIconNames = [...(Object.keys(D) as Array<keyof typeof D>), ...socialNames] as DatingIconName[];

export interface DatingIconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  /** Icon name: a dating glyph, or any @aadi-ui/social icon. */
  name: DatingIconName;
  /** Use the filled glyph where there is one. */
  filled?: boolean;
  /** Size in px. Default 24. */
  size?: number;
  /** Accessible label. Without it the icon is decorative. */
  label?: string;
  /** Stroke width of the outline glyph on the 24 px grid. Default 1.8. */
  strokeWidth?: number;
}

/** Commerce icon set; falls through to @aadi-ui/social's icons for shared names (heart, search, star…). */
export const DatingIcon = forwardRef<SVGSVGElement, DatingIconProps>(function DatingIcon({ name, filled, size = 24, label, strokeWidth = 1.8, ...rest }, ref) {
  if (!(name in D)) return <SocialIcon ref={ref} name={name as SocialIconName} filled={filled} size={size} label={label} strokeWidth={strokeWidth} {...rest} />;
  const d: Def = D[name as keyof typeof D];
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
