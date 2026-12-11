import { useEffect, useMemo, useRef, useState } from "react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { useMediaController, useMediaState, useMediaTick, type MediaInput } from "./controller";
import { formatTime, lineAt, parseLrc, type LyricLine } from "./format";

/** Props for `Lyrics`. */
export interface LyricsProps {
  /** The media element, a ref to it, or a `MediaController`. */
  media?: MediaInput;
  /** LRC text, parsed lines, or plain text (shown unsynced). */
  lyrics: string | LyricLine[];
  /** Seconds after a manual scroll before following the song again. Default 4. */
  resumeAfter?: number;
  /** Tap a line to seek there. Default true. */
  seekOnTap?: boolean;
  /** Announce the current line to screen readers (politely, at most every few seconds). Default true. */
  announce?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Time-synced lyrics: the current line is highlighted and kept in view; tapping a line seeks to
 * it; scrolling by hand pauses following for a few seconds. Plain text when there are no time
 * stamps. Only line changes re-render (not every frame).
 */
export function Lyrics({ media, lyrics, resumeAfter = 4, seekOnTap = true, announce = true, className }: LyricsProps) {
  const c = useMediaController(media);
  const reduced = useReducedMotion();
  const lines = useMemo(() => (typeof lyrics === "string" ? parseLrc(lyrics) : lyrics.length ? lyrics : null), [lyrics]);
  const [current, setCurrent] = useState(-1);
  const [following, setFollowing] = useState(true);
  const boxRef = useRef<HTMLDivElement>(null);
  const programmatic = useRef(0);
  const resumeTimer = useRef(0);
  const [spoken, setSpoken] = useState("");
  const lastSpokenAt = useRef(0);
  const paused = useMediaState(c, (s) => s.paused);

  useMediaTick(c, ({ time }) => {
    if (!lines) return;
    const i = lineAt(lines, time);
    setCurrent((p) => (p === i ? p : i));
  });

  // Keep the current line about a third from the top.
  useEffect(() => {
    if (!following || current < 0) return;
    const box = boxRef.current;
    const el = box?.querySelector<HTMLElement>(`[data-i="${current}"]`);
    if (!box || !el) return;
    const top = el.offsetTop - box.clientHeight * 0.3;
    programmatic.current = Date.now();
    box.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
  }, [current, following, reduced]);

  // Announce the line (polite), not more often than every 3 s, and not while paused.
  useEffect(() => {
    if (!announce || !lines || current < 0 || paused) return;
    const text = lines[current]?.text;
    if (!text) return;
    const now = Date.now();
    const wait = Math.max(0, 3000 - (now - lastSpokenAt.current));
    const t = window.setTimeout(() => {
      lastSpokenAt.current = Date.now();
      setSpoken(text);
    }, wait);
    return () => window.clearTimeout(t);
  }, [current, announce, lines, paused]);

  useEffect(() => () => window.clearTimeout(resumeTimer.current), []);

  const userScrolled = () => {
    setFollowing(false);
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setFollowing(true), resumeAfter * 1000);
  };

  if (!lines) {
    const text = typeof lyrics === "string" ? lyrics : "";
    return (
      <div className={cx("lkm-lyrics", className)} data-unsynced="">
        {text.trim() ? (
          text.split(/\n{2,}/).map((p, i) => (
            <p key={i} className="lkm-lyrics__para">
              {p.split("\n").map((l, j) => (
                <span key={j}>
                  {l}
                  <br />
                </span>
              ))}
            </p>
          ))
        ) : (
          <p className="lkm-lyrics__empty">Lyrics aren’t available for this song.</p>
        )}
      </div>
    );
  }

  return (
    <div className={cx("lkm-lyrics", className)} data-following={following || undefined}>
      <div
        ref={boxRef}
        className="lkm-lyrics__scroll"
        onWheel={userScrolled}
        onTouchMove={userScrolled}
        onKeyDown={(e) => ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key) && e.target === e.currentTarget && userScrolled()}
        onScroll={() => {
          // Scrollbar drags: a scroll we didn't start (ours settle within ~800 ms).
          if (Date.now() - programmatic.current > 900 && following) userScrolled();
        }}
        tabIndex={0}
        role="group"
        aria-label="Synced lyrics"
      >
        <ol className="lkm-lyrics__list">
          {lines.map((l, i) => (
            <li key={i}>
              <button
                type="button"
                className="lkm-lyrics__line"
                data-i={i}
                data-state={i === current ? "current" : i < current ? "past" : undefined}
                aria-current={i === current ? "true" : undefined}
                disabled={!seekOnTap}
                onClick={() => {
                  c.seek(l.time);
                  setFollowing(true);
                  window.clearTimeout(resumeTimer.current);
                  if (c.getSnapshot().paused) void c.play();
                }}
                aria-label={l.text ? `${l.text}, at ${formatTime(l.time)}` : `Instrumental, at ${formatTime(l.time)}`}
              >
                {l.text || <span className="lkm-lyrics__dots" aria-hidden="true">• • •</span>}
              </button>
            </li>
          ))}
        </ol>
      </div>
      {!following && (
        <button
          type="button"
          className="lkm-lyrics__resume"
          onClick={() => {
            window.clearTimeout(resumeTimer.current);
            setFollowing(true);
          }}
        >
          Follow along
        </button>
      )}
      <p className="lk-sr-only" aria-live="polite" aria-atomic="true">
        {spoken}
      </p>
    </div>
  );
}
