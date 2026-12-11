import { forwardRef } from "react";
import type { SVGProps } from "react";
import { Icon as SocialIcon, iconNames as socialNames } from "@aadi-ui/social";
import type { IconName as SocialIconName } from "@aadi-ui/social";

type Def = { o: string; f?: string };

/** Commerce glyphs, same 24 px grid and 1.8 stroke as @aadi-ui/social. */
const D = {
  bag: { o: "M5.5 8h13l-.9 11.2a1.9 1.9 0 0 1-1.9 1.8H8.3a1.9 1.9 0 0 1-1.9-1.8zM9 10V7a3 3 0 0 1 6 0v3", f: "M9 7a3 3 0 0 1 6 0v1h3.5a1 1 0 0 1 1 1.08l-.9 11.2A2.9 2.9 0 0 1 15.7 23H8.3a2.9 2.9 0 0 1-2.9-2.72L4.5 9.08A1 1 0 0 1 5.5 8H9zm2 1h2V7a1 1 0 0 0-2 0zm-2 3a1 1 0 0 0 2 0v-1H9zm4 0a1 1 0 0 0 2 0v-1h-2z" },
  cart: { o: "M3 4h2.2l2 11h10.6l1.9-8H6.4M9.5 19.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0zM18 19.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z" },
  tag: { o: "M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l7.9 7.9a1.4 1.4 0 0 1 0 2l-6.1 6.1a1.4 1.4 0 0 1-2 0zM8 8h.01" },
  truck: { o: "M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3.2v2.8h-7M7.5 17.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM18.5 17.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z" },
  bolt: { o: "M13 2.5 5 13.5h6l-1 8 8-11h-6z", f: "M13.6 1.6a1 1 0 0 1 .4 1L13.2 9.5H18a1 1 0 0 1 .8 1.6l-8 11a1 1 0 0 1-1.8-.7l.8-6.9H5a1 1 0 0 1-.8-1.6l8-11a1 1 0 0 1 1.4-.3z" },
  wallet: { o: "M4 7.5A2.5 2.5 0 0 1 6.5 5H18v2.5M4 7.5v10A2.5 2.5 0 0 0 6.5 20H20v-4.5M4 7.5A2.5 2.5 0 0 0 6.5 10H20v5.5M20 15.5h-3.5a1.75 1.75 0 0 1 0-3.5H20" },
  scan: { o: "M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M7.5 12h9" },
  barcode: { o: "M4 6v12M7 6v12M10.5 6v12M13 6v12M16.5 6v12M20 6v12" },
  store: { o: "M4 9.5 5.5 4.5h13L20 9.5M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5 11.5v8.5h14v-8.5M10 20v-4.5h4V20" },
  gift: { o: "M4 9h16v3.5H4zM5 12.5V20h14v-7.5M12 9v11M12 9H8.6a2.1 2.1 0 1 1 0-4.2C11 4.8 12 9 12 9zm0 0h3.4a2.1 2.1 0 1 0 0-4.2C13 4.8 12 9 12 9z" },
  coin: { o: "M12 20.5a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17zM12 16.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z" },
  ticket: { o: "M3.5 7.5A1.5 1.5 0 0 1 5 6h14a1.5 1.5 0 0 1 1.5 1.5V10a2 2 0 0 0 0 4v2.5A1.5 1.5 0 0 1 19 18H5a1.5 1.5 0 0 1-1.5-1.5V14a2 2 0 0 0 0-4zM14.5 6v2M14.5 11v2M14.5 16v2" },
  percent: { o: "M18 6 6 18M8.5 9.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM15.5 16.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" },
  sliders: { o: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" },
  sort: { o: "M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3" },
  minus: { o: "M5 12h14" },
  shield: { o: "M12 3 5 6v5.5c0 4.3 3 7.7 7 9.5 4-1.8 7-5.2 7-9.5V6zM8.8 12l2.2 2.2 4.4-4.4" },
  returns: { o: "M9 10H4V5M4.3 10A8 8 0 1 1 6 16.3" },
  cash: { o: "M3 7h18v10H3zM12 14.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zM6 10v4M18 10v4" },
  card: { o: "M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5zM3 9.5h18M6.5 15h4" },
  bank: { o: "M3.5 9.5 12 4l8.5 5.5M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3.5 20h17" },
  upi: { o: "M7 4.5 4 19.5M12 4.5l-3 15M15.5 6 20 12l-6 6" },
  briefcase: { o: "M3.5 8h17v11h-17zM9 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2M3.5 13h17" },
  box: { o: "M12 3 20.5 7.5v9L12 21l-8.5-4.5v-9zM3.5 7.5 12 12l8.5-4.5M12 12v9M7.8 5.3l8.5 4.5" },
  ruler: { o: "M3.5 15.5 15.5 3.5l5 5-12 12zM7 12l2 2M10 9l2 2M13 6l2 2" },
  compare: { o: "M12 4v16M5 20h14M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0zM6 8h12" },
  receipt: { o: "M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5zM9 8h6M9 11.5h6M9 15h4" },
  refresh: { o: "M20 11a8 8 0 0 0-14.7-4.4L4 8M4 4v4h4M4 13a8 8 0 0 0 14.7 4.4L20 16M20 20v-4h-4" },
  sparkles: { o: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" },
  starHalf: { o: "M12 3.3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.9 1-5.9-4.3-4.1 5.9-.8z", f: "M12 3.3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.9 1-5.9-4.3-4.1 5.9-.8z" },
  chevronUp: { o: "M6 15l6-6 6 6" },
  tryOn: { o: "M12 3.5a5 5 0 0 1 5 5v1.5a5 5 0 0 1-10 0V8.5a5 5 0 0 1 5-5zM5 20.5c.8-3.4 3.6-5.5 7-5.5s6.2 2.1 7 5.5M3 3l2 2M21 3l-2 2" },
} satisfies Record<string, Def>;

export type ShopIconName = keyof typeof D | SocialIconName;
export const shopIconNames = [...(Object.keys(D) as Array<keyof typeof D>), ...socialNames] as ShopIconName[];

export interface ShopIconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  /** Icon name: a commerce glyph, or any @aadi-ui/social icon. */
  name: ShopIconName;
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
export const ShopIcon = forwardRef<SVGSVGElement, ShopIconProps>(function ShopIcon({ name, filled, size = 24, label, strokeWidth = 1.8, ...rest }, ref) {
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
