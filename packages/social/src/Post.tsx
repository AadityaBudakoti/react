import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent as RPointerEvent, ReactNode } from "react";
import { motion } from "motion/react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { Icon } from "./icons";
import type { IconName } from "./icons";
import { Avatar, VerifiedBadge } from "./Avatar";
import type { RingState, SocialPerson } from "./Avatar";
import { Pressable } from "./Press";
import { Burst } from "./Burst";
import { RollingCount } from "./Numbers";
import { ExpandableText } from "./RichText";
import type { RichTextHandlers } from "./RichText";
import { useOptimisticToggle } from "./Optimistic";
import { flyTo } from "./Fly";
import { fullCount, shortTime, formatCount } from "./format";
import { haptic } from "./haptics";
import "./post.css";
import { prefersReducedMotion } from "@aadi-ui/core";

/* ------------------------------------------------------------------ */
/* Like                                                                 */
/* ------------------------------------------------------------------ */

export interface LikeButtonProps {
  /** Whether the post is liked (filled red heart). */
  liked: boolean;
  /** Called when the button is pressed; flip `liked` in response. */
  onClick?: () => void;
  /**
   * Old name for `onClick`; still works.
   * @deprecated Use `onClick`.
   */
  onPress?: () => void;
  /** Bump to play the "failed" shake. */
  failed?: number;
  /** Icon size in px. Default 26. */
  size?: number;
  /** Bump to play the particle trail without a press (e.g. after a double-tap). */
  celebrate?: number;
  /** Accessible name. Default "Like" (state is read from aria-pressed). */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Heart that pops and throws a ring of particles when liked; shakes if the like failed. */
export function LikeButton({ liked, onClick, onPress: onPressDeprecated, failed = 0, size = 26, celebrate = 0, label = "Like", className }: LikeButtonProps) {
  const onPress = onClick ?? onPressDeprecated ?? (() => {});
  const reduced = useReducedMotion();
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    if (celebrate) setBurst(celebrate);
  }, [celebrate]);
  return (
    <span className={cx("lks-like", className)}>
      <motion.span key={failed} animate={failed && !reduced ? { x: [0, -6, 6, -4, 4, 0] } : undefined} transition={{ duration: 0.4 }} style={{ display: "inline-grid" }}>
        <Pressable
          aria-label={label}
          aria-pressed={liked}
          hapticKind={liked ? "light" : "medium"}
          className="lks-like__btn"
          data-on={liked || undefined}
          onClick={() => {
            if (!liked) setBurst(Date.now());
            onPress();
          }}
        >
          <motion.span
            key={liked ? "on" : "off"}
            initial={reduced ? false : liked ? { scale: 0.5 } : { scale: 1.15 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 600, damping: 13 }}
            style={{ display: "grid" }}
          >
            <Icon name="heart" filled={liked} size={size} />
          </motion.span>
        </Pressable>
      </motion.span>
      <Burst trigger={burst} kind="particles" />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Media carousel                                                       */
/* ------------------------------------------------------------------ */

export interface MediaItem {
  id: string;
  alt: string;
  src?: string;
  /** Placeholder / background (colour or gradient) while loading or when no src. */
  background?: string;
  /** width / height. Default 4/5 (portrait, like most feeds). */
  aspect?: number;
  kind?: "image" | "video";
  /** Content drawn over the media (e.g. generated artwork in demos). */
  children?: ReactNode;
}

export interface MediaCarouselProps {
  /** Photos or videos, swiped or stepped with the arrow keys. */
  items: MediaItem[];
  /** Double tap / double click with the position, in px, relative to the carousel. */
  onDoubleTap?: (x: number, y: number) => void;
  /** Content laid over the media (e.g. the double-tap heart). */
  overlay?: ReactNode;
  /** Accessible name of the carousel. Default "Post media". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Swipeable media with scroll-snap (native momentum on iOS), page dots, a "2/5"
 * counter, arrow buttons for pointer users, and arrow keys. Images lazy-load and
 * keep their aspect ratio so the feed doesn't jump.
 */
export function MediaCarousel({ items, onDoubleTap, overlay, label = "Media", className }: MediaCarouselProps) {
  const track = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const lastTap = useRef({ t: 0, x: 0, y: 0 });
  const aspect = items[0]?.aspect ?? 4 / 5;
  const many = items.length > 1;
  const programmatic = useRef(0);
  const onScroll = () => {
    const el = track.current;
    if (!el || !el.clientWidth) return;
    // While a button/arrow-key scroll animates, don't let the halfway point flip the counter back.
    if (performance.now() - programmatic.current < 450) return;
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    setIndex(Math.min(items.length - 1, Math.max(0, i)));
  };
  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const n = Math.min(items.length - 1, Math.max(0, i));
    programmatic.current = performance.now();
    el.scrollTo({ left: (rtl ? -1 : 1) * n * el.clientWidth, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    setIndex(n);
  };
  const tap = (e: RPointerEvent<HTMLDivElement>) => {
    if (!onDoubleTap || (e.pointerType === "mouse" && e.button !== 0)) return;
    const r = root.current!.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const p = lastTap.current;
    if (e.timeStamp - p.t < 300 && Math.hypot(x - p.x, y - p.y) < 40) {
      lastTap.current = { t: 0, x: 0, y: 0 };
      onDoubleTap(x, y);
    } else lastTap.current = { t: e.timeStamp, x, y };
  };
  return (
    <div
      ref={root}
      className={cx("lks-media", className)}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      style={{ aspectRatio: String(aspect) }}
      onKeyDown={(e: KeyboardEvent) => {
        if (!many) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
          e.preventDefault();
          go(index + ((e.key === "ArrowRight") !== rtl ? 1 : -1));
        }
      }}
    >
      <div ref={track} className="lks-media__track" onScroll={onScroll} onPointerUp={tap} tabIndex={many ? 0 : -1} aria-label={many ? `${label}, ${index + 1} of ${items.length}. Use arrow keys to move.` : undefined}>
        {items.map((m, i) => (
          <div key={m.id} className="lks-media__slide" role={many ? "group" : undefined} aria-roledescription={many ? "slide" : undefined} aria-label={many ? `${i + 1} of ${items.length}` : undefined} aria-hidden={many && i !== index ? true : undefined} style={{ background: m.background }}>
            {m.src && (
              <img
                src={m.src}
                alt={m.alt}
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
                data-loaded={loaded[m.id] || undefined}
                onLoad={() => setLoaded((l) => ({ ...l, [m.id]: true }))}
              />
            )}
            {!m.src && <span role="img" aria-label={m.alt} className="lks-media__art">{m.children}</span>}
            {m.kind === "video" && <span className="lks-media__kind" aria-hidden="true"><Icon name="play" filled size={16} /></span>}
          </div>
        ))}
      </div>
      {many && (
        <>
          <span className="lks-media__count" aria-hidden="true">{index + 1}/{items.length}</span>
          <button type="button" className="lks-media__arrow" data-dir="prev" aria-label="Previous" tabIndex={-1} hidden={index === 0} onClick={() => go(index - 1)}>
            <Icon name="chevronLeft" size={18} strokeWidth={2.4} />
          </button>
          <button type="button" className="lks-media__arrow" data-dir="next" aria-label="Next" tabIndex={-1} hidden={index === items.length - 1} onClick={() => go(index + 1)}>
            <Icon name="chevronRight" size={18} strokeWidth={2.4} />
          </button>
        </>
      )}
      {overlay}
      {many && <PageDots count={items.length} index={index} className="lks-media__dots" />}
    </div>
  );
}

export interface PageDotsProps {
  /** Number of pages. */
  count: number;
  /** Current page, from 0. */
  index: number;
  /** Extra class on the root element. */
  className?: string;
  /** Most dots before the outer ones shrink (iOS style). Default 5. */
  max?: number;
}

/** iOS page dots. Long sets shrink the edge dots instead of overflowing. */
export function PageDots({ count, index, className, max = 7 }: PageDotsProps) {
  const start = Math.max(0, Math.min(index - Math.floor(max / 2), count - max));
  const shown = Array.from({ length: Math.min(count, max) }, (_, k) => start + k);
  return (
    <span className={cx("lks-dots", className)} aria-hidden="true">
      {shown.map((i) => {
        const edge = count > max && ((i === start && start > 0) || (i === start + max - 1 && i < count - 1));
        return <span key={i} className="lks-dots__d" data-on={i === index || undefined} data-edge={edge || undefined} />;
      })}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Post card                                                            */
/* ------------------------------------------------------------------ */

export interface PostComment {
  author: SocialPerson;
  text: string;
}

export interface PostData {
  id: string;
  author: SocialPerson;
  ring?: RingState;
  /** ms epoch */
  time: number;
  location?: string;
  text?: string;
  media?: MediaItem[];
  likes: number;
  liked: boolean;
  saved: boolean;
  comments: number;
  shares?: number;
  /** A few people you know who liked it, for "Liked by X and N others". */
  likedBy?: SocialPerson[];
  topComments?: PostComment[];
  sponsored?: boolean;
  edited?: boolean;
  /** Hide the like count (creator setting). */
  hideLikes?: boolean;
}

export interface PostCardProps extends RichTextHandlers {
  /** The post: author, media, caption, counts and your like/save state. */
  post: PostData;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Return a promise to get rollback-with-shake on failure. */
  onLikeChange?: (liked: boolean) => void | Promise<unknown>;
  /** Called with the new saved state; return a promise to roll back on failure. */
  onSaveChange?: (saved: boolean) => void | Promise<unknown>;
  /** Called by the comment button and the "View all comments" link. */
  onComment?: () => void;
  /** Called by the share button. */
  onShare?: () => void;
  /** Called by the ⋯ button. */
  onMore?: () => void;
  /** Called when the author's name or avatar is pressed. */
  onAuthor?: () => void;
  /** Called when the like count is pressed (show who liked it). */
  onLikes?: () => void;
  /** Element that saved posts fly to (the profile tab, a Saved button). */
  saveTarget?: () => Element | null;
  /** Feed position for aria-posinset in a feed. */
  position?: { index: number; total: number };
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Feed post: header with story ring and verified badge, media with double-tap to
 * like (big heart where you tapped), action row, "Liked by", caption with more,
 * comment preview and time. Likes and saves are optimistic.
 */
export function PostCard({ post, now, locale, onLikeChange, onSaveChange, onComment, onShare, onMore, onAuthor, onLikes, saveTarget, position, className, ...rich }: PostCardProps) {
  const headId = useId();
  const like = useOptimisticToggle(post.liked, post.likes, onLikeChange);
  const save = useOptimisticToggle(post.saved, 0, onSaveChange);
  const [heart, setHeart] = useState<{ n: number; x: number; y: number }>({ n: 0, x: 0, y: 0 });
  const [celebrate, setCelebrate] = useState(0);
  const saveBtn = useRef<HTMLButtonElement>(null);
  const t = now ?? Date.now();
  const doubleTap = useCallback(
    (x: number, y: number) => {
      setHeart({ n: Date.now(), x, y });
      haptic("medium");
      if (!like.on) {
        like.toggle(true);
        setCelebrate(Date.now());
      }
    },
    [like],
  );
  const a = post.author;
  const others = post.likedBy?.length ? like.count - 1 : 0;
  return (
    <article className={cx("lks-post", className)} aria-labelledby={headId} aria-posinset={position ? position.index + 1 : undefined} aria-setsize={position?.total}>
      <header className="lks-post__head">
        <button type="button" className="lks-post__who" onClick={onAuthor} aria-label={`${a.name}${a.verified ? ", verified" : ""}, view profile`}>
          <Avatar person={a} size={34} ring={post.ring ?? "none"} />
        </button>
        <div className="lks-post__meta">
          <p id={headId} className="lks-post__name">
            <span>{a.handle ?? a.name}</span>
            {a.verified && <VerifiedBadge size={13} />}
            <span className="lks-post__time" aria-hidden="true"> · {shortTime(post.time, t, locale)}</span>
          </p>
          {(post.location || post.sponsored) && <p className="lks-post__sub">{post.sponsored ? "Sponsored" : post.location}</p>}
        </div>
        {onMore && (
          <Pressable aria-label="More options" onClick={onMore} className="lks-post__more">
            <Icon name="more" size={22} />
          </Pressable>
        )}
      </header>

      {post.media?.length ? (
        <MediaCarousel
          items={post.media}
          label={`Post by ${a.name}`}
          onDoubleTap={doubleTap}
          overlay={<Burst trigger={heart.n} kind="heart" x={heart.x} y={heart.y} color="#fff" />}
        />
      ) : null}

      <div className="lks-post__actions">
        <LikeButton liked={like.on} onClick={() => like.toggle()} failed={like.failed} celebrate={celebrate} />
        {onComment && (
          <Pressable aria-label={`Comment, ${fullCount(post.comments, "comment", "comments", locale)}`} onClick={onComment}>
            <Icon name="comment" size={25} />
          </Pressable>
        )}
        {onShare && (
          <Pressable aria-label="Share" onClick={onShare}>
            <Icon name="send" size={24} />
          </Pressable>
        )}
        <span className="lks-post__spacer" />
        <motion.span key={save.failed} animate={save.failed ? { x: [0, -5, 5, -3, 3, 0] } : undefined} transition={{ duration: 0.4 }} style={{ display: "inline-grid" }}>
          <Pressable
            ref={saveBtn}
            aria-label="Save"
            aria-pressed={save.on}
            onClick={() => {
              if (!save.on) flyTo(saveBtn.current, saveTarget?.() ?? null);
              save.toggle();
            }}
          >
            <Icon name="bookmark" filled={save.on} size={24} />
          </Pressable>
        </motion.span>
      </div>

      <div className="lks-post__body">
        {!post.hideLikes && like.count > 0 && (
          <p className="lks-post__likes">
            {post.likedBy?.length && others >= 0 ? (
              <>
                Liked by <strong>{post.likedBy[0]!.handle ?? post.likedBy[0]!.name}</strong>
                {others > 0 && (
                  <>
                    {" "}and{" "}
                    <button type="button" className="lks-link-strong" onClick={onLikes}>
                      {fullCount(others, "other", "others", locale)}
                    </button>
                  </>
                )}
              </>
            ) : (
              <button type="button" className="lks-link-strong" onClick={onLikes}>
                <RollingCount value={like.count} label={fullCount(like.count, "like", "likes", locale)} locale={locale} /> <span aria-hidden="true">{like.count === 1 ? "like" : "likes"}</span>
              </button>
            )}
          </p>
        )}
        {post.text && <ExpandableText lead={a.handle ?? a.name} text={post.text} {...rich} />}
        {post.comments > 0 && onComment && (
          <button type="button" className="lks-post__allc" onClick={onComment}>
            {post.comments === 1 ? "View 1 comment" : `View all ${formatCount(post.comments, locale)} comments`}
          </button>
        )}
        {post.topComments?.slice(0, 2).map((c, i) => (
          <p key={i} className="lks-post__c">
            <strong>{c.author.handle ?? c.author.name}</strong> {c.text}
          </p>
        ))}
        <p className="lks-post__date">
          <time dateTime={new Date(post.time).toISOString()} title={new Date(post.time).toLocaleString(locale)}>
            {shortTime(post.time, t, locale)}
          </time>
          {post.edited && <span> · Edited</span>}
        </p>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Vote control                                                         */
/* ------------------------------------------------------------------ */

export type Vote = "up" | "down" | null;

export interface VoteControlProps {
  /** Net score shown between the arrows (compact, read in full). */
  score: number;
  /** Your vote: "up", "down" or null. */
  vote: Vote;
  /** Called with the new vote (pressing the current one clears it). */
  onVote: (v: Vote) => void;
  /** Arrows side by side or stacked. Default "horizontal". */
  orientation?: "horizontal" | "vertical";
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Up/down vote pill (forums). Tapping your current vote clears it. */
export function VoteControl({ score, vote, onVote, orientation = "horizontal", locale, className }: VoteControlProps) {
  const reduced = useReducedMotion();
  const shown = score;
  const btn = (dir: "up" | "down") => {
    const on = vote === dir;
    return (
      <Pressable
        aria-label={dir === "up" ? "Upvote" : "Downvote"}
        aria-pressed={on}
        hapticKind="selection"
        className="lks-vote__btn"
        data-dir={dir}
        onClick={() => onVote(on ? null : dir)}
      >
        <motion.span key={on ? "on" : "off"} initial={reduced || !on ? false : { y: dir === "up" ? 4 : -4, scale: 0.8 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 15 }} style={{ display: "grid" }}>
          <Icon name={dir === "up" ? "upvote" : "downvote"} filled={on} size={20} />
        </motion.span>
      </Pressable>
    );
  };
  return (
    <div className={cx("lks-vote", className)} data-orientation={orientation} data-vote={vote ?? undefined} role="group" aria-label="Votes">
      {btn("up")}
      <RollingCount className="lks-vote__n" value={shown} locale={locale} label={fullCount(shown, "point", "points", locale)} />
      {btn("down")}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reactions                                                            */
/* ------------------------------------------------------------------ */

export interface Reaction {
  id: string;
  /** A single system glyph. */
  glyph: string;
  label: string;
}

export const defaultReactions: Reaction[] = [
  { id: "like", glyph: "\u{1F44D}", label: "Like" },
  { id: "love", glyph: "❤️", label: "Love" },
  { id: "haha", glyph: "\u{1F602}", label: "Haha" },
  { id: "wow", glyph: "\u{1F62E}", label: "Wow" },
  { id: "sad", glyph: "\u{1F622}", label: "Sad" },
  { id: "care", glyph: "\u{1F64F}", label: "Thanks" },
];

export interface ReactionButtonProps {
  /** Chosen reaction id, or null for none. */
  value: string | null;
  /** Called with the chosen reaction id, or null when the reaction is removed. */
  onValueChange?: (id: string | null) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (id: string | null) => void;
  /** Reactions offered in the picker. Default `defaultReactions`. */
  reactions?: Reaction[];
  /** Content of the button when nothing is chosen. */
  idleIcon?: IconName;
  /** Accessible name and text when nothing is chosen. Default "React". */
  idleLabel?: string;
  /** Extra class on the root element. */
  className?: string;
}

const SLOT = 46;

/**
 * Tap = default reaction on/off. Long-press (or ArrowUp / context-menu key) opens
 * the picker; keep the finger down and slide to scrub — the highlight follows with
 * a springy trail and the hovered glyph grows — then lift to choose. Sliding far
 * off the bar cancels. Keyboard: arrows, Enter, Esc.
 */
export function ReactionButton({ value, onValueChange, onChange: onChangeDeprecated, reactions = defaultReactions, idleIcon = "heart", idleLabel = "React", className }: ReactionButtonProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const [shift, setShift] = useState(0);
  const [rtl, setRtl] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const press = useRef<{ timer: number; x: number; y: number; opened: boolean; moved: boolean } | null>(null);
  const items = useRef<Array<HTMLButtonElement | null>>([]);
  const current = reactions.find((r) => r.id === value) ?? null;
  const menuId = useId();

  const close = (focusBack = true) => {
    setOpen(false);
    setHi(-1);
    if (focusBack) btn.current?.focus({ preventScroll: true });
  };
  const choose = (i: number) => {
    const r = reactions[i];
    if (!r) return;
    haptic("success");
    onChange(r.id === value ? null : r.id);
    close();
  };
  // Keep the bar on screen.
  useEffect(() => {
    if (!open || !bar.current) return;
    setRtl(getComputedStyle(bar.current).direction === "rtl");
    const r = bar.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const bound = (btn.current?.closest("[data-lks-bounds]") as HTMLElement | null)?.getBoundingClientRect();
    const left = bound ? bound.left + 8 : 8;
    const right = bound ? bound.right - 8 : vw - 8;
    setShift(r.left < left ? left - r.left : r.right > right ? right - r.right : 0);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!bar.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const indexAt = (x: number, y: number) => {
    const r = bar.current?.getBoundingClientRect();
    if (!r) return -1;
    if (y < r.top - 70 || y > r.bottom + 90) return -1;
    const rtl = getComputedStyle(bar.current!).direction === "rtl";
    const rel = rtl ? r.right - x : x - r.left;
    return Math.max(0, Math.min(reactions.length - 1, Math.floor((rel - 6) / SLOT)));
  };

  return (
    <span className={cx("lks-react", className)}>
      <Pressable
        ref={btn}
        className="lks-react__btn"
        hapticKind={false}
        aria-label={current ? `${current.label}. Remove reaction` : idleLabel}
        aria-pressed={!!current}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onContextMenu={(e) => {
          e.preventDefault();
          if (!open) {
            setOpen(true);
            setHi(Math.max(0, reactions.findIndex((r) => r.id === value)));
          }
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          const target = e.currentTarget;
          const id = e.pointerId;
          press.current = {
            x: e.clientX,
            y: e.clientY,
            opened: false,
            moved: false,
            timer: window.setTimeout(() => {
              if (!press.current) return;
              press.current.opened = true;
              haptic("medium");
              setOpen(true);
              try {
                target.setPointerCapture(id);
              } catch {
                /* pointer already gone */
              }
            }, 380),
          };
        }}
        onPointerMove={(e) => {
          const p = press.current;
          if (!p) return;
          if (!p.opened) {
            if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) {
              window.clearTimeout(p.timer);
              press.current = null;
            }
            return;
          }
          if (Math.abs(e.clientX - p.x) > 8 || Math.abs(e.clientY - p.y) > 8) p.moved = true;
          const i = indexAt(e.clientX, e.clientY);
          if (i !== hi) {
            if (i >= 0) haptic("selection");
            setHi(i);
          }
        }}
        onPointerUp={() => {
          const p = press.current;
          press.current = null;
          if (!p) return;
          window.clearTimeout(p.timer);
          if (p.opened) {
            if (p.moved) {
              if (hi >= 0) choose(hi);
              else close(false);
            }
            // Released without moving: leave open for a tap.
          }
        }}
        onPointerCancel={() => {
          if (press.current) window.clearTimeout(press.current.timer);
          press.current = null;
        }}
        onClick={(e) => {
          // A long-press ends in a click on some browsers; only short taps toggle.
          if (open) {
            e.preventDefault();
            return;
          }
          haptic(current ? "light" : "medium");
          onChange(current ? null : reactions[0]!.id);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || (e.key === "F10" && e.shiftKey) || e.key === "ContextMenu") {
            e.preventDefault();
            setOpen(true);
            const i = Math.max(0, reactions.findIndex((r) => r.id === value));
            setHi(i);
            requestAnimationFrame(() => items.current[i]?.focus());
          }
        }}
      >
        <motion.span key={current?.id ?? "none"} className="lks-react__face" initial={reduced ? false : { scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 14 }}>
          {current ? <span className="lks-react__glyph" aria-hidden="true">{current.glyph}</span> : <Icon name={idleIcon} size={24} />}
        </motion.span>
      </Pressable>
      {open && (
        <motion.div
          ref={bar}
          id={menuId}
          role="menu"
          aria-label="Reactions"
          aria-orientation="horizontal"
          className="lks-react__bar"
          style={{ x: shift }}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.6 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 30 }}
          onKeyDown={(e) => {
            const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
            let n = hi;
            if (e.key === "ArrowRight") n = hi + (rtl ? -1 : 1);
            else if (e.key === "ArrowLeft") n = hi + (rtl ? 1 : -1);
            else if (e.key === "Home") n = 0;
            else if (e.key === "End") n = reactions.length - 1;
            else if (e.key === "Escape" || e.key === "Tab") {
              e.preventDefault();
              close();
              return;
            } else return;
            e.preventDefault();
            n = (n + reactions.length) % reactions.length;
            setHi(n);
            items.current[n]?.focus();
          }}
        >
          <ScrubTrail index={hi} rtl={rtl} />
          {reactions.map((r, i) => (
            <motion.button
              key={r.id}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={r.id === value}
              aria-label={r.label}
              tabIndex={i === Math.max(0, hi) ? 0 : -1}
              className="lks-react__opt"
              initial={reduced ? false : { y: 14, opacity: 0 }}
              animate={{ y: hi === i ? -12 : 0, scale: hi === i ? 1.45 : hi >= 0 ? 0.9 : 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 22, delay: reduced ? 0 : open && hi < 0 ? i * 0.025 : 0 }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHi(i)}
              onFocus={() => setHi(i)}
              onClick={() => choose(i)}
            >
              <span aria-hidden="true">{r.glyph}</span>
              {hi === i && <span className="lks-react__tip" aria-hidden="true">{r.label}</span>}
            </motion.button>
          ))}
        </motion.div>
      )}
    </span>
  );
}

/** The highlight behind the hovered reaction plus two lagging ghosts (the trail). */
function ScrubTrail({ index, rtl }: { index: number; rtl: boolean }) {
  const reduced = useReducedMotion();
  if (index < 0) return null;
  const x = (6 + index * SLOT) * (rtl ? -1 : 1);
  return (
    <>
      {!reduced && (
        <>
          <motion.span className="lks-react__trail" data-k="2" initial={false} animate={{ x }} transition={{ type: "spring", stiffness: 140, damping: 18 }} />
          <motion.span className="lks-react__trail" data-k="1" initial={false} animate={{ x }} transition={{ type: "spring", stiffness: 260, damping: 22 }} />
        </>
      )}
      <motion.span className="lks-react__hi" initial={false} animate={{ x }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 620, damping: 34 }} />
    </>
  );
}
