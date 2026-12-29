import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { haptic, type Tone } from "@aadi-ui/core";
import { cx } from "../utils";
import type { ButtonSize } from "../button/Button";
import { useArm } from "./shared";
import "./actions.css";

export interface HoldButtonProps {
  /** What the button does ("Delete project"). */
  children: ReactNode;
  /** Called once the hold completes. */
  onConfirm: () => void;
  /** How long to hold, in ms. Default 1200. */
  duration?: number;
  /** Icon before the text. */
  icon?: ReactNode;
  /** Colour family. Default "red". */
  tone?: Tone;
  /** Default "lg". */
  size?: ButtonSize;
  /** Shown while holding. Default "Keep holding…". */
  holdLabel?: string;
  /** Shown after a tap that was too short. Default "Hold to confirm". */
  hintLabel?: string;
  /** Shown to keyboard and assistive-tech users after their first press. Default "Press again to confirm". */
  armedLabel?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * Press-and-hold button for things that are hard to undo. A fill sweeps across while held;
 * letting go early runs it back. Space or Enter can be held too, and anyone who can't hold
 * (screen readers, switch or voice control) gets a two-press confirm instead.
 */
export function HoldButton({ children, onConfirm, duration = 1200, icon, tone = "red", size = "lg", holdLabel = "Keep holding…", hintLabel = "Hold to confirm", armedLabel = "Press again to confirm", disabled, className, style }: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState(false);
  const timer = useRef(0);
  const hintTimer = useRef(0);
  const { armed, press, disarm } = useArm();

  useEffect(() => () => { window.clearTimeout(timer.current); window.clearTimeout(hintTimer.current); }, []);
  useEffect(() => { if (disabled) { window.clearTimeout(timer.current); setHolding(false); } }, [disabled]);

  const start = () => {
    if (disabled || holding) return;
    setHint(false);
    disarm();
    setHolding(true);
    haptic("light");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      setHolding(false);
      haptic("success");
      onConfirm();
    }, duration);
  };
  const stop = () => {
    if (!timer.current) return;
    window.clearTimeout(timer.current);
    timer.current = 0;
    setHolding(false);
    setHint(true);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(false), 1800);
  };

  const text = holding ? holdLabel : armed ? armedLabel : hint ? hintLabel : null;
  return (
    <button
      type="button"
      disabled={disabled}
      data-tone={tone}
      data-size={size}
      data-holding={holding || undefined}
      className={cx("lk-hold lk-focusable", className)}
      style={{ "--_dur": `${duration}ms`, ...style } as CSSProperties}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0) return;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e: KeyboardEvent) => (e.key === " " || e.key === "Enter") && stop()}
      onBlur={stop}
      onClick={(e: MouseEvent) => {
        // Keys are handled above, so a click with detail 0 comes from assistive tech.
        if (e.detail === 0 && press()) onConfirm();
      }}
    >
      <span className="lk-hold__fill" aria-hidden="true" />
      <span className="lk-hold__row">
        {icon && <span className="lk-hold__icon">{icon}</span>}
        <span className="lk-hold__labels">
          <span data-show={!text || undefined}>{children}</span>
          <span data-show={text ? true : undefined} aria-hidden="true">{text ?? hintLabel}</span>
        </span>
      </span>
      <span className="lk-sr-only" role="status">{armed ? armedLabel : hint ? hintLabel : ""}</span>
    </button>
  );
}
