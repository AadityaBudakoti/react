import { useEffect, useState, version, type RefObject } from "react";

const R19 = +version.split(".")[0]! >= 19;

/** `inert` that works on React 18 (string attribute) and 19 (boolean prop). */
export function inertAttr(on: boolean | undefined): Record<string, unknown> {
  return on ? { inert: R19 ? true : "" } : {};
}

/**
 * Where a `contained` sheet should live: the nearest `[data-lks-bounds]` box (a phone
 * frame, a panel) instead of a tall scrolling card, so it sizes to what you see.
 */
export function useBoundsHost(ref: RefObject<HTMLElement | null>, on: boolean | undefined): HTMLElement | null {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (on) setHost((ref.current?.closest("[data-lks-bounds]") as HTMLElement | null) ?? null);
  }, [on, ref]);
  return host;
}

/** Re-render every `ms` (for countdowns and "3 min ago"). */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** "11 min ago", "3 h ago", "2 days ago". */
export function timeAgo(t: number, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - t) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} ${d === 1 ? "day" : "days"} ago`;
}

/** Spoken form of timeAgo ("11 minutes ago"). */
export function timeAgoSpoken(t: number, now = Date.now()): string {
  return timeAgo(t, now).replace(" min ", " minutes ").replace(" h ", " hours ").replace(/^1 minutes/, "1 minute").replace(/^1 hours/, "1 hour");
}

/** Time left: "2 days", "5 h", "23 min", "45 s". */
export function timeLeft(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 172800) return `${Math.floor(s / 86400)} days`;
  if (s >= 3600) return `${Math.floor(s / 3600)} h`;
  if (s >= 60) return `${Math.ceil(s / 60)} min`;
  return `${s} s`;
}

export function timeLeftSpoken(ms: number): string {
  return timeLeft(ms).replace(" h", " hours").replace(" min", " minutes").replace(" s", " seconds");
}

/** "4:59" style clock for short countdowns; "1:02:03" past an hour. */
export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * Modal focus: moves focus in on open (to `[data-autofocus]` or the first control),
 * traps Tab, closes on Escape, and returns focus to where it was.
 */
export function useModalFocus(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const t = setTimeout(() => {
      const first = (el?.querySelector("[data-autofocus]") as HTMLElement | null) ?? (el?.querySelector(FOCUSABLE) as HTMLElement | null);
      (first ?? el)?.focus({ preventScroll: true });
    }, 30);
    const key = (e: KeyboardEvent) => {
      if (!el) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "Tab") {
        const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null || x === document.activeElement);
        if (!items.length) return;
        const a = items[0]!;
        const z = items[items.length - 1]!;
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    el?.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      el?.removeEventListener("keydown", key);
      if (back && document.contains(back)) back.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}
