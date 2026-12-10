import { useLayoutEffect, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { DropdownMenu, Toolbar, ToolbarButton, cx } from "@lib/react";
import type { MenuEntry } from "@lib/react";
import "./mobile.css";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface ResponsiveItem {
  id: string;
  label: string;
  icon: ReactNode;
  /** Higher stays visible longer. Items with equal priority collapse right-to-left. */
  priority?: number;
  pressed?: boolean;
  disabled?: boolean;
  onSelect: () => void;
  /** Starts a new visual group (adds a separator before it). */
  group?: string;
}

export interface ResponsiveToolbarProps {
  /** Toolbar items with priorities; low ones move into More when space runs out. */
  items: ResponsiveItem[];
  /** Accessible name, for when there is no visible label. */
  "aria-label": string;
  /** Always-visible content after the More button. */
  trailing?: ReactNode;
  /** "labels" or "compact". Default "labels". */
  variant?: "labels" | "compact";
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Toolbar that fits any width: items that don't fit move into a "More" menu,
 * lowest priority first, keeping their order. Measures real button widths, so
 * labels in any language work.
 */
export function ResponsiveToolbar({ items, trailing, variant = "compact", className, ...rest }: ResponsiveToolbarProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());

  useIso(() => {
    const wrap = wrapRef.current;
    const meas = measureRef.current;
    if (!wrap || !meas) return;
    meas.setAttribute("inert", "");
    const compute = () => {
      const widths = new Map<string, number>();
      meas.querySelectorAll<HTMLElement>("[data-measure]").forEach((el) => widths.set(el.dataset.measure!, el.offsetWidth));
      const moreW = (meas.querySelector<HTMLElement>("[data-more]")?.offsetWidth ?? 40) + 4;
      const trailW = wrap.querySelector<HTMLElement>(".lk-rtoolbar__trail")?.offsetWidth ?? 0;
      const avail = wrap.clientWidth - trailW - 12;
      const total = items.reduce((a, it) => a + (widths.get(it.id) ?? 40) + 2, 0);
      if (total <= avail) {
        setHidden((h) => (h.size ? new Set() : h));
        return;
      }
      // Drop lowest priority (then rightmost) until it fits with the More button.
      const order = items.map((it, i) => ({ it, i })).sort((a, b) => (a.it.priority ?? 0) - (b.it.priority ?? 0) || b.i - a.i);
      const out = new Set<string>();
      let w = total + moreW;
      for (const { it } of order) {
        if (w <= avail) break;
        out.add(it.id);
        w -= (widths.get(it.id) ?? 40) + 2;
      }
      setHidden((h) => (h.size === out.size && [...out].every((x) => h.has(x)) ? h : out));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [items, variant]);

  const visible = items.filter((it) => !hidden.has(it.id));
  const overflow = items.filter((it) => hidden.has(it.id));
  const more: MenuEntry[] = overflow.map((it) => ({
    label: it.label + (it.pressed ? " ✓" : ""),
    icon: it.icon,
    disabled: it.disabled,
    onSelect: it.onSelect,
  }));

  return (
    <div ref={wrapRef} className={cx("lk-rtoolbar", className)}>
      <Toolbar aria-label={rest["aria-label"]} variant={variant} className="lk-rtoolbar__bar">
        {visible.map((it) => (
          <ToolbarButton key={it.id} label={it.label} icon={it.icon} pressed={it.pressed} disabled={it.disabled} onClick={it.onSelect} />
        ))}
        {overflow.length > 0 && (
          <DropdownMenu items={more} align="end">
            <ToolbarButton
              label={`More (${overflow.length})`}
              icon={<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="10" r="1.6" /><circle cx="10" cy="10" r="1.6" /><circle cx="15" cy="10" r="1.6" /></svg>}
            />
          </DropdownMenu>
        )}
      </Toolbar>
      {trailing && <div className="lk-rtoolbar__trail">{trailing}</div>}
      {/* Invisible copy used only for measuring natural widths. */}
      <div ref={measureRef} className="lk-rtoolbar__measure" aria-hidden="true">
        <Toolbar aria-label="measure" variant={variant}>
          {items.map((it) => (
            <span key={it.id} data-measure={it.id} style={{ display: "inline-flex" }}>
              <ToolbarButton label={it.label} icon={it.icon} tabIndex={-1} />
            </span>
          ))}
          <span data-more="" style={{ display: "inline-flex" }}>
            <ToolbarButton label="More (9)" icon={<svg viewBox="0 0 20 20" />} tabIndex={-1} />
          </span>
        </Toolbar>
      </div>
    </div>
  );
}
