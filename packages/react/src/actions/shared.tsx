import { useCallback, useEffect, useRef, useState } from "react";

/** Tiny glyphs used inside the action buttons (decorative). */
export const Glyph = ({ d, size = 18, sw = 2 }: { d: string; size?: number; sw?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={d} />
  </svg>
);
export const G = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  cross: "M7 7l10 10M17 7 7 17",
  chevron: "M6 9.5l6 6 6-6",
  chevrons: "M6 6l6 6-6 6M12.5 6l6 6-6 6",
  plus: "M12 5v14M5 12h14",
  down: "M12 4.5v11M7.5 11 12 15.5 16.5 11M5 19.5h14",
  up: "M12 19V5.5M6 11.5l6-6 6 6",
  mic: "M12 14.5a3 3 0 0 1-3-3v-5a3 3 0 0 1 6 0v5a3 3 0 0 1-3 3zM5.8 11a6.2 6.2 0 0 0 12.4 0M12 17.2v3.3",
  stop: "M8 8h8v8H8z",
};

/**
 * Two-step confirm for people who can't hold or drag (screen readers, switch and voice
 * control, keyboard): the first press arms, the second within `ms` confirms.
 */
export function useArm(ms = 4000) {
  const [armed, setArmed] = useState(false);
  const t = useRef(0);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const disarm = useCallback(() => {
    window.clearTimeout(t.current);
    setArmed(false);
  }, []);
  /** Returns true when this press confirms. */
  const press = useCallback(() => {
    if (armed) {
      disarm();
      return true;
    }
    setArmed(true);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setArmed(false), ms);
    return false;
  }, [armed, disarm, ms]);
  return { armed, press, disarm };
}

/** True until unmount: guards state updates after an awaited callback. */
export function useAlive() {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return alive;
}

export const isPromise = (v: unknown): v is Promise<unknown> => !!v && typeof (v as Promise<unknown>).then === "function";
