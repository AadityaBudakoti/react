/**
 * ProfilePicker: "Who's watching?" with generated avatars, Add profile, a Manage mode (edit and
 * delete), kids profiles and an optional 4-digit PIN lock (the kit's OTPInput).
 */
import { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { OTPInput, cx, useControllableState, useReducedMotion } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, hashString, useAnnouncer, useModalFocus } from "./shared";

/** One profile. */
export interface StreamProfile {
  /** Stable id. */
  id: string;
  /** Name. */
  name: string;
  /** Avatar image URL. Default: a generated avatar from `seed` (or the id). */
  avatar?: string;
  /** Seed for the generated avatar. */
  seed?: string | number;
  /** A kids profile (marked, and read as such). */
  kids?: boolean;
  /** Needs a PIN. */
  locked?: boolean;
}

/* ================================================================== avatar */

const AV: [string, string][] = [
  ["#ff8a65", "#c2305a"],
  ["#4fc3f7", "#2b5fbf"],
  ["#ffd54f", "#e2683c"],
  ["#b39ddb", "#5b3fd1"],
  ["#81c784", "#2a7a5e"],
  ["#f48fb1", "#b2346f"],
  ["#90a4ae", "#3a4a5a"],
];

/** Props for `ProfileAvatar`. */
export interface ProfileAvatarProps {
  /** Seed: the same seed draws the same face. */
  seed: string | number;
  /** A photo to show instead (lazy-loaded); the generated face shows if it is missing or fails to load. */
  src?: string;
  /** Edge in px. Default 96. */
  size?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** A generated, friendly avatar (rounded square, gradient, simple face), or `src` when given. Decorative. */
export function ProfileAvatar({ seed, src, size = 96, className }: ProfileAvatarProps) {
  const [broken, setBroken] = useState<string | null>(null);
  if (src && broken !== src)
    return <img className={cx("lkm-av", className)} src={src} alt="" width={size} height={size} loading="lazy" decoding="async" draggable={false} onError={() => setBroken(src)} />;
  const h = typeof seed === "number" ? Math.abs(seed) * 7919 + 13 : hashString(seed);
  const [a, b] = AV[h % AV.length]!;
  const eyes = (h >>> 4) % 3;
  const mouth = (h >>> 7) % 3;
  const id = `av${h.toString(36)}`;
  return (
    <svg className={cx("lkm-av", className)} viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="22" fill={`url(#${id})`} />
      <circle cx={18 + (h % 50)} cy={20 + ((h >>> 3) % 30)} r="26" fill="#fff" opacity="0.12" />
      {eyes === 0 && (
        <g fill="#fff">
          <circle cx="36" cy="44" r="5" />
          <circle cx="64" cy="44" r="5" />
        </g>
      )}
      {eyes === 1 && (
        <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round">
          <path d="M30 46q6-7 12 0M58 46q6-7 12 0" />
        </g>
      )}
      {eyes === 2 && (
        <g fill="#fff">
          <rect x="30" y="39" width="10" height="11" rx="3" />
          <rect x="60" y="39" width="10" height="11" rx="3" />
        </g>
      )}
      <path d={mouth === 0 ? "M34 64q16 14 32 0" : mouth === 1 ? "M38 66h24" : "M36 62q14 10 28 0"} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/* ================================================================== picker */

/** Props for `ProfilePicker`. */
export interface ProfilePickerProps {
  /** Profiles in order. */
  profiles: StreamProfile[];
  /** Called when a profile is chosen (after its PIN, if locked). */
  onSelect?: (profile: StreamProfile) => void;
  /** Add profile. Omit to hide the tile. */
  onAdd?: () => void;
  /** Most profiles allowed; the Add tile hides at the limit. Default 5. */
  max?: number;
  /** Manage mode (controlled). */
  editing?: boolean;
  /** Initial manage mode when uncontrolled. */
  defaultEditing?: boolean;
  /** Called with the new manage mode. Omit `onEdit` and `onDelete` to hide Manage. */
  onEditingChange?: (editing: boolean) => void;
  /** Edit a profile (in Manage mode). */
  onEdit?: (profile: StreamProfile) => void;
  /** Delete a profile (in Manage mode, after a confirm). */
  onDelete?: (profile: StreamProfile) => void;
  /** Checks a PIN for a locked profile. Return (or resolve) true when right. */
  verifyPin?: (profile: StreamProfile, pin: string) => boolean | Promise<boolean>;
  /** Heading. Default "Who’s watching?". */
  heading?: string;
  /** Extra class on the root element. */
  className?: string;
}

type Panel = { kind: "pin"; p: StreamProfile } | { kind: "delete"; p: StreamProfile } | null;

/**
 * "Who's watching?" grid. Each profile is one button ("Asha, kids profile, locked with a PIN").
 * Locked profiles ask for a 4-digit PIN in a small dialog (wrong PIN: the boxes shake, clear and
 * say so; right PIN: selected). Manage profiles turns tiles into Edit buttons with a Delete
 * beside each (with a confirm). With no profiles, only Add profile shows, with a note.
 */
export function ProfilePicker({ profiles, onSelect, onAdd, max = 5, editing, defaultEditing = false, onEditingChange, onEdit, onDelete, verifyPin, heading = "Who’s watching?", className }: ProfilePickerProps) {
  const [edit, setEdit] = useControllableState(editing, defaultEditing, onEditingChange, "ProfilePicker");
  const [panel, setPanel] = useState<Panel>(null);
  const [pin, setPin] = useState("");
  const [bad, setBad] = useState(0);
  const [checking, setChecking] = useState(false);
  const [msg, say] = useAnnouncer();
  const reduced = useReducedMotion();
  const dlg = useRef<HTMLDivElement>(null);
  const hid = useId();
  const pinErr = useId();
  const canManage = !!(onEdit || onDelete);
  const close = () => {
    setPanel(null);
    setPin("");
    setBad(0);
  };
  useModalFocus(dlg, !!panel, close);
  useEffect(() => {
    if (!profiles.length && edit) setEdit(false);
  }, [profiles.length, edit, setEdit]);

  const choose = (p: StreamProfile) => {
    if (edit) return onEdit?.(p);
    if (p.locked && verifyPin) {
      setPanel({ kind: "pin", p });
      setPin("");
      setBad(0);
      return;
    }
    onSelect?.(p);
  };
  const check = async (code: string) => {
    if (panel?.kind !== "pin" || !verifyPin) return;
    setChecking(true);
    const ok = await verifyPin(panel.p, code);
    setChecking(false);
    if (ok) {
      const p = panel.p;
      close();
      say(`Unlocked ${p.name}`);
      onSelect?.(p);
    } else {
      setBad((b) => b + 1);
      setPin("");
      // Back to the first box for another try (focus must stay inside the dialog).
      window.setTimeout(() => dlg.current?.querySelector<HTMLInputElement>("input")?.focus(), 0);
    }
  };

  const spoken = (p: StreamProfile) => [p.name, p.kids ? "kids profile" : "", p.locked ? "locked with a PIN" : "", edit ? "edit" : ""].filter(Boolean).join(", ");

  return (
    <section className={cx("lkm-pp", className)} aria-labelledby={hid} data-editing={edit || undefined}>
      <h2 id={hid} className="lkm-pp__h">{edit ? "Manage profiles" : heading}</h2>
      {!profiles.length && <p className="lkm-pp__none">No profiles yet. Add one to get started.</p>}
      <ul className="lkm-pp__grid">
        {profiles.map((p) => (
          <li key={p.id} className="lkm-pp__item">
            <button type="button" className="lkm-pp__tile" onClick={() => choose(p)}>
              <span className="lkm-pp__face">
                <ProfileAvatar seed={p.seed ?? p.id} src={p.avatar} />
                {edit && (
                  <span className="lkm-pp__edit" aria-hidden="true">
                    <MediaIcon name="pencil" size={28} />
                  </span>
                )}
                {p.locked && !edit && (
                  <span className="lkm-pp__lock" aria-hidden="true">
                    <MediaIcon name="lock" size={16} />
                  </span>
                )}
              </span>
              <span className="lkm-pp__name" aria-hidden="true">{p.name}</span>
              {p.kids && <span className="lkm-pp__kids" aria-hidden="true">Kids</span>}
              <span className="lk-sr-only">{spoken(p)}</span>
            </button>
            {edit && onDelete && (
              <button type="button" className="lkm-pp__del" aria-label={`Delete ${p.name}`} onClick={() => setPanel({ kind: "delete", p })}>
                <MediaIcon name="trash" size={16} />
              </button>
            )}
          </li>
        ))}
        {onAdd && profiles.length < max && !edit && (
          <li className="lkm-pp__item">
            <button type="button" className="lkm-pp__tile" data-add="" onClick={onAdd}>
              <span className="lkm-pp__face">
                <MediaIcon name="plus" size={40} />
              </span>
              <span className="lkm-pp__name">Add profile</span>
            </button>
          </li>
        )}
      </ul>
      {canManage && profiles.length > 0 && (
        <button type="button" className="lkm-btn lkm-pp__manage" data-kind={edit ? "accent" : "outline"} aria-pressed={edit} onClick={() => setEdit(!edit)}>
          {edit ? "Done" : "Manage profiles"}
        </button>
      )}

      {panel && (
        <div className="lkm-pp__ov">
          <motion.div
            ref={dlg}
            className="lkm-pp__dlg"
            role={panel.kind === "delete" ? "alertdialog" : "dialog"}
            aria-modal="true"
            aria-labelledby={`${hid}-d`}
            aria-describedby={panel.kind === "pin" && bad ? pinErr : undefined}
            aria-busy={checking || undefined}
            initial={reduced ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18 }}
          >
            <ProfileAvatar seed={panel.p.seed ?? panel.p.id} src={panel.p.avatar} size={64} />
            {panel.kind === "pin" ? (
              <>
                <h3 id={`${hid}-d`} className="lkm-pp__dh">Enter your PIN to watch as {panel.p.name}</h3>
                <OTPInput
                  length={4}
                  masked
                  autoFocus
                  aria-label={`PIN for ${panel.p.name}`}
                  aria-describedby={bad ? pinErr : undefined}
                  value={pin}
                  onValueChange={setPin}
                  onComplete={(c) => void check(c)}
                  invalid={bad > 0}
                  errorKey={bad}
                />
                <p id={pinErr} className="lkm-pp__err" role="alert">{bad ? "Wrong PIN. Try again." : ""}</p>
              </>
            ) : (
              <>
                <h3 id={`${hid}-d`} className="lkm-pp__dh">Delete {panel.p.name}’s profile?</h3>
                <p className="lkm-pp__dp">Their history, My List and settings will be gone for good.</p>
                <div className="lkm-pp__btns">
                  <button
                    type="button"
                    className="lkm-btn"
                    data-kind="danger"
                    onClick={() => {
                      const p = panel.p;
                      close();
                      onDelete?.(p);
                      say(`Deleted ${p.name}`);
                    }}
                  >
                    Delete
                  </button>
                  <button type="button" className="lkm-btn" data-kind="plain" data-autofocus="" onClick={close}>
                    Keep
                  </button>
                </div>
              </>
            )}
            {/* Last in the DOM so focus starts in the PIN boxes (it sits in the corner visually). */}
            <button type="button" className="lkm-pp__x" aria-label="Cancel" onClick={close}>
              <MediaIcon name="close" size={20} />
            </button>
          </motion.div>
        </div>
      )}
      <Announcer message={msg} />
    </section>
  );
}
