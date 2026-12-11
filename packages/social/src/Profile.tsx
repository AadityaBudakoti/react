import { useId } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { Icon } from "./icons";
import type { IconName } from "./icons";
import { Avatar, VerifiedBadge } from "./Avatar";
import type { RingState, SocialPerson } from "./Avatar";
import { Pressable } from "./Press";
import { ExpandableText } from "./RichText";
import { formatCount, fullCount, shortTime } from "./format";
import { haptic } from "./haptics";
import "./profile.css";

/* ------------------------------------------------------------------ */
/* Follow button                                                        */
/* ------------------------------------------------------------------ */

export type FollowState = "none" | "following" | "requested" | "followsYou";

export interface FollowButtonProps {
  /** Follow state: "none", "following", "requested" or "followsYou". */
  state: FollowState;
  /** Called with the next state. */
  onStateChange?: (next: FollowState) => void;
  /**
   * Old name for `onStateChange`; still works.
   * @deprecated Use `onStateChange`.
   */
  onChange?: (next: FollowState) => void;
  /** Private account: following sends a request instead. */
  privateAccount?: boolean;
  /** Called instead of unfollowing straight away (show an action sheet, then call onChange("none")). */
  onUnfollowRequest?: () => void;
  /** Whose account, for the spoken label. */
  name: string;
  /** "sm" in lists, "md" in headers. Default "md". */
  size?: "sm" | "md";
  /** Stretch to fill (profile header). */
  block?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const followText: Record<FollowState, string> = { none: "Follow", followsYou: "Follow back", following: "Following", requested: "Requested" };

/**
 * Follow ⇄ Following ⇄ Requested. The pill morphs colour and width with a spring;
 * the label cross-fades. Unfollow can be routed through a confirmation.
 */
export function FollowButton({ state, onStateChange, onChange: onChangeDeprecated, privateAccount, onUnfollowRequest, name, size = "md", block, className }: FollowButtonProps) {
  const onChange = onStateChange ?? onChangeDeprecated ?? (() => {});
  const reduced = useReducedMotion();
  const primary = state === "none" || state === "followsYou";
  const label = state === "following" ? `Following ${name}. Unfollow` : state === "requested" ? `Requested, ${name}. Cancel follow request` : `${followText[state]} ${name}`;
  return (
    <motion.button
      type="button"
      layout={!reduced && !block}
      className={cx("lks-follow", className)}
      data-size={size}
      data-primary={primary || undefined}
      data-block={block || undefined}
      aria-label={label}
      whileTap={reduced ? undefined : { scale: 0.95 }}
      transition={{ type: "spring", stiffness: 500, damping: 34 }}
      onClick={() => {
        if (primary) {
          haptic("success");
          onChange(privateAccount ? "requested" : "following");
        } else if (state === "requested") {
          haptic("light");
          onChange("none");
        } else if (onUnfollowRequest) onUnfollowRequest();
        else {
          haptic("light");
          onChange("none");
        }
      }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={state}
          className="lks-follow__t"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(3px)" }}
          transition={{ duration: 0.18 }}
        >
          {followText[state]}
          {state === "following" && <Icon name="chevronDown" size={14} strokeWidth={2.4} />}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

/* ------------------------------------------------------------------ */
/* Profile header                                                       */
/* ------------------------------------------------------------------ */

export interface ProfileStat {
  label: string;
  /** Singular form for the spoken label ("post"). */
  one?: string;
  value: number;
  onPress?: () => void;
}

export interface ProfileHeaderProps {
  /** Whose profile. */
  person: SocialPerson;
  /** Story ring on the avatar. */
  ring?: RingState;
  /** Small line under the name ("Photographer"). */
  category?: string;
  /** Bio text; #tags and @mentions become links, long text gets "more". */
  bio?: string;
  /** One website link under the bio. */
  link?: { label: string; href: string };
  /** Counts row (posts, followers, following); each can be pressable. */
  stats: ProfileStat[];
  /** "Followed by a, b and 12 others". */
  mutuals?: { people: SocialPerson[]; total: number };
  /** Buttons under the bio (Follow, Message, …). */
  actions?: ReactNode;
  /** Called when the avatar is pressed (open their story). */
  onAvatar?: () => void;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Visible heading level for the name. Default 2. */
  headingLevel?: 1 | 2 | 3;
  /** Extra class on the root element. */
  className?: string;
}

/** Avatar + stats row, name, category, bio, link, mutual followers, action buttons. */
export function ProfileHeader({ person, ring = "none", category, bio, link, stats, mutuals, actions, onAvatar, locale, headingLevel = 2, className }: ProfileHeaderProps) {
  const H = `h${headingLevel}` as "h2";
  const id = useId();
  return (
    <section className={cx("lks-profile", className)} aria-labelledby={id}>
      <div className="lks-profile__top">
        {onAvatar ? (
          <button type="button" className="lks-profile__av" onClick={onAvatar} aria-label={ring !== "none" && ring !== "seen" ? `${person.name}, view story` : `${person.name}, profile photo`}>
            <Avatar person={person} size={88} ring={ring} />
          </button>
        ) : (
          <Avatar person={person} size={88} ring={ring} decorative={false} />
        )}
        <ul className="lks-profile__stats">
          {stats.map((s) => {
            const spoken = fullCount(s.value, s.one ?? s.label.replace(/s$/, ""), s.label.toLowerCase(), locale);
            const inner = (
              <>
                <strong aria-hidden="true">{formatCount(s.value, locale)}</strong>
                <span aria-hidden="true">{s.label}</span>
                <span className="lk-sr-only">{spoken}</span>
              </>
            );
            return (
              <li key={s.label}>
                {s.onPress ? (
                  <button type="button" className="lks-profile__stat" onClick={s.onPress}>
                    {inner}
                  </button>
                ) : (
                  <span className="lks-profile__stat">{inner}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <H id={id} className="lks-profile__name">
        <span>{person.name}</span>
        {person.verified && <VerifiedBadge size={15} />}
      </H>
      {person.handle && <p className="lks-profile__handle">@{person.handle}</p>}
      {category && <p className="lks-profile__cat">{category}</p>}
      {bio && <ExpandableText text={bio} lines={3} className="lks-profile__bio" />}
      {link && (
        <a className="lks-profile__link" href={link.href} target="_blank" rel="noopener noreferrer nofollow">
          <Icon name="link" size={14} strokeWidth={2.2} />
          <span>{link.label}</span>
        </a>
      )}
      {mutuals && mutuals.people.length > 0 && (
        <p className="lks-profile__mutual">
          <span className="lks-stack" aria-hidden="true">
            {mutuals.people.slice(0, 3).map((p) => (
              <Avatar key={p.id} person={p} size={20} />
            ))}
          </span>
          <span>
            Followed by <strong>{mutuals.people[0]!.handle ?? mutuals.people[0]!.name}</strong>
            {mutuals.people[1] && (
              <>
                , <strong>{mutuals.people[1].handle ?? mutuals.people[1].name}</strong>
              </>
            )}
            {mutuals.total > Math.min(2, mutuals.people.length) && <> and {fullCount(mutuals.total - Math.min(2, mutuals.people.length), "other", "others", locale)}</>}
          </span>
        </p>
      )}
      {actions && <div className="lks-profile__actions">{actions}</div>}
    </section>
  );
}

export interface PillButtonProps {
  /** Button text. */
  children?: ReactNode;
  /** Called when pressed. */
  onClick?: () => void;
  /** Icon-only pill: the icon name (pass `label` as its accessible name). */
  icon?: IconName;
  /** Accessible name for an icon-only pill. */
  label?: string;
  /** Stretch to fill the row. */
  block?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Secondary grey pill used beside Follow ("Message", "Edit profile"). */
export function PillButton({ children, onClick, icon, label, block, className }: PillButtonProps) {
  const reduced = useReducedMotion();
  return (
    <motion.button type="button" className={cx("lks-pill", className)} data-block={block || undefined} data-icon-only={!children || undefined} aria-label={label} onClick={onClick} whileTap={reduced ? undefined : { scale: 0.95 }} transition={{ type: "spring", stiffness: 600, damping: 30 }}>
      {icon && <Icon name={icon} size={16} strokeWidth={2.2} />}
      {children}
    </motion.button>
  );
}

/* ------------------------------------------------------------------ */
/* People suggestions                                                   */
/* ------------------------------------------------------------------ */

export interface Suggestion {
  person: SocialPerson;
  reason: string;
  state: FollowState;
}

export interface PeopleSuggestionsProps {
  /** Heading. Default "Suggested for you". */
  title?: string;
  /** People to suggest, each with a reason ("Followed by robin"). */
  people: Suggestion[];
  /** Called with the person's id and their new follow state. */
  onFollowChange: (id: string, next: FollowState) => void;
  /** Called when the user dismisses it. */
  onDismiss: (id: string) => void;
  /** Shows "See all" and is called by it. */
  onSeeAll?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** "Suggested for you": a horizontal row of cards; dismissed cards collapse and the rest slide in. */
export function PeopleSuggestions({ title = "Suggested for you", people, onFollowChange, onDismiss, onSeeAll, className }: PeopleSuggestionsProps) {
  const reduced = useReducedMotion();
  const id = useId();
  return (
    <section className={cx("lks-sugg", className)} aria-labelledby={id}>
      <div className="lks-sugg__head">
        <h2 id={id}>{title}</h2>
        {onSeeAll && (
          <button type="button" className="lks-sugg__all" onClick={onSeeAll}>
            See all
          </button>
        )}
      </div>
      <ul className="lks-sugg__row">
        <AnimatePresence initial={false} mode="popLayout">
          {people.map((s) => (
            <motion.li
              key={s.person.id}
              layout={!reduced}
              className="lks-sugg__card"
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
            >
              <Pressable className="lks-sugg__x" aria-label={`Dismiss ${s.person.name}`} magnetic={false} onClick={() => onDismiss(s.person.id)}>
                <Icon name="close" size={14} strokeWidth={2.4} />
              </Pressable>
              <Avatar person={s.person} size={72} />
              <p className="lks-sugg__name">
                <span>{s.person.name}</span>
                {s.person.verified && <VerifiedBadge size={12} />}
              </p>
              <p className="lks-sugg__why">{s.reason}</p>
              <FollowButton size="sm" block name={s.person.name} state={s.state} onStateChange={(n) => onFollowChange(s.person.id, n)} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {people.length === 0 && <p className="lks-sugg__empty">You're all caught up.</p>}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Notifications                                                        */
/* ------------------------------------------------------------------ */

export type NotificationKind = "like" | "comment" | "follow" | "mention" | "repost" | "live" | "request";

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  /** First one or two are named; the rest are counted. */
  actors: SocialPerson[];
  /** Total people (including named). */
  total?: number;
  time: number;
  /** Quoted text for comments and mentions. */
  text?: string;
  /** Thumbnail of the post (background). */
  thumb?: string;
  unread?: boolean;
  /** For follow notifications. */
  followState?: FollowState;
}

export interface NotificationGroup {
  title: string;
  items: NotificationItem[];
}

export interface NotificationsListProps {
  /** Notifications grouped by time ("Today", "This week"). */
  groups: NotificationGroup[];
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Called when a notification row is pressed. */
  onOpen?: (n: NotificationItem) => void;
  /** Called when a Follow back button changes state. */
  onFollowChange?: (n: NotificationItem, next: FollowState) => void;
  /** Called when a follow request is confirmed (true) or deleted (false). */
  onRequest?: (n: NotificationItem, accept: boolean) => void;
  /** Level for the group headings ("Today", "This week"). Default 2. */
  headingLevel?: 2 | 3 | 4;
  /** Extra class on the root element. */
  className?: string;
}

const verb: Record<NotificationKind, string> = {
  like: "liked your post.",
  comment: "commented:",
  follow: "started following you.",
  mention: "mentioned you:",
  repost: "reposted your post.",
  live: "started a live video.",
  request: "requested to follow you.",
};
const kindIcon: Partial<Record<NotificationKind, { name: IconName; bg: string }>> = {
  like: { name: "heart", bg: "#ff2d55" },
  comment: { name: "comment", bg: "#0a84ff" },
  follow: { name: "userPlus", bg: "#5e5ce6" },
  mention: { name: "at", bg: "#30b0c7" },
  repost: { name: "repost", bg: "#30d158" },
};

/** Activity list grouped by time, with merged actors ("Ira, Theo and 23 others"). */
export function NotificationsList({ groups, now, locale, onOpen, onFollowChange, onRequest, headingLevel = 2, className }: NotificationsListProps) {
  const t = now ?? Date.now();
  const H = `h${headingLevel}` as "h2";
  return (
    <div className={cx("lks-notifs", className)}>
      {groups
        .filter((g) => g.items.length)
        .map((g) => (
          <section key={g.title} className="lks-notifs__g" aria-label={g.title}>
            <H className="lks-notifs__h">{g.title}</H>
            <ul>
              {g.items.map((n) => {
                const total = Math.max(n.total ?? n.actors.length, n.actors.length);
                const named = n.actors.slice(0, total > 2 ? 1 : 2);
                const rest = total - named.length;
                const ki = kindIcon[n.kind];
                const nameOf = (p: SocialPerson) => p.handle ?? p.name;
                return (
                  <li key={n.id} className="lks-notif" data-unread={n.unread || undefined}>
                    <span className={cx("lks-notif__av", n.actors.length > 1 && "lks-notif__av--2")} aria-hidden="true">
                      {n.actors.slice(0, 2).map((p) => (
                        <Avatar key={p.id} person={p} size={n.actors.length > 1 ? 32 : 44} ring={n.kind === "live" ? "live" : "none"} />
                      ))}
                      {ki && (
                        <span className="lks-notif__kind" style={{ background: ki.bg }}>
                          <Icon name={ki.name} filled size={10} />
                        </span>
                      )}
                    </span>
                    <button type="button" className="lks-notif__main" onClick={() => onOpen?.(n)}>
                      <span className="lks-notif__text">
                        {named.map((p, i) => (
                          <span key={p.id}>
                            {i > 0 && (rest > 0 ? ", " : " and ")}
                            <strong>{nameOf(p)}</strong>
                          </span>
                        ))}
                        {rest > 0 && <> and {fullCount(rest, "other", "others", locale)}</>} {verb[n.kind]}
                        {n.text && <> {n.text}</>}{" "}
                        <time className="lks-notif__time" dateTime={new Date(n.time).toISOString()}>
                          {shortTime(n.time, t, locale)}
                        </time>
                        {n.unread && <span className="lk-sr-only">, unread</span>}
                      </span>
                    </button>
                    {n.kind === "follow" && n.followState && onFollowChange && (
                      <FollowButton size="sm" name={n.actors[0]!.name} state={n.followState} onStateChange={(s) => onFollowChange(n, s)} />
                    )}
                    {n.kind === "request" && onRequest && (
                      <span className="lks-notif__req">
                        <PillButton onClick={() => onRequest(n, true)} label={`Confirm ${n.actors[0]!.name}`}>Confirm</PillButton>
                        <PillButton onClick={() => onRequest(n, false)} label={`Delete request from ${n.actors[0]!.name}`}>Delete</PillButton>
                      </span>
                    )}
                    {n.thumb && <span className="lks-notif__thumb" style={{ background: n.thumb }} aria-hidden="true" />}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Media grid                                                           */
/* ------------------------------------------------------------------ */

export interface GridItem {
  id: string;
  alt: string;
  background: string;
  src?: string;
  kind?: "image" | "carousel" | "video";
  views?: number;
  pinned?: boolean;
}

export interface MediaGridProps {
  /** Thumbnails, in order. */
  items: GridItem[];
  /** Called when a tile is pressed. */
  onOpen?: (it: GridItem) => void;
  /** Use 4:5 tiles instead of squares. */
  tall?: boolean;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Accessible name of the grid. Default "Posts". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Three-column profile grid (square, or 3:4 for reels). Lazy images, kind icons, pinned marker. */
export function MediaGrid({ items, onOpen, tall, locale, label = "Posts", className }: MediaGridProps) {
  return (
    <ul className={cx("lks-grid", className)} data-tall={tall || undefined} aria-label={label}>
      {items.map((it) => (
        <li key={it.id}>
          <button type="button" className="lks-grid__cell" style={{ background: it.background }} onClick={() => onOpen?.(it)} aria-label={`${it.alt}${it.kind === "video" ? ", video" : it.kind === "carousel" ? ", several photos" : ""}${it.pinned ? ", pinned" : ""}${it.views != null ? `, ${fullCount(it.views, "view", "views", locale)}` : ""}`}>
            {it.src && <img src={it.src} alt="" loading="lazy" decoding="async" draggable={false} />}
            {it.kind && it.kind !== "image" && (
              <span className="lks-grid__kind" aria-hidden="true">
                <Icon name={it.kind === "video" ? "film" : "gallery"} filled size={16} />
              </span>
            )}
            {it.pinned && (
              <span className="lks-grid__pin" aria-hidden="true">
                <Icon name="pin" filled size={14} />
              </span>
            )}
            {it.views != null && (
              <span className="lks-grid__views" aria-hidden="true">
                <Icon name="play" size={12} strokeWidth={2.4} />
                {formatCount(it.views, locale)}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
