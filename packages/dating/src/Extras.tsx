import { useEffect, useId, useRef, useState } from "react";
import { Button, cx, useReducedMotion } from "@aadi-ui/react";
import { haptic } from "@aadi-ui/social";
import { DatingIcon } from "./icons";
import { clock, timeLeftSpoken, useNow } from "./utils";
import "./extras.css";

/* ================================================================== mood */

export interface Mood {
  id: string;
  glyph: string;
  label: string;
}

export const DEFAULT_MOODS: Mood[] = [
  { id: "coffee", glyph: "☕", label: "Up for coffee" },
  { id: "walk", glyph: "🚶", label: "Out for a walk" },
  { id: "chat", glyph: "💬", label: "Up for a chat" },
  { id: "food", glyph: "🍜", label: "Hungry" },
  { id: "music", glyph: "🎧", label: "Listening to music" },
  { id: "chill", glyph: "🛋️", label: "Taking it easy" },
  { id: "party", glyph: "🎉", label: "Out tonight" },
  { id: "busy", glyph: "📚", label: "Busy today" },
];

export interface MoodPickerProps {
  /** Moods to offer. Default `DEFAULT_MOODS`. */
  moods?: Mood[];
  /** Id of the chosen mood, or null. */
  value: string | null;
  /** Called with the chosen mood id, or null when cleared. */
  onValueChange?: (id: string | null) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (id: string | null) => void;
  /** "Shows for 24 hours". */
  note?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** A status for how you feel right now, shown on your profile nearby. Radios as tiles, plus Clear. */
export function MoodPicker({ moods = DEFAULT_MOODS, value, onValueChange, onChange: onChangeDeprecated, note = "Shows on your profile for 24 hours.", className }: MoodPickerProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const id = useId();
  return (
    <fieldset className={cx("lkd-mood", className)}>
      <legend className="lkd-mood__legend">
        Your mood
        {value && (
          <button type="button" className="lkd-textbtn" onClick={() => onChange(null)}>
            Clear
          </button>
        )}
      </legend>
      <div className="lkd-mood__grid">
        {moods.map((m) => (
          <label key={m.id} className="lkd-mood__tile" data-on={value === m.id || undefined}>
            <input type="radio" name={`${id}-m`} className="lkd-chip__input" checked={value === m.id} onChange={() => onChange(m.id)} />
            <span className="lkd-mood__glyph" aria-hidden="true">
              {m.glyph}
            </span>
            <span>{m.label}</span>
          </label>
        ))}
      </div>
      <p className="lkd-mood__note">{note}</p>
    </fieldset>
  );
}

export interface MoodBadgeProps {
  /** The mood to show. */
  mood: Mood;
  /** Extra class on the root element. */
  className?: string;
}

export function MoodBadge({ mood, className }: MoodBadgeProps) {
  return (
    <span className={cx("lkd-moodbadge", className)}>
      <span aria-hidden="true">{mood.glyph}</span>
      <span className="lk-sr-only">Mood: </span>
      {mood.label}
    </span>
  );
}

/* ================================================================== rating feedback */

export interface RatingCategory {
  id: string;
  label: string;
}

export interface RatingFeedbackProps {
  /** Who it's about ("Arjun's profile"). */
  subject: string;
  /** What to rate (each 1–5 stars). */
  categories?: RatingCategory[];
  /** Called with the ratings per category and the note. */
  onSubmit: (v: { ratings: Record<string, number>; note: string }) => void;
  /** Extra class on the root element. */
  className?: string;
}

const STAR_WORD = ["", "Poor", "Fair", "Good", "Very good", "Great"];

/**
 * Private feedback on a profile: a star row per part (overall, photos, bio) plus a
 * note. Each row is a radio group (arrow keys change it); the chosen word shows
 * beside the stars. Submit checks every row and focuses the first one missing.
 */
export function RatingFeedback({
  subject,
  categories = [
    { id: "overall", label: "Overall" },
    { id: "photos", label: "Photos" },
    { id: "bio", label: "Bio and prompts" },
  ],
  onSubmit,
  className,
}: RatingFeedbackProps) {
  const [v, setV] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [missing, setMissing] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const id = useId();
  const firsts = useRef<Record<string, HTMLInputElement | null>>({});
  if (sent)
    return (
      <div className={cx("lkd-rate", className)} role="status">
        <p className="lkd-rate__thanks">
          <DatingIcon name="check" size={18} strokeWidth={3} /> Thanks. Your feedback is private and anonymous.
        </p>
      </div>
    );
  return (
    <form
      className={cx("lkd-rate", className)}
      noValidate
      aria-label={`Feedback on ${subject}`}
      onSubmit={(e) => {
        e.preventDefault();
        const m = categories.filter((c) => !v[c.id]).map((c) => c.id);
        setMissing(m);
        if (m.length) return firsts.current[m[0]!]?.focus();
        onSubmit({ ratings: v, note: note.trim() });
        haptic("success");
        setSent(true);
      }}
    >
      {categories.map((c) => {
        const val = v[c.id] ?? 0;
        const miss = missing.includes(c.id);
        return (
          <fieldset key={c.id} className="lkd-rate__row" aria-describedby={miss ? `${id}-${c.id}-e` : undefined} data-miss={miss || undefined}>
            <legend className="lkd-rate__label">{c.label}</legend>
            <div className="lkd-rate__stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="lkd-rate__star" data-on={n <= val || undefined}>
                  <input
                    ref={n === 1 ? (el) => void (firsts.current[c.id] = el) : undefined}
                    type="radio"
                    name={`${id}-${c.id}`}
                    className="lkd-chip__input"
                    checked={val === n}
                    aria-label={`${n} ${n === 1 ? "star" : "stars"}, ${STAR_WORD[n]}`}
                    onChange={() => {
                      setV({ ...v, [c.id]: n });
                      setMissing((m) => m.filter((x) => x !== c.id));
                    }}
                  />
                  <DatingIcon name="star" filled={n <= val} size={26} strokeWidth={1.8} />
                </label>
              ))}
              <span className="lkd-rate__word" aria-hidden="true">
                {STAR_WORD[val]}
              </span>
            </div>
            {miss && (
              <p className="lkd-err" id={`${id}-${c.id}-e`}>
                Rate {c.label.toLowerCase()}.
              </p>
            )}
          </fieldset>
        );
      })}
      <label className="lkd-compose__label" htmlFor={`${id}-n`}>
        Tips for them <span>(optional)</span>
      </label>
      <textarea id={`${id}-n`} className="lkd-compose__field" rows={3} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Kind and specific helps most" />
      <Button type="submit" variant="filled" size="lg">
        Submit feedback
      </Button>
      <p className="lk-sr-only" role="status">
        {missing.length ? `${missing.length} still to rate.` : ""}
      </p>
    </form>
  );
}

/* ================================================================== boost */

export interface BoostTimerProps {
  /** When the running boost ends (ms); null when idle. */
  endsAt: number | null;
  /** Length of a boost (ms), default 30 min. */
  duration?: number;
  /** Called by Boost when no boost is running. */
  onStart: () => void;
  /** Boosts left; 0 turns the button into an upsell. */
  remaining?: number;
  /** Out of boosts: shows Get more and is called by it. */
  onUpgrade?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Boost: idle, it explains what you get and how many you have; running, a ring
 * empties over 30 minutes with the time left (a timer that isn't announced every
 * second; a message is announced when it starts and ends).
 */
export function BoostTimer({ endsAt, duration = 30 * 60e3, onStart, remaining, onUpgrade, className }: BoostTimerProps) {
  const now = useNow(1000);
  const reduced = useReducedMotion();
  const running = endsAt != null && endsAt > now;
  const left = running ? endsAt - now : 0;
  const p = running ? left / duration : 0;
  const r = 44;
  const c = 2 * Math.PI * r;
  const was = useRef<boolean | null>(null);
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (was.current === null) {
      was.current = running;
      return;
    }
    if (was.current !== running) {
      was.current = running;
      setSaid(running ? "Boost on. You're shown first nearby." : "Boost finished.");
    }
  }, [running]);
  return (
    <section className={cx("lkd-boost", className)} data-running={running || undefined} data-still={reduced || undefined} aria-label="Boost">
      <span className="lkd-boost__ring" aria-hidden="true">
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={r} className="lkd-boost__track" />
          <circle cx="50" cy="50" r={r} className="lkd-boost__fill" strokeDasharray={`${c * p} ${c}`} />
        </svg>
        <DatingIcon name="bolt" filled size={34} />
      </span>
      {running ? (
        <div className="lkd-boost__text">
          <p className="lkd-boost__title">You're boosted</p>
          <p className="lkd-boost__time">
            <span role="timer" aria-live="off" aria-label={`${timeLeftSpoken(left)} left`}>
              {clock(left)}
            </span>{" "}
            left · shown first nearby
          </p>
        </div>
      ) : (
        <div className="lkd-boost__text">
          <p className="lkd-boost__title">Be seen first for 30 minutes</p>
          <p className="lkd-boost__time">{remaining != null ? (remaining > 0 ? `${remaining} ${remaining === 1 ? "boost" : "boosts"} left` : "No boosts left") : "Up to 10× more views"}</p>
          {remaining === 0 ? (
            onUpgrade && (
              <Button variant="tinted" onClick={onUpgrade}>
                Get more boosts
              </Button>
            )
          ) : (
            <Button
              variant="filled"
              onClick={() => {
                haptic("success");
                onStart();
              }}
            >
              Boost now
            </Button>
          )}
        </div>
      )}
      <p className="lk-sr-only" role="status">
        {said}
      </p>
    </section>
  );
}

/* ================================================================== plans */

export interface Plan {
  id: string;
  name: string;
  /** Price per period, in major units (e.g. 499). */
  price: number;
  currency: string;
  period: "week" | "month" | "3 months" | "6 months";
  features: string[];
  badge?: string;
  /** "Save 40%". */
  saving?: string;
}

export interface PlanCardsProps {
  /** Plans with price, period and perks. */
  plans: Plan[];
  /** Id of the chosen plan. */
  value: string;
  /** Called with the id of the plan the user picks. */
  onValueChange?: (id: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (id: string) => void;
  /** Called with the chosen plan. */
  onContinue: (plan: Plan) => void;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Small print under the button (renewal, cancel anytime). */
  terms?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Plan choice as radio cards: name, price per period, what's included (ticks are
 * text, not colour), a “Most popular” badge. The button repeats exactly what you'll
 * pay, and the renewal terms sit right under it.
 */
export function PlanCards({ plans, value, onValueChange, onChange: onChangeDeprecated, onContinue, locale, terms = "Renews automatically. Cancel anytime in Settings.", className }: PlanCardsProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const id = useId();
  const cur = plans.find((p) => p.id === value) ?? plans[0]!;
  const fmt = (p: Plan) => new Intl.NumberFormat(locale, { style: "currency", currency: p.currency, maximumFractionDigits: p.price % 1 ? 2 : 0 }).format(p.price);
  return (
    <div className={cx("lkd-plans", className)}>
      <fieldset className="lkd-plans__set">
        <legend className="lk-sr-only">Choose a plan</legend>
        {plans.map((p) => (
          <label key={p.id} className="lkd-plans__card" data-on={value === p.id || undefined}>
            <input type="radio" name={`${id}-p`} className="lkd-chip__input" checked={value === p.id} onChange={() => onChange(p.id)} aria-describedby={`${id}-${p.id}-f`} />
            <span className="lkd-plans__head">
              <span className="lkd-plans__name">{p.name}</span>
              {p.badge && <span className="lkd-plans__badge">{p.badge}</span>}
              <span className="lkd-plans__radio" aria-hidden="true" />
            </span>
            <span className="lkd-plans__price">
              {fmt(p)}
              <small> / {p.period}</small>
              {p.saving && <span className="lkd-plans__save">{p.saving}</span>}
            </span>
            <ul className="lkd-plans__feats" id={`${id}-${p.id}-f`}>
              {p.features.map((f) => (
                <li key={f}>
                  <DatingIcon name="check" size={14} strokeWidth={3} /> {f}
                </li>
              ))}
            </ul>
          </label>
        ))}
      </fieldset>
      <Button variant="filled" size="lg" className="lkd-plans__go" onClick={() => onContinue(cur)}>
        Continue with {cur.name}: {fmt(cur)} / {cur.period}
      </Button>
      <p className="lkd-plans__terms">{terms}</p>
    </div>
  );
}
