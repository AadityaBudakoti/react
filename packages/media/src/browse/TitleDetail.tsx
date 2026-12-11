/**
 * TitleDetail: the title page. Hero backdrop, title, maturity, year, runtime or seasons, quality
 * badges, synopsis with "more", cast and crew, genres, Play/Resume, My List, rating, Share and
 * tabs for Episodes, Trailers & more and More like this. Opens as a page or as a modal whose
 * artwork morphs from the card that opened it (motion `layoutId`).
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { springs } from "@aadi-ui/core";
import { Tab, TabList, TabPanel, Tabs, cx, useReducedMotion } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { CardArt, plainArt } from "./Rows";
import { MaturityBadge, MyListButton, QualityBadges, RatingButtons, type TitleRating } from "./TitleBits";
import { focusItem, lengthText, placeholderColor, titleSpoken, useModalFocus, useMounted, useRove, type BrowseTitle } from "./shared";

/** Props for `TitleDetail`. */
export interface TitleDetailProps {
  /** The title to show. */
  title: BrowseTitle;
  /** "modal" (default): a dialog over the page; "page": in the flow. */
  mode?: "modal" | "page";
  /** Shown (modal). */
  open?: boolean;
  /** Called with false on Close, Escape and backdrop click (modal). */
  onOpenChange?: (open: boolean) => void;
  /** Morph id from the card or hero that opened it (`SelectInfo.layoutId`). */
  layoutId?: string;
  /** Fill the nearest positioned ancestor instead of the viewport (modal inside a frame). */
  contained?: boolean;
  /** Play / Resume. */
  onPlay?: (title: BrowseTitle) => void;
  /** Main button text. Default "Play"; e.g. "Resume S2 · E4". */
  playLabel?: string;
  /** Progress of the resume point, 0–1 (draws a thin bar and reads "30% watched"). */
  progress?: number;
  /** Small line under the play button ("24 min left"). */
  playNote?: string;
  /** In My List. */
  inMyList?: boolean;
  /** Called with the new My List state. Omit to hide the button. */
  onMyListChange?: (inList: boolean) => void;
  /** Rating (thumbs). */
  rating?: TitleRating;
  /** Called with the new rating. Omit to hide rating. */
  onRatingChange?: (rating: TitleRating) => void;
  /** Share. Omit to hide the button. */
  onShare?: (title: BrowseTitle) => void;
  /** Episode list (usually an `EpisodeList`). Adds the Episodes tab. */
  episodes?: ReactNode;
  /** Trailers and extras (Trailers & more tab). */
  extras?: BrowseTitle[];
  /** Plays an extra. */
  onPlayExtra?: (extra: BrowseTitle) => void;
  /** More like this (tab). */
  moreLikeThis?: BrowseTitle[];
  /** Opens another title from More like this. */
  onSelect?: (title: BrowseTitle) => void;
  /** Extra content under the actions (a `RentBuy`, a `RemindMeButton`…). */
  actions?: ReactNode;
  /** Extra class on the panel. */
  className?: string;
}

function Synopsis({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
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
    <div className="lkm-td__syn">
      <p ref={ref} id={id} data-open={open || undefined}>{text}</p>
      {(clamped || open) && (
        <button type="button" className="lkm-link" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          {open ? "less" : "more"}
          <span className="lk-sr-only"> of the synopsis</span>
        </button>
      )}
    </div>
  );
}

function People({ label, names, max = 4 }: { label: string; names?: string[]; max?: number }) {
  const [all, setAll] = useState(false);
  if (!names?.length) return null;
  const shown = all ? names : names.slice(0, max);
  return (
    <p className="lkm-td__people">
      <span className="lkm-td__k">{label}: </span>
      {shown.join(", ")}
      {names.length > max && (
        <>
          {" "}
          <button type="button" className="lkm-link" aria-expanded={all} onClick={() => setAll((a) => !a)}>
            {all ? "fewer" : `+${names.length - max} more`}
          </button>
        </>
      )}
    </p>
  );
}

/** A grid of small cards (More like this, extras) with one Tab stop and arrow keys. */
function TitleGrid({ items, onPick, variant, label }: { items: BrowseTitle[]; onPick?: (t: BrowseTitle) => void; variant: "poster" | "landscape"; label: string }) {
  const rove = useRove<HTMLUListElement>(items.map((t) => t.id), { mode: "grid" });
  if (!items.length) return <p className="lkm-shelf__empty">Nothing to show yet.</p>;
  return (
    <ul ref={rove.ref} className="lkm-tgrid" data-variant={variant} aria-label={label} onFocus={rove.onFocus} onKeyDown={rove.onKeyDown}>
      {items.map((t) => (
        <li key={t.id}>
          <button type="button" className="lkm-card" data-variant={variant} data-rove={t.id} tabIndex={rove.tabIndex(t.id)} onClick={() => onPick?.(t)}>
            <span className="lkm-card__art">
              <CardArt title={variant === "landscape" ? plainArt(t) : t} variant={variant} />
              {variant === "landscape" && (
                <span className="lkm-cw__play" aria-hidden="true">
                  <span><MediaIcon name="play" size={20} /></span>
                </span>
              )}
            </span>
            {variant === "landscape" && (
              <span className="lkm-cw__meta" aria-hidden="true">
                <span className="lkm-cw__t">{t.title}</span>
                <span className="lkm-cw__s">{lengthText(t)}</span>
              </span>
            )}
            <span className="lk-sr-only">{variant === "landscape" ? `Play ${titleSpoken(t, { genres: false })}` : titleSpoken(t)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * The title page or modal. As a modal: focus moves to Close, Tab stays inside, Esc / backdrop /
 * Close call `onOpenChange(false)`, and focus returns to the card that opened it. The artwork
 * morphs from `layoutId` (instant under Reduce Motion).
 */
export function TitleDetail({ title: t, mode = "modal", open = true, onOpenChange, layoutId, contained, onPlay, playLabel = "Play", progress, playNote, inMyList, onMyListChange, rating, onRatingChange, onShare, episodes, extras, onPlayExtra, moreLikeThis, onSelect, actions, className }: TitleDetailProps) {
  const reduced = useReducedMotion();
  const mounted = useMounted();
  const panel = useRef<HTMLDivElement>(null);
  const hid = useId();
  const modal = mode === "modal";
  const close = () => onOpenChange?.(false);
  // The portal only exists after mount, so the trap starts once the panel can be in the DOM.
  useModalFocus(panel, modal && open && (contained || mounted), close);
  // Lock page scroll behind a full-viewport modal.
  useEffect(() => {
    if (!modal || !open || contained) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [modal, open, contained]);
  // Scroll back to the top when switching titles in place (More like this).
  useEffect(() => {
    panel.current?.scrollTo?.({ top: 0 });
  }, [t.id]);

  const tabs: { v: string; label: string; body: ReactNode }[] = [];
  if (episodes) tabs.push({ v: "episodes", label: "Episodes", body: episodes });
  if (extras?.length) tabs.push({ v: "extras", label: "Trailers & more", body: <TitleGrid items={extras} variant="landscape" label="Trailers & more" onPick={onPlayExtra} /> });
  if (moreLikeThis?.length) tabs.push({ v: "more", label: "More like this", body: <TitleGrid items={moreLikeThis} variant="poster" label="More like this" onPick={onSelect} /> });
  const [tab, setTab] = useState(tabs[0]?.v ?? "");
  useEffect(() => setTab(tabs[0]?.v ?? ""), [t.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const p = progress != null ? Math.max(0, Math.min(1, progress)) : null;
  const meta = lengthText(t);
  const spring = reduced ? { duration: 0 } : { type: "spring" as const, ...springs.surface };

  const body = (
    <motion.div
      ref={panel}
      className={cx("lkm-td", className)}
      data-mode={mode}
      data-contained={contained || undefined}
      role={modal ? "dialog" : undefined}
      aria-modal={modal || undefined}
      aria-labelledby={hid}
      tabIndex={modal ? -1 : undefined}
      style={{ "--lkm-ph": t.accent ?? placeholderColor(t.id) } as CSSProperties}
      initial={modal ? { opacity: reduced ? 1 : 0, y: reduced || layoutId ? 0 : 24 } : false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: reduced ? 1 : 0, y: reduced || layoutId ? 0 : 24 }}
      transition={reduced ? { duration: 0 } : { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {modal && (
        <button type="button" className="lkm-td__close" aria-label="Close" data-autofocus="" onClick={close}>
          <MediaIcon name="close" size={22} />
        </button>
      )}
      <div className="lkm-td__hero">
        <motion.div className="lkm-td__art" layoutId={layoutId} transition={spring}>
          {t.backdrop ? <img src={t.backdrop} alt="" decoding="async" draggable={false} /> : <CardArt title={{ ...t, still: undefined }} variant="landscape" eager />}
        </motion.div>
        <span className="lkm-td__scrim" aria-hidden="true" />
        <div className="lkm-td__head">
          <h2 id={hid} className="lkm-td__title" data-logo={t.logo ? "" : undefined}>
            {t.logo ? <img src={t.logo} alt={t.title} draggable={false} /> : t.title}
          </h2>
          <p className="lkm-td__meta">
            {t.year && <span>{t.year}</span>}
            {t.maturity && <MaturityBadge rating={t.maturity} reasons={t.maturityReasons} size="sm" />}
            {meta && <span>{meta}</span>}
            {t.badges?.length ? <QualityBadges badges={t.badges} size="sm" /> : null}
          </p>
          <div className="lkm-td__acts">
            {onPlay && (
              <span className="lkm-td__playwrap">
                <button type="button" className="lkm-btn" data-kind="primary" onClick={() => onPlay(t)}>
                  <MediaIcon name="play" size={20} /> {playLabel}
                  {p != null && <span className="lk-sr-only">, {Math.round(p * 100)}% watched</span>}
                </button>
                {p != null && <span className="lkm-td__prog" aria-hidden="true" style={{ "--p": p } as CSSProperties} />}
                {playNote && <span className="lkm-td__note">{playNote}</span>}
              </span>
            )}
            {onMyListChange && <MyListButton variant="pill" pressed={!!inMyList} onPressedChange={onMyListChange} titleName={t.title} className="lkm-td__glass" />}
            {onRatingChange && <RatingButtons value={rating ?? null} onValueChange={onRatingChange} titleName={t.title} className="lkm-td__rate" />}
            {onShare && (
              <button type="button" className="lkm-round lkm-td__glass" aria-label={`Share ${t.title}`} onClick={() => onShare(t)}>
                <MediaIcon name="share" size={20} />
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="lkm-td__info">
        <div className="lkm-td__main">
          {t.label && <p className="lkm-td__label">{t.label}</p>}
          {t.synopsis ? <Synopsis key={t.id} text={t.synopsis} /> : <p className="lkm-td__syn"><span>No synopsis yet.</span></p>}
          {actions}
        </div>
        <div className="lkm-td__side">
          <People label="Cast" names={t.cast} />
          <People label={t.kind === "film" ? "Director" : "Created by"} names={t.creators} max={2} />
          {t.genres?.length ? (
            <p className="lkm-td__people">
              <span className="lkm-td__k">Genres: </span>
              {t.genres.join(", ")}
            </p>
          ) : null}
          {t.moods?.length ? (
            <p className="lkm-td__people">
              <span className="lkm-td__k">This title is: </span>
              {t.moods.join(", ")}
            </p>
          ) : null}
          {t.maturityReasons?.length ? (
            <p className="lkm-td__people">
              <span className="lkm-td__k">Maturity rating: </span>
              {t.maturity} · {t.maturityReasons.join(", ")}
            </p>
          ) : null}
        </div>
      </div>
      {tabs.length > 0 && (
        <Tabs value={tab} onValueChange={setTab} className="lkm-td__tabs">
          <TabList aria-label={`${t.title} sections`}>
            {tabs.map((x) => (
              <Tab key={x.v} value={x.v}>{x.label}</Tab>
            ))}
          </TabList>
          {tabs.map((x) => (
            <TabPanel key={x.v} value={x.v}>{x.body}</TabPanel>
          ))}
        </Tabs>
      )}
    </motion.div>
  );

  if (!modal) return body;
  const overlay = (
    <AnimatePresence>
      {open && (
        <div key="td" className="lkm-tdm" data-contained={contained || undefined}>
          <motion.div className="lkm-tdm__bg" aria-hidden="true" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reduced ? { duration: 0 } : { duration: 0.25 }} />
          {body}
        </div>
      )}
    </AnimatePresence>
  );
  if (contained) return overlay;
  return mounted ? createPortal(overlay, document.body) : null;
}

/** Moves focus to a card by its title id inside `root` (helper for returning focus after a modal). */
export function focusCard(root: ParentNode | null | undefined, id: string) {
  focusItem(root?.querySelector<HTMLElement>(`[data-rove="${typeof CSS !== "undefined" ? CSS.escape(id) : id}"]`));
}
