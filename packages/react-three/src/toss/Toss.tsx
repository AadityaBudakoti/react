import { Suspense, lazy, useMemo, useRef, useState, type CSSProperties } from "react";
import { cx, useIsoLayoutEffect, useWebGL } from "@aadi-ui/react";
import { useVisible } from "../utils";
import { fairInt } from "./fair";
import { useToss } from "./useToss";
import "./toss.css";

const DiceScene = lazy(() => import("./toss-scenes").then((m) => ({ default: m.DiceScene })));
const CoinScene = lazy(() => import("./toss-scenes").then((m) => ({ default: m.CoinScene })));

/** WebGL when it's there and still working; `ready` once the first frame is up. */
function useScene() {
  const webgl = useWebGL(), root = useRef<HTMLButtonElement>(null), visible = useVisible(root);
  const [lost, setLost] = useState(false), [ready, setReady] = useState(false), [w, setW] = useState(0);
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const m = () => setW(el.clientWidth);
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { root, visible, w, use3d: webgl && !lost, on: webgl && !lost && ready, onReady: () => setReady(true), onLost: () => { setLost(true); setReady(false); } };
}

const TURN: Record<number, string> = { 1: "rotateX(0deg) rotateY(0deg)", 2: "rotateX(-90deg) rotateY(0deg)", 3: "rotateX(0deg) rotateY(-90deg)", 4: "rotateX(0deg) rotateY(90deg)", 5: "rotateX(90deg) rotateY(0deg)", 6: "rotateX(180deg) rotateY(0deg)" };
const PIPS: Record<number, number[]> = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

export interface Dice3DProps {
  /** How many dice, 1 to 6. Default 2. */
  count?: number;
  /** Colour of the dice. Default "white". */
  color?: "white" | "red" | "blue" | "black";
  /** Decide the roll yourself, e.g. on your server. Must give one whole number from 1 to 6 per die. Default: a fair random roll. */
  roll?: () => number[] | Promise<number[]>;
  /** Called when the dice have landed. */
  onRoll?: (values: number[], total: number) => void;
  /** Faces shown at first. Default 1, 2, 3… */
  defaultValue?: number[];
  /** Height in px. Default 220. */
  height?: number;
  /** Words, to translate them. */
  labels?: Partial<{ roll: (n: number) => string; result: (values: number[], total: number) => string; rolling: string; failed: string; hint: string }>;
  className?: string;
}
const DICE_TEXT = {
  roll: (n: number) => (n === 1 ? "Roll the die" : `Roll ${n} dice`), rolling: "Rolling", failed: "That roll didn’t go through. Try again.", hint: "Press to roll",
  result: (v: number[], t: number) => (v.length === 1 ? `You rolled ${v[0]}` : `You rolled ${v.slice(0, -1).join(", ")} and ${v[v.length - 1]}, ${t} in all`),
};

/**
 * Dice you press to roll. The result is drawn first and the dice land on it, so
 * the picture and the number can't disagree. Opposite faces add up to seven.
 */
export function Dice3D({ count = 2, color = "white", roll, onRoll, defaultValue, height = 220, labels, className }: Dice3DProps) {
  const T = { ...DICE_TEXT, ...labels }, n = Math.max(1, Math.min(6, Math.round(count) || 1)), sc = useScene();
  const ok = (v: unknown): v is number[] => Array.isArray(v) && v.length === n && v.every((x) => Number.isInteger(x) && x >= 1 && x <= 6);
  const t = useToss({ initial: Array.from({ length: n }, (_, i) => { const d = defaultValue?.[i]; return d && ok(Array(n).fill(d)) ? d : (i % 6) + 1; }), draw: roll ?? (() => Array.from({ length: n }, () => fairInt(6) + 1)), valid: ok, ms: 1500 + n * 60, onResult: (v) => onRoll?.(v, v.reduce((a, b) => a + b, 0)) });
  // Fewer or more dice than last time: keep what's there, start new ones at 1.
  const face = Array.from({ length: n }, (_, i) => t.face[i] ?? 1);
  const s = Math.min(height * 0.36, (sc.w || 400) / (n * 1.62), 84);
  return (
    <div className={cx("lk-toss", className)} data-mode={sc.on ? "3d" : "2d"} data-state={t.state}>
      <button ref={sc.root} type="button" className="lk-toss__stage" style={{ height, "--s": `${s}px` } as CSSProperties} aria-label={T.roll(n)} aria-disabled={t.busy || undefined} onClick={t.toss}>
        {!sc.on && (
          <span className="lk-dice" data-color={color} aria-hidden="true">
            {face.map((v, i) => <span key={i} className="lk-dice__drop" data-hop={t.state === "moving" || undefined} style={{ "--i": i } as CSSProperties}><span className="lk-dice__cube" data-still={t.reduced || undefined} style={{ transform: `rotateX(${-46 + t.turn * 720}deg) rotateY(${24 + t.turn * 360}deg) rotateX(90deg) ${TURN[v]}` }}>{[1, 2, 3, 4, 5, 6].map((f) => <i key={f} data-f={f}>{Array.from({ length: 9 }, (_, k) => <b key={k} data-on={PIPS[f]!.includes(k) || undefined} />)}</i>)}</span></span>)}
          </span>
        )}
        {sc.use3d && sc.w > 0 && <Suspense fallback={null}><span className="lk-toss__gl" aria-hidden="true"><DiceScene bus={t.bus} n={n} size={s} color={color} ms={1500} visible={sc.visible} onReady={sc.onReady} onLost={sc.onLost} /></span></Suspense>}
      </button>
      <p role="status" className="lk-toss__say" data-bad={t.state === "failed" || undefined}>{t.state === "failed" ? T.failed : t.busy ? T.rolling : t.state === "done" ? T.result(t.face, t.face.reduce((a, b) => a + b, 0)) : T.hint}</p>
    </div>
  );
}

export interface CoinFace {
  /** What it's called when it lands ("Heads"). */
  label: string;
  /** One to three characters drawn on the coin. Default: the first letter of the label. */
  mark?: string;
}
export interface CoinFlip3DProps {
  /** Front of the coin. Default "Heads". */
  heads?: CoinFace;
  /** Back of the coin. Default "Tails". */
  tails?: CoinFace;
  /** Metal. Default "gold". */
  metal?: "gold" | "silver" | "copper";
  /** Decide the flip yourself, e.g. on your server. Default: a fair random flip. */
  flip?: () => "heads" | "tails" | Promise<"heads" | "tails">;
  /** Called when the coin has landed. */
  onFlip?: (side: "heads" | "tails") => void;
  defaultValue?: "heads" | "tails";
  /** Height in px. Default 260. */
  height?: number;
  /** Words, to translate them. */
  labels?: Partial<{ flip: string; result: (side: string) => string; flipping: string; failed: string; hint: string }>;
  className?: string;
}
const COIN_TEXT = { flip: "Flip the coin", flipping: "Flipping", failed: "That flip didn’t go through. Try again.", hint: "Press to flip", result: (s: string) => `It’s ${s.toLocaleLowerCase()}` };

/** A coin you press to flip, with your own two faces. The side is decided first and the coin lands on it. */
export function CoinFlip3D({ heads = { label: "Heads" }, tails = { label: "Tails" }, metal = "gold", flip, onFlip, defaultValue = "heads", height = 260, labels, className }: CoinFlip3DProps) {
  const T = { ...COIN_TEXT, ...labels }, sc = useScene();
  const t = useToss({
    initial: [defaultValue === "tails" ? 1 : 0], ms: 1500, valid: (v): v is number[] => Array.isArray(v) && (v[0] === 0 || v[0] === 1),
    draw: () => { const code = (x: unknown) => [x === "heads" ? 0 : x === "tails" ? 1 : -1]; if (!flip) return [fairInt(2)]; const r = flip(); return r instanceof Promise ? r.then(code) : code(r); },
    onResult: (v) => onFlip?.(v[0] ? "tails" : "heads"),
  });
  const mark = (f: CoinFace) => [...(f.mark ?? f.label.trim().slice(0, 1).toLocaleUpperCase())].slice(0, 3).join("") || "•";
  const marks = useMemo<[string, string]>(() => [mark(heads), mark(tails)], [heads.mark, heads.label, tails.mark, tails.label]); // eslint-disable-line react-hooks/exhaustive-deps
  const side = t.face[0]!, s = Math.min(height * 0.56, (sc.w || 300) * 0.7);
  return (
    <div className={cx("lk-toss", className)} data-mode={sc.on ? "3d" : "2d"} data-state={t.state}>
      <button ref={sc.root} type="button" className="lk-toss__stage" style={{ height, "--s": `${s}px` } as CSSProperties} aria-label={T.flip} aria-disabled={t.busy || undefined} onClick={t.toss}>
        {!sc.on && <span className="lk-dice__drop" data-hop={t.state === "moving" || undefined} data-coin="" aria-hidden="true"><span className="lk-coin" data-metal={metal} data-still={t.reduced || undefined} style={{ transform: `rotateX(${t.turn * 1440 + side * 180}deg)` }}><b data-mark={marks[0]} /><b data-mark={marks[1]} /></span></span>}
        {sc.use3d && sc.w > 0 && <Suspense fallback={null}><span className="lk-toss__gl" aria-hidden="true"><CoinScene bus={t.bus} size={s} marks={marks} metal={metal} ms={1450} height={height} visible={sc.visible} onReady={sc.onReady} onLost={sc.onLost} /></span></Suspense>}
      </button>
      <p role="status" className="lk-toss__say" data-bad={t.state === "failed" || undefined}>{t.state === "failed" ? T.failed : t.busy ? T.flipping : t.state === "done" ? T.result((side ? tails : heads).label) : T.hint}</p>
    </div>
  );
}
