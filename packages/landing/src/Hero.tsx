import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { cx, inertAttr } from "@aadi-ui/react";
import { ActionLink, Actions, Heading, Pic, type LandingAction, type LandingImage, type Level } from "./shared";
import "./landing.css";

export interface SectionHeadingProps {
  title: ReactNode;
  /** One or two sentences under it. */
  text?: ReactNode;
  /** Heading level. Default 2. */
  level?: Level;
  /** "start" (default) or "center". */
  align?: "start" | "center";
  actions?: LandingAction[];
  /** Id for the heading, so a section can point to it. */
  id?: string;
  className?: string;
}
/** Title and a line of text that opens a section. */
export function SectionHeading({ title, text, level = 2, align = "start", actions, id, className }: SectionHeadingProps) {
  return <div className={cx("lkl-head", className)} data-align={align}><Heading level={level} id={id}>{title}</Heading>{text && <p>{text}</p>}<Actions actions={actions} center={align === "center"} /></div>;
}

export interface HeroProps {
  /** The one thing you do, in plain words. Long ones step down in size. */
  title: string;
  text?: ReactNode;
  /** One or two actions. */
  actions?: LandingAction[];
  /** Small line under the actions ("Free for 14 days. No card needed."). */
  note?: ReactNode;
  /** "split" puts the picture beside the words, "stack" below them, "cover" behind them. Default "split". */
  layout?: "split" | "stack" | "cover";
  /** Picture. */
  image?: LandingImage;
  /** Anything else in place of the picture: a live component, a video. */
  media?: ReactNode;
  /** Heading level. Default 1. Use 2 if the page already has an h1. */
  level?: Level;
  /** Which part of a cover picture to keep in view ("50% 20%"). */
  focus?: string;
  children?: ReactNode;
  className?: string;
}
/**
 * The top of a page. The words are in the HTML at full strength from the first
 * paint, and a cover picture is darkened just enough behind them to stay readable.
 */
export function Hero({ title, text, actions, note, layout = "split", image, media, level = 1, focus, children, className }: HeroProps) {
  const id = useId(), n = [...title].length, has = !!(media || image);
  return (
    <section className={cx("lkl-hero", className)} data-layout={has ? layout : "stack"} data-size={n > 72 ? "s" : n > 40 ? "m" : "l"} aria-labelledby={id}>
      {layout === "cover" && has && <div className="lkl-hero__cover" style={{ "--_focus": focus } as CSSProperties}>{media ?? <Pic image={image!} eager />}</div>}
      <div className="lkl-hero__words"><Heading level={level} id={id}>{title}</Heading>{text && <p className="lkl-hero__text">{text}</p>}<Actions actions={actions} center={layout === "stack" || !has} />{note && <p className="lkl-hero__note">{note}</p>}{children}</div>
      {layout !== "cover" && has && <div className="lkl-hero__media">{media ?? <Pic image={image!} eager />}</div>}
    </section>
  );
}

export interface CallToActionProps {
  title: ReactNode;
  text?: ReactNode;
  actions?: LandingAction[];
  /** Picture behind it. */
  image?: LandingImage;
  /** Heading level. Default 2. */
  level?: Level;
  /** Anything under the text, such as a sign-up form. */
  children?: ReactNode;
  className?: string;
}
/** The closing ask: one line, one action. */
export function CallToAction({ title, text, actions, image, level = 2, children, className }: CallToActionProps) {
  const id = useId();
  return <section className={cx("lkl-cta", className)} data-image={image ? "" : undefined} aria-labelledby={id}>{image && <div className="lkl-hero__cover"><Pic image={image} /></div>}<div><Heading level={level} id={id}>{title}</Heading>{text && <p>{text}</p>}<Actions actions={actions} center />{children}</div></section>;
}

export interface LandingHeaderProps {
  /** Your name or logo. */
  brand: ReactNode;
  /** Address of the brand link. Default "/". */
  brandHref?: string;
  links?: { label: string; href: string; current?: boolean }[];
  /** The main action, always visible. */
  action?: LandingAction;
  /** Sit over a cover hero: see-through at the top, solid once scrolled. */
  over?: boolean;
  /** Stay at the top while scrolling. Default true. */
  sticky?: boolean;
  /** Names of the menu button. */
  labels?: Partial<{ menu: string; close: string; nav: string }>;
  className?: string;
}
/** A page header that folds its links into a menu when they no longer fit. */
export function LandingHeader({ brand, brandHref = "/", links = [], action, over, sticky = true, labels, className }: LandingHeaderProps) {
  const [open, setOpen] = useState(false), [away, setAway] = useState(false), id = useId();
  const mark = useRef<HTMLSpanElement>(null), root = useRef<HTMLElement>(null), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!mark.current || !over) return; const o = new IntersectionObserver(([e]) => setAway(!e!.isIntersecting)); o.observe(mark.current); return () => o.disconnect(); }, [over]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const out = (e: globalThis.PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", key); document.addEventListener("pointerdown", out);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", out); };
  }, [open]);
  return (
    <>
      <span ref={mark} className="lkl-mark" aria-hidden="true" />
      <header ref={root} className={cx("lkl-header", className)} data-over={over || undefined} data-solid={!over || away || open || undefined} data-sticky={sticky || undefined}>
        <div>
          <a className="lkl-header__brand" href={brandHref}>{brand}</a>
          {links.length > 0 && <nav id={id} aria-label={labels?.nav ?? "Main"} data-open={open || undefined}>{links.map((l) => <a key={l.href + l.label} href={l.href} aria-current={l.current ? "page" : undefined} onClick={() => setOpen(false)}>{l.label}</a>)}</nav>}
          {action && <ActionLink action={action} size="md" />}
          {links.length > 0 && <button ref={btn} type="button" className="lkl-header__menu" aria-expanded={open} aria-controls={id} aria-label={open ? labels?.close ?? "Close menu" : labels?.menu ?? "Menu"} onClick={() => setOpen(!open)}><svg viewBox="0 0 24 24" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}</svg></button>}
        </div>
      </header>
    </>
  );
}

export interface StickyCtaProps {
  action: LandingAction;
  /** Short text beside the button ("From ₹3,200 a night"). */
  text?: ReactNode;
  /** The main button's section: the bar shows once this has scrolled away. */
  after: RefObject<Element | null>;
  /** The bar goes again when this is on screen, e.g. the footer. */
  until?: RefObject<Element | null>;
  className?: string;
}
/** Keeps the main action in reach on phones, only while the real one is off screen. */
export function StickyCta({ action, text, after, until, className }: StickyCtaProps) {
  const [past, setPast] = useState(false), [end, setEnd] = useState(false);
  useEffect(() => {
    const a = after.current, u = until?.current;
    if (!a) return;
    const o = new IntersectionObserver((es) => es.forEach((e) => (e.target === a ? setPast(!e.isIntersecting && e.boundingClientRect.top < 0) : setEnd(e.isIntersecting))));
    o.observe(a); if (u) o.observe(u);
    return () => o.disconnect();
  }, [after, until]);
  const on = past && !end;
  return <div className={cx("lkl-sticky", className)} data-on={on || undefined} aria-hidden={!on || undefined} {...inertAttr(!on)}>{text && <span>{text}</span>}<ActionLink action={action} size="md" /></div>;
}
