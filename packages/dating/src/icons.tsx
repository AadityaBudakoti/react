import { forwardRef } from "react";
import type { SVGProps } from "react";
import { Icon as SocialIcon, iconNames as socialNames } from "@aadi-ui/social";
import type { IconName as SocialIconName } from "@aadi-ui/social";

type Def = { o: string; f?: string };

/** Dating glyphs, same 24 px grid and 1.8 stroke as @aadi-ui/social. */
const D = {
  undo: { o: "M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" },
  bolt: { o: "M13 2.5 5 13.5h6l-1 8 8-11h-6z", f: "M13.6 1.6a1 1 0 0 1 .4 1L13.2 9.5H18a1 1 0 0 1 .8 1.6l-8 11a1 1 0 0 1-1.8-.7l.8-6.9H5a1 1 0 0 1-.8-1.6l8-11a1 1 0 0 1 1.4-.3z" },
  rose: { o: "M12 13.5c-3 0-5-2.2-5-5.2C7 6 8.6 4 10.4 3.5 11 5 12 5.5 12 5.5s1-.5 1.6-2c1.8.5 3.4 2.5 3.4 4.8 0 3-2 5.2-5 5.2zM12 13.5V21M12 17.5c-2.5 0-4-1.5-4.5-3.5 2.2 0 4 1 4.5 3.5zM12 16c1.8-.3 3.5-1.5 4-3.5-2 0-3.7 1.2-4 3.5" },
  compliment: { o: "M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v10a1.5 1.5 0 0 1-1.5 1.5H10l-4 3.5V17h-.5A1.5 1.5 0 0 1 4 15.5zM12 13.3s-3.3-2-3.3-4.3a1.8 1.8 0 0 1 3.3-1 1.8 1.8 0 0 1 3.3 1c0 2.3-3.3 4.3-3.3 4.3z" },
  sliders: { o: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" },
  ruler: { o: "M3.5 15.5 15.5 3.5l5 5-12 12zM7 12l2 2M10 9l2 2M13 6l2 2" },
  briefcase: { o: "M3.5 8h17v11h-17zM9 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2M3.5 13h17" },
  school: { o: "M2.5 9 12 4.5 21.5 9 12 13.5zM6.5 11v5c1.5 1.5 3.4 2.2 5.5 2.2s4-.7 5.5-2.2v-5M21.5 9v5" },
  home: { o: "M4 10.5 12 4l8 6.5V20h-5v-5.5h-6V20H4z" },
  glass: { o: "M7 3.5h10l-.6 5.3A4.4 4.4 0 0 1 12 12.8a4.4 4.4 0 0 1-4.4-4L7 3.5zM12 12.8V20M8.5 20.5h7M7.4 7h9.2" },
  smoke: { o: "M3 15.5h13v3H3zM19 15.5v3M21.5 15.5v3M18.5 12.5c0-1.5 1.5-1.8 1.5-3.3S18.5 7.5 18.5 6M21.5 12.5c0-1.5 1-2 1-3.3" },
  paw: { o: "M12 20c-2.6 0-4.8-1.5-4.8-3.6 0-2.4 2.4-4.6 4.8-4.6s4.8 2.2 4.8 4.6c0 2.1-2.2 3.6-4.8 3.6zM6 11.6a1.7 2.1 0 1 1 0-.01M18 11.6a1.7 2.1 0 1 1 0-.01M9.3 7.8a1.7 2.2 0 1 1 0-.01M14.7 7.8a1.7 2.2 0 1 1 0-.01" },
  baby: { o: "M12 20.5a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM12 6.5c0-2 1-3 2.5-3M9.5 12.5h.01M14.5 12.5h.01M10 16a2.8 2.8 0 0 0 4 0" },
  dumbbell: { o: "M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" },
  moon: { o: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" },
  quote: { o: "M9.5 7c-3 .8-4.5 3-4.5 6.2V17h4.5v-4.5H7.2c.1-1.8 1-3 2.6-3.6zM18.5 7c-3 .8-4.5 3-4.5 6.2V17h4.5v-4.5h-2.3c.1-1.8 1-3 2.6-3.6z" },
  pronouns: { o: "M12 12a3.8 3.8 0 1 1 0-7.6 3.8 3.8 0 0 1 0 7.6zM5 20.5c.7-3.6 3.5-6 7-6s6.3 2.4 7 6" },
  intent: { o: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 16.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zM12 12h.01" },
  couple: { o: "M8.5 11a3.3 3.3 0 1 1 0-6.6 3.3 3.3 0 0 1 0 6.6zM16 11.5a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6zM2.5 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5M14.5 14.6c.5-.1 1-.1 1.5-.1 2.7 0 4.8 2 5.4 5" },
  shield: { o: "M12 3 5 6v5.5c0 4.3 3 7.7 7 9.5 4-1.8 7-5.2 7-9.5V6zM8.8 12l2.2 2.2 4.4-4.4" },
  chevronUp: { o: "M6 15l6-6 6 6" },
  lockSmall: { o: "M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9.5h-13z" },
} satisfies Record<string, Def>;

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
