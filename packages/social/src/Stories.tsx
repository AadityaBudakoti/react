import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useTransform, animate } from "motion/react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { Icon } from "./icons";
import { Avatar, VerifiedBadge } from "./Avatar";
import type { RingState, SocialPerson } from "./Avatar";
import { Pressable } from "./Press";
import { Burst } from "./Burst";
import { shortTime } from "./format";
import { capturePointer, haptic } from "./haptics";
import "./stories.css";

/* ------------------------------------------------------------------ */
/* Tray                                                                 */
/* ------------------------------------------------------------------ */

export interface StoryTrayItem {
  person: SocialPerson;
  ring: RingState;
}

export interface StoryTrayProps {
  /** People with stories, yours first. */
  items: StoryTrayItem[];
  /** Called with the index of the story pressed. */
  onOpen: (index: number) => void;
  /** "Your story" bubble at the start. */
  self?: { person: SocialPerson; hasStory?: boolean; uploading?: boolean; onAdd: () => void; onOpen?: () => void };
  /** Avatar size in px. Default 64. */
  size?: number;
  /** Accessible name of the tray. Default "Stories". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Horizontal row of story rings. Unseen first is the caller's job; seen rings turn grey. */
export function StoryTray({ items, onOpen, self, size = 66, label = "Stories", className }: StoryTrayProps) {
  const reduced = useReducedMotion();
  return (
    <ul className={cx("lks-tray", className)} aria-label={label}>
      {self && (
        <li className="lks-tray__item">
          <motion.button
            type="button"
            className="lks-tray__btn"
            whileTap={reduced ? undefined : { scale: 0.92 }}
            aria-label={self.uploading ? "Your story, uploading" : self.hasStory ? "Your story" : "Add to your story"}
            onClick={() => (self.hasStory && self.onOpen ? self.onOpen() : self.onAdd())}
          >
            <span className="lks-tray__av">
              <Avatar person={self.person} size={size} ring={self.uploading ? "seen" : self.hasStory ? "new" : "none"} uploading={self.uploading} />
              {!self.hasStory && !self.uploading && (
                <span className="lks-tray__plus" aria-hidden="true">
                  <Icon name="plus" size={13} strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="lks-tray__name" aria-hidden="true">Your story</span>
          </motion.button>
        </li>
      )}
      {items.map((it, i) => (
        <li key={it.person.id} className="lks-tray__item">
          <motion.button
            type="button"
            className="lks-tray__btn"
            whileTap={reduced ? undefined : { scale: 0.92 }}
            aria-label={`${it.person.handle && it.person.handle !== it.person.name ? `${it.person.handle}, ` : ""}${it.person.name}${it.ring === "live" ? ", live now" : it.ring === "seen" ? ", seen" : it.ring === "closeFriends" ? ", close friends story" : ", new story"}`}
            onClick={() => {
              haptic("light");
              onOpen(i);
            }}
          >
            <Avatar person={it.person} size={size} ring={it.ring} />
            <span className="lks-tray__name" aria-hidden="true" data-seen={it.ring === "seen" || undefined}>
              {it.person.handle ?? it.person.name}
            </span>
          </motion.button>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Viewer                                                               */
/* ------------------------------------------------------------------ */

export interface StorySegment {
  id: string;
  alt: string;
  /** ms. Default 5000. */
  duration?: number;
  background?: string;
  children?: ReactNode;
}

export interface StoryUser {
  person: SocialPerson;
  time: number;
  closeFriends?: boolean;
  segments: StorySegment[];
}

export interface StoryViewerProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Everyone's stories, in tray order. */
  users: StoryUser[];
  /** Index of the user to start on. Default 0. */
  startUser?: number;
  /** Called with `false` when the user dismisses it (close button, Escape, backdrop). */
  onOpenChange?: (open: boolean) => void;
  /**
   * Old name for `onOpenChange`; still works.
   * @deprecated Use `onOpenChange`.
   */
  onClose?: () => void;
  /** Called as each segment is shown (mark seen). */
  onSegmentView?: (user: number, segment: number) => void;
  /**
   * Old name for `onSegmentView`; still works.
   * @deprecated Use `onSegmentView`.
   */
  onSeen?: (user: number, segment: number) => void;
  /** Shows the reply field; called with the text sent. */
  onReply?: (user: StoryUser, text: string) => void;
  /** Shows the heart; called when a segment is liked. */
  onLike?: (user: StoryUser, seg: StorySegment) => void;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Full-screen stories. Tap right/left for next/previous, press and hold to pause
 * (the chrome fades away), swipe sideways to jump between people (cube turn),
 * swipe down to close. Keyboard: ← → Space Esc. Pauses while typing a reply or
 * when the tab is hidden.
 */
export function StoryViewer({ open, users, startUser = 0, onOpenChange, onClose: onCloseDeprecated, onSegmentView, onSeen: onSeenDeprecated, onReply, onLike, contained, now, locale , className }: StoryViewerProps) {
  const onClose = useCallback(() => (onOpenChange ? onOpenChange(false) : onCloseDeprecated?.()), [onOpenChange, onCloseDeprecated]);
  const onSeen = onSegmentView ?? onSeenDeprecated;
  const reduced = useReducedMotion();
  const [u, setU] = useState(startUser);
  const [s, setS] = useState(0);
  const [dir, setDir] = useState(1);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [typing, setTyping] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [text, setText] = useState("");
  const [liked, setLiked] = useState(0);
  const [announce, setAnnounce] = useState("");
  const progress = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useTransform(y, [0, 400], [1, 0.82]);
  const radius = useTransform(y, [0, 60], [0, 28]);
  const backdrop = useTransform(y, [0, 400], [1, 0.2]);
  const elapsed = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const gesture = useRef<{ x: number; y: number; t: number; holdTimer: number; axis: "x" | "y" | null } | null>(null);
  const labelId = useId();

  const user = users[u];
  const seg = user?.segments[s];
  const stopped = held || paused || typing || hidden;

  useEffect(() => {
    if (!open) return;
    setU(Math.min(startUser, users.length - 1));
    setS(0);
    setPaused(false);
    y.set(0);
    back.current = document.activeElement as HTMLElement | null;
    const r = requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
    const vis = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", vis);
    return () => {
      cancelAnimationFrame(r);
      document.removeEventListener("visibilitychange", vis);
      if (back.current?.isConnected) back.current.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const next = useCallback(() => {
    if (!user) return;
    if (s < user.segments.length - 1) setS(s + 1);
    else if (u < users.length - 1) {
      setDir(1);
      setU(u + 1);
      setS(0);
    } else onClose();
  }, [s, u, user, users.length, onClose]);
  const prev = useCallback(() => {
    if (s > 0) setS(s - 1);
    else if (u > 0) {
      setDir(-1);
      setU(u - 1);
      setS(0);
    } else {
      elapsed.current = 0;
      progress.set(0);
    }
  }, [s, u, progress]);
  const jumpUser = (d: 1 | -1) => {
    const n = u + d;
    if (n < 0) return;
    if (n >= users.length) return onClose();
    setDir(d);
    setU(n);
    setS(0);
  };

  useEffect(() => {
    elapsed.current = 0;
    progress.set(0);
    if (open && user && seg) {
      onSeen?.(u, s);
      setAnnounce(`${user.person.name}, story ${s + 1} of ${user.segments.length}. ${seg.alt}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, u, s]);

  useEffect(() => {
    if (!open || stopped || !seg) return;
    const dur = seg.duration ?? 5000;
    let last = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      elapsed.current += t - last;
      last = t;
      const p = elapsed.current / dur;
      progress.set(Math.min(1, p));
      if (p >= 1) next();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, stopped, seg, next, progress]);

  const close = () => {
    haptic("light");
    onClose();
  };

  if (!user || !seg) return null;
  const faceVariants = {
    enter: (d: number) => (reduced ? { opacity: 0 } : { rotateY: d * 90, transformOrigin: d > 0 ? "0% 50%" : "100% 50%", opacity: 1 }),
    center: { rotateY: 0, opacity: 1 },
    exit: (d: number) => (reduced ? { opacity: 0 } : { rotateY: d * -90, transformOrigin: d > 0 ? "100% 50%" : "0% 50%", opacity: 0.4 }),
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={root}
          className={cx("lks-sv", contained && "lks-sv--contained", className)}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelId}
          tabIndex={-1}
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
          onKeyDown={(e) => {
            if ((e.target as HTMLElement).tagName === "INPUT") {
              if (e.key === "Escape") (e.target as HTMLElement).blur();
              return;
            }
            if (e.key === "Escape") close();
            else if (e.key === "ArrowRight") next();
            else if (e.key === "ArrowLeft") prev();
            else if (e.key === " " && (e.target as HTMLElement) === root.current) {
              e.preventDefault();
              setPaused((p) => !p);
            } else return;
          }}
        >
          <motion.div className="lks-sv__dim" style={{ opacity: backdrop }} />
          <motion.div className="lks-sv__card" style={{ y, scale, borderRadius: radius }}>
            <div className="lks-sv__cube">
              <AnimatePresence initial={false} custom={dir}>
                <motion.div
                  key={u}
                  className="lks-sv__face"
                  custom={dir}
                  variants={faceVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ type: "spring", stiffness: 260, damping: 32 }}
                >
                  <div className="lks-sv__media" role="img" aria-label={seg.alt} style={{ background: seg.background }}>
                    {seg.children}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Gesture surface */}
            <div
              className="lks-sv__touch"
              onPointerDown={(e) => {
                if (e.pointerType === "mouse" && e.button !== 0) return;
                capturePointer(e.currentTarget, e.pointerId);
                gesture.current = {
                  x: e.clientX,
                  y: e.clientY,
                  t: e.timeStamp,
                  axis: null,
                  holdTimer: window.setTimeout(() => {
                    setHeld(true);
                    haptic("selection");
                  }, 200),
                };
              }}
              onPointerMove={(e) => {
                const g = gesture.current;
                if (!g) return;
                const dx = e.clientX - g.x, dy = e.clientY - g.y;
                if (!g.axis && Math.hypot(dx, dy) > 10) {
                  g.axis = Math.abs(dy) > Math.abs(dx) ? "y" : "x";
                  window.clearTimeout(g.holdTimer);
                  setHeld(true);
                }
                if (g.axis === "y") y.set(dy > 0 ? dy : dy * 0.2);
              }}
              onPointerUp={(e) => {
                const g = gesture.current;
                gesture.current = null;
                if (!g) return;
                window.clearTimeout(g.holdTimer);
                const dx = e.clientX - g.x, dy = e.clientY - g.y, dt = e.timeStamp - g.t;
                setHeld(false);
                if (g.axis === "y") {
                  if (dy > 130 || dy / Math.max(1, dt) > 0.7) close();
                  else animate(y, 0, { type: "spring", stiffness: 500, damping: 40 });
                  return;
                }
                if (g.axis === "x") {
                  if (Math.abs(dx) > 50) {
                    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
                    jumpUser((dx < 0) !== rtl ? 1 : -1);
                  }
                  return;
                }
                if (dt < 200) {
                  const r = e.currentTarget.getBoundingClientRect();
                  const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
                  const left = (e.clientX - r.left) / r.width < 0.3;
                  if (left !== rtl) prev();
                  else next();
                }
              }}
              onPointerCancel={() => {
                if (gesture.current) window.clearTimeout(gesture.current.holdTimer);
                gesture.current = null;
                setHeld(false);
                animate(y, 0);
              }}
            >
              <button type="button" className="lks-sv__zone" data-side="prev" aria-label="Previous" onClick={(e) => e.detail === 0 && prev()} />
              <button type="button" className="lks-sv__zone" data-side="next" aria-label="Next" onClick={(e) => e.detail === 0 && next()} />
            </div>

            <motion.div className="lks-sv__chrome" animate={{ opacity: held ? 0 : 1 }} transition={{ duration: 0.2 }}>
              <div className="lks-sv__bars" aria-hidden="true">
                {user.segments.map((g, i) => (
                  <span key={g.id} className="lks-sv__bar">
                    {i < s ? <span className="lks-sv__fill" /> : i === s ? <motion.span className="lks-sv__fill" style={{ scaleX: progress }} /> : null}
                  </span>
                ))}
              </div>
              <div className="lks-sv__head">
                <Avatar person={user.person} size={32} />
                <p id={labelId} className="lks-sv__who">
                  <strong>{user.person.handle ?? user.person.name}</strong>
                  {user.person.verified && <VerifiedBadge size={12} />}
                  <span className="lks-sv__time">{shortTime(user.time, now ?? Date.now(), locale)}</span>
                  {user.closeFriends && <span className="lks-sv__cf">Close friends</span>}
                </p>
                <Pressable className="lks-sv__icon" aria-label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)} magnetic={false}>
                  <Icon name={paused ? "play" : "pause"} filled size={20} />
                </Pressable>
                <Pressable className="lks-sv__icon" aria-label="Close" onClick={close} magnetic={false}>
                  <Icon name="close" size={24} strokeWidth={2.2} />
                </Pressable>
              </div>
            </motion.div>

            <motion.form
              className="lks-sv__reply"
              animate={{ opacity: held ? 0 : 1 }}
              onSubmit={(e) => {
                e.preventDefault();
                const t = text.trim();
                if (!t) return;
                onReply?.(user, t);
                setText("");
                haptic("success");
                (document.activeElement as HTMLElement | null)?.blur();
              }}
            >
              <input
                className="lks-sv__input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onFocus={() => setTyping(true)}
                onBlur={() => setTyping(false)}
                placeholder={`Reply to ${user.person.handle ?? user.person.name}…`}
                aria-label={`Reply to ${user.person.name}`}
                enterKeyHint="send"
              />
              {text.trim() ? (
                <Pressable type="submit" className="lks-sv__icon" aria-label="Send reply" magnetic={false}>
                  <Icon name="send" size={24} />
                </Pressable>
              ) : (
                <span className="lks-like">
                  <Pressable
                    className="lks-sv__icon"
                    aria-label="Like story"
                    aria-pressed={liked > 0}
                    magnetic={false}
                    onClick={() => {
                      setLiked(Date.now());
                      onLike?.(user, seg);
                    }}
                  >
                    <Icon name="heart" filled={liked > 0} size={26} />
                  </Pressable>
                  <Burst trigger={liked} kind="particles" />
                </span>
              )}
            </motion.form>
            <p className="lk-sr-only" aria-live="polite">{announce}{paused ? ". Paused" : ""}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
