import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Button, DropdownMenu, cx, useReducedMotion } from "@lib/react";
import type { MenuEntry } from "@lib/react";
import { Avatar } from "../title-bar/TitleBar";
import type { Person } from "../title-bar/TitleBar";
import { fullTime, relativeTime } from "./time";
import { layoutCards } from "./layout";
import "./review.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** People who can be @mentioned in comments. */
const MentionContext = createContext<Person[]>([]);

/** Splits a comment body into text and @mention chips for known people. */
export function renderMentions(body: string, people: Person[]): ReactNode[] {
  if (!people.length) return [body];
  const names = [...people].sort((a, b) => b.name.length - a.name.length);
  const out: ReactNode[] = [];
  let i = 0;
  let buf = "";
  while (i < body.length) {
    const prevOk = i === 0 || /\s|\(/.test(body[i - 1]!);
    if (body[i] === "@" && prevOk) {
      const hit = names.find((p) => body.slice(i + 1, i + 1 + p.name.length).toLowerCase() === p.name.toLowerCase() && !/[\p{L}\p{N}]/u.test(body[i + 1 + p.name.length] ?? ""));
      if (hit) {
        if (buf) out.push(buf);
        buf = "";
        out.push(
          <span key={i} className="lk-mention" style={{ ["--lk-mention" as string]: hit.color ?? "var(--lk-accent)" }}>
            @{hit.name}
          </span>,
        );
        i += 1 + hit.name.length;
        continue;
      }
    }
    buf += body[i];
    i++;
  }
  if (buf) out.push(buf);
  return out;
}

export interface Comment {
  id: string;
  author: Person;
  body: string;
  /** ms since epoch. */
  createdAt: number;
  edited?: boolean;
}

export interface CommentThread {
  id: string;
  /** y of the commented text, in the sidebar's coordinate space (px). */
  anchor: number;
  /** The commented text, shown as a quote. */
  quote?: string;
  /** comments[0] is the original comment. Empty = a new thread being written. */
  comments: Comment[];
  resolved?: boolean;
}

export interface CommentsSidebarProps {
  /** Comment threads, each anchored at a y position. */
  threads: CommentThread[];
  /** You (for new comments and edit rights). */
  currentUser: Person;
  /** Id of the focused thread (it moves to its anchor), or null. */
  activeId: string | null;
  /** Called with the thread focused or clicked, or null. */
  onActiveChange: (id: string | null) => void;
  /** Add a comment (a reply, or the first comment of a new thread). */
  onSubmit: (threadId: string, body: string) => void;
  /** Close an empty new thread without posting. */
  onCancelNew?: (threadId: string) => void;
  /** Shows Resolve and is called with the thread and its new state. */
  onResolve?: (threadId: string, resolved: boolean) => void;
  /** Called with the edited comment's new body. */
  onEdit?: (threadId: string, commentId: string, body: string) => void;
  /** Deleting comments[0] deletes the thread. */
  onDelete?: (threadId: string, commentId: string) => void;
  /** Show resolved threads (dimmed). Default false. */
  showResolved?: boolean;
  /** Fixed "now" for SSR-stable relative times. */
  now?: number;
  /** Smallest gap between cards in px when they push each other down. */
  gap?: number;
  /** People who can be @mentioned. Typing "@" in a reply opens a picker. */
  mentionables?: Person[];
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Margin comments, aligned to the text they belong to. Cards never overlap: the
 * active one sits at its text and the others move out of the way.
 */
export function CommentsSidebar({
  threads,
  currentUser,
  activeId,
  onActiveChange,
  onSubmit,
  onCancelNew,
  onResolve,
  onEdit,
  onDelete,
  showResolved = false,
  now,
  gap = 10,
  mentionables = [],
  className,
}: CommentsSidebarProps) {
  const reduced = useReducedMotion();
  const visible = threads.filter((t) => showResolved || !t.resolved || t.id === activeId);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [clock, setClock] = useState(now ?? 0);

  // Tick relative times once a minute (only when the app didn't pin `now`).
  useEffect(() => {
    if (now !== undefined) return;
    setClock(Date.now());
    const id = window.setInterval(() => setClock(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, [now]);
  const t = now ?? clock;

  const setHeight = useCallback((id: string, h: number) => {
    setHeights((prev) => (Math.abs((prev[id] ?? -1) - h) < 0.5 ? prev : { ...prev, [id]: h }));
  }, []);

  const tops = useMemo(
    () => layoutCards(visible.map((th) => ({ id: th.id, anchor: th.anchor, height: heights[th.id] ?? 96 })), activeId, gap),
    [visible, heights, activeId, gap],
  );
  const bottom = Math.max(0, ...visible.map((th) => (tops.get(th.id) ?? 0) + (heights[th.id] ?? 96)));

  return (
    <MentionContext.Provider value={mentionables}>
    <div className={cx("lk-comments", className)} role="complementary" aria-label="Comments" style={{ minHeight: bottom + 16 }}>
      {visible.map((th) => (
        <ThreadCard
          key={th.id}
          thread={th}
          top={tops.get(th.id) ?? th.anchor}
          active={th.id === activeId}
          reduced={reduced}
          currentUser={currentUser}
          now={t}
          onMeasure={setHeight}
          onActivate={() => onActiveChange(th.id)}
          onDeactivate={() => onActiveChange(null)}
          onSubmit={(body) => onSubmit(th.id, body)}
          onCancelNew={onCancelNew && (() => onCancelNew(th.id))}
          onResolve={onResolve && ((r) => onResolve(th.id, r))}
          onEdit={onEdit && ((cid, body) => onEdit(th.id, cid, body))}
          onDelete={onDelete && ((cid) => onDelete(th.id, cid))}
        />
      ))}
    </div>
    </MentionContext.Provider>
  );
}

function ThreadCard({
  thread,
  top,
  active,
  reduced,
  currentUser,
  now,
  onMeasure,
  onActivate,
  onDeactivate,
  onSubmit,
  onCancelNew,
  onResolve,
  onEdit,
  onDelete,
}: {
  thread: CommentThread;
  top: number;
  active: boolean;
  reduced: boolean;
  currentUser: Person;
  now: number;
  onMeasure: (id: string, h: number) => void;
  onActivate: () => void;
  onDeactivate: () => void;
  onSubmit: (body: string) => void;
  onCancelNew?: () => void;
  onResolve?: (resolved: boolean) => void;
  onEdit?: (commentId: string, body: string) => void;
  onDelete?: (commentId: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const isNew = thread.comments.length === 0;
  const root = thread.comments[0];
  const replies = thread.comments.slice(1);
  const labelId = useId();

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    onMeasure(thread.id, el.offsetHeight);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => onMeasure(thread.id, el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [thread.id, onMeasure]);

  // Leaving the card resets transient states.
  useEffect(() => {
    if (!active) {
      setEditing(null);
      setConfirmDelete(null);
    }
  }, [active]);

  const label = isNew
    ? "New comment"
    : `Comment by ${root!.author.name}${thread.quote ? ` on “${truncate(thread.quote, 40)}”` : ""}${replies.length ? `, ${replies.length} ${replies.length === 1 ? "reply" : "replies"}` : ""}${thread.resolved ? ", resolved" : ""}`;

  const shownReplies = active ? replies : replies.slice(-1);
  const hidden = replies.length - shownReplies.length;

  return (
    <motion.div
      ref={ref}
      className="lk-cthread"
      data-active={active || undefined}
      data-resolved={thread.resolved || undefined}
      role="article"
      aria-labelledby={labelId}
      tabIndex={active ? -1 : 0}
      initial={false}
      animate={{ y: top }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 }}
      onClick={(e) => {
        if (!active && !(e.target as HTMLElement).closest("button,textarea,a,[role=menuitem]")) onActivate();
      }}
      onFocus={(e) => {
        if (!active && e.target === e.currentTarget) return;
        if (!active) onActivate();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) {
          e.preventDefault();
          onActivate();
        } else if (e.key === "Escape" && active && !editing) {
          e.stopPropagation();
          if (isNew) onCancelNew?.();
          else onDeactivate();
          ref.current?.focus();
        }
      }}
    >
      <span id={labelId} className="lk-sr-only">{label}</span>
      {thread.quote && <p className="lk-cthread__quote">{thread.quote}</p>}
      {root && (
        <CommentItem
          comment={root}
          isRoot
          now={now}
          mine={root.author.id === currentUser.id}
          editing={editing === root.id}
          confirming={confirmDelete === root.id}
          resolved={!!thread.resolved}
          onResolve={onResolve}
          onStartEdit={onEdit && (() => { onActivate(); setEditing(root.id); })}
          onEdit={(body) => { onEdit?.(root.id, body); setEditing(null); }}
          onCancelEdit={() => setEditing(null)}
          onAskDelete={onDelete && (() => { onActivate(); setConfirmDelete(root.id); })}
          onConfirmDelete={() => { onDelete?.(root.id); setConfirmDelete(null); }}
          onCancelDelete={() => setConfirmDelete(null)}
        />
      )}
      {hidden > 0 && (
        <button type="button" className="lk-cthread__more lk-focusable" onClick={onActivate}>
          {hidden} more {hidden === 1 ? "reply" : "replies"}
        </button>
      )}
      {shownReplies.map((c) => (
        <CommentItem
          key={c.id}
          comment={c}
          now={now}
          mine={c.author.id === currentUser.id}
          editing={editing === c.id}
          confirming={confirmDelete === c.id}
          onStartEdit={onEdit && (() => { onActivate(); setEditing(c.id); })}
          onEdit={(body) => { onEdit?.(c.id, body); setEditing(null); }}
          onCancelEdit={() => setEditing(null)}
          onAskDelete={onDelete && (() => { onActivate(); setConfirmDelete(c.id); })}
          onConfirmDelete={() => { onDelete?.(c.id); setConfirmDelete(null); }}
          onCancelDelete={() => setConfirmDelete(null)}
        />
      ))}
      {(active || isNew) && !thread.resolved && (
        <Composer
          user={currentUser}
          placeholder={isNew ? "Add a comment" : "Reply"}
          submitLabel={isNew ? "Comment" : "Reply"}
          autoFocus={isNew}
          onSubmit={onSubmit}
          onCancel={isNew ? onCancelNew : undefined}
        />
      )}
    </motion.div>
  );
}

function CommentItem({
  comment,
  isRoot,
  now,
  mine,
  editing,
  confirming,
  resolved,
  onResolve,
  onStartEdit,
  onEdit,
  onCancelEdit,
  onAskDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  comment: Comment;
  isRoot?: boolean;
  now: number;
  mine: boolean;
  editing: boolean;
  confirming: boolean;
  resolved?: boolean;
  onResolve?: (r: boolean) => void;
  onStartEdit?: () => void;
  onEdit: (body: string) => void;
  onCancelEdit: () => void;
  onAskDelete?: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}) {
  const menu: MenuEntry[] = [];
  if (mine && onStartEdit) menu.push({ label: "Edit", onSelect: onStartEdit });
  if (mine && onAskDelete) menu.push({ label: isRoot ? "Delete Thread…" : "Delete…", destructive: true, onSelect: onAskDelete });

  return (
    <div className="lk-comment" data-root={isRoot || undefined}>
      <div className="lk-comment__head">
        <Avatar person={comment.author} size={24} />
        <span className="lk-comment__who">
          <span className="lk-comment__name">{comment.author.name}</span>
          <time className="lk-comment__time" dateTime={new Date(comment.createdAt).toISOString()} title={fullTime(comment.createdAt)}>
            {now ? relativeTime(comment.createdAt, now) : fullTime(comment.createdAt)}
            {comment.edited && " · Edited"}
          </time>
        </span>
        {isRoot && onResolve && (
          <button
            type="button"
            className="lk-iconbtn lk-focusable lk-comment__resolve"
            aria-label={resolved ? "Reopen" : "Resolve"}
            title={resolved ? "Reopen" : "Resolve"}
            aria-pressed={resolved}
            onClick={() => onResolve(!resolved)}
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 10.5 3.2 3.2L15 7" />
            </svg>
          </button>
        )}
        {menu.length > 0 && (
          <DropdownMenu items={menu} align="end">
            <button type="button" className="lk-iconbtn lk-focusable" aria-label={`More actions for comment by ${comment.author.name}`}>
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="10" r="1.5" /><circle cx="10" cy="10" r="1.5" /><circle cx="15" cy="10" r="1.5" /></svg>
            </button>
          </DropdownMenu>
        )}
      </div>
      {editing ? (
        <EditBox initial={comment.body} onSave={onEdit} onCancel={onCancelEdit} />
      ) : (
        <CommentBody body={comment.body} />
      )}
      {confirming && (
        <div className="lk-comment__confirm" role="alert">
          <span>{isRoot ? "Delete this thread and its replies?" : "Delete this reply?"}</span>
          <span className="lk-comment__confirm-btns">
            <Button size="sm" variant="plain" magnetic={false} autoFocus onClick={onCancelDelete}>Cancel</Button>
            <Button size="sm" variant="destructive" magnetic={false} onClick={onConfirmDelete}>Delete</Button>
          </span>
        </div>
      )}
    </div>
  );
}

function CommentBody({ body }: { body: string }) {
  const people = useContext(MentionContext);
  return <p className="lk-comment__body">{renderMentions(body, people)}</p>;
}

function useAutosize(ref: React.RefObject<HTMLTextAreaElement | null>, value: string) {
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);
}

function Composer({
  user,
  placeholder,
  submitLabel,
  autoFocus,
  onSubmit,
  onCancel,
}: {
  user: Person;
  placeholder: string;
  submitLabel: string;
  autoFocus?: boolean;
  onSubmit: (body: string) => void;
  onCancel?: () => void;
}) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [mention, setMention] = useState<{ start: number; query: string } | null>(null);
  const [active, setActive] = useState(0);
  const people = useContext(MentionContext);
  const ref = useRef<HTMLTextAreaElement>(null);
  const listId = useId();
  useAutosize(ref, value);
  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  const body = value.trim();
  const submit = () => {
    if (!body) return;
    onSubmit(body);
    setValue("");
    setMention(null);
  };
  const expanded = focused || !!value || !!onCancel;

  // "@que|" right before the caret opens the people picker.
  const detect = (el: HTMLTextAreaElement) => {
    if (!people.length) return;
    const before = el.value.slice(0, el.selectionStart ?? 0);
    const m = /(^|[\s(])@([\p{L}\p{N}._ -]{0,24})$/u.exec(before);
    if (m && !/\s{2}|^\s/.test(m[2]!)) setMention({ start: before.length - m[2]!.length - 1, query: m[2]! });
    else setMention(null);
  };
  const mq = mention?.query.trim().toLowerCase() ?? "";
  const matches = mention
    ? people.filter((p) => p.id !== user.id && (!mq || p.name.toLowerCase().startsWith(mq) || p.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(mq)))).slice(0, 5)
    : [];
  const open = !!mention && matches.length > 0;
  useEffect(() => setActive(0), [mention?.query]);

  const pick = (p: Person) => {
    const el = ref.current;
    if (!el || !mention) return;
    const caret = el.selectionStart ?? value.length;
    const next = `${value.slice(0, mention.start)}@${p.name} ${value.slice(caret)}`;
    const pos = mention.start + p.name.length + 2;
    setValue(next);
    setMention(null);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="lk-composer" data-expanded={expanded || undefined}>
      <div className="lk-composer__row">
        <Avatar person={user} size={24} />
        <textarea
          ref={ref}
          className="lk-composer__input lk-focusable"
          rows={1}
          value={value}
          placeholder={people.length ? `${placeholder} — @ to mention` : placeholder}
          aria-label={placeholder}
          aria-autocomplete={people.length ? "list" : undefined}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open ? `${listId}-${active}` : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setMention(null);
          }}
          onChange={(e) => {
            setValue(e.target.value);
            detect(e.target);
          }}
          onClick={(e) => detect(e.currentTarget)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (open) {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
                return;
              }
              if ((e.key === "Enter" && !e.metaKey && !e.ctrlKey) || e.key === "Tab") {
                e.preventDefault();
                pick(matches[active]!);
                return;
              }
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                setMention(null);
                return;
              }
            }
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              submit();
            } else if (e.key === "Escape" && value) {
              e.stopPropagation();
              setValue("");
            }
          }}
        />
      </div>
      {open && (
        <ul id={listId} role="listbox" aria-label="Mention someone" className="lk-mentions lk-glass">
          {matches.map((p, i) => (
            <li
              key={p.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className="lk-mentions__row"
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(p)}
            >
              <Avatar person={p} size={20} />
              <span>{p.name}</span>
            </li>
          ))}
        </ul>
      )}
      {expanded && (
        <div className="lk-composer__btns">
          {onCancel && <Button size="sm" variant="plain" magnetic={false} onClick={onCancel}>Cancel</Button>}
          <Button size="sm" magnetic={false} disabled={!body} onMouseDown={(e) => e.preventDefault()} onClick={submit}>
            {submitLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

function EditBox({ initial, onSave, onCancel }: { initial: string; onSave: (b: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  useAutosize(ref, value);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  const body = value.trim();
  const save = () => (body && body !== initial ? onSave(body) : onCancel());
  return (
    <div className="lk-composer" data-expanded>
      <textarea
        ref={ref}
        className="lk-composer__input lk-focusable"
        rows={1}
        value={value}
        aria-label="Edit comment"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            save();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onCancel();
          }
        }}
      />
      <div className="lk-composer__btns">
        <Button size="sm" variant="plain" magnetic={false} onClick={onCancel}>Cancel</Button>
        <Button size="sm" magnetic={false} disabled={!body} onClick={save}>Save</Button>
      </div>
    </div>
  );
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}
