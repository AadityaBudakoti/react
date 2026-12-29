import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { IconWeight } from "./create";

export type AnimatedIconName =
  | "menuClose" | "plusClose" | "playPause" | "copyCheck" | "downloadDone" | "sunMoon" | "heart"
  | "bell" | "mute" | "lock" | "eye" | "trash" | "chevron" | "refresh" | "check";

export const animatedIconNames: AnimatedIconName[] = ["menuClose", "plusClose", "playPause", "copyCheck", "downloadDone", "sunMoon", "heart", "bell", "mute", "lock", "eye", "trash", "chevron", "refresh", "check"];

const SW: Record<IconWeight, number> = { light: 1.4, regular: 1.8, bold: 2.4 };
const P = (d: string, className?: string, style?: CSSProperties) => <path d={d} className={className} style={style} />;
/** A stroke that draws itself in (and back out) using a normalised path length. */
const Draw = (d: string) => <path d={d} pathLength={1} className="lk-ai-draw" />;

function art(name: AnimatedIconName, id: string): ReactNode {
  switch (name) {
    case "menuClose":
      return <>{P("M4 6.5h16", "lk-ai-m1")}{P("M4 12h16", "lk-ai-m2")}{P("M4 17.5h16", "lk-ai-m3")}</>;
    case "plusClose":
      return <g className="lk-ai-turn45">{P("M12 5v14M5 12h14")}</g>;
    case "playPause":
      return (
        <g fill="currentColor" strokeWidth={1.4}>
          {P("M8 5.4v13.2L18.6 12z", "lk-ai-swap-a")}
          <g className="lk-ai-swap-b">{P("M7.7 5.4h1.8v13.2H7.7zM14.5 5.4h1.8v13.2h-1.8z")}</g>
        </g>
      );
    case "copyCheck":
      return (
        <>
          <g className="lk-ai-swap-a">{P("M9.5 8.5h8A1.5 1.5 0 0 1 19 10v8.5a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 8 18.5V10a1.5 1.5 0 0 1 1.5-1.5zM16 8.5V5.5A1.5 1.5 0 0 0 14.5 4H6a1.5 1.5 0 0 0-1.5 1.5V14A1.5 1.5 0 0 0 6 15.5h2")}</g>
          {Draw("M5 12.5l4.5 4.5L19 7.5")}
        </>
      );
    case "downloadDone":
      return <><g className="lk-ai-drop">{P("M12 4v10M7.8 10 12 14.2 16.2 10")}</g>{P("M5 19.5h14")}{Draw("M7 10.5l3.5 3.5L17 7.5")}</>;
    case "sunMoon":
      return (
        <>
          <mask id={id}>
            <rect width="24" height="24" fill="#fff" stroke="none" />
            <circle className="lk-ai-bite" cx="17" cy="8" r="6.2" fill="#000" stroke="none" />
          </mask>
          <circle className="lk-ai-orb" cx="12" cy="12" r="5" fill="currentColor" stroke="none" mask={`url(#${id})`} />
          <g className="lk-ai-rays">{P("M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4")}</g>
        </>
      );
    case "heart": {
      const h = "M12 20.3s-7.8-4.6-7.8-10.3A4.5 4.5 0 0 1 12 7.2a4.5 4.5 0 0 1 7.8 2.8c0 5.7-7.8 10.3-7.8 10.3z";
      return <g className="lk-ai-pop">{P(h)}<path d={h} fill="currentColor" className="lk-ai-fill" /></g>;
    }
    case "bell":
      return <><g className="lk-ai-ring">{P("M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z")}</g><g className="lk-ai-clapper">{P("M10 21a2.2 2.2 0 0 0 4 0")}</g></>;
    case "mute":
      return <>{P("M4 9.5h3.5L12 5.5v13l-4.5-4H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z")}<g className="lk-ai-waves">{P("M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11")}</g>{Draw("M16 9.5l5 5")}{Draw("M21 9.5l-5 5")}</>;
    case "lock":
      return <>{P("M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5z")}<g className="lk-ai-shackle">{P("M8 10.5V7.8a4 4 0 0 1 8 0v2.7")}</g></>;
    case "eye":
      return <>{P("M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z")}{Draw("M4 4l16 16")}</>;
    case "trash":
      return <><g className="lk-ai-lid">{P("M4 6.5h16M9.5 6.5v-2h5v2")}</g>{P("M6 6.5l1 13a1.5 1.5 0 0 0 1.5 1.4h7a1.5 1.5 0 0 0 1.5-1.4l1-13M10 10.5v6M14 10.5v6")}</>;
    case "chevron":
      return <g className="lk-ai-flip">{P("M5 9l7 7 7-7")}</g>;
    case "refresh":
      return P("M20 11a8 8 0 0 0-14.7-4.4L4 8M4 4v4h4M4 13a8 8 0 0 0 14.7 4.4L20 16M20 20v-4h-4");
    case "check":
      return <><circle cx="12" cy="12" r="8.5" className="lk-ai-track" /><circle cx="12" cy="12" r="8.5" pathLength={1} className="lk-ai-draw" transform="rotate(-90 12 12)" />{Draw("M8 12.3l2.7 2.7L16 9.6")}</>;
  }
}

export interface AnimatedIconProps {
  /** Which icon. */
  name: AnimatedIconName;
  /** The second state: close, pause, done, moon, filled, ringing, muted, locked, hidden, open lid, up. */
  on?: boolean;
  /** Size in px, or any CSS length. Default 24. */
  size?: number | string;
  /** Line thickness. Default "regular". */
  weight?: IconWeight;
  /** Accessible name. Inside a labelled button leave it out: the button's own label and state are enough. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Icons that morph between two states with CSS only (no animation library).
 * "refresh" makes one turn and "bell" rings each time `on` changes. The first
 * render never animates, and Reduce Motion switches states instantly.
 */
export function AnimatedIcon({ name, on = false, size = 24, weight = "regular", label, className, style }: AnimatedIconProps) {
  const id = "lk-ai" + useId().replace(/[^\w-]/g, "");
  const first = useRef(true);
  const [turns, setTurns] = useState(0);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setTurns((t) => t + 1);
  }, [on]);
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={SW[weight]}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={["lk-ai", className].filter(Boolean).join(" ")}
      data-name={name}
      data-on={on || undefined}
      data-live={turns > 0 || undefined}
      data-odd={turns % 2 === 1 || undefined}
      style={name === "refresh" ? { transform: `rotate(${turns * 360}deg)`, ...style } : style}
    >
      {art(name, id)}
    </svg>
  );
}
