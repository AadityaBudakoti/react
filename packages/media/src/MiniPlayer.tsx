import type { CSSProperties, ReactNode } from "react";
import { motion } from "motion/react";
import { cx, inertAttr, useReducedMotion } from "@aadi-ui/react";
import { Artwork } from "./artwork";
import { useMediaController, useMediaState, type MediaInput } from "./controller";
import { PlayButton, ScrollingText, SkipButton } from "./Controls";
import { ProgressLine } from "./Scrubber";
import type { Track } from "./playlist";

/** Props for `MiniPlayer`. */
export interface MiniPlayerProps {
  /** The media element, a ref to it, or a `MediaController`. */
  media?: MediaInput;
  /** The current track (nothing renders without one). */
  track?: Track;
  /** Tap on the artwork or title: open Now Playing. */
  onOpen?: () => void;
  /** Next track. Omit to hide the button. */
  onNext?: () => void;
  /** Now Playing is open: the artwork is handed to it (shared-element morph) and the bar hides from screen readers. */
  expanded?: boolean;
  /** Motion `layoutId` shared with `NowPlaying` for the artwork morph. Default "lkm-artwork". */
  layoutId?: string;
  /** Slot before the play button, e.g. an `OutputButton`. */
  output?: ReactNode;
  /** Space below the bar in px (e.g. the tab bar's height), so it docks above it. Default 0. */
  bottomOffset?: number;
  /** Position inside the nearest positioned ancestor (a phone frame) instead of the viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * The docked player bar: artwork, title and artist (truncated; scrolls when open), play/pause,
 * next, an output slot and a thin progress line. Tapping it opens Now Playing; it sits above a
 * tab bar with `bottomOffset`.
 */
export function MiniPlayer({ media, track, onOpen, onNext, expanded, layoutId = "lkm-artwork", output, bottomOffset = 0, contained, className }: MiniPlayerProps) {
  const c = useMediaController(media);
  const reduced = useReducedMotion();
  const blocked = useMediaState(c, (s) => s.blocked);
  const error = useMediaState(c, (s) => s.error);
  const paused = useMediaState(c, (s) => s.paused);
  if (!track) return null;
  const sub = error ? "Can’t play this track" : blocked ? "Tap play to start" : track.artist;
  return (
    <div
      className={cx("lkm-mini lk-glass", className)}
      data-contained={contained || undefined}
      data-expanded={expanded || undefined}
      style={{ "--lkm-bottom": `${bottomOffset}px` } as CSSProperties}
      {...inertAttr(expanded)}
    >
      <button
        type="button"
        className="lkm-mini__open"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-expanded={!!expanded}
      >
        <span className="lk-sr-only">{`${track.title}, ${track.artist}${paused ? "" : ", playing"}. Open player`}</span>
        <span className="lkm-mini__art">
          {!expanded && (
            <motion.span className="lkm-mini__artin" layoutId={reduced ? undefined : layoutId} transition={{ type: "spring", stiffness: 320, damping: 34 }}>
              <Artwork src={track.artwork} radius="xs" />
            </motion.span>
          )}
        </span>
        <span className="lkm-mini__text" aria-hidden="true">
          <ScrollingText className="lkm-mini__title" scroll={false}>
            {track.title}
          </ScrollingText>
          <span className="lkm-mini__artist" data-alert={error || blocked ? "" : undefined}>
            {sub}
          </span>
        </span>
      </button>
      {output}
      <PlayButton media={c} size="sm" />
      {onNext && <SkipButton direction="next" size="sm" onClick={onNext} />}
      <ProgressLine media={c} className="lkm-mini__line" />
    </div>
  );
}
