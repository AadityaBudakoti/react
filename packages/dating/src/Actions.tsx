import { useRef, useState, type KeyboardEvent } from "react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { haptic } from "@aadi-ui/social";
import { DatingIcon, type DatingIconName } from "./icons";
import "./actions.css";

export type ActionKind = "undo" | "pass" | "super" | "like" | "boost" | "rose" | "compliment";

export interface DatingAction {
  kind: ActionKind;
  onPress: () => void;
  /** Overrides the default name ("Super like"). */
  label?: string;
  /** Uses left; said after the name and shown as a small count. */
  remaining?: number;
  /** Behind a plan: stays focusable, shows a lock, and calls `onLocked` instead. */
  locked?: boolean;
  /** Nothing to do right now (e.g. Undo with nothing to undo). Stays focusable. */
  disabled?: boolean;
  /** Why it's disabled, said after the name ("nothing to undo"). */
  disabledReason?: string;
  size?: "sm" | "md" | "lg";
}

const DEF: Record<ActionKind, { icon: DatingIconName; label: string; size: "sm" | "md" | "lg" }> = {
  undo: { icon: "undo", label: "Undo", size: "sm" },
  pass: { icon: "close", label: "Pass", size: "md" },
  super: { icon: "star", label: "Super like", size: "md" },
  like: { icon: "heart", label: "Like", size: "lg" },
  boost: { icon: "bolt", label: "Boost", size: "sm" },
  rose: { icon: "rose", label: "Send a rose", size: "md" },
  compliment: { icon: "compliment", label: "Send a compliment", size: "sm" },
};

export interface ActionRowProps {
  /** Buttons in order (pass, rewind, super like, like, boost…) with counts and locks. */
  actions: DatingAction[];
  /** Toolbar name. */
  label?: string;
  /** Called with the new value. */
  onLockedPress?: (kind: ActionKind) => void;
  /**
   * Old name for `onLockedPress`; still works.
   * @deprecated Use `onLockedPress`.
   */
  onLocked?: (kind: ActionKind) => void;
  /** "float": discs over a photo (frosted); "plain": on the page. */
  variant?: "float" | "plain";
  /** Extra class on the root element. */
  className?: string;
}

/**
 * The row of round buttons under a card: Undo, Pass, Super like, Like, Boost (any
 * subset, any order). Like is largest. Each press gives a small physical reaction
 * (star bounce, heart pulse, undo swing). One Tab stop; arrow keys move along the row.
 */
export function ActionRow({ actions, label = "Profile actions", onLockedPress, onLocked: onLockedDeprecated, variant = "plain", className }: ActionRowProps) {
  const onLocked = onLockedPress ?? onLockedDeprecated;
  const reduced = useReducedMotion();
  const [fx, setFx] = useState<{ kind: ActionKind; n: number } | null>(null);
  const [focus, setFocus] = useState(() => Math.max(0, actions.findIndex((a) => a.kind === "like")));
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (e: KeyboardEvent) => {
    const k = e.key;
    let i = focus;
    if (k === "ArrowRight" || k === "ArrowDown") i = (focus + 1) % actions.length;
    else if (k === "ArrowLeft" || k === "ArrowUp") i = (focus - 1 + actions.length) % actions.length;
    else if (k === "Home") i = 0;
    else if (k === "End") i = actions.length - 1;
    else return;
    e.preventDefault();
    if (getComputedStyle(e.currentTarget).direction === "rtl" && (k === "ArrowRight" || k === "ArrowLeft")) i = k === "ArrowRight" ? (focus - 1 + actions.length) % actions.length : (focus + 1) % actions.length;
    setFocus(i);
    refs.current[i]?.focus();
  };
  return (
    <div className={cx("lkd-actions", className)} role="toolbar" aria-label={label} data-variant={variant} onKeyDown={move}>
      {actions.map((a, i) => {
        const d = DEF[a.kind];
        const size = a.size ?? d.size;
        const name = [a.label ?? d.label, a.remaining != null && !a.locked ? `${a.remaining} left` : null, a.locked ? "needs a plan" : null, a.disabled && a.disabledReason ? a.disabledReason : null].filter(Boolean).join(", ");
        const inert = a.disabled || (a.remaining === 0 && !a.locked);
        return (
          <button
            key={a.kind}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            className="lkd-act"
            data-kind={a.kind}
            data-size={size}
            data-locked={a.locked || undefined}
            aria-label={name}
            aria-disabled={inert || undefined}
            tabIndex={i === focus ? 0 : -1}
            onFocus={() => setFocus(i)}
            onClick={() => {
              if (a.locked) {
                onLocked?.(a.kind);
                return;
              }
              if (inert) return;
              if (!reduced) setFx({ kind: a.kind, n: (fx?.n ?? 0) + 1 });
              haptic(a.kind === "super" || a.kind === "rose" ? "success" : "light");
              a.onPress();
            }}
          >
            <span className="lkd-act__disc" key={fx?.kind === a.kind ? fx.n : 0} data-fx={fx?.kind === a.kind ? "" : undefined}>
              <DatingIcon name={d.icon} size={size === "lg" ? 34 : size === "md" ? 26 : 20} strokeWidth={a.kind === "pass" ? 2.6 : 2.1} filled={a.kind === "like" || a.kind === "super" || a.kind === "boost"} />
            </span>
            {a.locked && (
              <span className="lkd-act__lock" aria-hidden="true">
                <DatingIcon name="lockSmall" size={11} strokeWidth={2.6} />
              </span>
            )}
            {!a.locked && a.remaining != null && (
              <span className="lkd-act__count" aria-hidden="true">
                {a.remaining}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
