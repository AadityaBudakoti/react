import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { cx, useControllableState, useReducedMotion } from "@aadi-ui/react";
import { Artwork, deepen, useArtworkColor } from "./artwork";
import { useMediaController, useMediaState, type MediaInput } from "./controller";
import { PlayButton, RepeatButton, ScrollingText, ShuffleButton, SkipButton, VolumeSlider } from "./Controls";
import { MediaIcon } from "./icons";
import { Scrubber } from "./Scrubber";
import type { RepeatMode, Track } from "./playlist";

/** Which panel replaces the large artwork. */
export type NowPlayingPanel = "lyrics" | "queue" | null;

/** Props for `NowPlaying`. */
export interface NowPlayingProps {
  /** Shown (controlled). */
  open: boolean;
  /** Called with false on the close button, Escape and drag-down. */
  onOpenChange: (open: boolean) => void;
  /** The media element, a ref to it, or a `MediaController`. */
  media?: MediaInput;
  /** The current track. */
  track?: Track;
  /** "Playing from" label (album or playlist). */
  from?: string;
  /** Next track. */
  onNext?: () => void;
  /** Previous track (or restart). */
  onPrevious?: () => void;
  /** No next track (end of the queue, repeat off). */
  nextDisabled?: boolean;
  /** Shuffle state; omit `onShuffleChange` to hide the button. */
  shuffle?: boolean;
  /** Called with the new shuffle state. */
  onShuffleChange?: (on: boolean) => void;
  /** Repeat mode; omit `onRepeatChange` to hide the button. */
  repeat?: RepeatMode;
  /** Called with the next repeat mode. */
  onRepeatChange?: (mode: RepeatMode) => void;
  /** Open panel (controlled). */
  panel?: NowPlayingPanel;
  /** Initial panel when uncontrolled. */
  defaultPanel?: NowPlayingPanel;
  /** Called when Lyrics or Queue is toggled. */
  onPanelChange?: (panel: NowPlayingPanel) => void;
  /** Lyrics panel content (usually `<Lyrics>`). Omit to hide the Lyrics button. */
  lyrics?: ReactNode;
  /** Queue panel content (usually `<Queue>`). Omit to hide the Queue button. */
  queue?: ReactNode;
  /** Output slot in the bottom row (usually an `OutputButton`). */
  output?: ReactNode;
  /** Slot at the top end (e.g. a `SleepTimer`). */
  actions?: ReactNode;
  /** Tint used before (or instead of) the artwork's own colour. */
  accent?: string;
  /** Motion `layoutId` shared with `MiniPlayer`. Default "lkm-artwork". */
  layoutId?: string;
  /** Fill the nearest positioned ancestor (a phone frame) instead of the viewport. */
  contained?: boolean;
  /** Extra class on the panel. */
  className?: string;
}

const FOCUSABLE = 'button:not(:disabled),[href],input:not(:disabled),select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * Full-screen player sheet: large artwork that eases back when paused, a background tinted from
 * the artwork (always dark enough for white text), scrubber, transport, volume, shuffle/repeat
 * and Lyrics / Queue / output buttons. Opens with a shared-element morph from `MiniPlayer`,
 * closes with the chevron, Escape or a drag down.
 */
export function NowPlaying({
  open,
  onOpenChange,
  media,
  track,
  from,
  onNext,
  onPrevious,
  nextDisabled,
  shuffle = false,
  onShuffleChange,
  repeat = "off",
  onRepeatChange,
  panel: panelProp,
  defaultPanel = null,
  onPanelChange,
  lyrics,
  queue,
  output,
  actions,
  accent = "#4a3a5e",
  layoutId = "lkm-artwork",
  contained,
  className,
}: NowPlayingProps) {
  const c = useMediaController(media);
  const reduced = useReducedMotion();
  const [panel, setPanel] = useControllableState<NowPlayingPanel>(panelProp, defaultPanel, onPanelChange, "NowPlaying");
  const paused = useMediaState(c, (s) => s.paused);
  const blocked = useMediaState(c, (s) => s.blocked);
  const error = useMediaState(c, (s) => s.error);
  const { color } = useArtworkColor(track?.artwork, accent);
  const controls = useDragControls();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement as HTMLElement | null;
    const id = requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
    return () => {
      cancelAnimationFrame(id);
      const t = returnTo.current;
      // The opener may be inert for a moment while the sheet leaves: retry once.
      if (t?.isConnected) {
        t.focus({ preventScroll: true });
        setTimeout(() => document.activeElement === document.body && t.isConnected && t.focus({ preventScroll: true }), 120);
      }
    };
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onOpenChange(false);
      return;
    }
    if (e.key !== "Tab") return;
    const f = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter((x) => x.offsetParent !== null || x === document.activeElement);
    if (!f.length) return;
    const first = f[0]!;
    const last = f[f.length - 1]!;
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    if ((e.target as HTMLElement).closest("button, a, input, [role=slider], .lkm-np__panel")) return;
    controls.start(e);
  };

  const toggle = (p: Exclude<NowPlayingPanel, null>) => setPanel(panel === p ? null : p);
  const art = track?.artwork;
  const morph = !reduced && !!layoutId;
  const style = { "--lkm-np-base": deepen(color, 0.03), "--lkm-np-hl": deepen(color, 0.08) } as CSSProperties;

  const sheet = (
    <AnimatePresence>
      {open && track && (
        <motion.div
          key="np"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className={cx("lkm-np", className)}
          data-contained={contained || undefined}
          data-panel={panel ?? undefined}
          style={style}
          initial={reduced ? { opacity: 0 } : morph ? { opacity: 0, y: 80 } : { y: "100%" }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0, transition: { duration: 0.15 } } : { opacity: 0, y: 120, transition: { type: "spring", stiffness: 380, damping: 40 } }}
          transition={reduced ? { duration: 0.15 } : { type: "spring", stiffness: 300, damping: 34 }}
          drag={reduced ? false : "y"}
          dragControls={controls}
          dragListener={false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.9 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 140 || info.velocity.y > 700) onOpenChange(false);
          }}
          onKeyDown={onKeyDown}
        >
          <div className="lkm-np__top" onPointerDown={startDrag}>
            <span className="lkm-np__grab" aria-hidden="true" />
            <div className="lkm-np__bar">
              <button ref={closeRef} type="button" className="lkm-iconbtn" aria-label="Close player" onClick={() => onOpenChange(false)}>
                <MediaIcon name="chevronDown" size={26} />
              </button>
              <p className="lkm-np__from" id={titleId}>
                <span className="lk-sr-only">Now Playing{from ? ", " : ""}</span>
                {from && (
                  <>
                    <span className="lkm-np__fromk">Playing from</span>
                    <span className="lkm-np__fromv">{from}</span>
                  </>
                )}
              </p>
              <div className="lkm-np__actions">{actions}</div>
            </div>
          </div>

          <div className="lkm-np__stage" onPointerDown={startDrag}>
            <motion.div
              className="lkm-np__art"
              layout={!reduced}
              layoutId={morph ? layoutId : undefined}
              animate={{ scale: panel || paused ? (panel ? 1 : 0.82) : 1 }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 24, mass: 1 }}
              data-paused={paused || undefined}
            >
              <Artwork src={art} radius={panel ? "xs" : "md"} />
              {blocked && !panel && (
                <button type="button" className="lkm-np__tap" onClick={() => void c.play()}>
                  <MediaIcon name="play" size={18} /> Tap to play
                </button>
              )}
            </motion.div>
            <div className="lkm-np__titlewrap">
              <h2 className="lkm-np__title">
                <ScrollingText scroll={!paused}>{track.title}</ScrollingText>
                {track.explicit && (
                  <span className="lkm-e" role="img" aria-label="Explicit">
                    <span aria-hidden="true">E</span>
                  </span>
                )}
              </h2>
              <p className="lkm-np__artist">
                <ScrollingText scroll={!paused}>{track.artist}{track.album ? ` — ${track.album}` : ""}</ScrollingText>
              </p>
            </div>
          </div>

          {panel && (
            <div className="lkm-np__panel" role="region" aria-label={panel === "lyrics" ? "Lyrics" : "Queue"}>
              {panel === "lyrics" ? lyrics : queue}
            </div>
          )}

          <div className="lkm-np__controls">
            {error && (
              <div className="lkm-np__err" role="alert">
                <MediaIcon name="alert" size={18} />
                <span>{error.message}</span>
                <button type="button" className="lkm-np__retry" onClick={() => c.retry()}>Retry</button>
              </div>
            )}
            {blocked && panel && (
              <button type="button" className="lkm-np__tap lkm-np__tap--inline" onClick={() => void c.play()}>
                <MediaIcon name="play" size={18} /> Tap to play
              </button>
            )}
            <Scrubber media={c} label="Playback position" deferSeek />
            <div className="lkm-np__transport">
              {onShuffleChange ? <ShuffleButton pressed={shuffle} onPressedChange={onShuffleChange} /> : <span className="lkm-np__gap" />}
              <SkipButton direction="previous" size="lg" onClick={onPrevious} disabled={!onPrevious} />
              <PlayButton media={c} size="lg" />
              <SkipButton direction="next" size="lg" onClick={onNext} disabled={!onNext || nextDisabled} />
              {onRepeatChange ? <RepeatButton value={repeat} onValueChange={onRepeatChange} /> : <span className="lkm-np__gap" />}
            </div>
            <VolumeSlider media={c} />
            <div className="lkm-np__bottom">
              {lyrics != null ? (
                <button type="button" className="lkm-iconbtn" aria-pressed={panel === "lyrics"} aria-label="Lyrics" onClick={() => toggle("lyrics")}>
                  <MediaIcon name="lyrics" size={22} />
                </button>
              ) : (
                <span className="lkm-np__gap" />
              )}
              {output ?? <span className="lkm-np__gap" />}
              {queue != null ? (
                <button type="button" className="lkm-iconbtn" aria-pressed={panel === "queue"} aria-label="Queue" onClick={() => toggle("queue")}>
                  <MediaIcon name="queue" size={22} />
                </button>
              ) : (
                <span className="lkm-np__gap" />
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
  if (contained) return sheet;
  return mounted ? createPortal(sheet, document.body) : null;
}
