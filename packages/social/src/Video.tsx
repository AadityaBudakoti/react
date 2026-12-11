import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { Icon } from "./icons";
import { Avatar, LiveBadge, VerifiedBadge } from "./Avatar";
import type { SocialPerson } from "./Avatar";
import { Pressable } from "./Press";
import { Burst } from "./Burst";
import { LikeButton } from "./Post";
import { RollingCount } from "./Numbers";
import { ExpandableText } from "./RichText";
import { useOptimisticToggle } from "./Optimistic";
import { formatCount, formatDuration, fullCount } from "./format";
import { haptic } from "./haptics";
import "./video.css";
import { prefersReducedMotion } from "@aadi-ui/core";

/* ------------------------------------------------------------------ */
/* Snap feed                                                            */
/* ------------------------------------------------------------------ */

export interface SnapFeedProps<T> {
  /** Items in the feed; one per screen. */
  items: T[];
  /** Stable key for an item. */
  getKey: (t: T) => string;
  /** Draws one item; `active` is true for the one on screen (play only that one). */
  render: (t: T, active: boolean, index: number) => ReactNode;
  /** Accessible name of the feed. Default "Videos". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Full-height vertical pager (reels / shorts). One page per item, native snap,
 * and `active` tells each page whether it's the one on screen (so only one plays).
 */
export function SnapFeed<T>({ items, getKey, render, label = "Videos", className }: SnapFeedProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (ents) => {
        for (const e of ents) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll(":scope > .lks-snap__page").forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, [items.length]);
  return (
    <div
      ref={root}
      className={cx("lks-snap", className)}
      role="feed"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        const d = e.key === "ArrowDown" || e.key === "PageDown" ? 1 : e.key === "ArrowUp" || e.key === "PageUp" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = Math.max(0, Math.min(items.length - 1, active + d));
        root.current?.children[n]?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }}
    >
      {items.map((t, i) => (
        <article key={getKey(t)} className="lks-snap__page" data-i={i} aria-posinset={i + 1} aria-setsize={items.length}>
          {render(t, i === active, i)}
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Video                                                                */
/* ------------------------------------------------------------------ */

export interface LiveComment {
  id: string;
  person: SocialPerson;
  text: string;
}

export interface VerticalVideoProps {
  /** Who posted it. */
  author: SocialPerson;
  /** Caption text (#tags and @mentions linked; long text expands). */
  caption?: string;
  /** Sound name for the scrolling ticker. */
  sound?: string;
  /** Real video. Without it, playback is simulated over `duration` (demos, loading states). */
  src?: string;
  /** Background (colour/gradient) and artwork shown behind / instead of the video. */
  background?: string;
  /** Extra overlay content (e.g. live comments). */
  children?: ReactNode;
  /** Seconds (simulated playback). */
  duration?: number;
  /** True while this video is the one on screen: plays and listens for keys. */
  active: boolean;
  /** Whether sound is off. */
  muted: boolean;
  /** Called with the new muted state. */
  onMutedChange: (m: boolean) => void;
  /** Like count. */
  likes: number;
  /** Whether you liked it. */
  liked: boolean;
  /** Called with the new liked state; return a promise to roll back on failure. */
  onLikeChange?: (v: boolean) => void | Promise<unknown>;
  /** Comment count. */
  comments: number;
  /** Share count. */
  shares?: number;
  /** Whether you saved it. */
  saved?: boolean;
  /** Called by the comment button. */
  onComment?: () => void;
  /** Called by the share button. */
  onShare?: () => void;
  /** Called with the new saved state. */
  onSaveChange?: (v: boolean) => void;
  /** Called by the ⋯ button. */
  onMore?: () => void;
  /** Whether you follow the author (hides Follow). */
  following?: boolean;
  /** Called by the Follow button. */
  onFollow?: () => void;
  /** Called when the author is pressed. */
  onAuthor?: () => void;
  /** Live broadcast: hides the scrubber, shows viewers, a comment stream and floating hearts. */
  live?: { viewers: number; comments: LiveComment[]; onSend?: (t: string) => void };
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Full-screen vertical video. Tap to pause (big play icon), double-tap to like
 * (heart where you tapped), side action column with counts, spinning sound disc,
 * scrubber that grows while dragging and shows the time. Space / M keys.
 */
export function VerticalVideo(props: VerticalVideoProps) {
  const { author, caption, sound, src, background, children, duration = 15, active, muted, onMutedChange, comments, shares, onComment, onShare, onMore, following, onFollow, onAuthor, live, locale } = props;
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const [heart, setHeart] = useState({ n: 0, x: 0, y: 0 });
  const [flash, setFlash] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);
  const [celebrate, setCelebrate] = useState(0);
  const [time, setTime] = useState(0);
  const [saved, setSaved] = useState(!!props.saved);
  const prog = useMotionValue(0);
  const video = useRef<HTMLVideoElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const tap = useRef<{ t: number; x: number; y: number; timer: number }>({ t: 0, x: 0, y: 0, timer: 0 });
  const like = useOptimisticToggle(props.liked, props.likes, props.onLikeChange);
  const run = active && playing && !scrubbing;
  const dur = src ? video.current?.duration || duration : duration;

  useMotionValueEvent(prog, "change", (p) => {
    const t = Math.floor(p * dur);
    setTime((o) => (o === t ? o : t));
  });

  // Simulated clock.
  useEffect(() => {
    if (src || !run || live) return;
    let last = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = prog.get() + (t - last) / 1000 / duration;
      last = t;
      prog.set(p >= 1 ? 0 : p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [src, run, duration, prog, live]);

  // Real video.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (run) v.play().catch(() => setPlaying(false));
    else v.pause();
  }, [run]);
  useEffect(() => {
    if (!active) {
      setPlaying(true);
      if (video.current) video.current.currentTime = 0;
      prog.set(0);
    }
  }, [active, prog]);

  const toggle = useCallback(() => {
    setPlaying((p) => !p);
    setFlash(Date.now());
    haptic("light");
  }, []);

  const seek = (p: number) => {
    prog.set(p);
    if (video.current && video.current.duration) video.current.currentTime = p * video.current.duration;
  };

  return (
    <div
      ref={root}
      className={cx("lks-vv", props.className)}
      style={{ background }}
      tabIndex={-1}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).closest("input, button")) return;
        if (e.key === " " || e.key === "k") {
          e.preventDefault();
          toggle();
        } else if (e.key === "m") onMutedChange(!muted);
      }}
    >
      {src ? (
        <video ref={video} className="lks-vv__video" src={src} muted={muted} loop playsInline preload="metadata" onTimeUpdate={(e) => !scrubbing && prog.set(e.currentTarget.currentTime / (e.currentTarget.duration || 1))} aria-label={caption ?? `Video by ${author.name}`} />
      ) : (
        <div className="lks-vv__art" role="img" aria-label={caption ?? `Video by ${author.name}`} data-playing={run || undefined}>
          {children}
        </div>
      )}
      <div className="lks-vv__shade" aria-hidden="true" />

      {/* Tap surface: single tap toggles play (after the double-tap window), double tap likes. */}
      <div
        className="lks-vv__tap"
        onPointerUp={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          const r = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - r.left, y = e.clientY - r.top;
          const p = tap.current;
          if (e.timeStamp - p.t < 300 && Math.hypot(x - p.x, y - p.y) < 50) {
            window.clearTimeout(p.timer);
            tap.current = { t: 0, x: 0, y: 0, timer: 0 };
            setHeart({ n: Date.now(), x, y });
            haptic("medium");
            if (!like.on) {
              like.toggle(true);
              setCelebrate(Date.now());
            }
            return;
          }
          tap.current = { t: e.timeStamp, x, y, timer: live ? 0 : window.setTimeout(toggle, 260) };
        }}
      />
      <Burst trigger={heart.n} kind="heart" x={heart.x} y={heart.y} color="#ff2d55" />

      <AnimatePresence>
        {!playing && !live && (
          <motion.span key="p" className="lks-vv__bigplay" aria-hidden="true" initial={{ opacity: 0, scale: reduced ? 1 : 1.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: reduced ? 1 : 1.3 }} transition={{ type: "spring", stiffness: 400, damping: 28 }}>
            <Icon name="play" filled size={44} />
          </motion.span>
        )}
      </AnimatePresence>
      <span className="lk-sr-only" aria-live="polite">{flash ? (playing ? "Playing" : "Paused") : ""}</span>

      {live && <LiveOverlay live={live} locale={locale} />}

      {/* Top-right controls */}
      <div className="lks-vv__top">
        {live && <LiveBadge viewers={live.viewers} />}
        <span className="lks-vv__grow" />
        {!live && (
          <Pressable className="lks-vv__ctl" aria-label={playing ? "Pause" : "Play"} onClick={toggle} magnetic={false}>
            <Icon name={playing ? "pause" : "play"} filled size={20} />
          </Pressable>
        )}
        <Pressable className="lks-vv__ctl" aria-label={muted ? "Unmute" : "Mute"} aria-pressed={muted} onClick={() => onMutedChange(!muted)} magnetic={false}>
          <Icon name={muted ? "mute" : "volume"} filled size={20} />
        </Pressable>
      </div>

      {/* Side actions */}
      <div className="lks-vv__side">
        <span className="lks-vv__author">
          <button type="button" className="lks-vv__av" onClick={onAuthor} aria-label={`${author.name}, view profile`}>
            <Avatar person={author} size={46} />
          </button>
          <AnimatePresence>
            {onFollow && !following && (
              <motion.button
                type="button"
                className="lks-vv__follow"
                aria-label={`Follow ${author.name}`}
                exit={reduced ? { opacity: 0 } : { scale: [1, 1.25, 0], rotate: [0, 0, 90], transition: { duration: 0.45 } }}
                onClick={() => {
                  haptic("success");
                  onFollow();
                }}
              >
                <Icon name="plus" size={13} strokeWidth={3.2} />
              </motion.button>
            )}
          </AnimatePresence>
        </span>
        <span className="lks-vv__act">
          <LikeButton liked={like.on} onClick={() => like.toggle()} failed={like.failed} celebrate={celebrate} size={32} label={`Like, ${fullCount(like.count, "like", "likes", locale)}`} />
          <RollingCount className="lks-vv__n" value={like.count} locale={locale} />
        </span>
        {onComment && (
          <span className="lks-vv__act">
            <Pressable aria-label={`Comments, ${fullCount(comments, "comment", "comments", locale)}`} onClick={onComment}>
              <Icon name="comment" filled size={31} />
            </Pressable>
            <span className="lks-vv__n" aria-hidden="true">{formatCount(comments, locale)}</span>
          </span>
        )}
        {!live && (
          <span className="lks-vv__act">
            <Pressable aria-label="Save" aria-pressed={saved} onClick={() => { setSaved(!saved); props.onSaveChange?.(!saved); }}>
              <Icon name="bookmark" filled size={29} />
            </Pressable>
          </span>
        )}
        {onShare && (
          <span className="lks-vv__act">
            <Pressable aria-label={`Share${shares ? `, ${fullCount(shares, "share", "shares", locale)}` : ""}`} onClick={onShare}>
              <Icon name="send" filled size={28} />
            </Pressable>
            {shares != null && <span className="lks-vv__n" aria-hidden="true">{formatCount(shares, locale)}</span>}
          </span>
        )}
        {onMore && (
          <Pressable aria-label="More" onClick={onMore}>
            <Icon name="more" size={26} />
          </Pressable>
        )}
        {sound && !live && (
          <span className="lks-vv__disc" data-spin={run || undefined} aria-hidden="true">
            <Avatar person={author} size={22} />
          </span>
        )}
      </div>

      {/* Caption */}
      {!live && (
        <div className="lks-vv__cap">
          <p className="lks-vv__name">
            <strong>{author.handle ?? author.name}</strong>
            {author.verified && <VerifiedBadge size={13} />}
          </p>
          {caption && <ExpandableText text={caption} lines={2} />}
          {sound && (
            <p className="lks-vv__sound">
              <Icon name="music" size={13} strokeWidth={2.2} />
              <span className="lks-vv__marquee" data-run={run || undefined}>
                <span>{sound}</span>
                <span aria-hidden="true">{sound}</span>
              </span>
            </p>
          )}
        </div>
      )}

      {/* Scrubber */}
      {!live && (
        <div className="lks-vv__scrub" data-active={scrubbing || undefined}>
          <AnimatePresence>
            {scrubbing && (
              <motion.span className="lks-vv__stime" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} aria-hidden="true">
                {formatDuration(time)} <span>/ {formatDuration(dur)}</span>
              </motion.span>
            )}
          </AnimatePresence>
          <ScrubTrack prog={prog} />
          <input
            type="range"
            className="lks-vv__range"
            min={0}
            max={1000}
            value={Math.round((time / Math.max(1, dur)) * 1000)}
            aria-label="Seek"
            aria-valuetext={`${formatDuration(time)} of ${formatDuration(dur)}`}
            onPointerDown={() => setScrubbing(true)}
            onPointerUp={() => setScrubbing(false)}
            onBlur={() => setScrubbing(false)}
            onChange={(e) => seek(Number(e.target.value) / 1000)}
          />
        </div>
      )}
    </div>
  );
}

function ScrubTrack({ prog }: { prog: ReturnType<typeof useMotionValue<number>> }) {
  return (
    <span className="lks-vv__track" aria-hidden="true">
      <motion.span className="lks-vv__played" style={{ scaleX: prog }} />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Live overlay                                                         */
/* ------------------------------------------------------------------ */

function LiveOverlay({ live, locale }: { live: NonNullable<VerticalVideoProps["live"]>; locale?: string }) {
  const reduced = useReducedMotion();
  const [hearts, setHearts] = useState<Array<{ id: number; drift: number; hue: number }>>([]);
  const [text, setText] = useState("");
  const send = () => {
    const id = Date.now() + Math.random();
    setHearts((h) => [...h.slice(-14), { id, drift: (Math.random() - 0.5) * 60, hue: Math.floor(Math.random() * 4) }]);
    haptic("light");
    window.setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 2300);
  };
  return (
    <>
      <ul className="lks-live__stream" aria-label="Live comments" aria-live="polite" aria-relevant="additions">
        <AnimatePresence initial={false}>
          {live.comments.slice(-5).map((c) => (
            <motion.li key={c.id} layout={!reduced} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
              <Avatar person={c.person} size={26} />
              <span>
                <strong>{c.person.handle ?? c.person.name}</strong> {c.text}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <span className="lks-live__hearts" aria-hidden="true">
        {!reduced &&
          hearts.map((h) => (
            <motion.span
              key={h.id}
              className="lks-live__heart"
              data-hue={h.hue}
              initial={{ y: 0, x: 0, scale: 0.4, opacity: 0 }}
              animate={{ y: [-0, -80, -170, -260], x: [0, h.drift * 0.6, -h.drift * 0.3, h.drift], scale: [0.4, 1.1, 1, 0.9], opacity: [0, 1, 1, 0] }}
              transition={{ duration: 2.2, ease: "easeOut", times: [0, 0.25, 0.6, 1] }}
            >
              <Icon name="heart" filled size={26} />
            </motion.span>
          ))}
      </span>
      <form
        className="lks-live__bar"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          live.onSend?.(text.trim());
          setText("");
        }}
      >
        <input className="lks-sv__input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Comment…" aria-label="Comment on live video" enterKeyHint="send" />
        <Pressable className="lks-sv__icon" aria-label={`Send a heart. ${formatCount(live.viewers, locale)} watching`} onClick={send} magnetic={false} hapticKind={false}>
          <Icon name="heart" filled size={28} />
        </Pressable>
      </form>
    </>
  );
}
