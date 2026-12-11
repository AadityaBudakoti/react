/**
 * Shared pieces for the streaming browse kit (batch 7b): the title model, formatting, a polite
 * announcer, roving focus for rows and grids (with TV-like ↑/↓ between rows), modal focus and
 * a few small hooks. Everything here is safe on the server.
 */
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { prefersReducedMotion } from "@lib/core";

/* ================================================================== model */

/** Generic quality / accessibility badges (plain text, no trademarked marks). */
export type QualityBadge = "HD" | "4K" | "HDR" | "5.1" | "AD" | "CC";

/** One film, show or special as the browse components see it. Only `id` and `title` are required. */
export interface BrowseTitle {
  /** Stable id. */
  id: string;
  /** Display title. */
  title: string;
  /** "film", "show" or "special". Changes the runtime line ("1h 52m" vs "2 Seasons"). */
  kind?: "film" | "show" | "special";
  /** Release year. */
  year?: number;
  /** Generic maturity rating text ("U", "7+", "13+", "16+", "18+"). */
  maturity?: string;
  /** Why it has that rating ("language", "violence"). Read with the rating. */
  maturityReasons?: string[];
  /** Runtime in minutes (films and specials). */
  runtime?: number;
  /** Number of seasons (shows). */
  seasons?: number;
  /** Genres ("Drama", "Comedy"). */
  genres?: string[];
  /** Short mood words for preview cards ("Witty", "Slow burn"). */
  moods?: string[];
  /** Synopsis. */
  synopsis?: string;
  /** 2:3 poster art URL. */
  poster?: string;
  /** 16:9 backdrop for heroes and the title page. */
  backdrop?: string;
  /** 16:9 card art (falls back to the backdrop). */
  still?: string;
  /** 1:1 art (falls back to the poster). */
  square?: string;
  /** Title art (a logo-like image of the title). The text title is still used for names. */
  logo?: string;
  /** Placeholder / accent colour while art loads or when it is missing. */
  accent?: string;
  /** Quality and accessibility badges. */
  badges?: QualityBadge[];
  /** Cast names. */
  cast?: string[];
  /** Creators / directors. */
  creators?: string[];
  /** Release date for upcoming titles (ISO "2027-03-12" or ms). */
  releaseDate?: string | number;
  /** Small label on cards ("New season", "New episodes", "Leaving soon"). */
  label?: string;
}

/* ================================================================== formatting */

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "1h 52m", "48m". */
export function runtimeText(min: number | undefined): string {
  if (!min || min <= 0) return "";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}
/** "1 hour 52 minutes" (for screen readers). */
export function runtimeSpoken(min: number | undefined): string {
  if (!min || min <= 0) return "";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return [h ? plural(h, "hour") : "", m ? plural(m, "minute") : ""].filter(Boolean).join(" ");
}
/** "2 Seasons", "1 Season". */
export function seasonsText(n: number | undefined): string {
  return n ? `${n} ${n === 1 ? "Season" : "Seasons"}` : "";
}
/** The runtime or seasons line for a title. */
export function lengthText(t: Pick<BrowseTitle, "kind" | "runtime" | "seasons">): string {
  return t.kind === "show" || (t.seasons && !t.runtime) ? seasonsText(t.seasons) : runtimeText(t.runtime);
}

const BADGE_SPOKEN: Record<QualityBadge, string> = { HD: "HD", "4K": "4K Ultra HD", HDR: "HDR", "5.1": "5.1 surround sound", AD: "audio description", CC: "closed captions" };
/** Spoken form of a badge ("AD" → "audio description"). */
export const badgeSpoken = (b: QualityBadge) => BADGE_SPOKEN[b] ?? b;

/** The one-line summary used in names: "Film, 2026, 16+, 1 hour 52 minutes, Drama". */
export function titleSpoken(t: BrowseTitle, opts: { genres?: boolean } = {}): string {
  const parts = [t.title];
  if (t.year) parts.push(String(t.year));
  if (t.maturity) parts.push(`rated ${t.maturity}`);
  const len = t.kind === "show" || (t.seasons && !t.runtime) ? seasonsText(t.seasons).toLowerCase() : runtimeSpoken(t.runtime);
  if (len) parts.push(len);
  if (opts.genres !== false && t.genres?.length) parts.push(t.genres.slice(0, 2).join(", "));
  if (t.label) parts.push(t.label);
  return parts.join(", ");
}

/** Money in a currency for a locale, whole units without decimals ("₹149", "12,99 €"). */
export function formatPrice(amount: number, currency = "INR", locale = "en-IN"): string {
  const whole = Number.isInteger(amount);
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

/** Parses an ISO date ("2027-03-12") or ms into ms at local midnight (dates only). */
export function toTime(d: string | number | undefined): number | null {
  if (d == null) return null;
  if (typeof d === "number") return d;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
  const t = Date.parse(d);
  return Number.isNaN(t) ? null : t;
}
/** "12 Mar" / "Mar 12" by locale. */
export function shortDate(d: string | number | undefined, locale = "en-IN"): string {
  const t = toTime(d);
  if (t == null) return "";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(t);
}
/** "12 March" / "March 12" by locale (for sentences). */
export function longDate(d: string | number | undefined, locale = "en-IN"): string {
  const t = toTime(d);
  if (t == null) return "";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(t);
}
/** Whole days from `now` until `d` (negative when past). */
export function daysUntil(d: string | number | undefined, now: number): number | null {
  const t = toTime(d);
  if (t == null) return null;
  return Math.ceil((t - now) / 86_400_000);
}

/** Deterministic 32-bit hash of a string (for seeds and placeholder colours). */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
/** A calm placeholder colour for an id, when a title has no `accent`. */
export function placeholderColor(id: string): string {
  const hue = hashString(id) % 360;
  return `hsl(${hue} 32% 26%)`;
}

/* ================================================================== announcer */

/** A polite live region. `say()` repeats work (a trailing space makes the text "new"). */
export function useAnnouncer(): [string, (m: string) => void] {
  const [msg, setMsg] = useState("");
  const say = useCallback((m: string) => setMsg((p) => (p === m ? `${m} ` : m)), []);
  return [msg, say];
}
/** The live region element for `useAnnouncer`. */
export function Announcer({ message }: { message: string }) {
  return (
    <span className="lk-sr-only" role="status" aria-live="polite" aria-atomic="true">
      {message}
    </span>
  );
}

/* ================================================================== roving focus */

const ROVE = "[data-rove]";
const isRtl = (el: Element) => typeof getComputedStyle !== "undefined" && getComputedStyle(el).direction === "rtl";
const center = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
};

/** Scrolls an item into view inside its row (instant under Reduce Motion) and focuses it. */
export function focusItem(el: HTMLElement | null | undefined) {
  if (!el) return;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

/**
 * Moves focus to the row above (`dir` -1) or below (+1): rows are elements with
 * `data-lkm-row` inside the nearest `data-lkm-browse` root (or the document). Picks the
 * row's item nearest the current one horizontally. Returns false when there is no such row.
 */
export function focusAdjacentRow(from: HTMLElement, dir: 1 | -1): boolean {
  const row = from.closest<HTMLElement>("[data-lkm-shelf]");
  const root = from.closest<HTMLElement>("[data-lkm-browse]") ?? document.body;
  const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-lkm-shelf]")).filter((r) => r.offsetParent !== null && !r.closest("[inert]"));
  let i = row ? rows.indexOf(row) : -1;
  const x = center(from).x;
  for (i += dir; i >= 0 && i < rows.length; i += dir) {
    const items = Array.from(rows[i]!.querySelectorAll<HTMLElement>(ROVE)).filter((e) => !e.hasAttribute("disabled"));
    if (!items.length) continue;
    // Prefer the row's current Tab stop if it's in view; otherwise the item nearest in x.
    let best = items[0]!;
    let bestD = Infinity;
    for (const it of items) {
      const d = Math.abs(center(it).x - x);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    focusItem(best);
    return true;
  }
  return false;
}

/** Options for `useRove`. */
export interface RoveOptions {
  /** "row" (←/→ inside, ↑/↓ to the neighbouring rows) or "grid" (all four arrows by position). */
  mode?: "row" | "grid";
}

/**
 * Roving tabindex over `[data-rove]` descendants: one Tab stop for the whole row or grid; arrow
 * keys, Home and End move inside (mirrored in RTL). Pass the keys in order so a removed item
 * hands the Tab stop to the first one.
 */
export function useRove<T extends HTMLElement = HTMLDivElement>(keys: string[], { mode = "row" }: RoveOptions = {}) {
  const ref = useRef<T>(null);
  const [active, setActive] = useState<string | null>(null);
  const current = active != null && keys.includes(active) ? active : (keys[0] ?? null);
  const tabIndex = (key: string) => (key === current ? 0 : -1);
  const onFocus = (e: { target: EventTarget }) => {
    const k = (e.target as HTMLElement).closest?.<HTMLElement>(ROVE)?.dataset.rove;
    if (k != null && ref.current?.contains(e.target as Node)) setActive(k);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const root = ref.current;
    if (!root || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target as HTMLElement;
    const me = t.closest<HTMLElement>(ROVE);
    if (!me || !root.contains(me)) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>(ROVE)).filter((x) => !x.hasAttribute("disabled"));
    const i = items.indexOf(me);
    const rtl = isRtl(root);
    let next: HTMLElement | undefined;
    switch (e.key) {
      case "ArrowRight":
        next = items[i + (rtl ? -1 : 1)];
        break;
      case "ArrowLeft":
        next = items[i + (rtl ? 1 : -1)];
        break;
      case "Home":
        next = items[0];
        break;
      case "End":
        next = items[items.length - 1];
        break;
      case "ArrowDown":
      case "ArrowUp": {
        const d = e.key === "ArrowDown" ? 1 : -1;
        if (mode === "grid") {
          const c0 = center(me);
          let best: HTMLElement | undefined;
          let bestScore = Infinity;
          for (const it of items) {
            if (it === me) continue;
            const c = center(it);
            const dy = (c.y - c0.y) * d;
            if (dy < c0.r.height / 2) continue;
            const score = dy * 4 + Math.abs(c.x - c0.x);
            if (score < bestScore) {
              bestScore = score;
              best = it;
            }
          }
          if (best) next = best;
          else if (focusAdjacentRow(me, d)) {
            e.preventDefault();
            return;
          }
        } else if (focusAdjacentRow(me, d)) {
          e.preventDefault();
          return;
        }
        break;
      }
      default:
        return;
    }
    if (next) {
      e.preventDefault();
      focusItem(next);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") e.preventDefault();
  };
  return { ref, active: current, setActive, tabIndex, onFocus, onKeyDown };
}

/* ================================================================== modal focus */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * While `open`: focus moves into `ref` (to `[data-autofocus]` or the first control), Tab stays
 * inside, Esc calls `onClose`, and focus returns to the opener when it closes.
 */
export function useModalFocus(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void, returnTo?: () => HTMLElement | null | undefined) {
  const close = useRef(onClose);
  close.current = onClose;
  const ret = useRef(returnTo);
  ret.current = returnTo;
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const focusIn = () => {
      const first = el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? el)?.focus({ preventScroll: true });
    };
    const t1 = window.setTimeout(focusIn, 30);
    // WebKit can focus later than Chromium when the panel is still animating in.
    const t2 = window.setTimeout(() => !el?.contains(document.activeElement) && focusIn(), 320);
    const key = (e: globalThis.KeyboardEvent) => {
      if (!el) return;
      if (e.key === "Escape") {
        if (e.defaultPrevented) return;
        e.stopPropagation();
        e.preventDefault();
        close.current();
      } else if (e.key === "Tab") {
        const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => x.offsetParent !== null || x === document.activeElement);
        if (!items.length) return;
        const a = items[0]!;
        const z = items[items.length - 1]!;
        if (e.shiftKey && (document.activeElement === a || !el.contains(document.activeElement))) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && (document.activeElement === z || !el.contains(document.activeElement))) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    el?.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      el?.removeEventListener("keydown", key);
      const target = ret.current?.() ?? back;
      if (target && document.contains(target)) {
        target.focus({ preventScroll: true });
        // The opener may be re-rendering (a row re-keyed); retry once.
        window.setTimeout(() => {
          if (document.activeElement === document.body) {
            const again = ret.current?.() ?? back;
            if (again && document.contains(again)) again.focus({ preventScroll: true });
          }
        }, 60);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}

/* ================================================================== small hooks */

/** True after mount (for things that must not differ between server and first client render). */
export function useMounted(): boolean {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

/** True while the element is at least partly on screen (true on the server and without IO). */
export function useOnScreen(ref: RefObject<Element | null>, rootMargin = "0px"): boolean {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOn(!!e?.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return on;
}

/** True while the page is visible (document.visibilityState). */
export function usePageVisible(): boolean {
  const [v, setV] = useState(true);
  useEffect(() => {
    const on = () => setV(document.visibilityState !== "hidden");
    on();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return v;
}
