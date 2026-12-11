import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { BottomSheet, Button, SegmentedControl, cx, useReducedMotion } from "@aadi-ui/react";
import { ActionSheet, VerifiedBadge, haptic } from "@aadi-ui/social";
import { DatingIcon } from "./icons";
import { profileAges, profileName, profileSpoken, type DatingProfile } from "./types";
import { clock, timeAgo, timeAgoSpoken, timeLeft, timeLeftSpoken, useBoundsHost, useModalFocus, useNow } from "./utils";
import { InFrame } from "./InFrame";
import "./connect.css";

/* ================================================================== likes you */

export interface LikeReceived {
  id: string;
  profile: DatingProfile;
  at: number;
  rose?: boolean;
  /** Their comment. */
  comment?: string;
  /** What they liked ("your photo", "your answer about chai"). */
  liked?: string;
}

export interface LikesYouGridProps {
  /** People who liked you; blurred while locked. */
  likes: LikeReceived[];
  /** Free tier: photos blurred, names hidden, one upgrade button. */
  locked?: boolean;
  /** Called when an unlocked like is opened. */
  onOpen?: (like: LikeReceived) => void;
  /** Locked: shows the upgrade button and is called by it. */
  onUpgrade?: () => void;
  /** Plan name for the upgrade button ("Plus"). */
  planName?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Who has already liked you, roses first then newest. Unlocked: each tile opens
 * that person and shows what they liked and their comment. Locked: blurred tiles,
 * no names, and one clear button to upgrade (the tiles aren't focusable; the count
 * is said once).
 */
export function LikesYouGrid({ likes, locked, onOpen, onUpgrade, planName = "Plus", className }: LikesYouGridProps) {
  const now = useNow(60000);
  const sorted = [...likes].sort((a, b) => Number(!!b.rose) - Number(!!a.rose) || b.at - a.at);
  const n = likes.length;
  if (locked)
    return (
      <div className={cx("lkd-likes", className)} data-locked="">
        <ul className="lkd-likes__grid" aria-hidden="true">
          {sorted.slice(0, 6).map((l) => (
            <li key={l.id} className="lkd-likes__tile">
              <img src={l.profile.photos[0]?.src} alt="" />
              {l.rose && <span className="lkd-likes__rose"><DatingIcon name="rose" size={14} strokeWidth={2} /></span>}
            </li>
          ))}
        </ul>
        <div className="lkd-likes__gate">
          <p className="lkd-likes__count">
            <strong>{n}</strong> {n === 1 ? "person likes" : "people like"} you
          </p>
          <p className="lkd-likes__why">See who they are and match instantly.</p>
          {onUpgrade && (
            <Button variant="filled" size="lg" onClick={onUpgrade}>
              See who with {planName}
            </Button>
          )}
        </div>
      </div>
    );
  return (
    <ul className={cx("lkd-likes__grid", className)} aria-label={`${n} ${n === 1 ? "like" : "likes"}`}>
      {sorted.map((l) => (
        <li key={l.id} className="lkd-likes__tile" data-rose={l.rose || undefined}>
          <button type="button" className="lkd-likes__btn" onClick={() => onOpen?.(l)}>
            <img src={l.profile.photos[0]?.src} alt="" />
            <span className="lkd-likes__info" aria-hidden="true">
              <span className="lkd-likes__name">
                {profileName(l.profile)} <span className="lkd-likes__age">{profileAges(l.profile)}</span>
              </span>
              {l.comment ? <span className="lkd-likes__comment">“{l.comment}”</span> : l.liked && <span className="lkd-likes__what">Liked {l.liked}</span>}
            </span>
            {l.rose && (
              <span className="lkd-likes__rose" aria-hidden="true">
                <DatingIcon name="rose" size={14} strokeWidth={2} />
              </span>
            )}
            <span className="lk-sr-only">
              {`${profileSpoken(l.profile)}. ${l.rose ? "Sent you a rose" : "Liked you"}${l.liked ? `: ${l.liked}` : ""}${l.comment ? `, saying “${l.comment}”` : ""}. ${timeAgoSpoken(l.at, now)}.`}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ================================================================== match celebration */

export interface MatchCelebrationProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with `false` when the user dismisses it (close button, Escape, backdrop). */
  onOpenChange?: (open: boolean) => void;
  /**
   * Old name for `onOpenChange`; still works.
   * @deprecated Use `onOpenChange`.
   */
  onClose?: () => void;
  /** Your name and photo. */
  me: { name: string; photo: string };
  /** Who you matched with. */
  them: DatingProfile;
  /** One-tap openers. */
  suggestions?: string[];
  /** Called with the first message (typed or a suggested opener). */
  onSend: (text: string) => void;
  /** Replace the two photos with your own art (e.g. MatchBurst3D). Decorative. */
  visual?: ReactNode;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * “It's a match”: both photos glide together, a few hearts rise, and a message box
 * with one-tap openers sits right there (the best time to say hi is now). A modal
 * dialog: focus goes to the message, Esc or Keep browsing closes, focus returns.
 */
export function MatchCelebration({ open, onOpenChange, onClose: onCloseDeprecated, me, them, suggestions = [], onSend, visual, contained, className }: MatchCelebrationProps) {
  const onClose = useCallback(() => (onOpenChange ? onOpenChange(false) : onCloseDeprecated?.()), [onOpenChange, onCloseDeprecated]);
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const host = useBoundsHost(anchor, contained);
  const [text, setText] = useState("");
  const id = useId();
  // Wait for the frame host when contained, so the panel exists before focusing into it.
  useModalFocus(ref, open && (!contained || host != null), onClose);
  useEffect(() => {
    if (open) {
      setText("");
      haptic("success");
    }
  }, [open]);
  const name = profileName(them);
  const ui = open ? (
    <div className={cx("lkd-match-cel", className)} data-contained={contained || undefined} data-still={reduced || undefined}>
      <div ref={ref} className="lkd-match-cel__panel" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`} tabIndex={-1}>
        <div className="lkd-match-cel__hearts" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} style={{ ["--i" as string]: i }}>
              <DatingIcon name="heart" filled size={14 + (i % 3) * 6} />
            </span>
          ))}
        </div>
        {visual ? (
          <div className="lkd-match-cel__visual" aria-hidden="true">
            {visual}
          </div>
        ) : (
        <div className="lkd-match-cel__pics" aria-hidden="true">
          <img src={me.photo} alt="" className="lkd-match-cel__me" />
          <img src={them.members[0]?.photo ?? them.photos[0]?.src} alt="" className="lkd-match-cel__them" />
          <span className="lkd-match-cel__heart">
            <DatingIcon name="heart" filled size={22} />
          </span>
        </div>
        )}
        <h2 className="lkd-match-cel__title" id={`${id}-t`}>
          It's a match
        </h2>
        <p className="lkd-match-cel__sub" id={`${id}-d`}>
          You and {name} liked each other.
        </p>
        <form
          className="lkd-match-cel__form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            onSend(text.trim());
            onClose();
          }}
        >
          {suggestions.length > 0 && (
            <div className="lkd-match-cel__sugs" role="group" aria-label="Suggested openers">
              {suggestions.map((s) => (
                <button key={s} type="button" className="lkd-match-cel__sug" onClick={() => setText(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="lkd-match-cel__row">
            <label className="lk-sr-only" htmlFor={`${id}-m`}>
              Message {name}
            </label>
            <input id={`${id}-m`} data-autofocus className="lkd-match-cel__input" placeholder={`Say hi to ${them.members[0]?.name ?? name}…`} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} autoComplete="off" />
            <button type="submit" className="lkd-match-cel__send" aria-label="Send" aria-disabled={!text.trim() || undefined}>
              <DatingIcon name="arrowUp" size={20} strokeWidth={2.6} />
            </button>
          </div>
        </form>
        <button type="button" className="lkd-match-cel__later" onClick={onClose}>
          Keep browsing
        </button>
      </div>
    </div>
  ) : null;
  return (
    <>
      <span ref={anchor} hidden />
      {contained && host ? createPortal(ui, host) : ui}
    </>
  );
}

/* ================================================================== expiry avatar */

export interface ExpiryAvatarProps {
  /** Photo URL. */
  src: string;
  /** ms timestamps. Without `expiresAt` it's a plain avatar. */
  startedAt?: number;
  /** When the match expires (ms); the ring drains towards it. */
  expiresAt?: number;
  /** Diameter in px. Default 64. */
  size?: number;
  /** A dot for "your move". */
  yourTurn?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** A round photo with a ring that runs down as the match nears its expiry (amber in the last quarter). Decorative; pair with words. */
export function ExpiryAvatar({ src, startedAt, expiresAt, size = 64, yourTurn, className }: ExpiryAvatarProps) {
  const now = useNow(30000);
  const left = expiresAt && startedAt ? Math.max(0, Math.min(1, (expiresAt - now) / (expiresAt - startedAt))) : null;
  const r = 47;
  const c = 2 * Math.PI * r;
  return (
    <span className={cx("lkd-exp", className)} style={{ width: size, height: size }} data-low={left != null && left < 0.25 ? "" : undefined} aria-hidden="true">
      <img src={src} alt="" />
      {left != null && (
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={r} className="lkd-exp__track" />
          <circle cx="50" cy="50" r={r} className="lkd-exp__ring" strokeDasharray={`${c * left} ${c}`} />
        </svg>
      )}
      {yourTurn && <span className="lkd-exp__dot" />}
    </span>
  );
}

/* ================================================================== matches */

export interface MatchItem {
  id: string;
  profile: DatingProfile;
  matchedAt: number;
  /** When the match disappears if nobody writes (optional). */
  expiresAt?: number;
  lastMessage?: { text: string; at: number; fromMe: boolean };
  unread?: number;
  /** It's on you to reply / make the first move. */
  yourTurn?: boolean;
}

export type MatchSort = "recent" | "turn" | "expiring";

export interface MatchesListProps {
  /** Matches with their last message and expiry. */
  matches: MatchItem[];
  /** Called when a match is opened. */
  onOpen: (m: MatchItem) => void;
  /** Adds Unmatch to each row's menu and is called by it. */
  onUnmatch?: (m: MatchItem) => void;
  /** Current sort ("recent", "yourTurn", "expiring"). */
  sort?: MatchSort;
  /** Shows the sort control and is called with the new sort. */
  onSortChange?: (s: MatchSort) => void;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * New matches (no messages yet) as a row of faces whose rings run down to expiry,
 * then conversations. “Your turn” and unread are words and dots, not colour alone.
 * Sort by recent, your turn or expiring soon. Unmatch sits in each row's ⋯ menu.
 */
export function MatchesList({ matches, onOpen, onUnmatch, sort = "recent", onSortChange, contained, className }: MatchesListProps) {
  const now = useNow(30000);
  const [menu, setMenu] = useState<MatchItem | null>(null);
  const [confirm, setConfirm] = useState<MatchItem | null>(null);
  const fresh = matches.filter((m) => !m.lastMessage);
  const convos = matches.filter((m) => m.lastMessage);
  const by: Record<MatchSort, (a: MatchItem, b: MatchItem) => number> = {
    recent: (a, b) => (b.lastMessage?.at ?? b.matchedAt) - (a.lastMessage?.at ?? a.matchedAt),
    turn: (a, b) => Number(!!b.yourTurn) - Number(!!a.yourTurn) || (b.lastMessage?.at ?? 0) - (a.lastMessage?.at ?? 0),
    expiring: (a, b) => (a.expiresAt ?? Infinity) - (b.expiresAt ?? Infinity),
  };
  const list = [...convos].sort(by[sort]);
  const exp = (m: MatchItem) => (m.expiresAt ? m.expiresAt - now : null);
  const uid = useId();
  return (
    <div className={cx("lkd-matches", className)}>
      {fresh.length > 0 && (
        <section className="lkd-matches__new" aria-labelledby={`${uid}-n`}>
          <h3 className="lkd-matches__h" id={`${uid}-n`}>
            New matches <span className="lkd-matches__n">{fresh.length}</span>
          </h3>
          <ul className="lkd-matches__faces">
            {[...fresh].sort(by.expiring).map((m) => {
              const e = exp(m);
              const first = m.profile.members[0]?.name ?? "";
              return (
                <li key={m.id}>
                  <button type="button" className="lkd-matches__face" onClick={() => onOpen(m)}>
                    <ExpiryAvatar src={m.profile.members[0]?.photo ?? m.profile.photos[0]?.src ?? ""} startedAt={m.matchedAt} expiresAt={m.expiresAt} yourTurn={m.yourTurn} />
                    <span className="lkd-matches__fname" aria-hidden="true">{m.profile.members.length > 1 ? profileName(m.profile) : first}</span>
                    {e != null && (
                      <span className="lkd-matches__left" data-low={e < 6 * 3600e3 || undefined}>
                        <span aria-hidden="true">{timeLeft(e)}</span>
                      </span>
                    )}
                    <span className="lk-sr-only">{`${profileSpoken(m.profile)}. New match${m.yourTurn ? ", your move" : ""}${e != null ? `. Expires in ${timeLeftSpoken(e)}` : ""}.`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section className="lkd-matches__convos" aria-labelledby={`${uid}-m`}>
        <div className="lkd-matches__bar">
          <h3 className="lkd-matches__h" id={`${uid}-m`}>
            Messages
          </h3>
          {onSortChange && (
            <SegmentedControl
              aria-label="Sort messages"
              size="sm"
              value={sort}
              onValueChange={(v) => onSortChange(v as MatchSort)}
              options={[
                { value: "recent", label: "Recent" },
                { value: "turn", label: "Your turn" },
                { value: "expiring", label: "Expiring" },
              ]}
            />
          )}
        </div>
        {list.length === 0 ? (
          <p className="lkd-matches__empty">No conversations yet. Say hi to a new match.</p>
        ) : (
          <ul className="lkd-matches__rows">
            {list.map((m) => {
              const e = exp(m);
              const last = m.lastMessage!;
              return (
                <li key={m.id} className="lkd-matches__row" data-unread={m.unread ? "" : undefined}>
                  <button type="button" className="lkd-matches__open" onClick={() => onOpen(m)}>
                    <ExpiryAvatar src={m.profile.members[0]?.photo ?? m.profile.photos[0]?.src ?? ""} startedAt={m.matchedAt} expiresAt={m.expiresAt} size={56} />
                    <span className="lkd-matches__body" aria-hidden="true">
                      <span className="lkd-matches__top">
                        <span className="lkd-matches__name">
                          {profileName(m.profile)}
                          {m.profile.verified && <VerifiedBadge size={14} label="Verified" />}
                        </span>
                        <span className="lkd-matches__time" aria-hidden="true">
                          {timeAgo(last.at, now)}
                        </span>
                      </span>
                      <span className="lkd-matches__msg">
                        {last.fromMe && <span className="lkd-matches__you">You: </span>}
                        {last.text}
                      </span>
                      <span className="lkd-matches__tags" aria-hidden="true">
                        {m.yourTurn && <span className="lkd-matches__turn">Your turn</span>}
                        {e != null && e < 48 * 3600e3 && (
                          <span className="lkd-matches__exp" data-low={e < 6 * 3600e3 || undefined}>
                            <DatingIcon name="clock" size={12} strokeWidth={2.4} /> {timeLeft(e)} left
                          </span>
                        )}
                      </span>
                    </span>
                    {m.unread ? (
                      <span className="lkd-matches__unread" aria-hidden="true">
                        {m.unread}
                      </span>
                    ) : null}
                    <span className="lk-sr-only">
                      {`${profileSpoken(m.profile)}. ${last.fromMe ? "You" : m.profile.members[0]?.name}: ${last.text}. ${timeAgoSpoken(last.at, now)}.${m.unread ? ` ${m.unread} unread.` : ""}${m.yourTurn ? " Your turn." : ""}${e != null && e < 48 * 3600e3 ? ` Expires in ${timeLeftSpoken(e)}.` : ""}`}
                    </span>
                  </button>
                  {onUnmatch && (
                    <button type="button" className="lkd-matches__more" aria-label={`More for ${profileName(m.profile)}`} aria-haspopup="dialog" onClick={() => setMenu(m)}>
                      <DatingIcon name="more" size={20} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {onUnmatch && (
        <InFrame contained={contained}>
          <ActionSheet open={menu != null} onOpenChange={(o) => !o && setMenu(null)} title={menu ? profileName(menu.profile) : ""} contained={contained} actions={[{ label: "Unmatch", icon: "clock", destructive: true, onSelect: () => setConfirm(menu) }]} />
          <ActionSheet
            open={confirm != null}
            onOpenChange={(o) => !o && setConfirm(null)}
            title={confirm ? `Unmatch ${profileName(confirm.profile)}?` : ""}
            message="The conversation disappears for both of you. This can't be undone."
            contained={contained}
            actions={[{ label: "Unmatch", destructive: true, onSelect: () => confirm && onUnmatch(confirm) }]}
          />
        </InFrame>
      )}
    </div>
  );
}

/* ================================================================== icebreaker */

export interface IcebreakerSheetProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (o: boolean) => void;
  /** Who the message is for. */
  profile: DatingProfile | null;
  /** “Compliment”, “Note”, “First impression”. */
  kind?: string;
  /** Suggested openers to tap. */
  suggestions?: string[];
  /** How many you can still send; 0 disables Send and says so. */
  remaining?: number;
  /** Longest message in characters. Default 150. */
  maxLength?: number;
  /** Called with the message. */
  onSend: (text: string) => void;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Message someone before you match (a compliment or a note attached to a like).
 * One-tap starters, a counter, and the weekly allowance in plain words.
 */
export function IcebreakerSheet({ open, onOpenChange, profile, kind = "Compliment", suggestions = [], remaining, maxLength = 150, onSend, contained , className }: IcebreakerSheetProps) {
  const [text, setText] = useState("");
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!open) return;
    setText("");
    // The sheet focuses itself first (timing differs by engine); then put the caret in the field.
    const go = () => {
      const f = field.current;
      const a = document.activeElement;
      if (f && a !== f && (!a || a === document.body || f.closest("[role=dialog]")?.contains(a))) f.focus({ preventScroll: true });
    };
    const t1 = setTimeout(go, 80);
    const t2 = setTimeout(go, 320);
    return () => (clearTimeout(t1), clearTimeout(t2));
  }, [open]);
  const name = profile ? profileName(profile) : "";
  const none = remaining === 0;
  return (
    <InFrame contained={contained}>
    <BottomSheet className={className} open={open} onOpenChange={onOpenChange} title={`${kind} for ${name}`} detents={[0.66]} contained={contained}>
      <form
        className="lkd-ice"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || none) return;
          onSend(text.trim());
          onOpenChange(false);
        }}
      >
        <p className="lkd-ice__lead">They'll see it before you match{kind === "Compliment" ? ", with your profile" : ""}.</p>
        {suggestions.length > 0 && (
          <div className="lkd-ice__sugs" role="group" aria-label="Starters">
            {suggestions.map((s) => (
              <button key={s} type="button" className="lkd-ice__sug" onClick={() => setText(s.slice(0, maxLength))}>
                {s}
              </button>
            ))}
          </div>
        )}
        <label className="lk-sr-only" htmlFor={`${id}-t`}>
          Your {kind.toLowerCase()}
        </label>
        <textarea ref={field} id={`${id}-t`} className="lkd-compose__field" rows={3} maxLength={maxLength} value={text} onChange={(e) => setText(e.target.value)} aria-describedby={`${id}-n`} placeholder="Write something specific…" />
        <p className="lkd-compose__count" id={`${id}-n`}>
          {text.length}/{maxLength}
          <span className="lk-sr-only"> characters</span>
          {remaining != null && <span className="lkd-ice__left">{none ? " · None left this week" : ` · ${remaining} left this week`}</span>}
        </p>
        <Button type="submit" variant="filled" size="lg" disabled={none} className="lkd-compose__send">
          Send {kind.toLowerCase()}
        </Button>
      </form>
    </BottomSheet>
    </InFrame>
  );
}

/* ================================================================== daily batch */

export interface DailyBatchProps {
  /** Today's picks. */
  profiles: DatingProfile[];
  /** When the next batch arrives (ms). */
  nextAt: number;
  /** Ids already decided today. */
  seen?: string[];
  /** Called when a pick is opened. */
  onOpen: (p: DatingProfile) => void;
  /** Heading. Default "Today's picks". */
  title?: string;
  /** "Hand-picked by your concierge". */
  note?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A small curated set per day (“Today's 5”), how many are left, and a countdown to
 * the next set. Seen ones dim with a tick. The countdown is text, updated each second,
 * and not announced on every tick.
 */
export function DailyBatch({ profiles, nextAt, seen = [], onOpen, title = "Today's picks", note, className }: DailyBatchProps) {
  const now = useNow(1000);
  const left = profiles.filter((p) => !seen.includes(p.id)).length;
  const ms = nextAt - now;
  return (
    <section className={cx("lkd-batch", className)} aria-label={title}>
      <header className="lkd-batch__head">
        <div>
          <h3 className="lkd-batch__title">{title}</h3>
          <p className="lkd-batch__sub">
            {left} of {profiles.length} left{note ? <> · {note}</> : null}
          </p>
        </div>
        <p className="lkd-batch__next">
          <span className="lkd-batch__nextlabel">Next in</span>
          <span className="lkd-batch__clock" role="timer" aria-live="off" aria-label={`Next picks in ${timeLeftSpoken(ms)}`}>
            {clock(ms)}
          </span>
        </p>
      </header>
      <ul className="lkd-batch__list">
        {profiles.map((p) => {
          const done = seen.includes(p.id);
          return (
            <li key={p.id}>
              <button type="button" className="lkd-batch__tile" data-seen={done || undefined} onClick={() => onOpen(p)}>
                <img src={p.photos[0]?.src} alt="" />
                <span className="lkd-batch__name">
                  {profileName(p)}, {profileAges(p)}
                </span>
                {done && (
                  <span className="lkd-batch__tick" aria-hidden="true">
                    <DatingIcon name="check" size={14} strokeWidth={3} />
                  </span>
                )}
                {done && <span className="lk-sr-only">, seen</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
