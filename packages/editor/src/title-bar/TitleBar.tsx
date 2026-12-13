import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Tooltip, useReducedMotion, cx } from "@aadi-ui/react";
import { initialsOf } from "@aadi-ui/core";
import { Icons } from "../icons";
import "./title-bar.css";

// ---------------------------------------------------------------- DocumentTitle

export interface DocumentTitleProps {
  /** The document's current name. */
  value: string;
  /** Called with the trimmed new name when a rename is confirmed (Enter or blur); never with an empty name. */
  onRename: (next: string) => void;
  /** Shown while the name is empty. */
  placeholder?: string;
  /** Longest name allowed, in characters. Default 120. */
  maxLength?: number;
  /** Extra class on the title (button or input). */
  className?: string;
}

/**
 * Click (or Enter) to rename. Enter/blur saves, Esc cancels, empty or
 * whitespace-only names are rejected rather than saved.
 */
export function DocumentTitle({ value, onRename, placeholder = "Untitled", maxLength = 120, className }: DocumentTitleProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const cancelled = useRef(false);
  // Keyboard users who finish a rename with Enter/Esc get focus back on the title (not lost to <body>).
  const refocus = useRef(false);
  useEffect(() => {
    if (!editing && refocus.current) {
      refocus.current = false;
      // After the key event is done, or the same Enter would press the button and reopen editing.
      const t = setTimeout(() => button.current?.focus(), 0);
      return () => clearTimeout(t);
    }
  }, [editing]);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);
  useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);

  const finish = () => {
    setEditing(false);
    if (cancelled.current) {
      cancelled.current = false;
      setDraft(value);
      return;
    }
    const next = draft.replace(/\s+/g, " ").trim();
    if (next && next !== value) onRename(next);
    else setDraft(value);
  };

  return editing ? (
    <input
      ref={input}
      className={cx("lk-doctitle lk-doctitle--editing", className)}
      value={draft}
      maxLength={maxLength}
      aria-label="Document name"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={finish}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Enter") {
          e.preventDefault();
          refocus.current = true;
          e.currentTarget.blur();
        }
        if (e.key === "Escape") {
          e.preventDefault();
          cancelled.current = true;
          refocus.current = true;
          e.currentTarget.blur();
        }
      }}
      // Size to the text so the bar doesn't jump when editing starts.
      style={{ width: `calc(${Math.max(draft.length, placeholder.length, 4)}ch + 24px)` }}
    />
  ) : (
    <Tooltip label="Rename">
      <button ref={button} type="button" className={cx("lk-doctitle lk-focusable", className)} onClick={() => setEditing(true)} aria-label={`Document name: ${value || placeholder}. Rename`}>
        {value || <span className="lk-doctitle__placeholder">{placeholder}</span>}
      </button>
    </Tooltip>
  );
}

// ---------------------------------------------------------------- SaveStatus

export type SaveState = "saved" | "saving" | "edited" | "offline" | "error";

const SAVE_TEXT: Record<SaveState, string> = {
  saved: "Saved",
  saving: "Saving…",
  edited: "Edited",
  offline: "Offline — changes saved on this device",
  error: "Couldn’t save",
};

export interface SaveStatusProps {
  /** "saved", "saving", "edited", "offline" or "error". */
  state: SaveState;
  /** Called when the user presses Try again; show the button only when you pass it. */
  onRetry?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Quiet status next to the title. Polite announcements only for problems and recovery,
 * so screen reader users aren't interrupted on every keystroke's autosave.
 */
export function SaveStatus({ state, onRetry, className }: SaveStatusProps) {
  const reduced = useReducedMotion();
  const loud = state === "offline" || state === "error";
  return (
    <span className={cx("lk-savestatus", className)} data-state={state}>
      {state === "offline" && <Icons.cloudOff className="lk-savestatus__icon" />}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={state}
          initial={reduced ? false : { opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -3 }}
          transition={{ duration: 0.16 }}
        >
          {SAVE_TEXT[state]}
        </motion.span>
      </AnimatePresence>
      {state === "error" && onRetry && (
        <button type="button" className="lk-savestatus__retry lk-focusable" onClick={onRetry}>
          Try again
        </button>
      )}
      <span className="lk-sr-only" role="status">{loud ? SAVE_TEXT[state] : ""}</span>
    </span>
  );
}

// ---------------------------------------------------------------- AvatarStack

export interface Person {
  id: string;
  name: string;
  /** Image URL; initials are shown if missing or if it fails to load. */
  image?: string;
  /** Presence colour (their cursor colour). */
  color?: string;
}

const initials = initialsOf;

export interface AvatarProps {
  /** Who: name (initials), image and presence colour. */
  person: Person;
  /** Diameter in px. */
  size: number;
  /** Extra class on the root element. */
  className?: string;
}

export function Avatar({ person, size, className }: AvatarProps) {
  const [broken, setBroken] = useState(false);
  return (
    <span className={cx("lk-avatar", className)} style={{ width: size, height: size, ["--lk-avatar-ring" as string]: person.color ?? "transparent" }}>
      {person.image && !broken ? (
        <img src={person.image} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setBroken(true)} draggable={false} />
      ) : (
        <span className="lk-avatar__initials" aria-hidden="true" style={{ fontSize: Math.round(size * 0.36) }}>
          {initials(person.name)}
        </span>
      )}
    </span>
  );
}

export interface AvatarStackProps {
  /** People to show, in order; the first `max` get a face, the rest a "+n". */
  people: Person[];
  /** Most faces before "+n". Default 3. */
  max?: number;
  /** Diameter of each face in px. Default 28. */
  size?: number;
  /** Inside another control (a button): no focus, tooltip or name of its own. */
  decorative?: boolean;
  /** Extra class on the stack. */
  className?: string;
}

/** Overlapping faces of the people in a document, with a tooltip and one spoken summary. */
export function AvatarStack({ people, max = 3, size = 28, decorative, className }: AvatarStackProps) {
  if (!people.length) return null;
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  const label = `${people.length} ${people.length === 1 ? "person" : "people"} editing: ${people.map((p) => p.name).join(", ")}`;
  if (decorative)
    return (
      <span className={cx("lk-avatars", className)} aria-hidden="true">
        {shown.map((p) => (
          <Avatar key={p.id} person={p} size={size} />
        ))}
        {extra > 0 && (
          <span className="lk-avatar lk-avatar--more" style={{ width: size, height: size, fontSize: size * 0.38 }}>
            +{extra}
          </span>
        )}
      </span>
    );
  return (
    <Tooltip label={people.map((p) => p.name).join(", ")}>
      <span className={cx("lk-avatars", className)} role="img" aria-label={label} tabIndex={0}>
        {shown.map((p) => (
          <Avatar key={p.id} person={p} size={size} />
        ))}
        {extra > 0 && (
          <span className="lk-avatar lk-avatar--more" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
            +{extra}
          </span>
        )}
      </span>
    </Tooltip>
  );
}

// ---------------------------------------------------------------- TitleBar

export interface TitleBarProps {
  /** Centre title, usually a DocumentTitle. */
  title: ReactNode;
  /** Under the title, usually a SaveStatus. */
  status?: ReactNode;
  /** Left side: e.g. sidebar toggle, back button. */
  leading?: ReactNode;
  /** Right side: collaborators, Share button. */
  trailing?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** Document window header: title centred over status, actions on either side. */
export function TitleBar({ title, status, leading, trailing, className }: TitleBarProps) {
  return (
    <header className={cx("lk-titlebar", className)}>
      <div className="lk-titlebar__side">{leading}</div>
      <div className="lk-titlebar__center">
        {title}
        {status}
      </div>
      <div className="lk-titlebar__side lk-titlebar__side--end">{trailing}</div>
    </header>
  );
}
