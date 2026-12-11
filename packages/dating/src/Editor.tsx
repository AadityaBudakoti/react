import { useEffect, useId, useRef, useState } from "react";
import { BottomSheet, Button, cx } from "@aadi-ui/react";
import { ActionSheet, haptic } from "@aadi-ui/social";
import { DatingIcon } from "./icons";
import { InFrame } from "./InFrame";
import type { DatingPhoto, DatingPrompt } from "./types";
import "./editor.css";

/* ================================================================== photo grid */

export interface PhotoGridProps {
  /** Your photos in order (the first is the main one). */
  photos: DatingPhoto[];
  /** Called with the updated photo list after an add, remove or reorder. */
  onPhotosChange?: (photos: DatingPhoto[]) => void;
  /**
   * Old name for `onPhotosChange`; still works.
   * @deprecated Use `onPhotosChange`.
   */
  onChange?: (photos: DatingPhoto[]) => void;
  /** A file was picked for an empty slot. */
  onAdd?: (file: File) => void;
  /** Total slots (default 6). */
  slots?: number;
  /** Fewest photos allowed; Remove is unavailable (and says why) at this count. */
  min?: number;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const move = <T,>(a: T[], from: number, to: number) => {
  const b = [...a];
  const [x] = b.splice(from, 1);
  b.splice(to, 0, x!);
  return b;
};

/**
 * Your photos in a 3 × 2 grid, the first one is your main photo. Drag a photo onto
 * another slot to reorder, or use its menu (Make main, Move earlier/later, Remove),
 * which works with any input. Empty slots open the file picker. Each move is
 * announced (“Moved to position 2 of 4”).
 */
export function PhotoGrid({ photos, onPhotosChange, onChange: onChangeDeprecated, onAdd, slots = 6, min = 2, contained, className }: PhotoGridProps) {
  const onChange = onPhotosChange ?? onChangeDeprecated ?? (() => {});
  const [menu, setMenu] = useState<number | null>(null);
  const dragged = useRef(false);
  const [said, setSaid] = useState("");
  const [drag, setDrag] = useState<{ from: number; over: number; x: number; y: number } | null>(null);
  const start = useRef<{ i: number; x: number; y: number; id: number } | null>(null);
  const cells = useRef<(HTMLLIElement | null)[]>([]);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const n = photos.length;
  const commit = (from: number, to: number) => {
    if (from === to) return;
    onChange(move(photos, from, to));
    setSaid(`Moved to position ${to + 1} of ${n}${to === 0 ? ", now your main photo" : ""}.`);
    haptic("selection");
    requestAnimationFrame(() => btns.current[to]?.focus());
  };
  const overIndex = (x: number, y: number) => {
    let best = 0;
    let d = Infinity;
    cells.current.slice(0, n).forEach((c, i) => {
      const r = c?.getBoundingClientRect();
      if (!r) return;
      const dd = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      if (dd < d) {
        d = dd;
        best = i;
      }
    });
    return best;
  };
  return (
    <div className={cx("lkd-photos", className)}>
      <ol className="lkd-photos__grid" aria-label={`Your photos, ${n} of ${slots}`}>
        {Array.from({ length: slots }, (_, i) => {
          const p = photos[i];
          const isDrag = drag?.from === i;
          return (
            <li
              key={p?.id ?? `empty-${i}`}
              ref={(el) => {
                cells.current[i] = el;
              }}
              className="lkd-photos__cell"
              data-main={i === 0 || undefined}
              data-over={drag && drag.over === i && drag.from !== i ? "" : undefined}
            >
              {p && (
                <span className="lkd-photos__badges" aria-hidden="true" style={isDrag ? { transform: `translate(${drag!.x}px, ${drag!.y}px)` } : undefined}>
                  {i === 0 && <span className="lkd-photos__main">Main</span>}
                  <span className="lkd-photos__num">{i + 1}</span>
                </span>
              )}
              {p ? (
                <button
                  ref={(el) => {
                    btns.current[i] = el;
                  }}
                  type="button"
                  className="lkd-photos__photo"
                  data-drag={isDrag || undefined}
                  style={isDrag ? { transform: `translate(${drag!.x}px, ${drag!.y}px) scale(1.06)` } : undefined}
                  aria-haspopup="dialog"
                  aria-label={`Photo ${i + 1} of ${n}${i === 0 ? ", main" : ""}: ${p.alt}. Options`}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    start.current = { i, x: e.clientX, y: e.clientY, id: e.pointerId };
                  }}
                  onPointerMove={(e) => {
                    const s = start.current;
                    if (!s || s.id !== e.pointerId) return;
                    const dx = e.clientX - s.x;
                    const dy = e.clientY - s.y;
                    if (!drag && Math.hypot(dx, dy) < 8) return;
                    if (!drag) e.currentTarget.setPointerCapture(e.pointerId);
                    setDrag({ from: s.i, over: overIndex(e.clientX, e.clientY), x: dx, y: dy });
                  }}
                  onPointerUp={() => {
                    const d = drag;
                    start.current = null;
                    if (d) {
                      dragged.current = true;
                      setTimeout(() => (dragged.current = false), 0);
                      setDrag(null);
                      commit(d.from, d.over);
                    }
                  }}
                  onPointerCancel={() => {
                    start.current = null;
                    setDrag(null);
                  }}
                  onClick={(e) => {
                    if (dragged.current) return e.preventDefault();
                    setMenu(i);
                  }}
                >
                  <img src={p.src} alt="" draggable={false} />
                </button>
              ) : (
                i === n ? (
                  <label className="lkd-photos__add" data-next="">
                    <input
                      type="file"
                      accept="image/*"
                      className="lk-sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onAdd?.(f);
                        e.target.value = "";
                      }}
                    />
                    <span className="lk-sr-only">Add photo {n + 1}</span>
                    <DatingIcon name="plus" size={26} strokeWidth={2.2} />
                  </label>
                ) : (
                  <span className="lkd-photos__add" aria-hidden="true" />
                )
              )}
            </li>
          );
        })}
      </ol>
      <p className="lkd-photos__hint">{n < min ? `Add at least ${min} photos.` : "Drag to reorder. The first photo is your main one."}</p>
      <p className="lk-sr-only" role="status">
        {said}
      </p>
      <InFrame contained={contained}>
        <ActionSheet
          open={menu != null}
          onOpenChange={(o) => !o && setMenu(null)}
          title={menu != null ? `Photo ${menu + 1}` : ""}
          contained={contained}
          actions={
            menu == null
              ? []
              : [
                  { label: "Make main photo", icon: "star", disabled: menu === 0, onSelect: () => commit(menu, 0) },
                  { label: "Move earlier", icon: "chevronLeft", disabled: menu === 0, onSelect: () => commit(menu, menu - 1) },
                  { label: "Move later", icon: "chevronRight", disabled: menu >= n - 1, onSelect: () => commit(menu, menu + 1) },
                  {
                    label: n <= min ? `Remove (keep at least ${min})` : "Remove",
                    icon: "trash",
                    destructive: true,
                    disabled: n <= min,
                    onSelect: () => {
                      onChange(photos.filter((_, k) => k !== menu));
                      setSaid(`Photo removed. ${n - 1} left.`);
                    },
                  },
                ]
          }
        />
      </InFrame>
    </div>
  );
}

/* ================================================================== prompts */

export interface PromptEditorProps {
  /** Questions to choose from. */
  questions: string[];
  /** Your prompts and answers (controlled). */
  value: DatingPrompt[];
  /** Called with the updated list of prompts. */
  onValueChange?: (v: DatingPrompt[]) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (v: DatingPrompt[]) => void;
  /** Most prompts. Default 3. */
  max?: number;
  /** Longest answer in characters. Default 150. */
  maxAnswer?: number;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Pick up to three questions and answer them. Answered prompts show as cards with
 * Edit and Remove; “Add a prompt” opens a sheet: choose a question, then write the
 * answer with a counter. Questions already used aren't offered again.
 */
export function PromptEditor({ questions, value, onValueChange, onChange: onChangeDeprecated, max = 3, maxAnswer = 150, contained, className }: PromptEditorProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DatingPrompt | null>(null);
  const [q, setQ] = useState<string | null>(null);
  const [a, setA] = useState("");
  const [err, setErr] = useState(false);
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const used = value.map((p) => p.question);
  const startAdd = () => {
    setEditing(null);
    setQ(null);
    setA("");
    setErr(false);
    setOpen(true);
  };
  const startEdit = (p: DatingPrompt) => {
    setEditing(p);
    setQ(p.question);
    setA(p.answer);
    setErr(false);
    setOpen(true);
  };
  useEffect(() => {
    if (open && q) {
      const t = setTimeout(() => field.current?.focus({ preventScroll: true }), 80);
      return () => clearTimeout(t);
    }
  }, [open, q]);
  return (
    <div className={cx("lkd-pedit", className)}>
      <ul className="lkd-pedit__list" aria-label={`Your prompts, ${value.length} of ${max}`}>
        {value.map((p) => (
          <li key={p.id} className="lkd-pedit__card">
            <p className="lkd-pedit__q">{p.question}</p>
            <p className="lkd-pedit__a">{p.answer}</p>
            <div className="lkd-pedit__btns">
              <button type="button" className="lkd-textbtn" onClick={() => startEdit(p)} aria-label={`Edit answer to “${p.question}”`}>
                Edit
              </button>
              <button type="button" className="lkd-textbtn" data-danger="" onClick={() => onChange(value.filter((x) => x.id !== p.id))} aria-label={`Remove “${p.question}”`}>
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      {value.length < max && (
        <button type="button" className="lkd-pedit__add" onClick={startAdd} aria-haspopup="dialog">
          <DatingIcon name="plus" size={18} strokeWidth={2.4} /> Add a prompt
          <span className="lkd-pedit__count">
            {value.length}/{max}
          </span>
        </button>
      )}
      <InFrame contained={contained}>
        <BottomSheet open={open} onOpenChange={setOpen} title={q ? (editing ? "Edit your answer" : "Write your answer") : "Choose a prompt"} detents={[0.92]} contained={contained}>
          {!q ? (
            <ul className="lkd-pedit__qs">
              {questions
                .filter((x) => !used.includes(x))
                .map((x) => (
                  <li key={x}>
                    <button type="button" className="lkd-pedit__qbtn" onClick={() => setQ(x)}>
                      {x}
                      <DatingIcon name="chevronRight" size={16} strokeWidth={2.4} />
                    </button>
                  </li>
                ))}
            </ul>
          ) : (
            <form
              className="lkd-pedit__form"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!a.trim()) {
                  setErr(true);
                  field.current?.focus();
                  return;
                }
                const next = { id: editing?.id ?? `p${Date.now()}`, question: q, answer: a.trim() };
                onChange(editing ? value.map((x) => (x.id === editing.id ? next : x)) : [...value, next]);
                setOpen(false);
              }}
            >
              <p className="lkd-pedit__chosen" id={`${id}-q`}>
                {q}
              </p>
              {!editing && (
                <button type="button" className="lkd-textbtn" onClick={() => setQ(null)}>
                  Choose a different prompt
                </button>
              )}
              <label className="lk-sr-only" htmlFor={`${id}-a`}>
                Your answer to “{q}”
              </label>
              <textarea
                ref={field}
                id={`${id}-a`}
                className="lkd-compose__field"
                rows={4}
                maxLength={maxAnswer}
                value={a}
                aria-invalid={err || undefined}
                aria-describedby={`${id}-n${err ? ` ${id}-e` : ""}`}
                onChange={(e) => {
                  setA(e.target.value);
                  if (e.target.value.trim()) setErr(false);
                }}
              />
              {err && (
                <p className="lkd-err" id={`${id}-e`} role="alert">
                  Write an answer, or choose a different prompt.
                </p>
              )}
              <p className="lkd-compose__count" id={`${id}-n`}>
                {a.length}/{maxAnswer}
                <span className="lk-sr-only"> characters</span>
              </p>
              <Button type="submit" variant="filled" size="lg" className="lkd-compose__send">
                Save
              </Button>
            </form>
          )}
        </BottomSheet>
      </InFrame>
    </div>
  );
}

/* ================================================================== completeness */

export interface CompletenessRingProps {
  /** Profile completeness, 0–100. */
  value: number;
  /** The single most useful next step ("Add a voice intro"). */
  next?: string;
  /** Shows the next suggestion's button and is called by it. */
  onNext?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** How complete a profile is, as a ring and words, with the one next step that helps most. */
export function CompletenessRing({ value, next, onNext, className }: CompletenessRingProps) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className={cx("lkd-complete", className)} data-done={v >= 100 || undefined}>
      <span className="lkd-complete__ring" aria-hidden="true">
        <svg viewBox="0 0 60 60">
          <circle cx="30" cy="30" r={r} className="lkd-complete__track" />
          <circle cx="30" cy="30" r={r} className="lkd-complete__fill" strokeDasharray={`${(c * v) / 100} ${c}`} />
        </svg>
        <span>{v}%</span>
      </span>
      <div className="lkd-complete__text">
        <p className="lkd-complete__title">{v >= 100 ? "Your profile is complete" : `Profile ${v}% complete`}</p>
        {next && v < 100 && (
          <p className="lkd-complete__next">
            Next:{" "}
            {onNext ? (
              <button type="button" className="lkd-textbtn" onClick={onNext}>
                {next}
              </button>
            ) : (
              next
            )}
          </p>
        )}
      </div>
    </div>
  );
}
