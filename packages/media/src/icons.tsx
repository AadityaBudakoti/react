/** Original media icons on the kit's 24 px grid (no platform or brand look-alikes). */
import type { SVGProps } from "react";

type Glyph = { d?: string; f?: string; sw?: number };
const P = {
  play: { f: "M7.5 4.6v14.8a1 1 0 0 0 1.52.85l12-7.4a1 1 0 0 0 0-1.7l-12-7.4A1 1 0 0 0 7.5 4.6z" },
  pause: { f: "M6.5 4.5h3.2a.8.8 0 0 1 .8.8v13.4a.8.8 0 0 1-.8.8H6.5a.8.8 0 0 1-.8-.8V5.3a.8.8 0 0 1 .8-.8zm7.8 0h3.2a.8.8 0 0 1 .8.8v13.4a.8.8 0 0 1-.8.8h-3.2a.8.8 0 0 1-.8-.8V5.3a.8.8 0 0 1 .8-.8z" },
  next: { f: "M3.5 6.2v11.6a.8.8 0 0 0 1.25.66L12 13.4v4.4a.8.8 0 0 0 1.25.66l8.2-5.8a.8.8 0 0 0 0-1.32l-8.2-5.8A.8.8 0 0 0 12 6.2v4.4L4.75 5.54A.8.8 0 0 0 3.5 6.2z" },
  previous: { f: "M20.5 6.2v11.6a.8.8 0 0 1-1.25.66L12 13.4v4.4a.8.8 0 0 1-1.25.66l-8.2-5.8a.8.8 0 0 1 0-1.32l8.2-5.8A.8.8 0 0 1 12 6.2v4.4l7.25-5.06a.8.8 0 0 1 1.25.66z" },
  shuffle: { d: "M3.5 7h3.2c1.6 0 3 .8 3.9 2.1l2.8 5.8c.9 1.3 2.3 2.1 3.9 2.1h3.2M17.5 4.5 20.5 7l-3 2.5M3.5 17h3.2c1.2 0 2.3-.5 3.1-1.3M13.7 8.3c.8-.8 1.9-1.3 3.1-1.3h3.7M17.5 14.5l3 2.5-3 2.5" },
  repeat: { d: "M4.5 11V9.5A2.5 2.5 0 0 1 7 7h12.5M16.5 4l3 3-3 3M19.5 13v1.5A2.5 2.5 0 0 1 17 17H4.5M7.5 20l-3-3 3-3" },
  repeatOne: { d: "M4.5 11V9.5A2.5 2.5 0 0 1 7 7h12.5M16.5 4l3 3-3 3M19.5 13v1.5A2.5 2.5 0 0 1 17 17H4.5M7.5 20l-3-3 3-3M11.3 10.6l1.2-.8v4.5" },
  lyrics: { d: "M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7.5L7 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5zM7.5 9.5h9M7.5 12.5h6" },
  queue: { d: "M4 6.5h11M4 11h11M4 15.5h7M17.5 13v6.5M17.5 19.5a1.8 1.8 0 1 1-1.8-1.8h1.8M17.5 13l3 1" },
  output: { d: "M7.5 16.5A7 7 0 1 1 16.5 16.5M9.6 14.2a4 4 0 1 1 4.8 0M12 21l3.2-4.2H8.8z" },
  volumeLow: { d: "M4.5 9.5h3L12 6v12l-4.5-3.5h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1zM15.5 10a3 3 0 0 1 0 4" },
  volumeHigh: { d: "M3.5 9.5h3L11 6v12l-4.5-3.5h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1zM14.5 9.5a3.5 3.5 0 0 1 0 5M17.2 7a7 7 0 0 1 0 10" },
  mute: { d: "M3.5 9.5h3L11 6v12l-4.5-3.5h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1zM15 9.5l5 5M20 9.5l-5 5" },
  more: { f: "M6 13.6a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2zm6 0a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2zm6 0a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2z" },
  close: { d: "M6.5 6.5l11 11M17.5 6.5l-11 11" },
  chevronDown: { d: "M6 9.5l6 5.5 6-5.5" },
  moon: { d: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" },
  captions: { d: "M5 5.5h14A1.5 1.5 0 0 1 20.5 7v10a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17V7A1.5 1.5 0 0 1 5 5.5zM10.5 10.2a2.2 2.2 0 1 0 0 3.6M16.5 10.2a2.2 2.2 0 1 0 0 3.6" },
  pip: { d: "M4.5 5.5h15A1.5 1.5 0 0 1 21 7v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17V7a1.5 1.5 0 0 1 1.5-1.5z", f: "M12.5 11.5h5.2a.8.8 0 0 1 .8.8v3.4a.8.8 0 0 1-.8.8h-5.2a.8.8 0 0 1-.8-.8v-3.4a.8.8 0 0 1 .8-.8z" },
  fullscreen: { d: "M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" },
  exitFullscreen: { d: "M9 4v3.5A1.5 1.5 0 0 1 7.5 9H4M20 9h-3.5A1.5 1.5 0 0 1 15 7.5V4M15 20v-3.5a1.5 1.5 0 0 1 1.5-1.5H20M4 15h3.5A1.5 1.5 0 0 1 9 16.5V20" },
  speed: { d: "M4.2 16.5a8.5 8.5 0 1 1 15.6 0M12 14l4-5" },
  back10: { d: "M5 12a7 7 0 1 0 2.1-5M5 3.5V7h3.5" },
  fwd10: { d: "M19 12a7 7 0 1 1-2.1-5M19 3.5V7h-3.5" },
  retry: { d: "M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4v4h-4" },
  phone: { d: "M8 3.5h8A1.5 1.5 0 0 1 17.5 5v14a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 19V5A1.5 1.5 0 0 1 8 3.5zM10.5 18h3" },
  speaker: { d: "M7 3.5h10A1.5 1.5 0 0 1 18.5 5v14a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5zM12 17.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 8h.01" },
  headphones: { d: "M4.5 15.5V12a7.5 7.5 0 0 1 15 0v3.5M4.5 14.5h2a1 1 0 0 1 1 1v3.5a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1zM19.5 14.5h-2a1 1 0 0 0-1 1v3.5a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1z" },
  tv: { d: "M4 5h16a1.5 1.5 0 0 1 1.5 1.5v9.5A1.5 1.5 0 0 1 20 17.5H4A1.5 1.5 0 0 1 2.5 16V6.5A1.5 1.5 0 0 1 4 5zM8.5 20.5h7" },
  car: { d: "M5 16.5v2M19 16.5v2M3.5 16.5v-4l2-5h13l2 5v4zM3.5 12.5h17M7.5 14.5h.01M16.5 14.5h.01" },
  check: { d: "M5 12.5l4.5 4.5L19 7.5" },
  grip: { d: "M5 9h14M5 12h14M5 15h14" },
  remove: { d: "M12 20.5a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17zM8 12h8" },
  clock: { d: "M12 20.5a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17zM12 7.5V12l3 2" },
  alert: { d: "M12 20.5a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17zM12 7.5v5.5M12 16.2h.01" },
  note: { d: "M9 17.5V6l10-2v11.5M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z" },
  plusQueue: { d: "M4 6.5h11M4 11h11M4 15.5h7M17.5 13v6M14.5 16h6" },
  playNext: { d: "M4 6.5h11M4 11h7M4 15.5h7M14 12.5v6l5-3z" },
} satisfies Record<string, Glyph>;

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
