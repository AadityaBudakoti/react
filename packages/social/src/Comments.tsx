import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BottomSheet, useReducedMotion } from "@aadi-ui/react";
import { Icon } from "./icons";
import { Avatar, VerifiedBadge } from "./Avatar";
import type { SocialPerson } from "./Avatar";
import { Pressable } from "./Press";
import { renderRich } from "./RichText";
import { useOptimisticToggle } from "./Optimistic";
import { formatCount, fullCount, shortTime } from "./format";
import { haptic } from "./haptics";
import "./comments.css";

export interface CommentData {
  id: string;
  author: SocialPerson;
  text: string;
  time: number;
  likes: number;
  liked: boolean;
  /** Pinned by the creator. */
  pinned?: boolean;
  /** Liked by the post's author. */
  creatorLiked?: boolean;
  replies?: CommentData[];
  pending?: boolean;
}

function CommentRow({ c, now, locale, onReply, onLike, depth = 0, creator }: { c: CommentData; now: number; locale?: string; onReply: (c: CommentData) => void; onLike?: (c: CommentData, v: boolean) => void; depth?: number; creator?: SocialPerson }) {
  const like = useOptimisticToggle(c.liked, c.likes, (v) => onLike?.(c, v));
  const [showReplies, setShowReplies] = useState(false);
  const reduced = useReducedMotion();
  // Your own new reply opens the thread so you can see it land.
  const pendingReply = c.replies?.some((r) => r.pending);
  useEffect(() => {
    if (pendingReply) setShowReplies(true);
  }, [pendingReply]);
  return (
    <li className="lks-cmt" data-depth={depth} data-pending={c.pending || undefined}>
      <Avatar person={c.author} size={depth ? 26 : 34} />
      <div className="lks-cmt__body">
        <p className="lks-cmt__meta">
          <strong>{c.author.handle ?? c.author.name}</strong>
          {c.author.verified && <VerifiedBadge size={11} />}
          <span>{c.pending ? "Posting…" : shortTime(c.time, now, locale)}</span>
          {c.pinned && (
            <span className="lks-cmt__pin">
              <Icon name="pin" filled size={11} /> Pinned
            </span>
          )}
        </p>
        <p className="lks-cmt__text">{renderRich(c.text)}</p>
        <p className="lks-cmt__acts">
          <button type="button" onClick={() => onReply(c)} aria-label={`Reply to ${c.author.name}`}>
            Reply
          </button>
          {c.creatorLiked && creator && (
            <span className="lks-cmt__creator">
              <Icon name="heart" filled size={11} /> by {creator.handle ?? creator.name}
            </span>
          )}
        </p>
        {c.replies && c.replies.length > 0 && (
          <>
            <button type="button" className="lks-cmt__more" aria-expanded={showReplies} onClick={() => setShowReplies(!showReplies)}>
              <span aria-hidden="true" className="lks-cmt__line" />
              {showReplies ? "Hide replies" : `View ${fullCount(c.replies.length, "reply", "replies", locale)}`}
            </button>
            <AnimatePresence initial={false}>
              {showReplies && (
                <motion.ul className="lks-cmts" initial={reduced ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}>
                  {c.replies.map((r) => (
                    <CommentRow key={r.id} c={r} now={now} locale={locale} onReply={onReply} onLike={onLike} depth={1} creator={creator} />
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </>
        )}
      </div>
      <span className="lks-cmt__like">
        <Pressable aria-label={`Like comment, ${fullCount(like.count, "like", "likes", locale)}`} aria-pressed={like.on} onClick={() => like.toggle()} magnetic={false} data-on={like.on || undefined} className="lks-cmt__heart">
          <motion.span key={String(like.on)} initial={reduced || !like.on ? false : { scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 12 }} style={{ display: "grid" }}>
            <Icon name="heart" filled={like.on} size={14} />
          </motion.span>
        </Pressable>
        {like.count > 0 && <span aria-hidden="true">{formatCount(like.count, locale)}</span>}
      </span>
    </li>
  );
}

export interface CommentsSheetProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (o: boolean) => void;
  /** Comments with their replies. */
  comments: CommentData[];
  /** You (avatar next to the input). */
  me: SocialPerson;
  /** The post's author (their replies get a Creator tag). */
  creator?: SocialPerson;
  /** Total count for the title (may exceed the loaded comments). */
  total?: number;
  /** Called with the new comment and, for a reply, the comment replied to. */
  onPost: (text: string, replyTo?: CommentData) => void;
  /** Called when a comment's heart changes. */
  onLike?: (c: CommentData, v: boolean) => void;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Quick-insert reactions above the field. */
  quick?: string[];
  /** Extra class on the root element. */
  className?: string;
}

/** Comments in a bottom sheet: threads that expand, comment likes, pinned/creator-liked markers, reply-to chip. */
export function CommentsSheet({ open, onOpenChange, comments, me, creator, total, onPost, onLike, now, locale, contained, quick = ["❤️", "\u{1F64C}", "\u{1F525}", "\u{1F44F}", "\u{1F622}", "\u{1F60D}", "\u{1F62E}", "\u{1F602}"], className }: CommentsSheetProps) {
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<CommentData | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const t = now ?? Date.now();
  const post = () => {
    const v = text.trim();
    if (!v) return;
    haptic("light");
    onPost(v, replyTo ?? undefined);
    setText("");
    setReplyTo(null);
    // The Post button disables itself; keep focus in the field so Esc and typing still work.
    input.current?.focus();
  };
  return (
    <BottomSheet className={className} open={open} onOpenChange={onOpenChange} title={total != null ? `Comments (${formatCount(total, locale)})` : "Comments"} detents={[0.62, 0.94]} contained={contained}>
      <div className="lks-cmtsheet">
        {comments.length ? (
          <ul className="lks-cmts">
            {comments.map((c) => (
              <CommentRow key={c.id} c={c} now={t} locale={locale} onLike={onLike} creator={creator} onReply={(c) => { setReplyTo(c); setText(`@${c.author.handle ?? c.author.name} `); input.current?.focus(); }} />
            ))}
          </ul>
        ) : (
          <p className="lks-cmtsheet__empty">
            <strong>No comments yet</strong>
            <span>Start the conversation.</span>
          </p>
        )}
        <div className="lks-cmtsheet__foot">
          <div className="lks-cmtsheet__quick" role="group" aria-label="Quick reactions">
            {quick.map((q) => (
              <button key={q} type="button" onClick={() => setText((v) => v + q)} aria-label={`Insert ${q}`}>
                {q}
              </button>
            ))}
          </div>
          {replyTo && (
            <p className="lks-cmtsheet__reply">
              Replying to {replyTo.author.handle ?? replyTo.author.name}
              <button type="button" aria-label="Cancel reply" onClick={() => { setReplyTo(null); setText(""); }}>
                <Icon name="close" size={14} strokeWidth={2.4} />
              </button>
            </p>
          )}
          <form
            className="lks-cmtsheet__form"
            onSubmit={(e) => {
              e.preventDefault();
              post();
            }}
          >
            <Avatar person={me} size={34} />
            <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder={creator ? `Add a comment for ${creator.handle ?? creator.name}…` : "Add a comment…"} aria-label="Add a comment" enterKeyHint="send" />
            <button type="submit" className="lks-cmtsheet__post" disabled={!text.trim()}>
              Post
            </button>
          </form>
        </div>
      </div>
    </BottomSheet>
  );
}
