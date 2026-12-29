import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@aadi-ui/react";

/** Shared state between a toss and its scene (mutated in place). */
export interface TossBus { from: number[]; to: number[]; start: number; seed: number; invalidate: (() => void) | null }

/**
 * One toss at a time. The result is known before anything moves; the animation
 * only shows it, so what lands is always what's reported, even in a hidden tab.
 */
export function useToss({ initial, draw, valid, ms, onResult }: { initial: number[]; draw: () => number[] | Promise<number[]>; valid: (v: unknown) => v is number[]; ms: number; onResult?: (v: number[]) => void }) {
  const reduced = useReducedMotion();
  const [face, setFace] = useState(initial), [state, setState] = useState<"idle" | "asking" | "moving" | "done" | "failed">("idle"), [turn, setTurn] = useState(0);
  const busy = useRef(false), timer = useRef(0), alive = useRef(true);
  const bus = useRef<TossBus>({ from: initial, to: initial, start: -1, seed: 1, invalidate: null });
  useEffect(() => { alive.current = true; return () => { alive.current = false; clearTimeout(timer.current); }; }, []);
  const toss = async () => {
    if (busy.current) return;
    busy.current = true;
    let v: unknown;
    try { const r = draw(); if (r instanceof Promise) setState("asking"); v = await r; if (!valid(v)) throw new Error("Not a possible result"); }
    catch { busy.current = false; if (alive.current) setState("failed"); return; }
    if (!alive.current) return;
    const to = v as number[], b = bus.current, end = () => { busy.current = false; if (!alive.current) return; setState("done"); onResult?.(to); };
    b.from = b.to; b.to = to; b.seed = Math.random() * 1000; b.start = reduced ? -1 : performance.now();
    setFace(to); setTurn((n) => n + 1); b.invalidate?.();
    if (reduced) return end();
    setState("moving");
    timer.current = window.setTimeout(end, ms);
  };
  return { face, state, turn, toss, bus, reduced, busy: state === "asking" || state === "moving" };
}
