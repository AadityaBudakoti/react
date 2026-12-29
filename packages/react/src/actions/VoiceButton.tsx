import { useEffect, useRef, type CSSProperties } from "react";
import type { Tone } from "@aadi-ui/core";
import { useControllableState } from "../hooks";
import { useReducedMotion } from "../provider";
import { cx } from "../utils";
import { G, Glyph } from "./shared";
import "./actions.css";

export interface VoiceButtonProps {
  /** Whether it's listening (controlled). */
  pressed?: boolean;
  /** Initial state when uncontrolled. */
  defaultPressed?: boolean;
  /** Called when listening should start or stop. Ask for the microphone here. */
  onPressedChange?: (pressed: boolean) => void;
  /** Loudness 0–1, if you measure it yourself. */
  level?: number;
  /** Microphone stream: the button measures loudness from it. */
  stream?: MediaStream | null;
  /** Diameter in px. Default 72. */
  size?: number;
  /** Colour family. Default "blue". */
  tone?: Tone;
  /** Accessible name; stays the same in both states. Default "Voice input". */
  label?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Microphone button whose rings swell with your voice. It never records anything itself. */
export function VoiceButton({ pressed: p, defaultPressed = false, onPressedChange, level, stream, size = 72, tone = "blue", label = "Voice input", disabled, className, style }: VoiceButtonProps) {
  const [pressed, setPressed] = useControllableState(p, defaultPressed, onPressedChange, "VoiceButton");
  const reduced = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (level !== undefined) ref.current?.style.setProperty("--_lv", String(Math.min(1, Math.max(0, level || 0))));
  }, [level]);
  useEffect(() => {
    if (!pressed || !stream || level !== undefined || typeof AudioContext === "undefined") return;
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    let raf = 0;
    let v = 0;
    const tick = () => {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const b of buf) sum += (b - 128) ** 2;
      const rms = Math.min(1, (Math.sqrt(sum / buf.length) / 128) * 4);
      v += (rms - v) * (rms > v ? 0.5 : 0.12); // quick to rise, slow to fall
      ref.current?.style.setProperty("--_lv", v.toFixed(3));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); src.disconnect(); void ctx.close(); };
  }, [pressed, stream, level]);

  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled}
      aria-label={label}
      aria-pressed={pressed}
      data-tone={tone}
      data-still={reduced || undefined}
      className={cx("lk-voice lk-focusable", className)}
      style={{ width: size, height: size, ...style }}
      onClick={() => setPressed(!pressed)}
    >
      <span className="lk-voice__ring" aria-hidden="true" />
      <span className="lk-voice__ring" aria-hidden="true" />
      <span className="lk-voice__core" aria-hidden="true"><Glyph d={pressed ? G.stop : G.mic} size={Math.round(size * 0.4)} /></span>
    </button>
  );
}
