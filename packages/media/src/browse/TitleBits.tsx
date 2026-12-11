/** Small title pieces: maturity and quality badges, My List, Remind me and the 3-state rating. */
import { useId, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cx, useControllableState, useReducedMotion } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, badgeSpoken, longDate, shortDate, useAnnouncer, type QualityBadge } from "./shared";

/* ================================================================== MaturityBadge */

/** Props for `MaturityBadge`. */
export interface MaturityBadgeProps {
  /** Generic rating text ("U", "7+", "13+", "16+", "18+"). */
  rating: string;
  /** Reasons, read after the rating ("language, violence"). Shown with `showReasons`. */
  reasons?: string[];
  /** Show the reasons next to the badge. Default false (they are still read). */
  showReasons?: boolean;
  /** Size. Default "md". */
  size?: "sm" | "md" | "lg";
  /** Extra class on the root element. */
  className?: string;
}

/** A generic maturity rating box ("16+") read as "Rated 16+ for language, violence". */
export function MaturityBadge({ rating, reasons, showReasons, size = "md", className }: MaturityBadgeProps) {
  const spoken = `Rated ${rating}${reasons?.length ? ` for ${reasons.join(", ")}` : ""}`;
  return (
    <span className={cx("lkm-mat", className)} data-size={size} role="img" aria-label={spoken}>
      <span className="lkm-mat__box" aria-hidden="true">{rating}</span>
      {showReasons && reasons?.length ? <span className="lkm-mat__why" aria-hidden="true">{reasons.join(", ")}</span> : null}
    </span>
  );
}

/* ================================================================== QualityBadges */

/** Props for `QualityBadges`. */
export interface QualityBadgesProps {
  /** Which badges, in order (generic text: HD, 4K, HDR, 5.1, AD, CC). */
  badges: QualityBadge[];
  /** Size. Default "md". */
  size?: "sm" | "md";
  /** Extra class on the root element. */
  className?: string;
}

/** Generic text badges for picture, sound and access features; each is read in full ("audio description"). */
export function QualityBadges({ badges, size = "md", className }: QualityBadgesProps) {
  if (!badges.length) return null;
  return (
    <span className={cx("lkm-qual", className)} data-size={size}>
      {badges.map((b) => (
        <span key={b} className="lkm-qual__b" role="img" aria-label={badgeSpoken(b)}>
          <span aria-hidden="true">{b}</span>
        </span>
      ))}
    </span>
  );
}

/* ================================================================== MyListButton */

type BtnRest = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "onClick" | "children" | "aria-pressed" | "defaultValue">;

/** Props for `MyListButton`. Other button attributes (data-*, id) pass through. */
export interface MyListButtonProps extends BtnRest {
  /** In My List (controlled). */
  pressed?: boolean;
  /** Initial state when uncontrolled. */
  defaultPressed?: boolean;
  /** Called with the new state. */
  onPressedChange?: (pressed: boolean) => void;
  /** Title name, used in the announcement ("Added Night Ferry to My List"). */
  titleName?: string;
  /** "icon" (round, default) or "pill" (icon and "My List"). */
  variant?: "icon" | "pill";
  /** Size. Default "md". */
  size?: "sm" | "md" | "lg";
  /** Announce changes through a polite live region. Turn off when the app shows a toast instead. Default true. */
  announce?: boolean;
  /** Visible / accessible label. Default "My List". */
  label?: string;
  /** Skip in the Tab order (for roving rows and hover previews). */
  tabIndex?: number;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Add to / remove from My List: a toggle button (`aria-pressed`) whose plus turns into a check
 * with a calm morph (instant under Reduce Motion), announced once.
 */
export function MyListButton({ pressed, defaultPressed = false, onPressedChange, titleName, variant = "icon", size = "md", announce = true, label = "My List", tabIndex, className, ...rest }: MyListButtonProps) {
  const [on, setOn] = useControllableState(pressed, defaultPressed, onPressedChange, "MyListButton");
  const reduced = useReducedMotion();
  const [msg, say] = useAnnouncer();
  return (
    <>
      <button
        {...rest}
        type="button"
        className={cx("lkm-mylist", className)}
        data-variant={variant}
        data-size={size}
        data-still={reduced || undefined}
        aria-pressed={on}
        aria-label={variant === "icon" ? label : undefined}
        tabIndex={tabIndex}
        onClick={() => {
          const next = !on;
          setOn(next);
          if (announce) say(next ? `Added ${titleName ?? "it"} to My List` : `Removed ${titleName ?? "it"} from My List`);
        }}
      >
        <svg className="lkm-mylist__g" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path className="lkm-mylist__v" d="M12 5v14" />
          <path className="lkm-mylist__h" d="M5 12h14" />
          <path className="lkm-mylist__c" d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
        </svg>
        {variant === "pill" && <span>{label}</span>}
      </button>
      {announce && <Announcer message={msg} />}
    </>
  );
}

/* ================================================================== RemindMeButton */

/** Props for `RemindMeButton`. Other button attributes (data-*, id) pass through. */
export interface RemindMeButtonProps extends BtnRest {
  /** Reminder set (controlled). */
  pressed?: boolean;
  /** Initial state when uncontrolled. */
  defaultPressed?: boolean;
  /** Called with the new state. */
  onPressedChange?: (pressed: boolean) => void;
  /** Release date (ISO "2027-03-12" or ms). Shown under the bell and read in the announcement. */
  releaseDate?: string | number;
  /** Title name for the announcement. */
  titleName?: string;
  /** Locale for the date. Default "en-IN". */
  locale?: string;
  /** "stack" (bell over "Remind me", default), "pill" (one line) or "icon". */
  variant?: "stack" | "pill" | "icon";
  /** Announce changes. Default true. */
  announce?: boolean;
  /** Skip in the Tab order (for roving rows). */
  tabIndex?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** A bell toggle for upcoming titles: "Remind me" ⇄ "Reminder set", with the release date, announced once. */
export function RemindMeButton({ pressed, defaultPressed = false, onPressedChange, releaseDate, titleName, locale = "en-IN", variant = "stack", announce = true, tabIndex, className, ...rest }: RemindMeButtonProps) {
  const [on, setOn] = useControllableState(pressed, defaultPressed, onPressedChange, "RemindMeButton");
  const reduced = useReducedMotion();
  const [msg, say] = useAnnouncer();
  const when = longDate(releaseDate, locale);
  const text = on ? "Reminder set" : "Remind me";
  return (
    <>
      <button
        {...rest}
        type="button"
        className={cx("lkm-remind", className)}
        data-variant={variant}
        data-still={reduced || undefined}
        aria-pressed={on}
        aria-label={variant === "icon" ? `Remind me${titleName ? ` about ${titleName}` : ""}` : undefined}
        tabIndex={tabIndex}
        onClick={() => {
          const next = !on;
          setOn(next);
          if (announce) say(next ? `We’ll remind you${when ? ` on ${when}` : ""} when ${titleName ?? "it"} arrives` : `Reminder for ${titleName ?? "it"} removed`);
        }}
      >
        <span className="lkm-remind__bell" aria-hidden="true">
          <MediaIcon name={on ? "bellFill" : "bell"} size={variant === "pill" ? 20 : 24} />
        </span>
        {variant !== "icon" && <span className="lkm-remind__t">{text}</span>}
        {variant === "stack" && releaseDate != null && <span className="lkm-remind__d">{shortDate(releaseDate, locale)}</span>}
      </button>
      {announce && <Announcer message={msg} />}
    </>
  );
}

/* ================================================================== RatingButtons */

/** The 3-state rating. `null` = not rated. */
export type TitleRating = "down" | "up" | "love" | null;

/** Props for `RatingButtons`. */
export interface RatingButtonsProps {
  /** Current rating (controlled). */
  value?: TitleRating;
  /** Initial rating when uncontrolled. */
  defaultValue?: TitleRating;
  /** Called with the new rating; pressing the current one clears it (null). */
  onValueChange?: (value: TitleRating) => void;
  /** Title name for the group's name ("Rate Night Ferry"). */
  titleName?: string;
  /** Size. Default "md". */
  size?: "sm" | "md";
  /** Extra class on the root element. */
  className?: string;
}

const RATES: { v: Exclude<TitleRating, null>; icon: "thumbDown" | "thumbUp" | "love"; label: string }[] = [
  { v: "down", icon: "thumbDown", label: "Not for me" },
  { v: "up", icon: "thumbUp", label: "I like this" },
  { v: "love", icon: "love", label: "Love this" },
];

/** Not for me / I like this / Love this: three toggle buttons, at most one pressed; announced once. */
export function RatingButtons({ value, defaultValue = null, onValueChange, titleName, size = "md", className }: RatingButtonsProps) {
  const [v, setV] = useControllableState<TitleRating>(value, defaultValue, onValueChange, "RatingButtons");
  const [msg, say] = useAnnouncer();
  const id = useId();
  return (
    <div className={cx("lkm-rate", className)} data-size={size} role="group" aria-labelledby={id}>
      <span id={id} hidden>{titleName ? `Rate ${titleName}` : "Rate this"}</span>
      {RATES.map((r) => (
        <button
          key={r.v}
          type="button"
          className="lkm-rate__b"
          aria-pressed={v === r.v}
          aria-label={r.label}
          onClick={() => {
            const next = v === r.v ? null : r.v;
            setV(next);
            say(next ? `Rated: ${r.label}` : "Rating removed");
          }}
        >
          <MediaIcon name={r.icon} size={size === "sm" ? 20 : 22} />
        </button>
      ))}
      <Announcer message={msg} />
    </div>
  );
}

/* ================================================================== RoundAction (internal) */

/** A round labelled icon button used in previews and title pages (internal). */
export function RoundAction({ icon, label, onClick, tabIndex, kind, children }: { icon: Parameters<typeof MediaIcon>[0]["name"]; label: string; onClick?: () => void; tabIndex?: number; kind?: "primary"; children?: ReactNode }) {
  return (
    <button type="button" className="lkm-round" data-kind={kind} aria-label={label} tabIndex={tabIndex} onClick={onClick}>
      <MediaIcon name={icon} size={20} />
      {children}
    </button>
  );
}
