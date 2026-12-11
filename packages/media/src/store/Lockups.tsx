/**
 * Small store building blocks reused across the store screens: the app “lockup” (icon, name,
 * subtitle, action), a horizontal shelf of lockups with one Tab stop, the screenshot gallery with
 * its lightbox, and clamped text with “more”.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cx, useReducedMotion } from "@lib/react";
import { MediaIcon } from "../icons";
import { Announcer, focusItem, useAnnouncer, useModalFocus, useMounted, useRove } from "../browse/shared";
import { AppIcon, appSpoken, InBounds, type StoreApp, type StoreScreenshot } from "./shared";

/* ================================================================== lockup */

/** Props for `AppLockup`. */
export interface AppLockupProps {
  /** The app. */
  app: StoreApp;
  /** Opens the app's page. Without it the name is plain text. */
  onSelect?: (app: StoreApp) => void;
  /** Trailing action (usually a `GetButton`). */
  action?: ReactNode;
  /** Icon edge in px. Default 56. */
  iconSize?: number;
  /** Second line. Default the app's subtitle, then its category. */
  detail?: ReactNode;
  /** Leading rank number (charts). */
  rank?: number;
  /** Put `data-rove` on the main button and the action (for rows and grids using `useRove`). */
  rove?: { key: string; tabIndex: number; actionTabIndex?: number };
  /** Currency / locale for the spoken price. */
  currency?: string;
  /** Locale for the spoken price. */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Icon, name and subtitle as one button (named with the full app summary), plus a trailing action. */
export function AppLockup({ app, onSelect, action, iconSize = 56, detail, rank, rove, currency, locale, className }: AppLockupProps) {
  const act = useRef<HTMLDivElement>(null);
  // Put the action's own button in the row's arrow order (it renders its own <button>).
  useEffect(() => {
    if (!rove) return;
    act.current?.querySelectorAll<HTMLElement>("button, a[href], input").forEach((b) => {
      b.setAttribute("data-rove", `${rove.key}~act`);
      b.tabIndex = rove.actionTabIndex ?? -1;
    });
  });
  const sub = detail ?? app.subtitle ?? app.category;
  const inner = (
    <>
      {rank != null && <span className="lkm-lock__rank" aria-hidden="true">{rank}</span>}
      <AppIcon app={app} size={iconSize} />
      <span className="lkm-lock__text" aria-hidden="true">
        <span className="lkm-lock__name">{app.name}</span>
        {sub && <span className="lkm-lock__sub">{sub}</span>}
      </span>
      <span className="lk-sr-only">{rank != null ? `Rank ${rank}: ` : ""}{appSpoken(app, { currency, locale })}</span>
    </>
  );
  return (
    <div className={cx("lkm-lock", className)} data-rank={rank != null || undefined} style={{ "--icon": `${iconSize}px` } as CSSProperties}>
      {onSelect ? (
        <button type="button" className="lkm-lock__main" data-rove={rove?.key} tabIndex={rove?.tabIndex} onClick={() => onSelect(app)}>
          {inner}
        </button>
      ) : (
        <div className="lkm-lock__main">{inner}</div>
      )}
      {action && (
        <div ref={act} className="lkm-lock__act">
          {action}
        </div>
      )}
    </div>
  );
}

/* ================================================================== shelf */

/** Props for `AppShelf`. */
export interface AppShelfProps {
  /** Shelf heading. */
  title: string;
  /** Apps in order. */
  apps: StoreApp[];
  /** Opens an app. */
  onSelect?: (app: StoreApp) => void;
  /** Trailing action per app (usually a `GetButton`). */
  renderAction?: (app: StoreApp) => ReactNode;
  /** “See All”. Omit to hide. */
  onSeeAll?: () => void;
  /** Rows of lockups per column (App Store shows 3). Default 3. */
  rows?: number;
  /** Heading level. Default 2. */
  headingLevel?: 2 | 3 | 4;
  /** Currency for spoken prices. */
  currency?: string;
  /** Locale for spoken prices. */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A horizontally scrolling shelf of lockups in columns of `rows`, like the store's “You might also
 * like”. One Tab stop; arrow keys move by position (actions included), Home/End jump.
 */
export function AppShelf({ title, apps, onSelect, renderAction, onSeeAll, rows = 3, headingLevel = 2, currency, locale, className }: AppShelfProps) {
  const hid = useId();
  const H = `h${headingLevel}` as "h2";
  const rove = useRove<HTMLDivElement>(apps.flatMap((a) => (renderAction ? [a.id, `${a.id}~act`] : [a.id])), { mode: "grid" });
  if (!apps.length) return null;
  return (
    <section className={cx("lkm-ashelf", className)} aria-labelledby={hid} data-lkm-row="">
      <div className="lkm-ashelf__head">
        <H id={hid} className="lkm-sec__h">{title}</H>
        {onSeeAll && (
          <button type="button" className="lkm-seeall" onClick={onSeeAll}>
            See All<span className="lk-sr-only"> {title}</span>
          </button>
        )}
      </div>
      <div ref={rove.ref} className="lkm-ashelf__scroll" tabIndex={-1} style={{ "--rows": rows } as CSSProperties} onFocus={rove.onFocus} onKeyDown={rove.onKeyDown} role="list" aria-label={title}>
        {apps.map((a) => (
          <div role="listitem" key={a.id} className="lkm-ashelf__item">
            <AppLockup app={a} onSelect={onSelect} action={renderAction?.(a)} rove={{ key: a.id, tabIndex: rove.tabIndex(a.id), actionTabIndex: rove.tabIndex(`${a.id}~act`) }} iconSize={56} currency={currency} locale={locale} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ================================================================== clamped text */

/** Props for `ExpandableText`. */
export interface ExpandableTextProps {
  /** The text (newlines become paragraphs). */
  text: string;
  /** Lines shown before “more”. Default 3. */
  lines?: number;
  /** What the “more” button reads after “more” (“of the description”). */
  moreLabel?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Text clamped to a few lines with a “more” button that only shows when it is actually cut. */
export function ExpandableText({ text, lines = 3, moreLabel = "of the description", className }: ExpandableTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [clamped, setClamped] = useState(false);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const m = () => setClamped(el.scrollHeight > el.clientHeight + 2);
    m();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(m) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [text, open]);
  return (
    <div className={cx("lkm-xtext", className)}>
      <div ref={ref} id={id} className="lkm-xtext__body" data-open={open || undefined} style={{ "--lines": lines } as CSSProperties}>
        {text.split(/\n+/).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {(clamped || open) && (
        <button type="button" className="lkm-link lkm-xtext__more" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          {open ? "less" : "more"}
          <span className="lk-sr-only"> {moreLabel}</span>
        </button>
      )}
    </div>
  );
}

/* ================================================================== screenshots */

/** Props for `ScreenshotGallery`. */
export interface ScreenshotGalleryProps {
  /** Screenshots in order (phone and tablet ones may be mixed; pass the kind to show). */
  shots: StoreScreenshot[];
  /** App name for the names (“Screenshot 2 of 6, Lumen Notes”). */
  appName: string;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, an app window) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A horizontal strip of screenshots in phone or tablet frames (scroll-snap; one Tab stop, ←/→,
 * Home/End). Enter or a tap opens the lightbox: a modal with the shot large, Previous/Next, ←/→,
 * a counter and Esc; focus returns to the shot you were on.
 */
export function ScreenshotGallery({ shots, appName, contained, className }: ScreenshotGalleryProps) {
  const keys = shots.map((_, i) => String(i));
  const rove = useRove<HTMLUListElement>(keys);
  const [open, setOpen] = useState<number | null>(null);
  if (!shots.length) return <p className="lkm-shots__none">No screenshots yet.</p>;
  return (
    <div className={cx("lkm-shots", className)}>
      <ul ref={rove.ref} className="lkm-shots__strip" aria-label={`Screenshots of ${appName}`} onFocus={rove.onFocus} onKeyDown={rove.onKeyDown} tabIndex={-1}>
        {shots.map((s, i) => (
          <li key={i} className="lkm-shot" data-kind={s.kind ?? "phone"}>
            <button type="button" className="lkm-shot__btn" data-rove={String(i)} tabIndex={rove.tabIndex(String(i))} onClick={() => setOpen(i)}>
              <img src={s.src} alt="" loading={i < 3 ? "eager" : "lazy"} decoding="async" draggable={false} />
              <span className="lk-sr-only">{`Screenshot ${i + 1} of ${shots.length}${s.alt ? `: ${s.alt}` : ""}. Open larger`}</span>
            </button>
          </li>
        ))}
      </ul>
      {open != null && <Lightbox shots={shots} index={open} onIndex={setOpen} appName={appName} contained={contained} onClose={() => setOpen(null)} returnTo={() => rove.ref.current?.querySelector<HTMLElement>(`[data-rove="${rove.active}"]`)} />}
    </div>
  );
}

function Lightbox({ shots, index, onIndex, appName, contained, onClose, returnTo }: { shots: StoreScreenshot[]; index: number; onIndex: (i: number) => void; appName: string; contained?: boolean; onClose: () => void; returnTo: () => HTMLElement | null | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const reduced = useReducedMotion();
  const hid = useId();
  const [msg, say] = useAnnouncer();
  useModalFocus(ref, contained || mounted, onClose, returnTo);
  const s = shots[index]!;
  const go = (d: number) => {
    const n = Math.max(0, Math.min(shots.length - 1, index + d));
    if (n === index) return;
    onIndex(n);
    say(`Screenshot ${n + 1} of ${shots.length}`);
  };
  // Keep the strip's Tab stop on the shot being viewed, so focus returns there.
  useEffect(() => {
    const strip = returnTo()?.closest("ul");
    const target = strip?.querySelector<HTMLElement>(`[data-rove="${index}"]`);
    if (target) {
      strip?.querySelectorAll<HTMLElement>("[data-rove]").forEach((b) => (b.tabIndex = b === target ? 0 : -1));
    }
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps
  const box = (
    <div className="lkm-lbx" data-contained={contained || undefined} data-still={reduced || undefined}>
      <div className="lkm-lbx__bg" aria-hidden="true" onClick={onClose} />
      <div
        ref={ref}
        className="lkm-lbx__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={hid}
        tabIndex={-1}
        onKeyDown={(e) => {
          const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
          if (e.key === "ArrowRight") (e.preventDefault(), go(rtl ? -1 : 1));
          else if (e.key === "ArrowLeft") (e.preventDefault(), go(rtl ? 1 : -1));
        }}
      >
        <div className="lkm-lbx__bar">
          <h2 id={hid} className="lkm-lbx__t">
            {appName} <span>{index + 1} of {shots.length}</span>
          </h2>
          <button type="button" className="lkm-lbx__x" aria-label="Close" data-autofocus="" onClick={onClose}>
            <MediaIcon name="close" size={22} />
          </button>
        </div>
        <figure className="lkm-lbx__fig" data-kind={s.kind ?? "phone"}>
          <img key={index} src={s.src} alt={s.alt ?? `Screenshot ${index + 1} of ${appName}`} draggable={false} />
        </figure>
        <div className="lkm-lbx__nav">
          <button type="button" className="lkm-lbx__n" disabled={index === 0} onClick={() => go(-1)} aria-label="Previous screenshot">
            <MediaIcon name="chevronLeft" size={24} className="lkm-flip" />
          </button>
          <span className="lkm-lbx__dots" aria-hidden="true">
            {shots.map((_, i) => (
              <span key={i} data-on={i === index || undefined} />
            ))}
          </span>
          <button type="button" className="lkm-lbx__n" disabled={index === shots.length - 1} onClick={() => go(1)} aria-label="Next screenshot">
            <MediaIcon name="chevronRight" size={24} className="lkm-flip" />
          </button>
        </div>
        <Announcer message={msg} />
      </div>
    </div>
  );
  if (contained) return <InBounds contained>{box}</InBounds>;
  return mounted ? createPortal(box, document.body) : null;
}

/** Focuses a lockup by app id inside `root` (to return focus after closing a page). */
export function focusLockup(root: ParentNode | null | undefined, id: string) {
  focusItem(root?.querySelector<HTMLElement>(`[data-rove="${typeof CSS !== "undefined" ? CSS.escape(id) : id}"]`));
}
