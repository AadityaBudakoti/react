import { useRef, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { useReducedMotion } from "../provider";
import { cx } from "../utils";
import { SegmentedControl } from "../primitives/SegmentedControl";
import "./actions.css";

export type ThemeChoice = "light" | "dark" | "system";

export interface ThemeToggleProps {
  /** Current choice. Apply it yourself, for example as `data-lk-theme` on <html>. */
  value: ThemeChoice;
  /** Called with the new choice. */
  onValueChange: (value: ThemeChoice) => void;
  /** What "system" looks like right now, so the icon and the next step are right. Default "light". */
  systemTheme?: "light" | "dark";
  /** "icon" (default) flips light and dark; "segmented" also offers System. */
  variant?: "icon" | "segmented";
  /** New theme spreads from the button in a circle (browsers with view transitions). Default true. */
  reveal?: boolean;
  /** Accessible name. Default "Dark appearance" (icon) or "Appearance" (segmented). */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

type VT = { ready: Promise<void>; finished: Promise<void> };

/** Light and dark switch: the sun turns into a moon and the new theme spreads from the button. */
export function ThemeToggle({ value, onValueChange, systemTheme = "light", variant = "icon", reveal = true, label, className, style }: ThemeToggleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const dark = (value === "system" ? systemTheme : value) === "dark";

  const change = (next: ThemeChoice) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => VT };
    const r = ref.current?.getBoundingClientRect();
    if (!reveal || reduced || !doc.startViewTransition || !r) return onValueChange(next);
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const html = document.documentElement;
    html.setAttribute("data-lk-theme-reveal", "");
    const vt = doc.startViewTransition(() => flushSync(() => onValueChange(next)));
    vt.ready.then(
      () => html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 480, easing: "cubic-bezier(.3,.7,.2,1)", pseudoElement: "::view-transition-new(root)" }),
      () => {},
    );
    vt.finished.finally(() => html.removeAttribute("data-lk-theme-reveal"));
  };

  return (
    <div ref={ref} className={cx("lk-theme", className)} style={style}>
      {variant === "segmented" ? (
        <SegmentedControl aria-label={label ?? "Appearance"} value={value} onValueChange={(v) => change(v as ThemeChoice)} options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }, { value: "system", label: "System" }]} />
      ) : (
        <button type="button" className="lk-theme__btn lk-focusable" aria-label={label ?? "Dark appearance"} aria-pressed={dark} data-dark={dark || undefined} onClick={() => change(dark ? "light" : "dark")}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <g className="lk-theme__rays" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></g>
            <path className="lk-theme__sun" d="M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10z" fill="currentColor" />
            <path className="lk-theme__moon" d="M20 14.6A8.3 8.3 0 0 1 9.4 4a8.3 8.3 0 1 0 10.6 10.6z" fill="currentColor" />
          </svg>
        </button>
      )}
    </div>
  );
}
