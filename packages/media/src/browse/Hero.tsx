/**
 * HeroRotator: the big featured area at the top of a browse page. Backdrop art under a scrim,
 * title (text or title art), tags, synopsis and Play / More info / My List. Slides rotate with a
 * progress indicator, pause on hover, focus, when hidden or off screen, and by hand (WCAG 2.2.2);
 * Reduce Motion turns auto-rotation off. An optional muted trailer fades in after a delay.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cx, useControllableState, useReducedMotion } from "@aadi-ui/react";
import { useMediaController, useMediaState } from "../controller";
import { MediaIcon } from "../icons";
import { MaturityBadge, MyListButton, QualityBadges } from "./TitleBits";
import { focusAdjacentRow, lengthText, placeholderColor, useOnScreen, usePageVisible, type BrowseTitle } from "./shared";
import type { SelectInfo } from "./Rows";

/** A video source (like a <source> element). */
export interface VideoSource {
  /** URL. */
  src: string;
  /** MIME type with codecs, so the browser can pick. */
  type?: string;
}

/** Props for `HeroRotator`. */
export interface HeroRotatorProps {
  /** Featured titles (one or more). Uses `backdrop`, `logo`, `synopsis`, `genres`… */
  items: BrowseTitle[];
  /** Current slide index (controlled). */
  value?: number;
  /** Initial slide when uncontrolled. Default 0. */
  defaultValue?: number;
  /** Called with the new slide index. */
  onValueChange?: (index: number) => void;
  /** Time per slide in ms. Default 8000. */
  interval?: number;
  /** Rotate on its own. Default true; always off under Reduce Motion. */
  autoRotate?: boolean;
  /** Play button. */
  onPlay?: (title: BrowseTitle) => void;
  /** More info button (gets the backdrop's morph id for `TitleDetail`). */
  onMoreInfo?: (title: BrowseTitle, info: SelectInfo) => void;
  /** Ids in My List. */
  myList?: string[];
  /** Called with the new My List ids and the title that changed. Omit to hide the button. */
  onMyListChange?: (next: string[], changed: BrowseTitle) => void;
  /** Muted trailer per title id (sources in order of preference). */
  trailers?: Record<string, VideoSource[]>;
  /** Delay before a trailer fades in, ms. Default 3500. Never under Reduce Motion. */
  trailerDelay?: number;
  /** Accessible name of the carousel. Default "Featured". */
  label?: string;
  /** Heading level of each slide's title. Default 2. */
  headingLevel?: 1 | 2;
  /** Prefix for the backdrop's motion `layoutId`. */
  morphId?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Featured carousel. The current slide's segment fills over `interval` (a CSS animation, no
 * per-frame JS) and advances when it ends. Pauses while hovered, while focus is inside, when the
 * page is hidden or scrolled away, while a trailer plays, and with its Pause button. Slide
 * changes are announced only when rotation is stopped (the live region is off while rotating).
 */
export function HeroRotator({ items, value, defaultValue = 0, onValueChange, interval = 8000, autoRotate = true, onPlay, onMoreInfo, myList, onMyListChange, trailers, trailerDelay = 3500, label = "Featured", headingLevel = 2, morphId, className }: HeroRotatorProps) {
  const n = items.length;
  const [idx, setIdx] = useControllableState(value, defaultValue, onValueChange, "HeroRotator");
  const i = n ? ((idx % n) + n) % n : 0;
  const t = items[i];
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLElement>(null);
  const onScreen = useOnScreen(rootRef);
  const visible = usePageVisible();
  const [hover, setHover] = useState(false);
  const [focusIn, setFocusIn] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [trailerOn, setTrailerOn] = useState(false);
  const [muted, setMuted] = useState(true);
  const [cycle, setCycle] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const vc = useMediaController(videoRef);
  const vPaused = useMediaState(vc, (s) => s.paused);
  const vEnded = useMediaState(vc, (s) => s.ended);
  const auto = useId();
  const prefix = morphId ?? `lkm-hero${auto}`;
  const H = (headingLevel === 1 ? "h1" : "h2") as "h2";
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const rotates = autoRotate && !reduced && n > 1;
  const trailerPlaying = trailerOn && !vPaused && !vEnded;
  const paused = !rotates || userPaused || hover || focusIn || !visible || !onScreen || trailerPlaying;
  const sources = t ? trailers?.[t.id] : undefined;

  const go = (to: number) => {
    setTrailerOn(false);
    setMuted(true);
    setIdx(((to % n) + n) % n);
    setCycle((c) => c + 1);
  };

  // Trailer: after a delay on the current slide (not under Reduce Motion, only while on screen).
  useEffect(() => {
    setTrailerOn(false);
    if (!sources?.length || reduced || !visible || !onScreen) return;
    const tm = window.setTimeout(() => setTrailerOn(true), trailerDelay);
    return () => window.clearTimeout(tm);
  }, [t?.id, sources, reduced, visible, onScreen, trailerDelay]);
  useEffect(() => {
    const v = videoRef.current;
    if (!trailerOn || !v) return;
    v.muted = true;
    setMuted(true);
    void vc.play().then((ok) => !ok && setTrailerOn(false));
  }, [trailerOn, vc]);
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);
  useEffect(() => {
    if (trailerOn && (!visible || !onScreen)) vc.pause();
  }, [trailerOn, visible, onScreen, vc]);
  // When a trailer ends: fade back to the art, then move on if rotating.
  useEffect(() => {
    if (!trailerOn || !vEnded) return;
    setTrailerOn(false);
    if (rotates && !userPaused) go(i + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vEnded]);

  if (!t) return null;
  const inList = !!myList?.includes(t.id);
  const lid = reduced ? undefined : `${prefix}-${t.id}`;
  const meta = lengthText(t);

  const onActionsKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowDown" && focusAdjacentRow(e.target as HTMLElement, 1)) e.preventDefault();
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === "touch") swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || n < 2) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.5) {
      const rtl = rootRef.current ? getComputedStyle(rootRef.current).direction === "rtl" : false;
      go(i + ((dx < 0) !== rtl ? 1 : -1));
    }
  };
  const fade = reduced ? { duration: 0 } : { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] as const };

  return (
    <section
      ref={rootRef}
      className={cx("lkm-hero", className)}
      aria-roledescription="carousel"
      aria-label={label}
      data-paused={paused || undefined}
      style={{ "--lkm-ph": t.accent ?? placeholderColor(t.id) } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHover(false)}
      onFocus={() => setFocusIn(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setFocusIn(false)}
    >
      <div className="lkm-hero__in" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (swipe.current = null)}>
        <div className="lkm-hero__stage" aria-hidden="true">
          <AnimatePresence initial={false}>
            <motion.div key={t.id} className="lkm-hero__bg" layoutId={lid} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}>
              {t.backdrop ? <img src={t.backdrop} alt="" decoding="async" draggable={false} /> : <span className="lkm-hero__ph" />}
            </motion.div>
          </AnimatePresence>
          {trailerOn && sources && (
            <video key={t.id} ref={videoRef} className="lkm-hero__video" data-on={!vPaused || undefined} muted playsInline preload="auto" disablePictureInPicture>
              {sources.map((s) => (
                <source key={s.src + (s.type ?? "")} src={s.src} type={s.type} />
              ))}
            </video>
          )}
          <span className="lkm-hero__scrim" />
        </div>

        <div className="lkm-hero__content" aria-live={paused ? "polite" : "off"} aria-atomic="false">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={t.id} className="lkm-hero__slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`} initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={reduced ? { duration: 0 } : { duration: 0.35 }}>
              {t.label && <p className="lkm-hero__kicker">{t.label}</p>}
              <H className="lkm-hero__title" data-logo={t.logo ? "" : undefined}>
                {t.logo ? <img src={t.logo} alt={t.title} draggable={false} /> : t.title}
              </H>
              <p className="lkm-hero__meta">
                {t.year && <span>{t.year}</span>}
                {t.maturity && <MaturityBadge rating={t.maturity} reasons={t.maturityReasons} size="sm" />}
                {meta && <span>{meta}</span>}
                {t.badges?.length ? <QualityBadges badges={t.badges} size="sm" /> : null}
              </p>
              {t.genres?.length ? <p className="lkm-hero__genres">{t.genres.slice(0, 3).join(" · ")}</p> : null}
              {t.synopsis && <p className="lkm-hero__syn">{t.synopsis}</p>}
              <div className="lkm-hero__acts" data-lkm-row="" onKeyDown={onActionsKey}>
                {onPlay && (
                  <button type="button" className="lkm-btn" data-kind="primary" data-rove="play" onClick={() => onPlay(t)}>
                    <MediaIcon name="play" size={20} /> Play
                  </button>
                )}
                {onMoreInfo && (
                  <button type="button" className="lkm-btn" data-kind="glass" data-rove="info" onClick={() => onMoreInfo(t, { layoutId: lid, index: i })}>
                    <MediaIcon name="info" size={20} /> More info
                  </button>
                )}
                {onMyListChange && <MyListButton className="lkm-hero__ml" data-rove="list" pressed={inList} titleName={t.title} onPressedChange={(on) => onMyListChange(on ? [...(myList ?? []), t.id] : (myList ?? []).filter((x) => x !== t.id), t)} />}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="lkm-hero__ctrl">
          {trailerOn && (
            <button type="button" className="lkm-hero__cb" aria-pressed={muted} aria-label="Mute trailer" onClick={() => setMuted((m) => !m)}>
              <MediaIcon name={muted ? "mute" : "volumeHigh"} size={20} />
            </button>
          )}
          {n > 1 && (
            <>
              <button type="button" className="lkm-hero__cb" aria-label="Previous slide" onClick={() => go(i - 1)}>
                <MediaIcon name="chevronLeft" size={20} className="lkm-flip" />
              </button>
              {rotates && (
                <button type="button" className="lkm-hero__cb" aria-label={userPaused ? "Play slideshow" : "Pause slideshow"} onClick={() => setUserPaused((p) => !p)}>
                  <MediaIcon name={userPaused ? "play" : "pause"} size={16} />
                </button>
              )}
              <button type="button" className="lkm-hero__cb" aria-label="Next slide" onClick={() => go(i + 1)}>
                <MediaIcon name="chevronRight" size={20} className="lkm-flip" />
              </button>
              <div className="lkm-hero__dots">
                {items.map((s, k) => (
                  <button key={s.id} type="button" className="lkm-hero__dot" tabIndex={-1} aria-current={k === i || undefined} aria-label={`Slide ${k + 1}: ${s.title}`} onClick={() => go(k)}>
                    {k === i && rotates ? (
                      <span key={`${i}-${cycle}`} className="lkm-hero__fill" style={{ animationDuration: `${interval}ms`, animationPlayState: paused ? "paused" : "running" }} onAnimationEnd={() => go(i + 1)} />
                    ) : (
                      <span className="lkm-hero__fill" data-full={k === i || undefined} />
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
