import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@aadi-ui/react";
import { ChevronLeftIcon, ChevronRightIcon } from "@aadi-ui/icons";
import { Heading, Pic, initials, type LandingImage, type Level } from "./shared";
import "./landing.css";

export interface StatBandProps {
  stats: {
    /** The number as it should read ("1.2 lakh", "98%"). */
    value: string;
    /** What it counts. */
    label: ReactNode;
    /** Where it comes from ("Our records, March 2026"). */
    source?: string;
  }[];
  className?: string;
}
/** A few numbers that matter, each with room to say where it comes from. */
export function StatBand({ stats, className }: StatBandProps) {
  return <dl className={cx("lkl-stats", className)}>{stats.map((x) => <div key={x.value + String(x.label)}><dt>{x.label}</dt><dd>{x.value}</dd>{x.source && <dd className="lkl-stats__src">{x.source}</dd>}</div>)}</dl>;
}

export interface Testimonial {
  id: string;
  /** Their words, unedited. */
  quote: string;
  name: string;
  /** Who they are to you ("Runs a coaching class in Haldwani"). */
  role?: string;
  photo?: string;
  /** Where the original is. */
  source?: { label: string; href: string };
  /** Language of the quote when it isn't the page's. */
  lang?: string;
}
export interface TestimonialsProps {
  items: Testimonial[];
  /** "wall" (default) fits quotes of any length together; "row" slides sideways. One quote alone is always set large. */
  layout?: "wall" | "row";
  /** Accessible name. Default "What people say". */
  label?: string;
  /** Words, to translate them. */
  labels?: Partial<{ more: string; less: string; previous: string; next: string }>;
  className?: string;
}
/** People's words with their name and, if you have it, a link to the original. */
export function Testimonials({ items, layout = "wall", label = "What people say", labels, className }: TestimonialsProps) {
  const T = { more: "Read all of it", less: "Show less", previous: "Previous", next: "Next", ...labels };
  const row = useRef<HTMLUListElement>(null), [ends, setEnds] = useState([true, false]), slide = layout === "row" && items.length > 1;
  useEffect(() => {
    const el = row.current;
    if (!el || !slide) return;
    const f = () => { const x = Math.abs(el.scrollLeft); setEnds([x < 4, x + el.clientWidth > el.scrollWidth - 4]); };
    f(); el.addEventListener("scroll", f, { passive: true });
    const ro = new ResizeObserver(f); ro.observe(el);
    return () => { el.removeEventListener("scroll", f); ro.disconnect(); };
  }, [slide, items.length]);
  const go = (d: number) => { const el = row.current, c = el?.firstElementChild as HTMLElement | null; if (el && c) el.scrollBy({ left: d * (c.offsetWidth + 16) * (getComputedStyle(el).direction === "rtl" ? -1 : 1), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  if (!items.length) return null;
  return (
    <div className={cx("lkl-quotes", className)} data-layout={items.length === 1 ? "one" : layout} role="group" aria-label={label}>
      <ul ref={row} {...(slide ? { tabIndex: 0, "aria-label": label } : null)}>{items.map((t) => <li key={t.id}><Quote t={t} T={T} big={items.length === 1} /></li>)}</ul>
      {slide && !(ends[0] && ends[1]) && <div className="lkl-quotes__nav"><button type="button" aria-label={T.previous} disabled={ends[0]} onClick={() => go(-1)}><ChevronLeftIcon size={18} weight="bold" /></button><button type="button" aria-label={T.next} disabled={ends[1]} onClick={() => go(1)}><ChevronRightIcon size={18} weight="bold" /></button></div>}
    </div>
  );
}
function Quote({ t, T, big }: { t: Testimonial; T: { more: string; less: string }; big: boolean }) {
  const [open, setOpen] = useState(false), [bad, setBad] = useState(false), long = !big && [...t.quote].length > 340;
  return (
    <figure>
      <blockquote lang={t.lang} data-fold={(long && !open) || undefined}><p>{t.quote}</p></blockquote>
      {long && <button type="button" className="lkl-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? T.less : T.more}</button>}
      <figcaption><span className="lkl-face" aria-hidden="true">{t.photo && !bad ? <img src={t.photo} alt="" loading="lazy" onError={() => setBad(true)} /> : initials(t.name)}</span><span><b>{t.name}</b>{t.role && <small>{t.role}</small>}{t.source && <a href={t.source.href} target="_blank" rel="noopener noreferrer">{t.source.label}<span className="lk-sr-only"> (opens in a new tab)</span></a>}</span></figcaption>
    </figure>
  );
}

export interface TeamGridProps {
  people: { name: string; role: string; photo?: LandingImage; text?: string; href?: string }[];
  /** Heading level of each name. Default 3. */
  level?: Level;
  className?: string;
}
/** Who's behind it. People without a photo get their initials at the same size. */
export function TeamGrid({ people, level = 3, className }: TeamGridProps) {
  return <ul className={cx("lkl-team", className)}>{people.map((p) => <li key={p.name}>{p.photo ? <Pic image={p.photo} /> : <span className="lkl-pic lkl-team__none" aria-hidden="true">{initials(p.name)}</span>}<Heading level={level}>{p.href ? <a href={p.href}>{p.name}</a> : p.name}</Heading><p>{p.role}</p>{p.text && <p className="lkl-team__text">{p.text}</p>}</li>)}</ul>;
}
