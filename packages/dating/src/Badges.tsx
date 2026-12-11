import { useId, useState, type ReactNode } from "react";
import { cx } from "@aadi-ui/react";
import { DatingIcon, type DatingIconName } from "./icons";
import { formatHeight, spokenHeight, type DistanceUnit, type LifestyleFact, type LifestyleKind } from "./types";
import "./base.css";

/* ================================================================== match % */

export interface MatchPercentProps {
  /** Match score, 0–100. */
  value: number;
  /** Size. Default "md". */
  size?: "sm" | "md" | "lg";
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Compatibility as a ring that fills to the value, with the number inside. Colour
 * steps with the score (high pink, middle amber, low indigo) but the number and the
 * spoken label carry the meaning, not the colour.
 */
export function MatchPercent({ value, size = "md", className }: MatchPercentProps) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const tier = v >= 80 ? "high" : v >= 50 ? "mid" : "low";
  const r = 15.5;
  const c = 2 * Math.PI * r;
  return (
    <span className={cx("lkd-match", className)} data-size={size} data-tier={tier} role="img" aria-label={`${v}% match`}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r={r} className="lkd-match__track" />
        <circle cx="18" cy="18" r={r} className="lkd-match__fill" strokeDasharray={`${(c * v) / 100} ${c}`} />
      </svg>
      <span className="lkd-match__n" aria-hidden="true">
        {v}
        <small>%</small>
      </span>
    </span>
  );
}

/* ================================================================== active */

export interface ActiveBadgeProps {
  /** When they were last active: "now", "today" or "week". */
  active?: "now" | "today" | "week";
  /** Shows a New badge (joined recently). */
  isNew?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

export function ActiveBadge({ active, isNew, className }: ActiveBadgeProps) {
  if (!active && !isNew) return null;
  return (
    <span className={cx("lkd-active", className)}>
      {active && (
        <span className="lkd-active__item" data-when={active}>
          <span className="lkd-active__dot" aria-hidden="true" />
          {active === "now" ? "Active now" : active === "today" ? "Active today" : "Active this week"}
        </span>
      )}
      {isNew && <span className="lkd-active__item lkd-active__new">New here</span>}
    </span>
  );
}

/* ================================================================== lifestyle facts */

const FACT_ICON: Record<LifestyleKind, DatingIconName> = {
  height: "ruler",
  work: "briefcase",
  school: "school",
  home: "home",
  drinks: "glass",
  smokes: "smoke",
  pets: "paw",
  kids: "baby",
  exercise: "dumbbell",
  zodiac: "moon",
  intent: "intent",
  pronouns: "pronouns",
};
const FACT_LABEL: Record<LifestyleKind, string> = {
  height: "Height",
  work: "Work",
  school: "Education",
  home: "Home town",
  drinks: "Drinks",
  smokes: "Smokes",
  pets: "Pets",
  kids: "Kids",
  exercise: "Exercise",
  zodiac: "Star sign",
  intent: "Looking for",
  pronouns: "Pronouns",
};

export interface LifestyleFactsProps {
  /** Facts with icons (height, drinking, kids…); heights and distances follow `units`. */
  facts: LifestyleFact[];
  /** Distance and height units: "km" (metric) or "mi" (imperial). */
  units?: DistanceUnit;
  /** "row" scrolls sideways (a strip under the first photo); "wrap" flows onto lines. */
  layout?: "row" | "wrap";
  /** Extra class on the root element. */
  className?: string;
}

/** Icon + value chips. Each says what it is to screen readers ("Drinks: Sometimes"). */
export function LifestyleFacts({ facts, units = "km", layout = "wrap", className }: LifestyleFactsProps) {
  return (
    <ul className={cx("lkd-facts", className)} data-layout={layout} aria-label="About" tabIndex={layout === "row" ? 0 : undefined}>
      {facts.map((f, i) => {
        const isH = f.kind === "height" && !Number.isNaN(+f.value);
        return (
          <li key={i} className="lkd-facts__item">
            <DatingIcon name={FACT_ICON[f.kind]} size={17} strokeWidth={1.9} />
            <span className="lk-sr-only">{FACT_LABEL[f.kind]}: </span>
            {isH ? (
              <>
                <span aria-hidden="true">{formatHeight(+f.value, units)}</span>
                <span className="lk-sr-only">{spokenHeight(+f.value, units)}</span>
              </>
            ) : (
              f.value
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ================================================================== interest chips */

export interface InterestOption {
  id: string;
  label: string;
  /** Short glyph or emoji shown before the label (decorative). */
  glyph?: string;
}

export interface InterestChipsProps {
  /** Chips to show: id, label, optional icon and lock. */
  options: InterestOption[];
  /** Picked ids. Omit `onChange` for a read-only list. */
  value?: string[];
  /** Called with the new value. */
  onValueChange?: (ids: string[]) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (ids: string[]) => void;
  /** Most that can be picked. */
  max?: number;
  /** Ids to tint (e.g. interests you share). Read-only lists say “shared” to screen readers. */
  highlight?: string[];
  /** Group name, read before the options ("Interests"). */
  label: string;
  /** Show the visible label and counter. */
  showLabel?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Pill chips with three looks: selected (accent fill), unselected (hairline) and
 * tinted (shared/highlighted). Picking uses real checkboxes; at the limit the rest
 * become unavailable and say why. Read-only mode is a plain list.
 */
export function InterestChips({ options, value = [], onValueChange, onChange: onChangeDeprecated, max, highlight = [], label, showLabel = true, className }: InterestChipsProps) {
  const onChange = onValueChange ?? onChangeDeprecated;
  const id = useId();
  const [hit, setHit] = useState(0);
  const full = max != null && value.length >= max;
  if (!onChange) {
    return (
      <ul className={cx("lkd-chips", className)} aria-label={label}>
        {options.map((o) => {
          const shared = highlight.includes(o.id);
          return (
            <li key={o.id} className="lkd-chip" data-state={shared ? "tinted" : "plain"}>
              {o.glyph && <span aria-hidden="true">{o.glyph}</span>}
              {o.label}
              {shared && <span className="lk-sr-only">, shared</span>}
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <fieldset className={cx("lkd-chips-set", className)} aria-describedby={max != null ? `${id}-c` : undefined}>
      <legend className={showLabel ? "lkd-chips-set__legend" : "lk-sr-only"}>
        {label}
        {max != null && (
          <span className="lkd-chips-set__count" id={`${id}-c`}>
            {value.length}/{max}
            <span className="lk-sr-only"> picked{full ? ". Limit reached; remove one to pick another" : ""}</span>
          </span>
        )}
      </legend>
      <div className="lkd-chips">
        {options.map((o) => {
          const on = value.includes(o.id);
          const blocked = full && !on;
          return (
            <label key={o.id} className="lkd-chip" data-state={on ? "selected" : highlight.includes(o.id) ? "tinted" : "plain"} data-blocked={blocked || undefined}>
              <input
                type="checkbox"
                className="lkd-chip__input"
                checked={on}
                aria-disabled={blocked || undefined}
                onChange={() => {
                  if (blocked) {
                    setHit((h) => h + 1);
                    return;
                  }
                  onChange(on ? value.filter((v) => v !== o.id) : [...value, o.id]);
                }}
              />
              {on && <DatingIcon name="check" size={14} strokeWidth={2.6} />}
              {o.glyph && <span aria-hidden="true">{o.glyph}</span>}
              {o.label}
            </label>
          );
        })}
      </div>
      <p className="lkd-chips-set__msg" role="status">
        {/* the trailing no-break space alternates so a repeat tap is announced again */}
        {hit > 0 && full ? `You can pick up to ${max}. Remove one to pick another.${hit % 2 ? "\u00a0" : ""}` : ""}
      </p>
    </fieldset>
  );
}

/* ================================================================== paired header */

export interface MemberAvatarsProps {
  /** Photo URLs; the first three are shown. */
  photos: string[];
  /** Diameter in px. Default 32. */
  size?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** Overlapping round photos for a couple or group (decorative; the name carries it). */
export function MemberAvatars({ photos, size = 32, className }: MemberAvatarsProps) {
  return (
    <span className={cx("lkd-members", className)} style={{ ["--s" as string]: `${size}px` }} aria-hidden="true">
      {photos.slice(0, 3).map((p, i) => (
        <img key={i} src={p} alt="" width={size} height={size} />
      ))}
    </span>
  );
}

export function Kicker({ children }: { children: ReactNode }) {
  return <span className="lkd-kicker">{children}</span>;
}
