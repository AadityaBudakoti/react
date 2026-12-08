import { cx } from "@lib/react";
import "./social.css";

export interface SocialPerson {
  id: string;
  name: string;
  handle?: string;
  avatar?: string;
  color?: string;
  verified?: boolean;
}

export type RingState = "none" | "new" | "closeFriends" | "seen" | "live";

export interface AvatarProps {
  person: SocialPerson;
  size?: number;
  ring?: RingState;
  /** Presence dot. */
  online?: boolean;
  /** Spinning ring while a story uploads. */
  uploading?: boolean;
  className?: string;
  /** Decorative when it sits next to the visible name. Default true. */
  decorative?: boolean;
}

const initials = (n: string) =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => [...w][0]!.toUpperCase())
    .join("");

function lum(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1]!, 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
/** White initials where they read (4.5:1), otherwise a dark ink. */
const inkOn = (bg: string) => {
  const l = lum(bg);
  return l == null || 1.05 / (l + 0.05) >= 4.5 ? "#fff" : "rgb(0 0 0 / 0.78)";
};

/** Round avatar with optional story ring (new, close friends, seen, live) and presence dot. */
export function Avatar({ person, size = 40, ring = "none", online, uploading, className, decorative = true }: AvatarProps) {
  const gap = ring === "none" ? 0 : Math.max(2, Math.round(size * 0.06));
  const stroke = ring === "none" ? 0 : Math.max(2, Math.round(size * 0.05));
  const inner = size - (gap + stroke) * 2;
  return (
    <span
      className={cx("lks-avatar", className)}
      data-ring={ring}
      data-uploading={uploading || undefined}
      style={{ width: size, height: size, ["--ring" as string]: `${stroke}px` }}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : person.name}
      aria-hidden={decorative ? true : undefined}
    >
      {ring !== "none" && <span className="lks-avatar__ring" />}
      {/* Initials come from CSS (data attribute), so they never leak into a parent button's text. */}
      <span
        className="lks-avatar__img"
        data-initials={person.avatar ? undefined : initials(person.name)}
        style={{ width: inner, height: inner, background: person.avatar ? undefined : person.color ?? "#6e6e73", color: person.avatar ? undefined : inkOn(person.color ?? "#6e6e73"), fontSize: inner * 0.38 }}
      >
        {person.avatar ? <img src={person.avatar} alt="" draggable={false} /> : null}
      </span>
      {online && <span className="lks-avatar__dot" style={{ width: Math.max(8, size * 0.26), height: Math.max(8, size * 0.26) }} />}
      {ring === "live" && <span className="lks-avatar__live" style={{ fontSize: Math.max(8, size * 0.16) }}>LIVE</span>}
    </span>
  );
}

/** Our own verification mark (a rounded rosette), not any platform's badge. */
export function VerifiedBadge({ size = 16, label = "Verified", tone = "blue", className }: { size?: number; label?: string; tone?: "blue" | "gold" | "gray" ; className?: string }) {
  return (
    <svg className={cx("lks-verified", className)} data-tone={tone} viewBox="0 0 20 20" width={size} height={size} role="img" aria-label={label}>
      <path
        d="M10 1.5l2.1 1.6 2.6-.3 1 2.4 2.4 1-.3 2.6 1.6 2.1-1.6 2.1.3 2.6-2.4 1-1 2.4-2.6-.3L10 18.5l-2.1-1.6-2.6.3-1-2.4-2.4-1 .3-2.6L.6 10l1.6-2.1-.3-2.6 2.4-1 1-2.4 2.6.3z"
        fill="currentColor"
      />
      <path d="m6.6 10.2 2.3 2.3 4.6-4.8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LiveBadge({ viewers, className }: { viewers?: number; className?: string }) {
  return (
    <span className={cx("lks-live", className)}>
      <span className="lks-live__dot" aria-hidden="true" />
      LIVE
      {viewers !== undefined && <span className="lks-live__count">{new Intl.NumberFormat(undefined, { notation: "compact" }).format(viewers)}</span>}
    </span>
  );
}

/** Red count badge or dot. Pops when the number changes. 99+ cap. */
export function CountBadge({ count, dot, max = 99, label, className }: { count?: number; dot?: boolean; max?: number; label?: string ; className?: string }) {
  if (!dot && !count) return null;
  return (
    <span className={cx("lks-badge", className)} data-dot={dot || undefined} key={dot ? "dot" : count} aria-label={label} role={label ? "status" : undefined}>
      {dot ? null : count! > max ? `${max}+` : count}
    </span>
  );
}
