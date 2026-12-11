import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { Icon } from "./icons";
import type { IconName } from "./icons";
import { CountBadge } from "./Avatar";
import { haptic } from "./haptics";
import "./nav.css";

export interface TabItem {
  id: string;
  label: string;
  icon: IconName;
  /** Number badge, or true for a dot. */
  badge?: number | boolean;
  /** Custom content instead of the icon (e.g. the user's avatar). */
  render?: (active: boolean) => ReactNode;
}

export interface TabBarProps {
  /** Tabs: id, label, icon (and filled icon), optional badge. */
  items: TabItem[];
  /** Id of the selected tab. */
  value: string;
  /** Called with the new value. */
  onValueChange: (id: string) => void;
  /** Tapping the active tab again (scroll to top, like iOS). */
  onReselect?: (id: string) => void;
  /** A raised "create" button in the middle. */
  create?: { label: string; onPress: () => void };
  /** Show labels under icons. Default false (icons only, labels for screen readers). */
  labels?: boolean;
  /** Position inside a container instead of the viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
  /** Accessible name of the navigation landmark. Default "Main". */
  label?: string;
}

/**
 * iOS-style bottom tab bar: frosted glass, filled icon for the active tab with a
 * small spring bounce, badges that pop, an optional raised create button, and
 * safe-area padding. Re-tapping the active tab calls onReselect.
 */
export function TabBar({ items, value, onValueChange, onReselect, create, labels, contained, className, label = "Main" }: TabBarProps) {
  const reduced = useReducedMotion();
  const mid = create ? Math.floor(items.length / 2) : -1;
  const render = (it: TabItem) => {
    const active = it.id === value;
    const badgeLabel = typeof it.badge === "number" && it.badge > 0 ? `, ${it.badge} new` : it.badge === true ? ", new activity" : "";
    return (
      <button
        key={it.id}
        type="button"
        className="lks-tab"
        aria-current={active ? "page" : undefined}
        aria-label={`${it.label}${badgeLabel}`}
        onClick={() => {
          haptic("selection");
          if (active) onReselect?.(it.id);
          else onValueChange(it.id);
        }}
      >
        <motion.span
          className="lks-tab__icon"
          key={active ? "on" : "off"}
          initial={reduced || !active ? false : { scale: 0.78 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 16 }}
        >
          {it.render ? it.render(active) : <Icon name={it.icon} filled={active} size={26} />}
          {it.badge ? (
            <span className="lks-tab__badge">
              <CountBadge count={typeof it.badge === "number" ? it.badge : undefined} dot={it.badge === true} />
            </span>
          ) : null}
        </motion.span>
        {labels && <span className="lks-tab__label" aria-hidden="true">{it.label}</span>}
      </button>
    );
  };
  return (
    <nav className={cx("lks-tabbar", contained && "lks-tabbar--contained", className)} aria-label={label} data-labels={labels || undefined}>
      {items.map((it, i) => (
        <span key={it.id} style={{ display: "contents" }}>
          {i === mid && create && (
            <motion.button
              type="button"
              className="lks-tab lks-tab--create"
              aria-label={create.label}
              whileTap={reduced ? undefined : { scale: 0.88 }}
              transition={{ type: "spring", stiffness: 600, damping: 26 }}
              onClick={() => {
                haptic("medium");
                create.onPress();
              }}
            >
              <span className="lks-tab__create"><Icon name="plus" size={24} strokeWidth={2.4} /></span>
            </motion.button>
          )}
          {render(it)}
        </span>
      ))}
    </nav>
  );
}

export interface LargeTitleBarProps {
  /** Page title: large at the top, collapses into the bar on scroll. */
  title: string;
  /** The scroll container that drives the collapse. */
  scrollRef: RefObject<HTMLElement | null>;
  /** Buttons on the left of the bar. */
  leading?: ReactNode;
  /** Buttons on the right of the bar. */
  trailing?: ReactNode;
  /** Extra row under the title (search field, feed tabs). Scrolls away with the title unless `stickyAccessory`. */
  accessory?: ReactNode;
  /** Keep `children` (e.g. a search field) pinned under the bar when collapsed. */
  stickyAccessory?: boolean;
  /** Slide the bar away while scrolling down, bring it back on scroll up (feeds). */
  hideOnScroll?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * iOS navigation bar with a large title. The large title is ordinary content that
 * scrolls away (so nothing below it jumps); once it has gone under the bar, the
 * small centred title fades in and the bar turns to frosted glass.
 */
export function LargeTitleBar({ title, scrollRef, leading, trailing, accessory, stickyAccessory, hideOnScroll, className }: LargeTitleBarProps) {
  const reduced = useReducedMotion();
  const { scrollY } = useScroll({ container: scrollRef as RefObject<HTMLElement> });
  const [collapsed, setCollapsed] = useState(false);
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);
  const large = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!hideOnScroll) setHidden(false);
  }, [hideOnScroll]);
  useMotionValueEvent(scrollY, "change", (y) => {
    const h = large.current?.offsetHeight ?? 44;
    setCollapsed(y > h - 6);
    if (hideOnScroll) {
      const d = y - last.current;
      if (y < 120 || d < -6) setHidden(false);
      else if (d > 6) setHidden(true);
    }
    last.current = y;
  });
  return (
    <>
      <motion.header
        className={cx("lks-navbar", className)}
        data-collapsed={collapsed || undefined}
        animate={{ y: hidden ? "-100%" : 0 }}
        transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 }}
      >
        <div className="lks-navbar__bar">
          <div className="lks-navbar__side">{leading}</div>
          <h1 className="lks-navbar__inline">{title}</h1>
          <div className="lks-navbar__side lks-navbar__side--end">{trailing}</div>
        </div>
        {accessory && stickyAccessory && <div className="lks-navbar__acc">{accessory}</div>}
      </motion.header>
      <p ref={large} className="lks-navbar__large" aria-hidden="true">
        {title}
      </p>
      {accessory && !stickyAccessory && <div className="lks-navbar__acc lks-navbar__acc--flow">{accessory}</div>}
    </>
  );
}

export interface FeedTabsProps {
  /** Tabs: id, label and an optional new-content dot. */
  tabs: Array<{ id: string; label: string; badge?: boolean }>;
  /** Id of the selected tab. */
  value: string;
  /** Called with the new value. */
  onValueChange: (id: string) => void;
  /** Accessible name, for when there is no visible label. */
  "aria-label": string;
  /** "underline" (profile tabs) or "text" (feed switcher: bold active, dim others). */
  variant?: "underline" | "text";
  /** Icons instead of words (profile grid tabs). */
  icons?: Record<string, IconName>;
  /** Extra class on the root element. */
  className?: string;
}

/** Text tabs with a sliding indicator (For You / Following; Posts / Reels / Tagged). */
export function FeedTabs({ tabs, value, onValueChange, variant = "text", icons, className, ...rest }: FeedTabsProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  return (
    <div role="tablist" aria-label={rest["aria-label"]} className={cx("lks-ftabs", className)} data-variant={variant}>
      {tabs.map((t, i) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            aria-label={icons ? t.label : undefined}
            className="lks-ftab"
            onClick={() => {
              if (!on) haptic("selection");
              onValueChange(t.id);
            }}
            onKeyDown={(e) => {
              const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
              const d = e.key === "ArrowRight" ? (rtl ? -1 : 1) : e.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
              const n = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : d ? (i + d + tabs.length) % tabs.length : -1;
              if (n < 0) return;
              e.preventDefault();
              onValueChange(tabs[n]!.id);
              refs.current[n]?.focus();
            }}
          >
            {icons?.[t.id] ? <Icon name={icons[t.id]!} filled={on} size={22} /> : <span className="lks-ftab__text" data-text={t.label}>{t.label}</span>}
            {t.badge && <span className="lks-ftab__dot" aria-hidden="true" />}
            {on && variant === "underline" && (
              <motion.span layoutId={`${id}-ind`} className="lks-ftab__ind" transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 38 }} />
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface ActionSheetAction {
  label: string;
  onSelect: () => void;
  destructive?: boolean;
  icon?: IconName;
  disabled?: boolean;
  /** Marks the current choice with a tick (e.g. the active audio route). */
  checked?: boolean;
}

export interface ActionSheetProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Small grey heading (e.g. "Unfollow Priya?"). */
  title?: string;
  /** Short explanation under the title. */
  message?: string;
  /** Buttons, top to bottom; destructive ones are red, `checked` ones ticked. */
  actions: ActionSheetAction[];
  /** Text of the separate Cancel button. Default "Cancel". */
  cancelLabel?: string;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * iOS action sheet: a stack of choices plus a separate Cancel, rising from the
 * bottom. Esc, backdrop tap or Cancel close it; focus moves in and returns.
 */
export function ActionSheet({ open, onOpenChange, title, message, actions, cancelLabel = "Cancel", contained, className }: ActionSheetProps) {
  const reduced = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const headId = useId();
  useEffect(() => {
    if (!open) return;
    back.current = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }));
    return () => {
      cancelAnimationFrame(raf);
      if (back.current?.isConnected) back.current.focus({ preventScroll: true });
    };
  }, [open]);
  const close = () => onOpenChange(false);
  return (
    <div className={cx("lks-asheetroot", contained && "lks-asheetroot--contained", className)} data-open={open || undefined}>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="lks-asheet__backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.2 }} onClick={close} />
            <motion.div
              ref={panel}
              className="lks-asheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby={title ? headId : undefined}
              aria-label={title ? undefined : "Actions"}
              initial={reduced ? { opacity: 0 } : { y: "110%" }}
              animate={reduced ? { opacity: 1 } : { y: 0 }}
              exit={reduced ? { opacity: 0 } : { y: "110%", transition: { duration: 0.22, ease: [0.32, 0.72, 0, 1] } }}
              transition={{ type: "spring", stiffness: 440, damping: 40 }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  close();
                }
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  const b = Array.from(panel.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
                  const i = b.indexOf(document.activeElement as HTMLButtonElement);
                  e.preventDefault();
                  b[(i + (e.key === "ArrowDown" ? 1 : -1) + b.length) % b.length]?.focus();
                }
                if (e.key === "Tab") {
                  const b = Array.from(panel.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
                  if (!b.length) return;
                  if (e.shiftKey && document.activeElement === b[0]) {
                    e.preventDefault();
                    b[b.length - 1]!.focus();
                  } else if (!e.shiftKey && document.activeElement === b[b.length - 1]) {
                    e.preventDefault();
                    b[0]!.focus();
                  }
                }
              }}
            >
              <div className="lks-asheet__group">
                {(title || message) && (
                  <div className="lks-asheet__head">
                    {title && <p id={headId} className="lks-asheet__title">{title}</p>}
                    {message && <p className="lks-asheet__msg">{message}</p>}
                  </div>
                )}
                {actions.map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    className="lks-asheet__btn"
                    data-destructive={a.destructive || undefined}
                    data-checked={a.checked || undefined}
                    aria-current={a.checked ? "true" : undefined}
                    disabled={a.disabled}
                    onClick={() => {
                      haptic(a.destructive ? "warning" : "light");
                      close();
                      a.onSelect();
                    }}
                  >
                    {a.icon && <Icon name={a.icon} size={20} />}
                    {a.label}
                    {a.checked && <Icon name="check" size={18} strokeWidth={2.4} className="lks-icon lks-asheet__tick" />}
                  </button>
                ))}
              </div>
              <div className="lks-asheet__group">
                <button type="button" className="lks-asheet__btn lks-asheet__cancel" onClick={close}>
                  {cancelLabel}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export interface SearchFieldProps {
  /** Search text (controlled). */
  value: string;
  /** Called with the new text on every keystroke. */
  onValueChange?: (v: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (v: string) => void;
  /** Placeholder. Default "Search". */
  placeholder?: string;
  /** Called on Enter. */
  onSubmit?: (v: string) => void;
  /** Accessible name. Default "Search". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** iOS search field: grey capsule, clear button, and a Cancel that slides in while focused. */
export function SearchField({ value, onValueChange, onChange: onChangeDeprecated, placeholder = "Search", onSubmit, label = "Search", className }: SearchFieldProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const reduced = useReducedMotion();
  const [focus, setFocus] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <form
      role="search"
      aria-label={label}
      className={cx("lks-search", className)}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value);
        input.current?.blur();
      }}
    >
      <label className="lks-search__box">
        <Icon name="search" size={17} strokeWidth={2.2} />
        <input ref={input} type="search" value={value} placeholder={placeholder} aria-label={label} enterKeyHint="search" onChange={(e) => onChange(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} onKeyDown={(e) => e.key === "Escape" && (value ? onChange("") : input.current?.blur())} />
        {value && (
          <button type="button" className="lks-search__clear" aria-label="Clear search" onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(""); input.current?.focus(); }}>
            <Icon name="close" size={11} strokeWidth={3} />
          </button>
        )}
      </label>
      <AnimatePresence initial={false}>
        {(focus || value) && (
          <motion.button
            type="button"
            className="lks-search__cancel"
            initial={reduced ? { opacity: 0 } : { opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: "auto" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, width: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 40 }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onChange("");
              input.current?.blur();
              setFocus(false);
            }}
          >
            Cancel
          </motion.button>
        )}
      </AnimatePresence>
    </form>
  );
}
