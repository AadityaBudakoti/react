/** Time and lyrics helpers for @aadi-ui/media. Pure functions, safe on the server. */
import { formatDuration } from "@aadi-ui/core";

/** True for a usable, finite, positive duration (not NaN, not 0, not Infinity for live streams). */
export function isKnownDuration(d: number | undefined | null): d is number {
  return typeof d === "number" && Number.isFinite(d) && d > 0;
}

/** "1:23" for display; "--:--" when unknown. Times over an hour gain the hour ("1:02:03"). */
export function formatTime(sec: number | undefined | null): string {
  if (typeof sec !== "number" || !Number.isFinite(sec)) return "--:--";
  return formatDuration(sec);
}

/** "−2:22" (remaining time, typographic minus). */
export function formatRemaining(current: number, duration: number): string {
  if (!isKnownDuration(duration)) return "--:--";
  return `−${formatDuration(Math.max(0, duration - current))}`;
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** "1 minute 23 seconds" for screen readers. */
export function spokenTime(sec: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const parts: string[] = [];
  if (h) parts.push(plural(h, "hour"));
  if (m) parts.push(plural(m, "minute"));
  if (r || !parts.length) parts.push(plural(r, "second"));
  return parts.join(" ");
}

/** The scrubber's aria-valuetext: "1:23 of 3:45"; "1:23" when the length is unknown. */
export function positionText(current: number, duration: number): string {
  return isKnownDuration(duration) ? `${formatTime(current)} of ${formatTime(duration)}` : formatTime(current);
}

/** One line of time-synced lyrics. `time` in seconds. */
export interface LyricLine {
  /** Start time in seconds. */
  time: number;
  /** The words. An empty string is an instrumental gap (drawn as dots). */
  text: string;
}

/**
 * Parses LRC-style lyrics ("[01:02.50] words"). Lines may carry several stamps
 * ("[00:10][01:10] chorus"); `[offset:+250]` (ms) is honoured; tag lines ([ar:], [ti:]) are
 * ignored. Returns `null` when there are no time stamps (unsynced lyrics).
 */
export function parseLrc(src: string): LyricLine[] | null {
  const out: LyricLine[] = [];
  let offset = 0;
  const stamp = /\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g;
  for (const raw of src.split(/\r?\n/)) {
    const off = /^\s*\[offset:\s*([+-]?\d+)\s*\]/i.exec(raw);
    if (off) {
      offset = Number(off[1]) / 1000;
      continue;
    }
    const times: number[] = [];
    let m: RegExpExecArray | null;
    stamp.lastIndex = 0;
    let last = 0;
    while ((m = stamp.exec(raw))) {
      if (m.index !== last && raw.slice(last, m.index).trim()) break;
      times.push(Number(m[1]) * 60 + Number(m[2]!.replace(":", ".")));
      last = stamp.lastIndex;
    }
    if (!times.length) continue;
    const text = raw.slice(last).trim();
    for (const t of times) out.push({ time: Math.max(0, t - offset), text });
  }
  if (!out.length) return null;
  return out.sort((a, b) => a.time - b.time);
}

/** Index of the line playing at `time` (binary search), or -1 before the first line. */
export function lineAt(lines: readonly LyricLine[], time: number): number {
  let lo = 0;
  let hi = lines.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid]!.time <= time + 0.05) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans;
}

/** Clamp helper. */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
