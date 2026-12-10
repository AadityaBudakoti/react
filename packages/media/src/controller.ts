/**
 * The media controller: one small store per <audio>/<video> element. Components never own
 * playback; they read the element's state through this store and call its commands.
 *
 * - Coarse state (paused, waiting, error, duration, volume…) is a snapshot for
 *   `useSyncExternalStore`: it changes a few times per track, so components re-render rarely.
 * - The playhead is NOT state. `onTick` listeners get the time on every animation frame while
 *   playing (and once after a seek/progress event), and write it to refs or CSS variables. So a
 *   playing track never re-renders a list.
 * - SSR-safe: nothing touches `window` until an element is attached in an effect.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { clamp } from "./format";

export interface MediaError {
  /** MediaError code (1 aborted, 2 network, 3 decode, 4 source not supported), or 0 for other failures. */
  code: number;
  /** A sentence you can show. */
  message: string;
}

/** Everything about the element that changes rarely. Never includes the playhead. */
export interface MediaSnapshot {
  /** An element is attached. */
  attached: boolean;
  /** True when not playing (also before the first play). */
  paused: boolean;
  /** Reached the end. */
  ended: boolean;
  /** Fetching metadata for a new source (no duration yet). */
  loading: boolean;
  /** Wants to play but is waiting for data (show a spinner). */
  waiting: boolean;
  /** The network stopped delivering data while waiting. */
  stalled: boolean;
  /** A seek is in progress. */
  seeking: boolean;
  /** The source failed. */
  error: MediaError | null;
  /** `play()` was refused by the browser's autoplay policy: show "Tap to play". */
  blocked: boolean;
  /** Seconds; NaN while unknown, Infinity for live streams. */
  duration: number;
  /** A live stream (no fixed duration). */
  live: boolean;
  /** Playback rate (1 = normal). */
  rate: number;
  /** The user's volume, 0–1 (a sleep-timer fade does not change it). */
  volume: number;
  /** Muted. */
  muted: boolean;
  /** Current source URL ("" when none). */
  src: string;
}

export const INITIAL_SNAPSHOT: MediaSnapshot = Object.freeze({
  attached: false,
  paused: true,
  ended: false,
  loading: false,
  waiting: false,
  stalled: false,
  seeking: false,
  error: null,
  blocked: false,
  duration: NaN,
  live: false,
  rate: 1,
  volume: 1,
  muted: false,
  src: "",
});

/** A time range in seconds. */
export interface TimeRange {
  start: number;
  end: number;
}

/** What a tick listener receives. */
export interface MediaTick {
  /** Current time in seconds. */
  time: number;
  /** Duration (NaN unknown, Infinity live). */
  duration: number;
  /** End of the buffered range that contains the playhead (seconds). */
  buffered: number;
}

const ERROR_TEXT: Record<number, string> = {
  1: "Playback was stopped.",
  2: "A network error stopped playback.",
  3: "This file can’t be decoded.",
  4: "This format isn’t supported here.",
};

const EVENTS = [
  "loadstart",
  "loadedmetadata",
  "durationchange",
  "loadeddata",
  "canplay",
  "canplaythrough",
  "play",
  "playing",
  "pause",
  "ended",
  "waiting",
  "stalled",
  "seeking",
  "seeked",
  "ratechange",
  "volumechange",
  "error",
  "emptied",
  "abort",
] as const;

const TICK_EVENTS = ["timeupdate", "seeked", "seeking", "progress", "durationchange", "loadedmetadata", "emptied"] as const;

/**
 * Store and commands for one media element. Create it with `useMediaController(ref)`;
 * pass it (or the element) to any component's `media` prop.
 */
export class MediaController {
  /** The attached element, or null (always null on the server). */
  el: HTMLMediaElement | null = null;
  private snap: MediaSnapshot = INITIAL_SNAPSHOT;
  private listeners = new Set<() => void>();
  private tickers = new Set<(t: MediaTick) => void>();
  private flags = { waiting: false, stalled: false, blocked: false, error: null as MediaError | null };
  private userVolume = 1;
  private fade = 1;
  private writingVolume = false;
  private raf = 0;
  private lastTime = 0;
  private off: (() => void) | null = null;

  /** Coarse state for `useSyncExternalStore`. */
  getSnapshot = (): MediaSnapshot => this.snap;
  /** Subscribe to coarse state changes. */
  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  /** Attach to an element (replaces any previous one). */
  attach(el: HTMLMediaElement | null) {
    if (el === this.el) return;
    this.detach();
    if (!el) return;
    this.el = el;
    this.userVolume = el.volume;
    this.fade = 1;
    const onEvent = (e: Event) => this.handle(e.type);
    const onTickEvent = () => this.emitTick();
    for (const t of EVENTS) el.addEventListener(t, onEvent);
    for (const t of TICK_EVENTS) el.addEventListener(t, onTickEvent);
    const onVis = () => this.loop();
    document.addEventListener("visibilitychange", onVis);
    this.off = () => {
      for (const t of EVENTS) el.removeEventListener(t, onEvent);
      for (const t of TICK_EVENTS) el.removeEventListener(t, onTickEvent);
      document.removeEventListener("visibilitychange", onVis);
    };
    this.flags = { waiting: false, stalled: false, blocked: false, error: el.error ? this.errorOf(el.error.code) : null };
    this.sync();
    this.emitTick();
  }

  /** Detach from the element (listeners removed; playback is left as it is). */
  detach() {
    this.off?.();
    this.off = null;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.el = null;
    this.setSnap(INITIAL_SNAPSHOT);
  }

  private errorOf(code: number): MediaError {
    return { code, message: ERROR_TEXT[code] ?? "Something went wrong while playing." };
  }

  private handle(type: string) {
    const f = this.flags;
    switch (type) {
      case "waiting":
        f.waiting = true;
        break;
      case "stalled":
        if (f.waiting) f.stalled = true;
        break;
      case "playing":
      case "canplay":
      case "canplaythrough":
      case "pause":
      case "seeked":
        f.waiting = false;
        f.stalled = false;
        if (type === "playing") f.blocked = false;
        break;
      case "play":
        f.blocked = false;
        f.error = null;
        break;
      case "loadstart":
      case "emptied":
        f.waiting = false;
        f.stalled = false;
        f.error = null;
        break;
      case "error":
        f.waiting = false;
        f.error = this.errorOf(this.el?.error?.code ?? 0);
        break;
      case "volumechange":
        if (!this.writingVolume && this.el) {
          // Someone else (native controls, the app) changed it: take it as the user's volume.
          this.userVolume = this.fade > 0 ? clamp(this.el.volume / this.fade, 0, 1) : this.userVolume;
        }
        break;
    }
    this.sync();
    if (type === "play" || type === "playing" || type === "pause" || type === "ended") this.loop();
  }

  private sync() {
    const el = this.el;
    if (!el) return;
    const d = el.duration;
    const live = d === Infinity;
    const src = el.currentSrc || el.getAttribute("src") || "";
    const next: MediaSnapshot = {
      attached: true,
      paused: el.paused,
      ended: el.ended,
      loading: !!src && el.readyState < 1 && !this.flags.error,
      waiting: this.flags.waiting && !el.paused,
      stalled: this.flags.stalled && !el.paused,
      seeking: el.seeking,
      error: this.flags.error,
      blocked: this.flags.blocked,
      duration: d,
      live,
      rate: el.playbackRate,
      volume: this.userVolume,
      muted: el.muted,
      src,
    };
    const prev = this.snap;
    let same = true;
    for (const k in next) {
      const a = next[k as keyof MediaSnapshot];
      const b = prev[k as keyof MediaSnapshot];
      if (!(Object.is(a, b) || (typeof a === "object" && a && b && JSON.stringify(a) === JSON.stringify(b)))) {
        same = false;
        break;
      }
    }
    if (!same) this.setSnap(next);
  }

  private setSnap(s: MediaSnapshot) {
    this.snap = s;
    for (const l of [...this.listeners]) l();
  }

  /* ---------------------------------------------------------------- time */

  /** Current time in seconds (0 with no element). */
  get currentTime(): number {
    return this.el ? this.el.currentTime : 0;
  }

  /** Buffered ranges in seconds. */
  bufferedRanges(): TimeRange[] {
    const b = this.el?.buffered;
    if (!b) return [];
    const out: TimeRange[] = [];
    for (let i = 0; i < b.length; i++) out.push({ start: b.start(i), end: b.end(i) });
    return out;
  }

  /** End of the buffered range containing `time` (or `time` when nothing is buffered there). */
  bufferedEnd(time = this.currentTime): number {
    let end = time;
    for (const r of this.bufferedRanges()) if (r.start <= time + 0.5 && r.end > end) end = r.end;
    return end;
  }

  /** The seekable window for live streams (start/end), or null. */
  seekable(): TimeRange | null {
    const s = this.el?.seekable;
    if (!s || !s.length) return null;
    return { start: s.start(0), end: s.end(s.length - 1) };
  }

  /**
   * Call `fn` with the playhead on every frame while playing (paused while the page is hidden)
   * and once after seeks, buffering progress and source changes. Returns an unsubscribe.
   */
  onTick(fn: (t: MediaTick) => void): () => void {
    this.tickers.add(fn);
    fn(this.tick());
    this.loop();
    return () => {
      this.tickers.delete(fn);
      if (!this.tickers.size) {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
      }
    };
  }

  private tick(): MediaTick {
    const el = this.el;
    if (!el) return { time: 0, duration: NaN, buffered: 0 };
    return { time: el.currentTime, duration: el.duration, buffered: this.bufferedEnd(el.currentTime) };
  }

  private emitTick() {
    if (!this.tickers.size) return;
    const t = this.tick();
    this.lastTime = t.time;
    for (const fn of [...this.tickers]) fn(t);
  }

  private loop() {
    const run = !!this.el && !this.el.paused && this.tickers.size > 0 && typeof document !== "undefined" && document.visibilityState !== "hidden";
    if (!run) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      return;
    }
    if (this.raf) return;
    const step = () => {
      this.raf = 0;
      if (!this.el || this.el.paused) return;
      if (this.el.currentTime !== this.lastTime) this.emitTick();
      this.loop();
    };
    this.raf = requestAnimationFrame(step);
  }

  /* ---------------------------------------------------------------- commands */

  /** Start playback. Resolves true when playing, false if refused (autoplay → `blocked`) or failed. */
  async play(): Promise<boolean> {
    const el = this.el;
    if (!el) return false;
    if (el.ended) el.currentTime = 0;
    try {
      await el.play();
      return true;
    } catch (err) {
      const name = (err as { name?: string })?.name;
      if (name === "NotAllowedError") {
        this.flags.blocked = true;
      } else if (name === "NotSupportedError") {
        this.flags.error = this.errorOf(4);
      } else if (name !== "AbortError") {
        this.flags.error = this.flags.error ?? this.errorOf(el.error?.code ?? 0);
      }
      this.sync();
      return false;
    }
  }

  /** Pause. */
  pause() {
    this.el?.pause();
  }

  /** Play if paused, pause if playing. */
  toggle() {
    if (!this.el) return;
    if (this.el.paused || this.el.ended) void this.play();
    else this.el.pause();
  }

  /** Jump to `time` seconds (clamped to the media, or to the seekable window when live). */
  seek(time: number) {
    const el = this.el;
    if (!el || !Number.isFinite(time)) return;
    const d = el.duration;
    let t = Math.max(0, time);
    if (Number.isFinite(d) && d > 0) t = Math.min(t, d);
    else {
      const s = this.seekable();
      if (s) t = clamp(t, s.start, s.end);
    }
    el.currentTime = t;
    this.emitTick();
  }

  /** Move by `delta` seconds (negative = back). */
  seekBy(delta: number) {
    this.seek(this.currentTime + delta);
  }

  /** Playback speed (0.25–4). */
  setRate(rate: number) {
    if (this.el) this.el.playbackRate = clamp(rate, 0.25, 4);
  }

  /** The user's volume, 0–1. Unmutes when raised above 0. */
  setVolume(v: number) {
    const el = this.el;
    this.userVolume = clamp(v, 0, 1);
    if (!el) return;
    if (this.userVolume > 0 && el.muted) el.muted = false;
    this.applyVolume();
    this.sync();
  }

  /** Mute or unmute. */
  setMuted(m: boolean) {
    if (this.el) this.el.muted = m;
  }

  /** Flip mute. */
  toggleMuted() {
    if (this.el) this.el.muted = !this.el.muted;
  }

  /**
   * A gain on top of the user's volume (0–1), for fades such as the sleep timer. It never shows
   * on volume sliders. Note: iOS Safari ignores `volume`, so fades are silent there (pause still works).
   */
  setFade(f: number) {
    this.fade = clamp(f, 0, 1);
    this.applyVolume();
  }

  private applyVolume() {
    const el = this.el;
    if (!el) return;
    this.writingVolume = true;
    try {
      el.volume = clamp(this.userVolume * this.fade, 0, 1);
    } finally {
      // volumechange is dispatched asynchronously: clear the flag after it.
      setTimeout(() => (this.writingVolume = false), 0);
    }
  }

  /** Reload the source after an error and resume from where it stopped. */
  retry() {
    const el = this.el;
    if (!el) return;
    const at = this.lastTime || el.currentTime;
    this.flags.error = null;
    this.sync();
    const resume = () => {
      el.removeEventListener("loadedmetadata", resume);
      if (at > 0 && Number.isFinite(el.duration)) el.currentTime = Math.min(at, el.duration);
      void this.play();
    };
    el.addEventListener("loadedmetadata", resume);
    el.load();
  }
}

/** Anything a component's `media` prop accepts. */
export type MediaInput = MediaController | HTMLMediaElement | RefObject<HTMLMediaElement | null> | null | undefined;

function elementOf(input: MediaInput): HTMLMediaElement | null {
  if (!input || input instanceof MediaController) return null;
  if (typeof HTMLMediaElement !== "undefined" && input instanceof HTMLMediaElement) return input;
  return (input as RefObject<HTMLMediaElement | null>).current ?? null;
}

/**
 * A controller for an <audio> or <video> element (an element or a ref to one). Pass the
 * result to every media component so they share one store. Given a controller, returns it.
 */
export function useMediaController(media?: MediaInput): MediaController {
  const [own] = useState(() => new MediaController());
  const shared = media instanceof MediaController ? media : null;
  // Re-check the ref after every render: the element may mount later than the hook.
  useEffect(() => {
    if (shared) return;
    const el = elementOf(media);
    if (el !== own.el) own.attach(el);
  });
  useEffect(() => () => own.detach(), [own]);
  return shared ?? own;
}

/**
 * Read coarse state. With a selector, the component re-renders only when the selected value
 * changes (`useMediaState(c, s => s.paused)`).
 */
export function useMediaState(controller: MediaController): MediaSnapshot;
export function useMediaState<T>(controller: MediaController, select: (s: MediaSnapshot) => T): T;
export function useMediaState<T>(controller: MediaController, select?: (s: MediaSnapshot) => T): T | MediaSnapshot {
  const sel = select ?? ((s: MediaSnapshot) => s as unknown as T);
  return useSyncExternalStore(
    controller.subscribe,
    () => sel(controller.getSnapshot()),
    () => sel(INITIAL_SNAPSHOT),
  );
}

/** Run `fn` on every playhead tick (no re-render). */
export function useMediaTick(controller: MediaController, fn: (t: MediaTick) => void, active = true) {
  const ref = useRef(fn);
  ref.current = fn;
  const attached = useMediaState(controller, (s) => s.attached);
  useEffect(() => {
    if (!active || !attached) return;
    return controller.onTick((t) => ref.current(t));
  }, [controller, active, attached]);
}

/**
 * The playhead as React state, rounded down to `step` seconds (default 1): for labels that
 * live in small leaf components. Prefer `useMediaTick` with refs for anything per-frame.
 */
export function useMediaTime(controller: MediaController, step = 1): number {
  const [t, setT] = useState(0);
  useMediaTick(controller, ({ time }) => {
    const q = Math.floor(time / step) * step;
    setT((p) => (p === q ? p : q));
  });
  return t;
}

/* ================================================================== Media Session */

/** Lock-screen / hardware-key metadata. */
export interface MediaSessionInfo {
  /** Track title. */
  title: string;
  /** Artist name. */
  artist?: string;
  /** Album name. */
  album?: string;
  /** Artwork URL (one size is fine; data: and blob: URLs work). */
  artwork?: string;
}

/** Actions for the lock screen, headset and keyboard media keys. */
export interface MediaSessionActions {
  /** Next track. */
  onNext?: () => void;
  /** Previous track. */
  onPrevious?: () => void;
  /** Seconds for the seek back/forward buttons. Default 10. */
  seekOffset?: number;
}

/**
 * Publishes metadata and action handlers through the Media Session API where it exists
 * (Chrome, Safari, Firefox): lock screen, notification shade, headset buttons and media keys.
 * A no-op elsewhere and on the server.
 */
export function useMediaSession(controller: MediaController, info: MediaSessionInfo | null, actions: MediaSessionActions = {}) {
  const a = useRef(actions);
  a.current = actions;
  const s = useMediaState(controller);
  const ms = typeof navigator !== "undefined" && "mediaSession" in navigator ? navigator.mediaSession : null;
  const key = info ? `${info.title}|${info.artist ?? ""}|${info.album ?? ""}|${info.artwork ?? ""}` : "";

  useEffect(() => {
    if (!ms || !info || typeof MediaMetadata === "undefined") return;
    try {
      ms.metadata = new MediaMetadata({ title: info.title, artist: info.artist ?? "", album: info.album ?? "", artwork: info.artwork ? [{ src: info.artwork, sizes: "512x512" }] : [] });
    } catch {
      /* some engines reject data: artwork */
    }
  }, [ms, key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ms || !s.attached) return;
    const off = () => a.current.seekOffset ?? 10;
    const handlers: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ["play", () => void controller.play()],
      ["pause", () => controller.pause()],
      ["seekbackward", (d) => controller.seekBy(-(d.seekOffset ?? off()))],
      ["seekforward", (d) => controller.seekBy(d.seekOffset ?? off())],
      ["seekto", (d) => d.seekTime != null && controller.seek(d.seekTime)],
      ["previoustrack", a.current.onPrevious ? () => a.current.onPrevious?.() : null],
      ["nexttrack", a.current.onNext ? () => a.current.onNext?.() : null],
    ];
    for (const [k, h] of handlers) {
      try {
        ms.setActionHandler(k, h);
      } catch {
        /* unsupported action */
      }
    }
    return () => {
      for (const [k] of handlers) {
        try {
          ms.setActionHandler(k, null);
        } catch {
          /* ignore */
        }
      }
    };
  }, [ms, controller, s.attached, !!actions.onNext, !!actions.onPrevious]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ms || !s.attached) return;
    ms.playbackState = s.paused ? "paused" : "playing";
    const el = controller.el;
    if (el && Number.isFinite(s.duration) && s.duration > 0 && "setPositionState" in ms) {
      try {
        ms.setPositionState({ duration: s.duration, playbackRate: s.rate, position: Math.min(el.currentTime, s.duration) });
      } catch {
        /* ignore */
      }
    }
  }, [ms, controller, s.attached, s.paused, s.duration, s.rate, s.seeking]);
}
