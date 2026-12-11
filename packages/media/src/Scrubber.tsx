import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cx } from "@aadi-ui/react";
import { useMediaController, useMediaState, useMediaTick, type MediaInput } from "./controller";
import { clamp, formatRemaining, formatTime, isKnownDuration, positionText, spokenTime } from "./format";

/** Props for `Scrubber`. */
export interface ScrubberProps {
  /** The media element, a ref to it, or a `MediaController`. */
  media?: MediaInput;
  /** Accessible name of the slider. Default "Playback position". */
  label?: string;
  /** Seconds per arrow key. Default 5. */
  step?: number;
  /** Seconds per Page Up / Page Down. Default 30. */
  pageStep?: number;
  /** While dragging, only move the thumb and show the time; seek once on release. Default false (seek live). */
  deferSeek?: boolean;
  /** Show elapsed and remaining time under the bar. Default true. */
  showTimes?: boolean;
  /** Content above the thumb while dragging or hovering (e.g. a video thumbnail for that time). */
  renderPreview?: (time: number) => ReactNode;
  /** Called after a seek made with this scrubber. */
  onSeek?: (time: number) => void;
  /** Called when a drag starts (true) and ends (false). */
  onScrubChange?: (scrubbing: boolean) => void;
  /** Bar thickness. Default "md". */
  size?: "sm" | "md" | "lg";
  /** Disable seeking (still shows progress). */
  disabled?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Playback position as an accessible slider ("1:23 of 3:45"): arrows ±5 s, Page Up/Down ±30 s,
 * Home/End; drag with a time bubble (and an optional preview) over a 44 px hit area; buffered
 * range; live streams; right-to-left. Progress is written to CSS variables, not React state.
 */
export function Scrubber({ media, label = "Playback position", step = 5, pageStep = 30, deferSeek = false, showTimes = true, renderPreview, onSeek, onScrubChange, size = "md", disabled, className }: ScrubberProps) {
  const c = useMediaController(media);
  const duration = useMediaState(c, (s) => s.duration);
  const live = useMediaState(c, (s) => s.live);
  const rootRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const elapsedRef = useRef<HTMLSpanElement>(null);
  const remainRef = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ id: number; t: number } | null>(null);
  const lastSpoken = useRef(-1);
  const [tip, setTip] = useState<{ t: number; frac: number; dragging: boolean } | null>(null);
  const known = isKnownDuration(duration);
  const off = disabled || !known || live;
  const hintId = useId();

  const paint = (time: number, dur: number, buffered?: number, force?: boolean) => {
    const root = rootRef.current;
    if (!root) return;
    const k = isKnownDuration(dur);
    const p = k ? clamp(time / dur, 0, 1) : 0;
    if (!drag.current || force) root.style.setProperty("--lkm-p", String(p));
    if (buffered != null) root.style.setProperty("--lkm-b", String(k ? clamp(buffered / dur, 0, 1) : 0));
    if (drag.current && !force) return;
    if (elapsedRef.current) elapsedRef.current.textContent = live ? "" : formatTime(time);
    if (remainRef.current) remainRef.current.textContent = live ? "" : formatRemaining(time, dur);
    // aria-valuenow: once per whole second, and only every 10 s while focused (no chatter).
    const s = Math.floor(time);
    const focused = typeof document !== "undefined" && document.activeElement === sliderRef.current;
    if (force || (s !== lastSpoken.current && (!focused || Math.abs(s - lastSpoken.current) >= 10))) {
      lastSpoken.current = s;
      const el = sliderRef.current;
      if (el) {
        el.setAttribute("aria-valuenow", String(s));
        el.setAttribute("aria-valuetext", live ? "Live" : positionText(time, dur));
      }
    }
  };

  useMediaTick(c, ({ time, duration: d, buffered }) => paint(time, d, buffered));
  useEffect(() => paint(c.currentTime, duration, c.bufferedEnd(), true), [duration, live]); // eslint-disable-line react-hooks/exhaustive-deps

  const fracAt = (clientX: number) => {
    const r = sliderRef.current!.getBoundingClientRect();
    const rtl = getComputedStyle(sliderRef.current!).direction === "rtl";
    const f = r.width ? (clientX - r.left) / r.width : 0;
    return clamp(rtl ? 1 - f : f, 0, 1);
  };

  const seekTo = (t: number) => {
    c.seek(t);
    onSeek?.(t);
    paint(t, duration, undefined, true);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (off || e.button !== 0) return;
    e.preventDefault();
    sliderRef.current?.focus({ preventScroll: true });
    sliderRef.current?.setPointerCapture?.(e.pointerId);
    const f = fracAt(e.clientX);
    const t = f * duration;
    drag.current = { id: e.pointerId, t };
    rootRef.current?.setAttribute("data-dragging", "");
    rootRef.current?.style.setProperty("--lkm-p", String(f));
    setTip({ t, frac: f, dragging: true });
    onScrubChange?.(true);
    if (!deferSeek) c.seek(t);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (off) return;
    const f = fracAt(e.clientX);
    const t = f * duration;
    if (drag.current && drag.current.id === e.pointerId) {
      drag.current.t = t;
      rootRef.current?.style.setProperty("--lkm-p", String(f));
      if (elapsedRef.current) elapsedRef.current.textContent = formatTime(t);
      if (remainRef.current) remainRef.current.textContent = formatRemaining(t, duration);
      setTip({ t, frac: f, dragging: true });
      if (!deferSeek) c.seek(t);
    } else if (e.pointerType === "mouse") setTip({ t, frac: f, dragging: false });
  };
  const end = (e: PointerEvent<HTMLDivElement>, commit: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    rootRef.current?.removeAttribute("data-dragging");
    setTip(null);
    onScrubChange?.(false);
    if (commit) seekTo(d.t);
    else paint(c.currentTime, duration, undefined, true);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (off) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const now = c.currentTime;
    let t: number | null = null;
    switch (e.key) {
      case "ArrowRight":
        t = now + (rtl ? -step : step);
        break;
      case "ArrowLeft":
        t = now + (rtl ? step : -step);
        break;
      case "ArrowUp":
        t = now + step;
        break;
      case "ArrowDown":
        t = now - step;
        break;
      case "PageUp":
        t = now + pageStep;
        break;
      case "PageDown":
        t = now - pageStep;
        break;
      case "Home":
        t = 0;
        break;
      case "End":
        t = duration;
        break;
    }
    if (t == null) return;
    e.preventDefault();
    e.stopPropagation();
    seekTo(clamp(t, 0, duration));
  };

  const tipStyle = tip ? ({ "--lkm-h": String(tip.frac) } as CSSProperties) : undefined;
  return (
    <div ref={rootRef} className={cx("lkm-scrub", className)} data-size={size} data-live={live || undefined} data-off={off || undefined} style={{ "--lkm-p": 0, "--lkm-b": 0 } as CSSProperties}>
      <div
        ref={sliderRef}
        className="lkm-scrub__hit"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={known ? Math.floor(duration) : 0}
        aria-valuenow={0}
        aria-valuetext={live ? "Live" : known ? positionText(0, duration) : "Loading"}
        aria-disabled={off || undefined}
        aria-describedby={!off ? hintId : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => end(e, true)}
        onPointerCancel={(e) => end(e, false)}
        onPointerLeave={(e) => !drag.current && e.pointerType === "mouse" && setTip(null)}
        onLostPointerCapture={(e) => end(e, true)}
        onKeyDown={onKeyDown}
      >
        <span className="lkm-scrub__rail" aria-hidden="true">
          <span className="lkm-scrub__buf" />
          <span className="lkm-scrub__fill" />
        </span>
        <span className="lkm-scrub__thumb" aria-hidden="true" />
        {tip && (
          <span className="lkm-scrub__tip" style={tipStyle} aria-hidden="true" data-dragging={tip.dragging || undefined}>
            {renderPreview && <span className="lkm-scrub__preview">{renderPreview(tip.t)}</span>}
            <span className="lkm-scrub__tiptime">{formatTime(tip.t)}</span>
          </span>
        )}
      </div>
      <span id={hintId} hidden>
        {`Arrow keys move ${spokenTime(step)}, Page Up and Page Down ${spokenTime(pageStep)}.`}
      </span>
      {showTimes && (
        <div className="lkm-scrub__times" aria-hidden="true">
          {live ? (
            <span className="lkm-live">LIVE</span>
          ) : (
            <>
              <span ref={elapsedRef}>{formatTime(0)}</span>
              <span ref={remainRef}>{known ? formatRemaining(0, duration) : "--:--"}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Props for `ProgressLine`. */
export interface ProgressLineProps {
  /** The media element, a ref to it, or a `MediaController`. */
  media?: MediaInput;
  /** Extra class on the root element. */
  className?: string;
}

/** A thin, decorative progress line (mini players, cards). Hidden from screen readers. */
export function ProgressLine({ media, className }: ProgressLineProps) {
  const c = useMediaController(media);
  const ref = useRef<HTMLSpanElement>(null);
  const live = useMediaState(c, (s) => s.live);
  useMediaTick(c, ({ time, duration }) => {
    ref.current?.style.setProperty("--lkm-p", String(isKnownDuration(duration) ? clamp(time / duration, 0, 1) : live ? 1 : 0));
  });
  return (
    <span ref={ref} className={cx("lkm-pline", className)} aria-hidden="true" style={{ "--lkm-p": 0 } as CSSProperties}>
      <span />
    </span>
  );
}
