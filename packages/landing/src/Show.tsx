import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Marquee, cx, useReducedMotion } from "@aadi-ui/react";
import { PlayIcon } from "@aadi-ui/icons";
import { Actions, Heading, Pic, type LandingAction, type LandingImage, type Level } from "./shared";
import "./landing.css";

export interface LogoStripProps {
  /** Who. Without a picture the name is set as text. */
  logos: { name: string; src?: string; href?: string }[];
  /** Line above ("Used every day by"). Also names the list. */
  title: string;
  /** Slide slowly when there are many. Off by default; never with Reduce Motion. */
  moving?: boolean;
  className?: string;
}
/** Customers or partners in one quiet row, all in one colour so none shouts. */
export function LogoStrip({ logos, title, moving, className }: LogoStripProps) {
  const id = useId(), reduced = useReducedMotion();
  const items = logos.map((l) => { const c = l.src ? <img src={l.src} alt={l.name} loading="lazy" /> : <span>{l.name}</span>; return <li key={l.name}>{l.href ? <a href={l.href}>{c}</a> : c}</li>; });
  if (!logos.length) return null;
  return <section className={cx("lkl-logos", className)} aria-labelledby={id}><p id={id}>{title}</p>{moving && !reduced && logos.length > 4 ? <Marquee gap={56} aria-label={title}>{items}</Marquee> : <ul>{items}</ul>}</section>;
}

export interface FeatureRow {
  title: string;
  text: ReactNode;
  image?: LandingImage;
  /** Anything in place of the picture. */
  media?: ReactNode;
  /** Short facts under the text. */
  points?: string[];
  action?: LandingAction;
}
export interface FeatureRowsProps {
  rows: FeatureRow[];
  /** Swap sides on every other row. Default true. */
  alternate?: boolean;
  /** Heading level. Default 3. */
  level?: Level;
  className?: string;
}
/** Words beside a picture, one point per row. On phones the words always come first. */
export function FeatureRows({ rows, alternate = true, level = 3, className }: FeatureRowsProps) {
  return <div className={cx("lkl-rows", className)} data-alt={alternate || undefined}>{rows.map((r) => <article key={r.title} data-bare={!r.image && !r.media ? "" : undefined}><div><Heading level={level}>{r.title}</Heading><div className="lkl-rows__text">{typeof r.text === "string" ? <p>{r.text}</p> : r.text}</div>{!!r.points?.length && <ul>{r.points.map((p) => <li key={p}>{p}</li>)}</ul>}{r.action && <Actions actions={[r.action]} />}</div>{(r.media || r.image) && <div className="lkl-rows__media">{r.media ?? <Pic image={r.image!} />}</div>}</article>)}</div>;
}

export interface FeatureTab {
  id: string;
  /** Short name of the tab. */
  title: string;
  text: ReactNode;
  image?: LandingImage;
  media?: ReactNode;
}
export interface FeatureTabsProps {
  tabs: FeatureTab[];
  /** Accessible name of the tab list. */
  label: string;
  /** First tab shown. Default the first. */
  defaultValue?: string;
  className?: string;
}
/** One feature at a time, chosen from a list. It never moves on by itself. */
export function FeatureTabs({ tabs, label, defaultValue, className }: FeatureTabsProps) {
  const [cur, setCur] = useState(defaultValue ?? tabs[0]?.id), id = useId(), list = useRef<HTMLDivElement>(null);
  const at = Math.max(0, tabs.findIndex((t) => t.id === cur));
  const key = (e: KeyboardEvent) => {
    const n = tabs.length, to = e.key === "ArrowDown" || e.key === "ArrowRight" ? (at + 1) % n : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (at + n - 1) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault(); setCur(tabs[to]!.id); (list.current?.children[to] as HTMLElement | undefined)?.focus();
  };
  if (!tabs.length) return null;
  return (
    <div className={cx("lkl-tabs", className)}>
      <div ref={list} role="tablist" aria-label={label} onKeyDown={key}>{tabs.map((t, i) => <button key={t.id} type="button" role="tab" id={`${id}-t${i}`} aria-selected={i === at} aria-controls={`${id}-p${i}`} tabIndex={i === at ? 0 : -1} onClick={() => setCur(t.id)}>{t.title}</button>)}</div>
      <div className="lkl-tabs__panels">{tabs.map((t, i) => <div key={t.id} role="tabpanel" id={`${id}-p${i}`} aria-labelledby={`${id}-t${i}`} tabIndex={0} hidden={i !== at}><div className="lkl-tabs__text">{typeof t.text === "string" ? <p>{t.text}</p> : t.text}</div>{(t.media || t.image) && <div className="lkl-tabs__media">{t.media ?? <Pic image={t.image!} />}</div>}</div>)}</div>
    </div>
  );
}

export interface HowItWorksProps {
  /** Steps in order. */
  steps: { title: string; text: ReactNode; image?: LandingImage }[];
  /** Heading level. Default 3. */
  level?: Level;
  className?: string;
}
/** What happens, in order. Numbered because the order matters. */
export function HowItWorks({ steps, level = 3, className }: HowItWorksProps) {
  return <ol className={cx("lkl-how", className)}>{steps.map((x) => <li key={x.title}>{x.image && <Pic image={x.image} />}<Heading level={level}>{x.title}</Heading><div>{typeof x.text === "string" ? <p>{x.text}</p> : x.text}</div></li>)}</ol>;
}

export interface BeforeAfterProps {
  before: LandingImage;
  after: LandingImage;
  /** Words on the pictures. Default "Before" and "After". */
  labels?: { before: string; after: string };
  /** What's being compared; names the slider. */
  label: string;
  /** Where the divider starts, 0–100. Default 50. */
  defaultPosition?: number;
  /** Width divided by height. Default 1.6. */
  ratio?: number;
  className?: string;
}
/** Two pictures under one divider. It's a native slider, so arrow keys and screen readers work. */
export function BeforeAfter({ before, after, labels = { before: "Before", after: "After" }, label, defaultPosition = 50, ratio = 1.6, className }: BeforeAfterProps) {
  const [v, setV] = useState(Math.max(0, Math.min(100, defaultPosition)));
  return (
    <div className={cx("lkl-ba", className)} dir="ltr" style={{ aspectRatio: ratio, "--_x": `${v}%` } as React.CSSProperties}>
      <Pic image={after} /><div className="lkl-ba__top"><Pic image={before} /></div>
      <span data-side="before" data-gone={v < 14 || undefined}>{labels.before}</span><span data-side="after" data-gone={v > 86 || undefined}>{labels.after}</span>
      <i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5" /></svg></i>
      <input type="range" min={0} max={100} value={v} aria-label={label} aria-valuetext={`${v}% ${labels.before}, ${100 - v}% ${labels.after}`} onChange={(e) => setV(+e.target.value)} />
    </div>
  );
}

export interface VideoEmbedProps {
  /** What the video is; names the button and the player. */
  title: string;
  /** Still picture before it plays. */
  poster: LandingImage;
  /** Video file. */
  src?: string;
  /** YouTube video id. Uses the no-cookie address. */
  youtube?: string;
  /** Subtitles file (.vtt) for `src`. */
  captions?: { src: string; lang: string; label: string };
  /** Length, shown on the poster ("2 min"). */
  length?: string;
  /** Width divided by height. Default 16/9. */
  ratio?: number;
  /** Text before the title in the button's name. Default "Play". */
  playLabel?: string;
  className?: string;
}
/** A poster with a play button. Nothing is fetched from anyone until it's pressed. */
export function VideoEmbed({ title, poster, src, youtube, captions, length, ratio = 16 / 9, playLabel = "Play", className }: VideoEmbedProps) {
  const [on, setOn] = useState(false), yt = youtube && /^[\w-]{6,20}$/.test(youtube) ? youtube : null, can = !!(src || yt);
  return (
    <div className={cx("lkl-video", className)} style={{ aspectRatio: ratio }}>
      {on && src ? <video src={src} poster={poster.src} controls autoPlay playsInline aria-label={title} ref={(v) => v?.focus()}>{captions && <track kind="captions" src={captions.src} srcLang={captions.lang} label={captions.label} default />}</video>
        : on && yt ? <iframe src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen ref={(f) => f?.focus()} />
        : <><Pic image={{ ...poster, alt: can ? "" : poster.alt }} />{can && <button type="button" aria-label={`${playLabel}: ${title}${length ? `, ${length}` : ""}`} onClick={() => setOn(true)}><span aria-hidden="true"><PlayIcon size={28} variant="filled" /></span>{length && <small aria-hidden="true">{length}</small>}</button>}</>}
    </div>
  );
}
