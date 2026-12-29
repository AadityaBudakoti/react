import { forwardRef, type ForwardRefExoticComponent, type RefAttributes, type SVGProps } from "react";
import type { IconEntry, IconGroup } from "./types";

export type IconVariant = "outline" | "duotone" | "filled";
export type IconWeight = "light" | "regular" | "bold";

const WEIGHT: Record<IconWeight, number> = { light: 1.4, regular: 1.8, bold: 2.4 };

export interface IconBaseProps extends Omit<SVGProps<SVGSVGElement>, "name" | "ref"> {
  /** Size in px, or any CSS length ("1.2em" follows the text next to it). Default 24. */
  size?: number | string;
  /** Line thickness: 1.4, 1.8 or 2.4 on the 24 px grid. Default "regular". */
  weight?: IconWeight;
  /**
   * "outline" (default), "duotone" (outline plus a soft tint in the closed shapes) or
   * "filled" (solid drawing; icons without one use duotone).
   */
  variant?: IconVariant;
  /** Accessible name. Without it the icon is decorative and hidden from screen readers. */
  label?: string;
  /** Flip horizontally in right-to-left layouts. On by default for icons that point somewhere. */
  mirrorRtl?: boolean;
}

export interface IconMeta {
  iconName: string;
  group: IconGroup;
  keywords: string;
}
export type IconComponent = ForwardRefExoticComponent<IconBaseProps & RefAttributes<SVGSVGElement>> & IconMeta;

/** Icons whose meaning is "back/forward" or "start/end" follow the reading direction. */
const DIRECTIONAL = new Set(["arrowLeft", "arrowRight", "chevronLeft", "chevronRight", "arrowUpRight", "external", "reply", "forward", "send", "undo", "redo", "login", "logout", "sidebar", "list", "lyrics", "queue"]);

/** Only closed outlines get the duotone tint: open strokes would fill as wedges. */
const closedShapes = (d: string) => (d.match(/M[^M]*/g) ?? []).filter((p) => /z\s*$/i.test(p)).join("");

/** Makes one icon component. Use it to add your own glyphs drawn on the same 24 px grid. */
export function icon(name: string, def: IconEntry): IconComponent {
  const C = forwardRef<SVGSVGElement, IconBaseProps>(function Icon(
    { size = 24, weight = "regular", variant = "outline", label, mirrorRtl = DIRECTIONAL.has(name), className, ...rest },
    ref,
  ) {
    const solid = variant === "filled" && def.f;
    const tint = !solid && variant !== "outline" ? closedShapes(def.o) : "";
    return (
      <svg
        ref={ref}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill={solid ? "currentColor" : "none"}
        stroke={solid ? "none" : "currentColor"}
        strokeWidth={WEIGHT[weight]}
        strokeLinecap="round"
        strokeLinejoin="round"
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        focusable="false"
        className={["lk-icon", mirrorRtl && "lk-icon--mirror", className].filter(Boolean).join(" ")}
        {...rest}
      >
        {tint && <path d={tint} fill="currentColor" fillRule="evenodd" stroke="none" opacity={0.2} />}
        <path d={solid ? def.f : def.o} fillRule={solid ? "evenodd" : undefined} />
      </svg>
    );
  });
  C.displayName = `${name[0]!.toUpperCase()}${name.slice(1)}Icon`;
  return Object.assign(C, { iconName: name, group: def.g, keywords: def.k ?? "" }) as IconComponent;
}
