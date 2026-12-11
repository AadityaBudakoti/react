import { forwardRef, useEffect, useRef, useState, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from "react";
import { Slider, cx, useReducedMotion } from "@aadi-ui/react";
import { useMediaController, useMediaState, type MediaInput } from "./controller";
import { MediaIcon } from "./icons";
import type { RepeatMode } from "./playlist";

/* ================================================================== PlayButton */

/** Props for `PlayButton`. */
export interface PlayButtonProps {
  /** The media element, a ref to it, or a `MediaController`. */
  media?: MediaInput;
  /** Size. Default "md". */
  size?: "sm" | "md" | "lg";
  /** Called after toggling (e.g. for haptics). */
  onClick?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Play / Pause toggle whose name follows the state ("Play" / "Pause"). Shows a ring while
 * buffering. After an autoplay refusal, a press here is the user gesture that starts playback.
 */
export function PlayButton({ media, size = "md", onClick, className }: PlayButtonProps) {
  const c = useMediaController(media);
  const paused = useMediaState(c, (s) => s.paused);
  const waiting = useMediaState(c, (s) => s.waiting || (s.loading && !s.paused));
  const attached = useMediaState(c, (s) => s.attached);
  return (
    <button
      type="button"
      className={cx("lkm-play", className)}
      data-size={size}
      data-waiting={waiting || undefined}
      aria-label={paused ? "Play" : "Pause"}
      disabled={!attached}
      onClick={() => {
        c.toggle();
        onClick?.();
      }}
    >
      <span className="lkm-play__icon" data-show={paused || undefined}>
        <MediaIcon name="play" />
      </span>
      <span className="lkm-play__icon" data-show={!paused || undefined}>
        <MediaIcon name="pause" />
      </span>
      {waiting && <span className="lkm-play__ring" aria-hidden="true" />}
    </button>
  );
}

/* ================================================================== SkipButton */

/** Props for `SkipButton`. */
export interface SkipButtonProps {
  /** Which way. */
  direction: "next" | "previous";
  /** Press. */
  onClick?: () => void;
  /** Nothing to skip to. */
  disabled?: boolean;
  /** Size. Default "md". */
  size?: "sm" | "md" | "lg";
  /** Extra class on the root element. */
  className?: string;
}

/** Next / Previous track. Mirrors in right-to-left layouts. */
export function SkipButton({ direction, onClick, disabled, size = "md", className }: SkipButtonProps) {
  return (
    <button type="button" className={cx("lkm-skip", className)} data-size={size} data-dir={direction} aria-label={direction === "next" ? "Next track" : "Previous track"} disabled={disabled} onClick={onClick}>
      <MediaIcon name={direction} />
    </button>
  );
}

/* ================================================================== Shuffle / Repeat */

/** Props for `ShuffleButton`. */
export interface ShuffleButtonProps {
  /** Shuffle on. */
  pressed: boolean;
  /** Called with the new state. */
  onPressedChange: (pressed: boolean) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Shuffle toggle (`aria-pressed`). */
export function ShuffleButton({ pressed, onPressedChange, className }: ShuffleButtonProps) {
  return (
    <button type="button" className={cx("lkm-iconbtn lkm-toggle", className)} aria-pressed={pressed} aria-label="Shuffle" onClick={() => onPressedChange(!pressed)}>
      <MediaIcon name="shuffle" size={22} />
    </button>
  );
}

const REPEAT_NEXT: Record<RepeatMode, RepeatMode> = { off: "all", all: "one", one: "off" };
const REPEAT_NAME: Record<RepeatMode, string> = { off: "Repeat: off", all: "Repeat: all", one: "Repeat: one" };

/** Props for `RepeatButton`. */
export interface RepeatButtonProps {
  /** Current mode. */
  value: RepeatMode;
  /** Called with the next mode (off → all → one → off). */
  onValueChange: (mode: RepeatMode) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Repeat cycle button; its name says the current mode ("Repeat: all"). */
export function RepeatButton({ value, onValueChange, className }: RepeatButtonProps) {
  return (
    <button type="button" className={cx("lkm-iconbtn lkm-toggle", className)} data-on={value !== "off" || undefined} aria-label={REPEAT_NAME[value]} onClick={() => onValueChange(REPEAT_NEXT[value])}>
      <MediaIcon name={value === "one" ? "repeatOne" : "repeat"} size={22} />
    </button>
  );
}

/* ================================================================== VolumeSlider */

/** Props for `VolumeSlider`. */
export interface VolumeSliderProps {
  /** The media element, a ref to it, or a `MediaController`. */
  media?: MediaInput;
  /** Accessible name. Default "Volume". */
  label?: string;
  /** Show the mute toggle at the start instead of a plain icon. Default false. */
  muteButton?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Volume (the kit's `Slider`, so keys and RTL are native) with an optional mute toggle. */
export function VolumeSlider({ media, label = "Volume", muteButton, className }: VolumeSliderProps) {
  const c = useMediaController(media);
  const volume = useMediaState(c, (s) => s.volume);
  const muted = useMediaState(c, (s) => s.muted);
  const v = muted ? 0 : Math.round(volume * 100);
  return (
    <div className={cx("lkm-vol", className)}>
      {muteButton ? (
        <button type="button" className="lkm-iconbtn" aria-pressed={muted} aria-label="Mute" onClick={() => c.toggleMuted()}>
          <MediaIcon name={muted || v === 0 ? "mute" : "volumeLow"} size={20} />
        </button>
      ) : (
        <MediaIcon name="volumeLow" size={18} className="lkm-vol__icon" />
      )}
      <Slider aria-label={label} value={v} min={0} max={100} step={5} onValueChange={(n) => c.setVolume(n / 100)} formatValue={(n) => (muted ? "Muted" : `${n}%`)} />
      <MediaIcon name="volumeHigh" size={18} className="lkm-vol__icon" />
    </div>
  );
}

/* ================================================================== OutputButton */

/** Props for `OutputButton`. */
export interface OutputButtonProps extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** Opens the output picker. */
  onClick?: () => void;
  /** Name of the current output ("Living Room"); part of the accessible name. */
  current?: string;
  /** Highlights when playing to something other than this device. */
  active?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Audio output button (generic glyph). Named "Audio output: Living Room". */
export const OutputButton = forwardRef<HTMLButtonElement, OutputButtonProps>(function OutputButton({ onClick, current, active, className, ...rest }, ref) {
  return (
    <button ref={ref} type="button" aria-haspopup="dialog" {...rest} className={cx("lkm-iconbtn", className)} data-on={active || undefined} aria-label={current ? `Audio output: ${current}` : "Audio output"} onClick={onClick}>
      <MediaIcon name="output" size={22} />
    </button>
  );
});

/* ================================================================== ScrollingText */

/** Props for `ScrollingText`. */
export interface ScrollingTextProps {
  /** The text. */
  children: ReactNode;
  /** Scroll when it doesn't fit (otherwise it truncates with an ellipsis). Default true. */
  scroll?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * One line that slowly scrolls back and forth when it overflows (like a player's title), and
 * truncates with an ellipsis under Reduce Motion or when `scroll` is false.
 */
export function ScrollingText({ children, scroll = true, className }: ScrollingTextProps) {
  const reduced = useReducedMotion();
  const outer = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);
  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i || typeof ResizeObserver === "undefined") return;
    const measure = () => setShift(Math.max(0, Math.ceil(i.scrollWidth - o.clientWidth)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, [children]);
  const moving = scroll && !reduced && shift > 2;
  return (
    <span ref={outer} className={cx("lkm-scrolltext", className)} data-moving={moving || undefined} style={{ "--lkm-shift": `${shift}px`, "--lkm-dur": `${Math.max(6, shift / 18 + 4)}s` } as CSSProperties}>
      <span ref={inner}>{children}</span>
    </span>
  );
}
