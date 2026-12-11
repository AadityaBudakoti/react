/** Player overlays for streaming: the "Next episode in 5 s" card and "Are you still watching?". */
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, useAnnouncer, useModalFocus } from "./shared";

/** What plays next. */
export interface UpNext {
  /** Title of the next episode or film. */
  title: string;
  /** Second line ("S1 · E4"). */
  subtitle?: string;
  /** 16:9 still. */
  still?: string;
}

/** Props for `AutoplayNextCard`. */
export interface AutoplayNextCardProps {
  /** Shown (controlled). Opening starts the countdown. */
  open: boolean;
  /** Called with false on Cancel and Escape. */
  onOpenChange: (open: boolean) => void;
  /** What plays next. */
  next: UpNext;
  /** Countdown length in seconds. Default 5. */
  seconds?: number;
  /** Plays the next item (Play now, or the countdown reaching 0). */
  onPlayNext: () => void;
  /** Hold the countdown (e.g. while the viewer scrubs). */
  paused?: boolean;
  /** Move focus to Play now when it opens (TV-style). Default false: it is announced instead. */
  autoFocus?: boolean;
  /** Label of the kind ("Next episode", "Up next"). Default "Next episode". */
  kind?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A card over the end of a video: the next item's still and title, a ring and "in 5", Play now
 * and Cancel. The countdown is a `timer` that is not read every second; its start is announced
 * once. Reduce Motion stops the ring's sweep (the number still counts). Escape cancels.
 */
export function AutoplayNextCard({ open, onOpenChange, next, seconds = 5, onPlayNext, paused, autoFocus, kind = "Next episode", className }: AutoplayNextCardProps) {
  const reduced = useReducedMotion();
  const [left, setLeft] = useState(seconds);
  const [msg, say] = useAnnouncer();
  const fired = useRef(false);
  const elapsed = useRef(0);
  const playRef = useRef<HTMLButtonElement>(null);
  const play = useRef(onPlayNext);
  play.current = onPlayNext;
  useEffect(() => {
    if (!open) return;
    fired.current = false;
    elapsed.current = 0;
    setLeft(seconds);
    say(`${kind}: ${next.title}. Starts in ${seconds} seconds.`);
    if (autoFocus) window.setTimeout(() => playRef.current?.focus(), 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (!open || paused) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      elapsed.current += now - last;
      last = now;
      const l = Math.max(0, Math.ceil(seconds - elapsed.current / 1000));
      setLeft(l);
      if (elapsed.current >= seconds * 1000 && !fired.current) {
        fired.current = true;
        window.clearInterval(id);
        play.current();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [open, paused, seconds]);
  if (!open) return <Announcer message={msg} />;
  return (
    <div
      className={cx("lkm-next", className)}
      role="group"
      aria-label={`${kind}: ${next.title}`}
      data-still={reduced || undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onOpenChange(false);
        }
      }}
    >
      <span className="lkm-next__still" aria-hidden="true">
        {next.still && <img src={next.still} alt="" draggable={false} />}
      </span>
      <div className="lkm-next__body">
        <p className="lkm-next__k">
          <span className="lkm-next__ring" aria-hidden="true" style={{ "--dur": `${seconds}s`, animationPlayState: paused ? "paused" : "running" } as CSSProperties}>
            <svg viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15" pathLength={100} />
              <circle cx="18" cy="18" r="15" pathLength={100} data-v="" style={{ animationPlayState: paused ? "paused" : "running" }} />
            </svg>
          </span>
          <span role="timer" aria-live="off">
            {kind} in {left}
            <span className="lk-sr-only"> seconds</span>
            <span aria-hidden="true"> s</span>
          </span>
        </p>
        <p className="lkm-next__t">{next.title}</p>
        {next.subtitle && <p className="lkm-next__s">{next.subtitle}</p>}
        <div className="lkm-next__btns">
          <button ref={playRef} type="button" className="lkm-btn" data-kind="primary" data-size="sm" onClick={() => {
            fired.current = true;
            onPlayNext();
          }}>
            <MediaIcon name="play" size={16} /> Play now
          </button>
          <button type="button" className="lkm-btn" data-kind="glass" data-size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </button>
        </div>
      </div>
      <Announcer message={msg} />
    </div>
  );
}

/** Props for `StillWatchingPrompt`. */
export interface StillWatchingPromptProps {
  /** Shown (controlled). */
  open: boolean;
  /** Called with false when it closes (either button or Escape). */
  onOpenChange: (open: boolean) => void;
  /** What was playing ("The Long Road"). */
  titleName?: string;
  /** Continue watching (also on Escape). */
  onContinue: () => void;
  /** Back to browse. */
  onStop: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * "Are you still watching?" over a paused player: an alert dialog with Continue watching
 * (focused) and Back to browse. Escape continues.
 */
export function StillWatchingPrompt({ open, onOpenChange, titleName, onContinue, onStop, className }: StillWatchingPromptProps) {
  const ref = useRef<HTMLDivElement>(null);
  const hid = useId();
  const cont = () => {
    onOpenChange(false);
    onContinue();
  };
  useModalFocus(ref, open, cont);
  if (!open) return null;
  return (
    <div className={cx("lkm-still", className)}>
      <div ref={ref} className="lkm-still__card" role="alertdialog" aria-modal="true" aria-labelledby={hid} aria-describedby={`${hid}-d`}>
        <h2 id={hid} className="lkm-still__h">Are you still watching{titleName ? ` ${titleName}` : ""}?</h2>
        <p id={`${hid}-d`} className="lkm-still__p">We paused so you don’t miss anything.</p>
        <div className="lkm-still__btns">
          <button type="button" className="lkm-btn" data-kind="primary" data-autofocus="" onClick={cont}>
            Continue watching
          </button>
          <button
            type="button"
            className="lkm-btn"
            data-kind="glass"
            onClick={() => {
              onOpenChange(false);
              onStop();
            }}
          >
            Back to browse
          </button>
        </div>
      </div>
    </div>
  );
}
