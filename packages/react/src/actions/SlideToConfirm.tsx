import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { haptic, springs, type Tone } from "@aadi-ui/core";
import { useReducedMotion } from "../provider";
import { cx } from "../utils";
import { dirOf } from "../shell/internal";
import { G, Glyph, isPromise, useAlive, useArm } from "./shared";
import "./actions.css";

export interface SlideToConfirmProps {
  /** Instruction on the track, and the accessible name ("Slide to pay ₹1,240"). */
  label: string;
  /** Called when the thumb reaches the end. Return a promise to show a spinner until it settles; if it rejects, the thumb slides back. */
  onConfirm: () => void | Promise<unknown>;
  /** Shown once done. Default "Done". */
  doneLabel?: string;
  /** Said and shown to keyboard and assistive-tech users after their first press. Default "Press again to confirm". */
  armedLabel?: string;
  /** Icon on the thumb. Default: double chevron. */
  icon?: ReactNode;
  /** Colour family. Default "blue". */
  tone?: Tone;
  /** Put it back to the start after this many ms once done. Default: stays done. */
  resetAfter?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const THUMB = 48;
const PAD = 4;

/** Slide-to-confirm track for payments, SOS and trip starts. Drag the thumb, or press it twice with a keyboard. */
export function SlideToConfirm({ label, onConfirm, doneLabel = "Done", armedLabel = "Press again to confirm", icon, tone = "blue", resetAfter, disabled, className, style }: SlideToConfirmProps) {
  const track = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const reduced = useReducedMotion();
  const alive = useAlive();
  const x = useMotionValue(0);
  const [travel, setTravel] = useState(200);
  const drag = useRef<{ from: number; at: number; dir: 1 | -1; moved: boolean } | null>(null);
  const suppress = useRef(false);
  const [rtl, setRtl] = useState(false);
  const { armed, press, disarm } = useArm();
  const fade = useTransform(x, [0, Math.max(1, travel * 0.6)], [1, 0]);
  const fill = useTransform(x, (v) => v + THUMB + PAD * 2);
  const signed = useTransform(x, (v) => (rtl ? -v : v));

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      setTravel(Math.max(0, el.clientWidth - THUMB - PAD * 2));
      setRtl(dirOf(el) === "rtl");
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Keep a finished thumb at the end when the track changes width.
  useEffect(() => { if (state !== "idle") x.set(travel); }, [travel, state, x]);

  const go = useCallback((to: number) => {
    if (reduced) x.set(to);
    else animate(x, to, { type: "spring", ...springs.glide });
  }, [reduced, x]);
  const reset = useCallback(() => {
    if (!alive.current) return;
    setState("idle");
    go(0);
  }, [alive, go]);
  const finish = useCallback(() => {
    setState("done");
    haptic("success");
    if (resetAfter != null) window.setTimeout(reset, resetAfter);
  }, [reset, resetAfter]);
  const confirm = () => {
    disarm();
    go(travel);
    const r = onConfirm();
    if (!isPromise(r)) return finish();
    setState("busy");
    r.then(() => alive.current && finish(), () => { haptic("error"); reset(); });
  };

  const end = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    suppress.current = d.moved;
    if (x.get() >= travel * 0.92 && travel > 0) confirm();
    else go(0);
  };
  const live = state === "done" ? doneLabel : armed ? armedLabel : "";
  return (
    <div ref={track} className={cx("lk-slide", className)} data-tone={tone} data-state={state} data-disabled={disabled || undefined} style={style}>
      <motion.span className="lk-slide__fill" style={{ width: fill }} aria-hidden="true" />
      <motion.span className="lk-slide__label" data-still={reduced || undefined} style={{ opacity: state === "idle" && !armed ? fade : 1 }} aria-hidden="true">
        {state === "done" ? doneLabel : armed ? armedLabel : label}
      </motion.span>
      <motion.button
        type="button"
        className="lk-slide__thumb lk-focusable"
        aria-label={label}
        aria-busy={state === "busy" || undefined}
        aria-disabled={state !== "idle" || undefined}
        disabled={disabled}
        style={{ x: signed }}
        onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
          if (e.button !== 0 || state !== "idle") return;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
          drag.current = { from: e.clientX, at: x.get(), dir: rtl ? -1 : 1, moved: false };
        }}
        onPointerMove={(e: PointerEvent) => {
          const d = drag.current;
          if (!d) return;
          const dx = (e.clientX - d.from) * d.dir;
          if (Math.abs(dx) > 3) d.moved = true;
          x.set(Math.max(0, Math.min(travel, d.at + dx)));
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onClick={(e: MouseEvent) => {
          if (suppress.current) { suppress.current = false; return; }
          if (state !== "idle") return;
          // Keyboard and assistive tech (detail 0) confirm in two presses; a tap nudges the thumb as a hint.
          if (e.detail === 0) { if (press()) confirm(); }
          else if (!reduced) animate(x, [0, Math.min(28, travel), 0], { duration: 0.5 });
        }}
      >
        {state === "busy" ? <span className="lk-act-spin" /> : state === "done" ? <Glyph d={G.check} size={22} sw={2.4} /> : icon ?? <span className="lk-slide__chev"><Glyph d={G.chevrons} size={22} /></span>}
      </motion.button>
      <span className="lk-sr-only" role="status">{live}</span>
    </div>
  );
}
