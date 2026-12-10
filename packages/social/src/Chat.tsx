import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { BottomSheet, cx, useReducedMotion } from "@lib/react";
import { Icon } from "./icons";
import type { IconName } from "./icons";
import { Avatar } from "./Avatar";
import type { SocialPerson } from "./Avatar";
import { Pressable } from "./Press";
import { defaultReactions } from "./Post";
import type { Reaction } from "./Post";
import { formatDuration, shortTime } from "./format";
import { capturePointer, haptic } from "./haptics";
import "./chat.css";
import { prefersReducedMotion } from "@lib/core";

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* ------------------------------------------------------------------ */
/* Types                                                                */
/* ------------------------------------------------------------------ */

export type DeliveryStatus = "sending" | "sent" | "delivered" | "read" | "failed";

export interface ChatMessage {
  id: string;
  /** Sender's person id. */
  from: string;
  time: number;
  text?: string;
  voice?: { duration: number; waveform: number[] };
  image?: { background: string; alt: string; aspect?: number; children?: ReactNode };
  /** Id of the message this replies to. */
  replyTo?: string;
  reactions?: Array<{ glyph: string; by: string[] }>;
  status?: DeliveryStatus;
  deleted?: boolean;
  edited?: boolean;
}

/* ------------------------------------------------------------------ */
/* Ticks / status                                                       */
/* ------------------------------------------------------------------ */

export interface DeliveryTicksProps {
  /** "sending", "sent", "delivered", "read" or "failed". */
  status: DeliveryStatus;
  /** Extra class on the root element. */
  className?: string;
}

export function DeliveryTicks({ status, className }: DeliveryTicksProps) {
  const label = { sending: "Sending", sent: "Sent", delivered: "Delivered", read: "Read", failed: "Not delivered" }[status];
  return (
    <span className={cx("lks-ticks", className)} data-status={status} role="img" aria-label={label}>
      {status === "sending" ? <Icon name="clock" size={13} strokeWidth={2.2} /> : status === "failed" ? <Icon name="alert" filled size={14} /> : <Icon name={status === "sent" ? "check" : "checks"} size={15} strokeWidth={2.4} />}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Typing                                                               */
/* ------------------------------------------------------------------ */

export interface TypingIndicatorProps {
  /** Who is typing (avatars and the spoken "Robin is typing"). */
  people: SocialPerson[];
  /** Extra class on the root element. */
  className?: string;
}

/** Three bouncing dots in a bubble. Announces "Theo is typing" politely. */
export function TypingIndicator({ people, className }: TypingIndicatorProps) {
  if (!people.length) return null;
  const who = people.length === 1 ? `${people[0]!.name} is typing` : people.length === 2 ? `${people[0]!.name} and ${people[1]!.name} are typing` : "Several people are typing";
  return (
    <motion.div className={cx("lks-typing", className)} initial={{ opacity: 0, scale: 0.6, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: "spring", stiffness: 500, damping: 30 }}>
      <span className="lks-typing__bubble" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="lk-sr-only" role="status">{who}</span>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Voice bubble                                                         */
/* ------------------------------------------------------------------ */

export interface VoiceBubbleProps {
  /** Length in seconds. */
  duration: number;
  /** Bar heights, 0–1. */
  waveform: number[];
  /** Your message: right-aligned, accent colour. */
  mine?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

export function VoiceBubble({ duration, waveform, mine, className }: VoiceBubbleProps) {
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [rate, setRate] = useState(1);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      setPos((p) => {
        const n = p + ((t - last) / 1000) * rate;
        last = t;
        if (n >= duration) {
          setPlaying(false);
          return 0;
        }
        return n;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, rate, duration]);
  const frac = pos / duration;
  return (
    <span className={cx("lks-voice", className)} data-mine={mine || undefined}>
      <Pressable className="lks-voice__play" aria-label={playing ? "Pause voice message" : "Play voice message"} onClick={() => setPlaying(!playing)} magnetic={false} pressScale={0.85}>
        <Icon name={playing ? "pause" : "play"} filled size={20} />
      </Pressable>
      <span
        className="lks-voice__wave"
        role="slider"
        tabIndex={0}
        aria-label="Position"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(pos)}
        aria-valuetext={`${formatDuration(pos)} of ${formatDuration(duration)}`}
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
          const f = Math.max(0, Math.min(1, rtl ? (r.right - e.clientX) / r.width : (e.clientX - r.left) / r.width));
          setPos(f * duration);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            setPos((p) => Math.max(0, Math.min(duration, p + (e.key === "ArrowRight" ? 2 : -2))));
          }
        }}
      >
        {waveform.map((v, i) => (
          <i key={i} style={{ height: `${Math.max(12, v * 100)}%` }} data-on={i / waveform.length < frac || undefined} />
        ))}
      </span>
      <span className="lks-voice__meta">
        <span className="lks-voice__t">{formatDuration(playing || pos ? pos : duration)}</span>
        <button type="button" className="lks-voice__rate" aria-label={`Playback speed ${rate}×`} onClick={() => setRate(rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1)}>
          {rate}×
        </button>
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Thread                                                               */
/* ------------------------------------------------------------------ */

export interface MessageThreadProps {
  /** Messages, oldest first; consecutive ones from the same person are grouped. */
  messages: ChatMessage[];
  /** Your person id; your messages sit on the right. */
  meId: string;
  /** Everyone in the chat, by id. */
  people: Record<string, SocialPerson>;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Show sender names and avatars (group chats). */
  group?: boolean;
  /** People typing now (shows dots at the end). */
  typing?: SocialPerson[];
  /** Quick reactions offered on a message. Default `defaultReactions`. */
  reactions?: Reaction[];
  /** Called by Reply (menu or swipe). */
  onReply?: (m: ChatMessage) => void;
  /** Called with the chosen reaction glyph, or null to remove yours. */
  onReact?: (m: ChatMessage, glyph: string | null) => void;
  /** Called when the user presses Try again; show the button only when you pass it. */
  onRetry?: (m: ChatMessage) => void;
  /** Shows Delete for your messages and is called by it. */
  onDelete?: (m: ChatMessage) => void;
  /** Called by Copy (the text is also copied for you). */
  onCopy?: (m: ChatMessage) => void;
  /** Shows Edit for your messages and is called by it. */
  onEdit?: (m: ChatMessage) => void;
  /** Extra class on the root element. */
  className?: string;
}

const GROUP_GAP = 3 * 60e3;
const dayKey = (t: number) => new Date(t).toDateString();
function dayLabel(t: number, now: number, locale?: string) {
  const d = new Date(t), n = new Date(now);
  const diff = Math.round((new Date(n.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 864e5);
  const time = d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  if (diff === 0) return `Today ${time}`;
  if (diff === 1) return `Yesterday ${time}`;
  if (diff < 7) return `${d.toLocaleDateString(locale, { weekday: "long" })} ${time}`;
  return d.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: d.getFullYear() !== n.getFullYear() ? "numeric" : undefined }) + ` at ${time}`;
}

/**
 * Conversation view: grouped bubbles with tails, day/time separators, delivery
 * status on your last message, failed messages with retry, reply quotes that jump
 * to the original, tapback reactions, swipe right to reply, long-press (or the
 * menu key / Shift+F10) for reactions and actions.
 */
export function MessageThread({ messages, meId, people, now, locale, group, typing = [], reactions = defaultReactions, onReply, onReact, onRetry, onDelete, onCopy, onEdit, className }: MessageThreadProps) {
  const t0 = now ?? Date.now();
  const root = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{ id: string; rect: DOMRect } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [portal, setPortal] = useState<Element | null>(null);
  useEffect(() => setPortal(root.current?.closest("[data-lks-bounds]") ?? document.body), []);
  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);
  const lastMine = useMemo(() => [...messages].reverse().find((m) => m.from === meId && m.status !== "failed")?.id, [messages, meId]);

  const jump = (id: string) => {
    const el = root.current?.querySelector<HTMLElement>(`[data-mid="${CSS.escape(id)}"]`);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    setFlash(id);
    window.setTimeout(() => setFlash(null), 1200);
    el.querySelector<HTMLElement>(".lks-bubble")?.focus({ preventScroll: true });
  };

  const items: ReactNode[] = [];
  messages.forEach((m, i) => {
    const prev = messages[i - 1];
    const nextM = messages[i + 1];
    const newDay = !prev || dayKey(prev.time) !== dayKey(m.time) || m.time - prev.time > 3600e3;
    if (newDay)
      items.push(
        <p key={`d-${m.id}`} className="lks-sep" role="separator">
          {dayLabel(m.time, t0, locale)}
        </p>,
      );
    const first = newDay || !prev || prev.from !== m.from || m.time - prev.time > GROUP_GAP;
    const last = !nextM || nextM.from !== m.from || nextM.time - m.time > GROUP_GAP || dayKey(nextM.time) !== dayKey(m.time) || nextM.time - m.time > 3600e3;
    const mine = m.from === meId;
    const person = people[m.from];
    const quoted = m.replyTo ? byId.get(m.replyTo) : undefined;
    items.push(
      <MessageRow
        key={m.id}
        m={m}
        mine={mine}
        first={first}
        last={last}
        person={person}
        group={group}
        meId={meId}
        quoted={quoted}
        quotedName={quoted ? (quoted.from === meId ? "You" : people[quoted.from]?.name ?? "") : undefined}
        flash={flash === m.id}
        showStatus={mine && m.id === lastMine}
        locale={locale}
        onJump={jump}
        onReply={onReply}
        onRetry={onRetry}
        onMenu={(rect) => setMenu({ id: m.id, rect })}
      />,
    );
  });

  const menuMsg = menu ? byId.get(menu.id) : undefined;
  return (
    <div ref={root} className={cx("lks-thread", className)} role="log" aria-label="Messages" aria-live="polite">
      {items}
      <AnimatePresence>{typing.length > 0 && <TypingIndicator key="typing" people={typing} />}</AnimatePresence>
      {portal && createPortal(<MessageMenu
        message={menuMsg}
        rect={menu?.rect}
        container={root}
        mine={menuMsg?.from === meId}
        reactions={reactions}
        meId={meId}
        onClose={() => setMenu(null)}
        onReact={(g) => menuMsg && onReact?.(menuMsg, g)}
        actions={
          menuMsg
            ? ([
                onReply && { label: "Reply", icon: "reply", run: () => onReply(menuMsg) },
                menuMsg.text && onCopy && { label: "Copy", icon: "copy", run: () => onCopy(menuMsg) },
                menuMsg.from === meId && menuMsg.text && onEdit && { label: "Edit", icon: "edit", run: () => onEdit(menuMsg) },
                onDelete && { label: menuMsg.from === meId ? "Unsend" : "Delete for me", icon: "trash", destructive: true, run: () => onDelete(menuMsg) },
              ].filter(Boolean) as MenuAction[])
            : []
        }
      />, portal)}
    </div>
  );
}

interface RowProps {
  m: ChatMessage;
  mine: boolean;
  first: boolean;
  last: boolean;
  person?: SocialPerson;
  group?: boolean;
  meId: string;
  quoted?: ChatMessage;
  quotedName?: string;
  flash: boolean;
  showStatus: boolean;
  locale?: string;
  onJump: (id: string) => void;
  onReply?: (m: ChatMessage) => void;
  onRetry?: (m: ChatMessage) => void;
  onMenu: (rect: DOMRect) => void;
}

const REPLY_AT = 56;

function MessageRow({ m, mine, first, last, person, group, meId, quoted, quotedName, flash, showStatus, locale, onJump, onReply, onRetry, onMenu }: RowProps) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const iconOpacity = useTransform(x, [8, REPLY_AT], [0, 1]);
  const iconScale = useTransform(x, [8, REPLY_AT, REPLY_AT + 10], [0.4, 1, 1.15]);
  const bubble = useRef<HTMLDivElement>(null);
  const g = useRef<{ x: number; y: number; axis: "x" | "y" | null; armed: boolean; timer: number; long: boolean } | null>(null);
  const time = new Date(m.time).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  const sender = mine ? "You" : person?.name ?? "";
  const spoken = `${sender}, ${time}`;

  const openMenu = () => {
    if (!bubble.current || m.deleted) return;
    haptic("medium");
    onMenu(bubble.current.getBoundingClientRect());
  };

  return (
    <div className="lks-msg" data-mine={mine || undefined} data-first={first || undefined} data-last={last || undefined} data-mid={m.id} data-flash={flash || undefined}>
      {group && !mine && first && person && <p className="lks-msg__name" aria-hidden="true">{person.name}</p>}
      <div className="lks-msg__line">
        {group && !mine && (
          <span className="lks-msg__av" aria-hidden="true">
            {last && person ? <Avatar person={person} size={28} /> : null}
          </span>
        )}
        {onReply && (
          <motion.span className="lks-msg__replyicon" style={{ opacity: iconOpacity, scale: iconScale }} aria-hidden="true">
            <Icon name="reply" size={18} strokeWidth={2.2} />
          </motion.span>
        )}
        <motion.div
          ref={bubble}
          className="lks-bubble"
          data-kind={m.voice ? "voice" : m.image && !m.text ? "image" : "text"}
          data-deleted={m.deleted || undefined}
          data-failed={m.status === "failed" || undefined}
          style={{ x }}
          tabIndex={0}
          role="article"
          aria-label={`${spoken}${m.status === "failed" ? ", not delivered" : ""}`}
          aria-describedby={undefined}
          initial={reduced ? false : mine ? { opacity: 0, y: 12, scale: 0.96 } : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 34 }}
          onContextMenu={(e) => {
            e.preventDefault();
            openMenu();
          }}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === "Enter" || e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) {
              e.preventDefault();
              openMenu();
            }
          }}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            if ((e.target as HTMLElement).closest("button, [role=slider]")) return;
            g.current = {
              x: e.clientX,
              y: e.clientY,
              axis: null,
              armed: false,
              long: false,
              timer: window.setTimeout(() => {
                if (g.current) g.current.long = true;
                openMenu();
              }, 450),
            };
          }}
          onPointerMove={(e) => {
            const s = g.current;
            if (!s) return;
            const dx = e.clientX - s.x, dy = e.clientY - s.y;
            if (!s.axis && Math.hypot(dx, dy) > 8) {
              window.clearTimeout(s.timer);
              s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
              if (s.axis === "x") capturePointer(e.currentTarget, e.pointerId);
            }
            if (s.axis === "x" && onReply && !m.deleted) {
              const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
              const d = rtl ? -dx : dx;
              const v = d <= 0 ? 0 : d < REPLY_AT ? d : REPLY_AT + (d - REPLY_AT) * 0.25;
              x.set(rtl ? -v : v);
              if (!s.armed && d >= REPLY_AT) {
                s.armed = true;
                haptic("selection");
              } else if (s.armed && d < REPLY_AT) s.armed = false;
            }
          }}
          onPointerUp={() => {
            const s = g.current;
            g.current = null;
            if (!s) return;
            window.clearTimeout(s.timer);
            if (s.armed) onReply?.(m);
            if (x.get() !== 0) animate(x, 0, { type: "spring", stiffness: 600, damping: 32 });
          }}
          onPointerCancel={() => {
            if (g.current) window.clearTimeout(g.current.timer);
            g.current = null;
            animate(x, 0);
          }}
        >
          {quoted && (
            <button type="button" className="lks-quote" onClick={() => onJump(quoted.id)}>
              <span className="lk-sr-only">Reply to </span>
              <strong>{quotedName}</strong>
              <span className="lk-sr-only">: </span>
              <span>{quoted.deleted ? "Message deleted" : quoted.text ?? (quoted.voice ? "Voice message" : "Photo")}</span>
              <span className="lk-sr-only">. Go to message</span>
            </button>
          )}
          {m.deleted ? (
            <span className="lks-bubble__deleted">
              <Icon name="eyeOff" size={14} strokeWidth={2} /> {mine ? "You unsent a message" : "This message was deleted"}
            </span>
          ) : (
            <>
              {m.image && (
                <span className="lks-bubble__img" role="img" aria-label={m.image.alt} style={{ background: m.image.background, aspectRatio: String(m.image.aspect ?? 4 / 5) }}>
                  {m.image.children}
                </span>
              )}
              {m.voice && <VoiceBubble duration={m.voice.duration} waveform={m.voice.waveform} mine={mine} />}
              {m.text && <span className="lks-bubble__text">{m.text}</span>}
              {m.edited && <span className="lks-bubble__edited">Edited</span>}
            </>
          )}
          {m.reactions && m.reactions.length > 0 && (
            <span className="lks-tapbacks" role="img" aria-label={`Reactions: ${m.reactions.map((r) => `${r.glyph} ${r.by.length}`).join(", ")}`}>
              {m.reactions.map((r) => (
                <motion.span key={r.glyph} className="lks-tapback" data-mine={r.by.includes(meId) || undefined} initial={reduced ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 14 }}>
                  <span aria-hidden="true">{r.glyph}</span>
                  {r.by.length > 1 && <span className="lks-tapback__n" aria-hidden="true">{r.by.length}</span>}
                </motion.span>
              ))}
            </span>
          )}
        </motion.div>
        {m.status === "failed" && (
          <Pressable className="lks-msg__retry" aria-label="Not delivered. Retry" onClick={() => onRetry?.(m)} hapticKind="light" magnetic={false}>
            <Icon name="alert" filled size={22} />
          </Pressable>
        )}
      </div>
      {showStatus && m.status && m.status !== "failed" && (
        <p className="lks-msg__status">
          <DeliveryTicks status={m.status} />
          <span>{m.status === "read" ? `Read ${time}` : m.status === "sending" ? "Sending…" : m.status === "delivered" ? "Delivered" : "Sent"}</span>
        </p>
      )}
      {m.status === "failed" && <p className="lks-msg__status lks-msg__status--fail">Not delivered</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Long-press menu                                                      */
/* ------------------------------------------------------------------ */

interface MenuAction {
  label: string;
  icon: IconName;
  destructive?: boolean;
  run: () => void;
}

function MessageMenu({ message, rect, container, mine, reactions, meId, actions, onClose, onReact }: { message?: ChatMessage; rect?: DOMRect; container: React.RefObject<HTMLDivElement | null>; mine: boolean; reactions: Reaction[]; meId: string; actions: MenuAction[]; onClose: () => void; onReact: (g: string | null) => void }) {
  const reduced = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; height: number } | null>(null);
  const back = useRef<HTMLElement | null>(null);
  const open = !!message && !!rect;
  useIsoLayout(() => {
    if (!open || !rect) return;
    back.current = document.activeElement as HTMLElement | null;
    // Fit inside the nearest bounds (phone frame) or the viewport.
    const bounds = (container.current?.closest("[data-lks-bounds]") as HTMLElement | null)?.getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight);
    setPos({ top: rect.top - bounds.top, height: bounds.height });
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("[role=menuitemradio], [role=menuitem]")?.focus({ preventScroll: true }));
    return () => {
      if (back.current?.isConnected) back.current.focus({ preventScroll: true });
    };
  }, [open]);
  const mineGlyph = message?.reactions?.find((r) => r.by.includes(meId))?.glyph ?? null;
  const close = useCallback(() => onClose(), [onClose]);
  const [panelH, setPanelH] = useState(260);
  useIsoLayout(() => {
    if (panel.current) setPanelH(panel.current.offsetHeight);
  });
  const top = pos ? Math.max(60, Math.min(pos.top - 64, pos.height - panelH - 30)) : 0;
  return (
    <AnimatePresence>
      {open && message && rect && (
        <motion.div className="lks-mmenu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18 }} onClick={close}>
          <motion.div
            ref={panel}
            className="lks-mmenu__panel"
            data-mine={mine || undefined}
            style={{ top }}
            initial={reduced ? false : { scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 520, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Message actions"
            onKeyDown={(e) => {
              if (e.key === "Escape" || e.key === "Tab") {
                e.preventDefault();
                if (e.key === "Escape") close();
                else {
                  const items = Array.from(panel.current?.querySelectorAll<HTMLElement>("[role=menuitemradio], [role=menuitem]") ?? []);
                  const i = items.indexOf(document.activeElement as HTMLElement);
                  items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
                }
              }
              const inBar = (document.activeElement as HTMLElement | null)?.getAttribute("role") === "menuitemradio";
              const keys = inBar ? ["ArrowRight", "ArrowLeft"] : ["ArrowDown", "ArrowUp"];
              if (keys.includes(e.key)) {
                e.preventDefault();
                const sel = inBar ? "[role=menuitemradio]" : "[role=menuitem]";
                const items = Array.from(panel.current?.querySelectorAll<HTMLElement>(sel) ?? []);
                const i = items.indexOf(document.activeElement as HTMLElement);
                const rtl = inBar && getComputedStyle(panel.current!).direction === "rtl";
                const d = (e.key === keys[0] ? 1 : -1) * (rtl ? -1 : 1);
                items[(i + d + items.length) % items.length]?.focus();
              }
              if (inBar && e.key === "ArrowDown") {
                e.preventDefault();
                panel.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
              }
              if (!inBar && e.key === "ArrowUp" && document.activeElement === panel.current?.querySelector("[role=menuitem]")) {
                e.preventDefault();
                panel.current?.querySelector<HTMLElement>("[role=menuitemradio]")?.focus();
              }
            }}
          >
            {!message.deleted && (
              <div className="lks-mmenu__bar" role="menu" aria-label="React" aria-orientation="horizontal">
                {reactions.map((r, i) => (
                  <motion.button
                    key={r.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={mineGlyph === r.glyph}
                    aria-label={r.label}
                    className="lks-mmenu__r"
                    data-on={mineGlyph === r.glyph || undefined}
                    initial={reduced ? false : { scale: 0, y: 10 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 600, damping: 20, delay: reduced ? 0 : 0.03 * i }}
                    whileHover={reduced ? undefined : { scale: 1.3, y: -4 }}
                    whileTap={reduced ? undefined : { scale: 0.9 }}
                    onClick={() => {
                      haptic("success");
                      onReact(mineGlyph === r.glyph ? null : r.glyph);
                      close();
                    }}
                  >
                    <span aria-hidden="true">{r.glyph}</span>
                  </motion.button>
                ))}
              </div>
            )}
            <div className="lks-mmenu__preview" aria-hidden="true">
              <span className="lks-bubble lks-bubble--ghost">{message.text ?? (message.voice ? "Voice message" : message.image ? "Photo" : "")}</span>
            </div>
            <div className="lks-mmenu__list" role="menu" aria-label="Actions">
              {actions.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  role="menuitem"
                  className="lks-mmenu__item"
                  data-destructive={a.destructive || undefined}
                  onClick={() => {
                    haptic(a.destructive ? "warning" : "light");
                    close();
                    a.run();
                  }}
                >
                  <span>{a.label}</span>
                  <Icon name={a.icon} size={18} strokeWidth={2} />
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Composer                                                             */
/* ------------------------------------------------------------------ */

export interface MessageComposerProps {
  /** Draft text (controlled). */
  value: string;
  /** Called with the new draft text on every keystroke. */
  onValueChange?: (v: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (v: string) => void;
  /** Called with the trimmed text (Enter on desktop, the send button anywhere). */
  onSend: (text: string) => void;
  /** Enables hold-to-record; called with the duration (s) and a waveform (0–1 values). */
  onSendVoice?: (duration: number, waveform: number[]) => void;
  /** Shows the + button and is called by it. */
  onAttach?: () => void;
  /** Shows the camera button and is called by it. */
  onCamera?: () => void;
  /** The message being replied to (shows a banner), or null. */
  replyTo?: { name: string; text: string } | null;
  /** Called by the banner's close button. */
  onCancelReply?: () => void;
  /** Editing an existing message: shows a banner and a check instead of send. */
  editing?: boolean;
  /** Called by the editing banner's close button. */
  onCancelEdit?: () => void;
  /** Placeholder text. Default "Message". */
  placeholder?: string;
  /** Live input level 0..1 while recording (wire to an AnalyserNode). Simulated if omitted. */
  getLevel?: () => number;
  /** Shortest voice note that sends, in seconds. */
  minVoice?: number;
  /** Extra class on the root element. */
  className?: string;
}

const CANCEL_AT = 110;
const LOCK_AT = 70;

/**
 * Message box: grows to five lines, + for attachments, and a button that morphs
 * between Send and Mic. Hold the mic to record (timer + live waveform); slide left
 * to cancel, slide up to lock hands-free. Tap the mic (or press Enter on it) to
 * record locked. Enter sends with a keyboard; on touch screens Enter is a new line.
 */
export function MessageComposer({ value, onValueChange, onChange: onChangeDeprecated, onSend, onSendVoice, onAttach, onCamera, replyTo, onCancelReply, editing, onCancelEdit, placeholder = "Message", getLevel, minVoice = 0.8, className }: MessageComposerProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const reduced = useReducedMotion();
  const ta = useRef<HTMLTextAreaElement>(null);
  const [rec, setRec] = useState<null | { start: number; locked: boolean; dx: number; dy: number; levels: number[] }>(null);
  const [elapsed, setElapsed] = useState(0);
  const [hint, setHint] = useState(false);
  const [cancelled, setCancelled] = useState(0);
  const recRef = useRef(rec);
  recRef.current = rec;
  const press = useRef<{ x: number; y: number; id: number } | null>(null);
  const hasText = value.trim().length > 0;
  const id = useId();

  useIsoLayout(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 22 * 5 + 16)}px`;
  }, [value]);

  useEffect(() => {
    if (replyTo || editing) ta.current?.focus({ preventScroll: true });
  }, [replyTo, editing]);

  // Recording clock + levels.
  useEffect(() => {
    if (!rec) return;
    let raf = 0;
    let lastSample = 0;
    const tick = (t: number) => {
      const r = recRef.current;
      if (!r) return;
      setElapsed((t - r.start) / 1000);
      if (t - lastSample > 90) {
        lastSample = t;
        const lv = getLevel ? getLevel() : 0.25 + Math.abs(Math.sin(t / 230)) * 0.45 + Math.random() * 0.3;
        setRec((s) => (s ? { ...s, levels: [...s.levels.slice(-59), Math.max(0, Math.min(1, lv))] } : s));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!rec]);

  const start = (locked: boolean) => {
    haptic("medium");
    setHint(false);
    setElapsed(0);
    setRec({ start: performance.now(), locked, dx: 0, dy: 0, levels: [] });
  };
  const cancel = () => {
    haptic("warning");
    setRec(null);
    setCancelled(Date.now());
  };
  const finish = () => {
    const r = recRef.current;
    if (!r) return;
    const d = (performance.now() - r.start) / 1000;
    setRec(null);
    if (d < minVoice) {
      setHint(true);
      window.setTimeout(() => setHint(false), 2200);
      return;
    }
    // Downsample to ~40 bars for the bubble.
    const lv = r.levels.length ? r.levels : [0.4];
    const bars = Array.from({ length: 40 }, (_, i) => lv[Math.floor((i / 40) * lv.length)] ?? 0.3);
    haptic("success");
    onSendVoice?.(d, bars);
  };

  const send = () => {
    if (!hasText) return;
    haptic("light");
    onSend(value.trim());
  };

  return (
    <div className={cx("lks-composer", className)} data-recording={rec ? true : undefined}>
      <AnimatePresence initial={false}>
        {(replyTo || editing) && (
          <motion.div key="ctx" className="lks-composer__ctx" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }}>
            <div className="lks-composer__ctxin">
              <Icon name={editing ? "edit" : "reply"} size={18} strokeWidth={2.2} />
              <span className="lks-composer__ctxtext">
                <strong>{editing ? "Editing message" : `Replying to ${replyTo!.name}`}</strong>
                {!editing && <span>{replyTo!.text}</span>}
              </span>
              <Pressable aria-label={editing ? "Cancel editing" : "Cancel reply"} onClick={() => (editing ? onCancelEdit?.() : onCancelReply?.())} magnetic={false}>
                <Icon name="close" size={16} strokeWidth={2.4} />
              </Pressable>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="lks-composer__row">
        {!rec && onAttach && (
          <Pressable className="lks-composer__plus" aria-label="Attach" onClick={onAttach}>
            <Icon name="plus" size={22} strokeWidth={2.2} />
          </Pressable>
        )}
        {rec ? (
          <div className="lks-rec" role="status" aria-label={`Recording ${formatDuration(elapsed)}${rec.locked ? ", locked" : ""}`}>
            <span className="lks-rec__dot" aria-hidden="true" />
            <span className="lks-rec__time" aria-hidden="true">{formatDuration(elapsed)}<small>.{Math.floor((elapsed % 1) * 10)}</small></span>
            {rec.locked ? (
              <span className="lks-rec__wave" aria-hidden="true">
                {rec.levels.slice(-34).map((v, i) => (
                  <i key={i} style={{ height: `${Math.max(10, v * 100)}%` }} />
                ))}
              </span>
            ) : (
              <motion.span className="lks-rec__slide" aria-hidden="true" style={{ x: Math.min(0, rec.dx * 0.6), opacity: 1 - Math.min(1, -rec.dx / CANCEL_AT) }}>
                <Icon name="chevronLeft" size={14} strokeWidth={2.4} /> Slide to cancel
              </motion.span>
            )}
            {rec.locked && (
              <Pressable className="lks-rec__trash" aria-label="Delete recording" onClick={cancel} magnetic={false}>
                <Icon name="trash" size={20} />
              </Pressable>
            )}
          </div>
        ) : (
          <label className="lks-composer__field" htmlFor={id}>
            <span className="lk-sr-only">{placeholder}</span>
            <textarea
              id={id}
              ref={ta}
              rows={1}
              value={value}
              placeholder={placeholder}
              enterKeyHint="send"
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) {
                  e.preventDefault();
                  send();
                }
                if (e.key === "Escape" && (replyTo || editing)) (editing ? onCancelEdit : onCancelReply)?.();
              }}
            />
            {!hasText && onCamera && (
              <button type="button" className="lks-composer__cam" aria-label="Camera" onClick={onCamera}>
                <Icon name="camera" size={22} />
              </button>
            )}
          </label>
        )}
        <AnimatePresence initial={false}>
          {rec && !rec.locked && (
            <motion.span key="lock" className="lks-rec__lock" aria-hidden="true" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: Math.max(-LOCK_AT, Math.min(0, rec.dy)) * 0.5 }} exit={{ opacity: 0, y: 20 }}>
              <Icon name="lock" size={16} strokeWidth={2.2} />
              <Icon name="chevronDown" size={12} strokeWidth={2.6} />
            </motion.span>
          )}
        </AnimatePresence>
        <span className="lks-composer__actwrap">
          <AnimatePresence initial={false} mode="popLayout">
            {hasText || editing || rec?.locked ? (
              <motion.button
                key="send"
                type="button"
                className="lks-composer__send"
                aria-label={editing ? "Save edit" : rec?.locked ? "Send voice message" : "Send"}
                initial={reduced ? { opacity: 0 } : { scale: 0.3, rotate: -90, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { scale: 0.3, rotate: 90, opacity: 0 }}
                whileTap={reduced ? undefined : { scale: 0.86 }}
                transition={{ type: "spring", stiffness: 600, damping: 26 }}
                onClick={() => (rec?.locked ? finish() : send())}
                disabled={!rec && !hasText}
              >
                <Icon name={editing ? "check" : "arrowUp"} size={20} strokeWidth={2.8} />
              </motion.button>
            ) : (
              <motion.button
                key="mic"
                type="button"
                className="lks-composer__mic"
                data-active={rec ? true : undefined}
                aria-label={rec ? "Recording. Release to send" : "Record voice message. Hold, or press to start"}
                initial={reduced ? { opacity: 0 } : { scale: 0.3, opacity: 0 }}
                animate={{ scale: rec ? 1.55 : 1, opacity: 1, x: rec ? Math.min(0, rec.dx) * 0.15 : 0 }}
                exit={reduced ? { opacity: 0 } : { scale: 0.3, opacity: 0 }}
                transition={{ type: "spring", stiffness: 600, damping: 28 }}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  if (e.pointerType === "mouse" && e.button !== 0) return;
                  capturePointer(e.currentTarget, e.pointerId);
                  press.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
                  start(false);
                }}
                onPointerMove={(e) => {
                  const p = press.current;
                  const r = recRef.current;
                  if (!p || !r || r.locked) return;
                  const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
                  const dx = (e.clientX - p.x) * (rtl ? -1 : 1), dy = e.clientY - p.y;
                  if (dx < -CANCEL_AT) {
                    press.current = null;
                    cancel();
                    return;
                  }
                  if (dy < -LOCK_AT) {
                    haptic("success");
                    setRec({ ...r, locked: true, dx: 0, dy: 0 });
                    press.current = null;
                    return;
                  }
                  setRec({ ...r, dx: Math.min(0, dx), dy: Math.min(0, dy) });
                }}
                onPointerUp={() => {
                  if (!press.current) return;
                  press.current = null;
                  const r = recRef.current;
                  if (r && !r.locked) {
                    // A quick tap: switch to hands-free instead of discarding.
                    if (performance.now() - r.start < 250) setRec({ ...r, locked: true });
                    else finish();
                  }
                }}
                onPointerCancel={() => {
                  press.current = null;
                  if (recRef.current && !recRef.current.locked) cancel();
                }}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && !rec) {
                    e.preventDefault();
                    start(true);
                  }
                }}
              >
                <Icon name="mic" filled={!!rec} size={22} />
              </motion.button>
            )}
          </AnimatePresence>
        </span>
      </div>
      <AnimatePresence>
        {hint && (
          <motion.p key="hint" className="lks-composer__hint" role="status" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            Hold to record, release to send
          </motion.p>
        )}
      </AnimatePresence>
      <span className="lk-sr-only" role="status">{cancelled ? "Recording deleted" : ""}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Attachment sheet                                                     */
/* ------------------------------------------------------------------ */

export interface AttachmentOption {
  id: string;
  label: string;
  icon: IconName;
  color: string;
}

export const defaultAttachmentOptions: AttachmentOption[] = [
  { id: "photos", label: "Photos", icon: "gallery", color: "#0a84ff" },
  { id: "camera", label: "Camera", icon: "camera", color: "#8e8e93" },
  { id: "location", label: "Location", icon: "location", color: "#30d158" },
  { id: "document", label: "Document", icon: "doc", color: "#5e5ce6" },
  { id: "contact", label: "Contact", icon: "user", color: "#ff9f0a" },
  { id: "poll", label: "Poll", icon: "poll", color: "#ff375f" },
];

export interface AttachmentSheetProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (o: boolean) => void;
  /** Called with the chosen option's id. */
  onPick: (id: string) => void;
  /** What can be attached. Default `defaultAttachmentOptions`. */
  options?: AttachmentOption[];
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

export function AttachmentSheet({ open, onOpenChange, onPick, options = defaultAttachmentOptions, contained, className }: AttachmentSheetProps) {
  const reduced = useReducedMotion();
  return (
    <BottomSheet className={className} open={open} onOpenChange={onOpenChange} title="Attach" hideTitle detents={[0.36]} contained={contained}>
      <ul className="lks-attach">
        {options.map((o, i) => (
          <motion.li key={o.id} initial={reduced ? false : { opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 30, delay: reduced ? 0 : 0.03 * i }}>
            <button
              type="button"
              className="lks-attach__btn"
              onClick={() => {
                haptic("light");
                onOpenChange(false);
                onPick(o.id);
              }}
            >
              <span className="lks-attach__ic" style={{ background: o.color }}>
                <Icon name={o.icon} filled size={24} />
              </span>
              {o.label}
            </button>
          </motion.li>
        ))}
      </ul>
    </BottomSheet>
  );
}

/* ------------------------------------------------------------------ */
/* Chat header                                                          */
/* ------------------------------------------------------------------ */

export interface ChatHeaderProps {
  /** Who you are talking to. */
  person: SocialPerson;
  /** Line under the name ("Active now", "typing…"). */
  subtitle?: string;
  /** Shows a back button and is called by it. */
  onBack?: () => void;
  /** Shows a voice call button and is called by it. */
  onCall?: () => void;
  /** Shows a video call button and is called by it. */
  onVideo?: () => void;
  /** Shows the presence dot. */
  online?: boolean;
  /** Text beside the back chevron. Default "Chats". */
  backLabel?: string;
  /** Unread count on the back button (other chats). */
  unread?: number;
  /** Extra class on the root element. */
  className?: string;
}

export function ChatHeader({ person, subtitle, onBack, onCall, onVideo, online, backLabel = "Back", unread, className }: ChatHeaderProps) {
  return (
    <header className={cx("lks-chathead", className)}>
      {onBack && (
        <Pressable className="lks-chathead__back" aria-label={unread ? `${backLabel}, ${unread} unread` : backLabel} onClick={onBack} magnetic={false}>
          <Icon name="chevronLeft" size={26} strokeWidth={2.4} />
          {!!unread && <span className="lks-chathead__unread" aria-hidden="true">{unread}</span>}
        </Pressable>
      )}
      <span className="lks-chathead__who">
        <Avatar person={person} size={36} online={online} />
        <span className="lks-chathead__text">
          <strong>{person.name}</strong>
          {subtitle && (
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={subtitle} className="lks-chathead__sub" data-typing={subtitle.endsWith("…") || undefined} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                {subtitle}
              </motion.span>
            </AnimatePresence>
          )}
        </span>
      </span>
      <span className="lks-chathead__end">
        {onCall && (
          <Pressable aria-label={`Call ${person.name}`} onClick={onCall}>
            <Icon name="phone" size={22} />
          </Pressable>
        )}
        {onVideo && (
          <Pressable aria-label={`Video call ${person.name}`} onClick={onVideo}>
            <Icon name="video" size={24} />
          </Pressable>
        )}
      </span>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Chat list                                                            */
/* ------------------------------------------------------------------ */

export interface ChatSummary {
  id: string;
  person: SocialPerson;
  /** For groups: a few members for the stacked avatar. */
  members?: SocialPerson[];
  last: string;
  time: number;
  fromMe?: boolean;
  status?: DeliveryStatus;
  unread?: number;
  pinned?: boolean;
  muted?: boolean;
  online?: boolean;
  typing?: boolean;
  draft?: string;
}

export type ChatAction = "pin" | "read" | "mute" | "archive" | "delete";

export interface ChatListProps {
  /** Conversations, newest first. */
  chats: ChatSummary[];
  /** Called when a conversation is opened. */
  onOpen: (c: ChatSummary) => void;
  /** Called with a swipe or menu action (pin, mute, read, delete…). */
  onAction: (c: ChatSummary, a: ChatAction) => void;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

const TRAIL_W = 74 * 3;
const LEAD_W = 74 * 2;

/**
 * Conversation list with iOS swipe actions: swipe left for Mute / Archive /
 * Delete, right for Pin / Read. A long swipe left archives straight away. Only
 * one row stays open. Right-click or the menu key opens the actions for keyboard
 * and mouse users.
 */
export function ChatList({ chats, onOpen, onAction, now, locale, className }: ChatListProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const sorted = useMemo(() => [...chats].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.time - a.time), [chats]);
  return (
    <ul className={cx("lks-chats", className)} aria-label="Conversations">
      <AnimatePresence initial={false}>
        {sorted.map((c) => (
          <ChatRow key={c.id} c={c} open={openId === c.id} setOpen={(o) => setOpenId(o ? c.id : null)} anyOpen={openId !== null} onOpen={onOpen} onAction={(a) => { setOpenId(null); onAction(c, a); }} now={now ?? Date.now()} locale={locale} />
        ))}
      </AnimatePresence>
    </ul>
  );
}

function ChatRow({ c, open, setOpen, anyOpen, onOpen, onAction, now, locale }: { c: ChatSummary; open: false | true; setOpen: (o: boolean) => void; anyOpen: boolean; onOpen: (c: ChatSummary) => void; onAction: (a: ChatAction) => void; now: number; locale?: string }) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const [side, setSide] = useState<"lead" | "trail" | null>(null);
  const row = useRef<HTMLLIElement>(null);
  const g = useRef<{ x: number; y: number; base: number; axis: "x" | "y" | null; rtl: boolean } | null>(null);
  const [full, setFull] = useState(false);
  const leadOpacity = useTransform(x, [0, 30], [0, 1]);
  const trailOpacity = useTransform(x, [-30, 0], [1, 0]);
  const fullW = useTransform(x, (v) => Math.max(TRAIL_W, -v));

  const settle = (to: number, s: "lead" | "trail" | null) => {
    animate(x, to, reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 42 });
    setSide(s);
    setOpen(to !== 0);
  };
  useEffect(() => {
    if (!open && x.get() !== 0) settle(0, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const trail: Array<{ a: ChatAction; label: string; icon: IconName; color: string }> = [
    { a: "mute", label: c.muted ? "Unmute" : "Mute", icon: c.muted ? "bell" : "bellOff", color: "#4b49c8" },
    { a: "archive", label: "Archive", icon: "archive", color: "#636366" },
    { a: "delete", label: "Delete", icon: "trash", color: "#d70015" },
  ];
  const lead: Array<{ a: ChatAction; label: string; icon: IconName; color: string }> = [
    { a: "read", label: c.unread ? "Read" : "Unread", icon: c.unread ? "checks" : "inbox", color: "#0071e3" },
    { a: "pin", label: c.pinned ? "Unpin" : "Pin", icon: "pin", color: "#b25000" },
  ];
  const actionsHidden = side === null;
  const name = c.person.name;
  const status = [c.pinned && "pinned", c.muted && "muted", c.unread ? `${c.unread} unread` : null].filter(Boolean).join(", ");

  return (
    <motion.li
      ref={row}
      layout={!reduced}
      className="lks-chat"
      exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0, transition: { duration: 0.25 } }}
      transition={{ type: "spring", stiffness: 500, damping: 42 }}
    >
      <motion.div className="lks-chat__acts lks-chat__acts--lead" style={{ opacity: leadOpacity }} aria-hidden={actionsHidden || side !== "lead"}>
        {lead.map((a) => (
          <button key={a.a} type="button" tabIndex={side === "lead" ? 0 : -1} className="lks-chat__act" style={{ background: a.color }} onClick={() => onAction(a.a)}>
            <Icon name={a.icon} filled size={20} />
            <span>{a.label}</span>
          </button>
        ))}
      </motion.div>
      <motion.div className="lks-chat__acts lks-chat__acts--trail" style={{ opacity: trailOpacity }} aria-hidden={actionsHidden || side !== "trail"}>
        {trail.map((a, i) => (
          <motion.button
            key={a.a}
            type="button"
            tabIndex={side === "trail" ? 0 : -1}
            className="lks-chat__act"
            style={{ background: a.color, ...(i === 1 && full ? { flexGrow: 10 } : {}) }}
            onClick={() => onAction(a.a)}
          >
            <Icon name={a.icon} filled size={20} />
            <span>{a.label}</span>
          </motion.button>
        ))}
        <motion.span className="lks-chat__fullw" style={{ width: fullW }} aria-hidden="true" />
      </motion.div>
      <motion.div
        className="lks-chat__front"
        style={{ x }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") return;
          g.current = { x: e.clientX, y: e.clientY, base: x.get(), axis: null, rtl: getComputedStyle(e.currentTarget).direction === "rtl" };
        }}
        onPointerMove={(e) => {
          const s = g.current;
          if (!s) return;
          const dx = e.clientX - s.x, dy = e.clientY - s.y;
          if (!s.axis && Math.hypot(dx, dy) > 8) {
            s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
            if (s.axis === "x") {
              capturePointer(e.currentTarget, e.pointerId);
              if (anyOpen && !open) setOpen(false);
            }
          }
          if (s.axis !== "x") return;
          let v = s.base + dx;
          const max = s.rtl ? TRAIL_W : LEAD_W;
          if (v > max) v = max + (v - max) * 0.2;
          x.set(v);
          setSide(v > 0 ? (s.rtl ? "trail" : "lead") : s.rtl ? "lead" : "trail");
          const isFull = (s.rtl ? v : -v) > 300;
          if (isFull !== full) {
            setFull(isFull);
            haptic("selection");
          }
        }}
        onPointerUp={() => {
          const s = g.current;
          g.current = null;
          if (!s || s.axis !== "x") return;
          const v = x.get();
          if (full) {
            setFull(false);
            settle(0, null);
            onAction("archive");
            return;
          }
          const trailDir = s.rtl ? 1 : -1;
          if (v * trailDir > TRAIL_W * 0.4) settle(trailDir * TRAIL_W, "trail");
          else if (v * -trailDir > LEAD_W * 0.4) settle(-trailDir * LEAD_W, "lead");
          else settle(0, null);
        }}
        onPointerCancel={() => {
          g.current = null;
          settle(0, null);
        }}
      >
        <button
          type="button"
          className="lks-chat__main"
          onClick={() => {
            if (open) return settle(0, null);
            onOpen(c);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
            settle((rtl ? 1 : -1) * TRAIL_W, "trail");
          }}
          onKeyDown={(e) => {
            if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) {
              e.preventDefault();
              const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
              settle((rtl ? 1 : -1) * TRAIL_W, "trail");
              requestAnimationFrame(() => row.current?.querySelector<HTMLElement>(".lks-chat__acts--trail button")?.focus());
            } else if (e.key === "Escape" && open) settle(0, null);
          }}
        >
          <span className="lks-chat__av" aria-hidden="true">
            {c.members && c.members.length > 1 ? (
              <span className="lks-chat__group">
                <Avatar person={c.members[0]!} size={34} />
                <Avatar person={c.members[1]!} size={34} />
              </span>
            ) : (
              <Avatar person={c.person} size={54} online={c.online} />
            )}
          </span>
          <span className="lks-chat__body">
            <span className="lks-chat__top">
              <strong>{c.person.name}</strong>
              <span className="lk-sr-only">{status ? `, ${status},` : ","} </span>
              {c.muted && <Icon name="bellOff" size={13} strokeWidth={2} />}
              <span className="lks-chat__time" aria-hidden="true">{shortTime(c.time, now, locale)}</span>
            </span>
            <span className="lks-chat__bottom">
              {c.typing ? (
                <span className="lks-chat__typing">
                  typing<span className="lks-chat__dots" aria-hidden="true"><i />
                    <i />
                    <i /></span>
                </span>
              ) : c.draft ? (
                <span className="lks-chat__last">
                  <em>Draft:</em> {c.draft}
                </span>
              ) : (
                <span className="lks-chat__last">
                  {c.fromMe && <span className="lk-sr-only">You: </span>}
                  {c.fromMe && c.status && <DeliveryTicks status={c.status} />}
                  {c.last}
                </span>
              )}
              <span className="lk-sr-only">, {shortTime(c.time, now, locale)}</span>
              {c.pinned && <Icon name="pin" filled size={13} />}
              {!!c.unread && <span className="lks-chat__badge" aria-hidden="true" data-muted={c.muted || undefined}>{c.unread > 99 ? "99+" : c.unread}</span>}
            </span>
          </span>
        </button>
      </motion.div>
    </motion.li>
  );
}
