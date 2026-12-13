import { useState } from "react";
import { cx } from "@aadi-ui/react";
import { initialsOf, readableInk } from "@aadi-ui/core";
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
  /** Who: name (initials), image and presence colour. */
  person: SocialPerson;
  /** Diameter in px. */
  size?: number;
  /** Story ring: "none", "new", "closeFriends", "seen" or "live". */
  ring?: RingState;
  /** Presence dot. */
  online?: boolean;
  /** Spinning ring while a story uploads. */
  uploading?: boolean;
  /** Extra class on the root element. */
  className?: string;
  /** Decorative when it sits next to the visible name. Default true. */
  decorative?: boolean;
}

/** White initials where they read (4.5:1), otherwise a dark ink (shared helper in @aadi-ui/core). */
const inkOn = readableInk;

/** Round avatar with optional story ring (new, close friends, seen, live) and presence dot. */
export function Avatar({ person, size = 40, ring = "none", online, uploading, className, decorative = true }: AvatarProps) {
  // A photo that fails to load falls back to initials (no broken-image icon).
  const [broken, setBroken] = useState<string | null>(null);
  const photo = person.avatar && broken !== person.avatar ? person.avatar : undefined;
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
        data-initials={photo ? undefined : initialsOf(person.name)}
        style={{ width: inner, height: inner, background: photo ? undefined : person.color ?? "#6e6e73", color: photo ? undefined : inkOn(person.color ?? "#6e6e73"), fontSize: inner * 0.38 }}
      >
        {photo ? <img src={photo} alt="" width={inner} height={inner} loading="lazy" decoding="async" draggable={false} onError={() => setBroken(photo)} /> : null}
      </span>
      {online && <span className="lks-avatar__dot" style={{ width: Math.max(8, size * 0.26), height: Math.max(8, size * 0.26) }} />}
      {ring === "live" && <span className="lks-avatar__live" style={{ fontSize: Math.max(8, size * 0.16) }}>LIVE</span>}
    </span>
  );
}

export interface VerifiedBadgeProps {
  /** Size in px. Default 16. */
  size?: number;
  /** Accessible name. Default "Verified". */
  label?: string;
  /** Colour: "blue" (default), "gold" or "gray". */
  tone?: "blue" | "gold" | "gray";
  /** Extra class on the root element. */
  className?: string;
}

/** Our own verification mark (a rounded rosette), not any platform's badge. */
export function VerifiedBadge({ size = 16, label = "Verified", tone = "blue", className }: VerifiedBadgeProps) {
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

export interface LiveBadgeProps {
  /** Viewer count, shown compact after LIVE. */
  viewers?: number;
  /** Extra class on the root element. */
  className?: string;
}

export function LiveBadge({ viewers, className }: LiveBadgeProps) {
  return (
    <span className={cx("lks-live", className)}>
      <span className="lks-live__dot" aria-hidden="true" />
      LIVE
      {viewers !== undefined && <span className="lks-live__count">{new Intl.NumberFormat(undefined, { notation: "compact" }).format(viewers)}</span>}
    </span>
  );
}

export interface CountBadgeProps {
  /** Number to show; 0 or undefined hides the badge. */
  count?: number;
  /** Show a plain dot instead of a number. */
  dot?: boolean;
  /** Cap before "99+". Default 99. */
  max?: number;
  /** Spoken text ("3 unread"); makes it a live status. Without it the badge is visual only. */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Red count badge or dot. Pops when the number changes. 99+ cap. */
export function CountBadge({ count, dot, max = 99, label, className }: CountBadgeProps) {
  if (!dot && !count) return null;
  return (
    <span className={cx("lks-badge", className)} data-dot={dot || undefined} key={dot ? "dot" : count} aria-label={label} role={label ? "status" : undefined}>
      {dot ? null : count! > max ? `${max}+` : count}
    </span>
  );
}
