import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cx, useReducedMotion } from "@lib/react";
import { useMediaController, useMediaState, useMediaTick, type MediaController, type MediaInput } from "./controller";
import { PlayButton, VolumeSlider } from "./Controls";
import { formatTime, isKnownDuration } from "./format";
import { MediaIcon } from "./icons";
import { Scrubber } from "./Scrubber";

/** Props for `VideoControls`. */
export interface VideoControlsProps {
  /** The <video> element (or a ref to it, or its `MediaController`). */
  media?: MediaInput;
  /** Title shown at the top while the controls are visible. */
  title?: string;
  /** Thumbnail for a time, shown above the scrubber while scrubbing or hovering. */
  renderPreview?: (time: number) => ReactNode;
  /** Speeds in the speed menu. Default [0.5, 0.75, 1, 1.25, 1.5, 2]. */
  rates?: number[];
  /** Output slot in the bar (e.g. an `OutputButton`). */
  output?: ReactNode;
  /** Hide the controls after this many ms of playback without input. Default 3000. */
  hideAfter?: number;
  /** Seconds for double-tap and J/L skips. Default 10. */
  skipSeconds?: number;
  /** Accessible name of the player. Default "Video player". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void; webkitFullscreenEnabled?: boolean };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };
type IOSVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void; webkitSupportsPresentationMode?: (m: string) => boolean; webkitSetPresentationMode?: (m: string) => void; webkitPresentationMode?: string };

const TYPING = "input, textarea, select, [contenteditable=''], [contenteditable='true'], [role=slider], [role=menu], [role=menuitemradio]";

function captionTracks(v: HTMLVideoElement | null): TextTrack[] {
  if (!v?.textTracks) return [];
  return Array.from(v.textTracks).filter((t) => t.kind === "subtitles" || t.kind === "captions");
}
const trackName = (t: TextTrack, i: number) => t.label || (t.language ? new Intl.DisplayNames(undefined, { type: "language" }).of(t.language) ?? t.language : `Track ${i + 1}`);
const cueText = (c: TextTrackCue) => ((c as VTTCue).text ?? "").replace(/<[^>]+>/g, "");

/* ================================================================== in-player menu */

interface MenuOpt {
  value: string;
  label: string;
}
function InMenu({ id, label, options, value, onPick, onClose }: { id: string; label: string; options: MenuOpt[]; value: string; onPick: (v: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-checked="true"]') ?? ref.current?.querySelector<HTMLElement>("[role=menuitemradio]");
    el?.focus();
    const away = (e: Event) => !ref.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest?.(`[aria-controls="${id}"]`) && onClose();
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [id, onClose]);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(ref.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      items[e.key === "Home" ? 0 : items.length - 1]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "Tab") onClose();
    e.stopPropagation();
  };
  return (
    <div ref={ref} id={id} role="menu" aria-label={label} className="lkm-vc__menu" onKeyDown={onKeyDown}>
      <p className="lkm-vc__menuh" aria-hidden="true">{label}</p>
      {options.map((o) => (
        <button key={o.value} type="button" role="menuitemradio" aria-checked={o.value === value} tabIndex={-1} className="lkm-vc__mi" onClick={() => onPick(o.value)}>
          <span className="lkm-vc__tick" aria-hidden="true">{o.value === value && <MediaIcon name="check" size={18} />}</span>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ================================================================== time label */

function TimeLabel({ c }: { c: MediaController }) {
  const cur = useRef<HTMLSpanElement>(null);
  const live = useMediaState(c, (s) => s.live);
  const duration = useMediaState(c, (s) => s.duration);
  useMediaTick(c, ({ time }) => {
    if (cur.current) cur.current.textContent = formatTime(time);
  });
  if (live) return <span className="lkm-live">LIVE</span>;
  return (
    <span className="lkm-vc__time" aria-hidden="true">
      <span ref={cur}>0:00</span> / <span>{isKnownDuration(duration) ? formatTime(duration) : "--:--"}</span>
    </span>
  );
}

/* ================================================================== VideoControls */

/**
 * Controls laid over a <video> (put both in a positioned container): play, scrubber with a
 * thumbnail slot, time, volume, speed and captions menus, picture-in-picture and full screen
 * (feature-detected), an output slot; auto-hide while playing; double-tap sides to skip on touch;
 * keyboard shortcuts while focused; spinner, error with Retry and "Tap to play".
 */
export function VideoControls({ media, title, renderPreview, rates = [0.5, 0.75, 1, 1.25, 1.5, 2], output, hideAfter = 3000, skipSeconds = 10, label = "Video player", className }: VideoControlsProps) {
  const c = useMediaController(media);
  const reduced = useReducedMotion();
  const s = useMediaState(c);
  const rootRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(true);
  const [menu, setMenu] = useState<"speed" | "captions" | null>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const [msg, setMsg] = useState("");
  const [tracks, setTracks] = useState<TextTrack[]>([]);
  const [cc, setCc] = useState<number | null>(null);
  const lastCc = useRef(0);
  const [cue, setCue] = useState("");
  const [fs, setFs] = useState(false);
  const [pip, setPip] = useState(false);
  const [support, setSupport] = useState({ fs: false, pip: false });
  const [ripples, setRipples] = useState<{ id: number; side: "left" | "right"; forward: boolean; secs: number }[]>([]);
  const hideTimer = useRef(0);
  const kbd = useRef(false);
  const overBar = useRef(false);
  const tapRef = useRef<{ t: number; x: number; timer: number } | null>(null);
  const speedId = useId();
  const ccId = useId();
  const hintId = useId();

  const say = (m: string) => setMsg((p) => (p === m ? `${m} ` : m));

  /* ---- auto-hide */
  const canHide = useCallback(() => {
    const el = c.el;
    if (!el || el.paused || menu || scrubbing || overBar.current) return false;
    const a = document.activeElement;
    if (kbd.current && a && rootRef.current?.contains(a) && a !== rootRef.current) return false;
    return true;
  }, [c, menu, scrubbing]);
  const poke = useCallback(() => {
    setShown(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => canHide() && setShown(false), hideAfter);
  }, [canHide, hideAfter]);
  useEffect(() => {
    if (s.paused || menu || scrubbing) {
      window.clearTimeout(hideTimer.current);
      setShown(true);
    } else poke();
    return () => window.clearTimeout(hideTimer.current);
  }, [s.paused, menu, scrubbing, poke]);

  /* ---- feature detection, full screen and PiP state */
  useEffect(() => {
    const v = c.el as IOSVideo | null;
    if (!v) return;
    const d = document as FsDoc;
    setSupport({
      fs: !!(d.fullscreenEnabled || d.webkitFullscreenEnabled || v.webkitEnterFullscreen),
      pip: !!((document.pictureInPictureEnabled && "requestPictureInPicture" in v && !(v as HTMLVideoElement).disablePictureInPicture) || v.webkitSupportsPresentationMode?.("picture-in-picture")),
    });
    const onFs = () => setFs(!!(d.fullscreenElement || d.webkitFullscreenElement) && (d.fullscreenElement ?? d.webkitFullscreenElement) === rootRef.current?.parentElement);
    const onPip = () => setPip(document.pictureInPictureElement === v || v.webkitPresentationMode === "picture-in-picture");
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    v.addEventListener("enterpictureinpicture", onPip);
    v.addEventListener("leavepictureinpicture", onPip);
    v.addEventListener("webkitpresentationmodechanged", onPip);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
      v.removeEventListener("enterpictureinpicture", onPip);
      v.removeEventListener("leavepictureinpicture", onPip);
      v.removeEventListener("webkitpresentationmodechanged", onPip);
    };
  }, [c, s.attached]);

  /* ---- text tracks (we draw the cues ourselves so they clear the controls) */
  useEffect(() => {
    const v = c.el as HTMLVideoElement | null;
    const list = v?.textTracks;
    if (!v || !list) return;
    const read = () => {
      const ts = captionTracks(v);
      setTracks(ts);
      const showing = ts.findIndex((t) => t.mode === "showing");
      if (showing >= 0) {
        ts[showing]!.mode = "hidden";
        setCc(showing);
      }
    };
    read();
    list.addEventListener("addtrack", read);
    list.addEventListener("removetrack", read);
    return () => {
      list.removeEventListener("addtrack", read);
      list.removeEventListener("removetrack", read);
    };
  }, [c, s.attached, s.src]);
  useEffect(() => {
    tracks.forEach((t, i) => (t.mode = i === cc ? "hidden" : "disabled"));
    const t = cc != null ? tracks[cc] : undefined;
    if (!t) return setCue("");
    const on = () => setCue(Array.from(t.activeCues ?? []).map(cueText).join("\n"));
    on();
    t.addEventListener("cuechange", on);
    return () => t.removeEventListener("cuechange", on);
  }, [tracks, cc]);

  /* ---- commands */
  const toggleFs = () => {
    const host = rootRef.current?.parentElement as FsEl | null;
    const d = document as FsDoc;
    const v = c.el as IOSVideo | null;
    if (!host) return;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      if (d.exitFullscreen) void d.exitFullscreen().catch(() => {});
      else d.webkitExitFullscreen?.();
    } else if (host.requestFullscreen) void host.requestFullscreen().catch(() => {});
    else if (host.webkitRequestFullscreen) host.webkitRequestFullscreen();
    else v?.webkitEnterFullscreen?.();
  };
  const togglePip = () => {
    const v = c.el as IOSVideo | null;
    if (!v) return;
    if (document.pictureInPictureElement === v) void document.exitPictureInPicture().catch(() => {});
    else if (document.pictureInPictureEnabled && typeof v.requestPictureInPicture === "function") void v.requestPictureInPicture().catch(() => say("Picture in picture isn’t available right now."));
    else v.webkitSetPresentationMode?.(v.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture");
  };
  const setCaptions = (i: number | null) => {
    setCc(i);
    if (i != null) lastCc.current = i;
    say(i == null ? "Captions off" : `Captions: ${trackName(tracks[i]!, i)}`);
  };
  const skip = (secs: number, side?: "left" | "right") => {
    c.seekBy(secs);
    if (side) {
      const id = Date.now() + Math.random();
      setRipples((r) => {
        const prev = r.find((x) => x.side === side);
        const total = prev ? prev.secs + Math.abs(secs) : Math.abs(secs);
        return [...r.filter((x) => x.side !== side), { id, side, forward: secs > 0, secs: total }];
      });
      window.setTimeout(() => setRipples((r) => r.filter((x) => x.id !== id)), 700);
    }
    say(`${secs < 0 ? "Back" : "Forward"} ${Math.abs(secs)} seconds`);
  };

  /* ---- keyboard */
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    kbd.current = true;
    poke();
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t.closest(TYPING) && !(e.key === "Escape")) return;
    const onButton = t.tagName === "BUTTON";
    const rtl = rootRef.current ? getComputedStyle(rootRef.current).direction === "rtl" : false;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    let handled = true;
    switch (k) {
      case " ":
        if (onButton) return;
        c.toggle();
        break;
      case "k":
        c.toggle();
        break;
      case "j":
        skip(-skipSeconds);
        break;
      case "l":
        skip(skipSeconds);
        break;
      case "ArrowLeft":
        skip(rtl ? 5 : -5);
        break;
      case "ArrowRight":
        skip(rtl ? -5 : 5);
        break;
      case "ArrowUp":
        c.setVolume(Math.min(1, s.volume + 0.1));
        say(`Volume ${Math.round(Math.min(1, s.volume + 0.1) * 100)}%`);
        break;
      case "ArrowDown":
        c.setVolume(Math.max(0, s.volume - 0.1));
        say(`Volume ${Math.round(Math.max(0, s.volume - 0.1) * 100)}%`);
        break;
      case "f":
        if (support.fs) toggleFs();
        break;
      case "m":
        c.toggleMuted();
        say(s.muted ? "Unmuted" : "Muted");
        break;
      case "c":
        if (tracks.length) setCaptions(cc == null ? Math.min(lastCc.current, tracks.length - 1) : null);
        break;
      default:
        handled = false;
    }
    if (handled) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  /* ---- pointer on the picture */
  const onSurfaceUp = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (e.pointerType !== "touch" && e.pointerType !== "pen") {
      c.toggle();
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const now = Date.now();
    const prev = tapRef.current;
    const zone = x < 0.38 ? "left" : x > 0.62 ? "right" : "mid";
    if (prev && now - prev.t < 320 && zone !== "mid") {
      window.clearTimeout(prev.timer);
      tapRef.current = { t: now, x, timer: 0 };
      const rtl = rootRef.current ? getComputedStyle(rootRef.current).direction === "rtl" : false;
      const forward = zone === "right" ? !rtl : rtl;
      skip(forward ? skipSeconds : -skipSeconds, zone);
      return;
    }
    const timer = window.setTimeout(() => {
      tapRef.current = null;
      setShown((v) => {
        const next = !v;
        if (next) poke();
        return next;
      });
    }, 320);
    tapRef.current = { t: now, x, timer };
  };

  const hidden = !shown;
  const busy = (s.waiting || s.loading) && !s.error;
  const rateLabel = (r: number) => (r === 1 ? "Normal" : `${r}×`);

  return (
    <div
      ref={rootRef}
      className={cx("lkm-vc", className)}
      data-hidden={hidden || undefined}
      data-fs={fs || undefined}
      data-still={reduced || undefined}
      role="group"
      aria-label={title ? `${label}: ${title}` : label}
      aria-describedby={hintId}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") {
          kbd.current = false;
          poke();
        }
      }}
      onPointerLeave={(e) => e.pointerType === "mouse" && canHide() && !s.paused && setShown(false)}
      onFocus={() => setShown(true)}
    >
      <div className="lkm-vc__surface" onPointerUp={onSurfaceUp} onDoubleClick={() => !tapRef.current && support.fs && toggleFs()} aria-hidden="true" />

      {cue && (
        <div className="lkm-vc__cues" aria-hidden="true">
          {cue.split("\n").map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      )}

      {ripples.map((r) => (
        <span key={r.id} className="lkm-vc__ripple" data-side={r.side} aria-hidden="true">
          <MediaIcon name={r.forward ? "fwd10" : "back10"} size={28} />
          <span>{r.secs} seconds</span>
        </span>
      ))}

      <div className="lkm-vc__center">
        {s.error ? (
          <div className="lkm-vc__error" role="alert">
            <MediaIcon name="alert" size={28} />
            <p>{s.error.message}</p>
            <button type="button" className="lkm-vc__retry" onClick={() => c.retry()}>
              <MediaIcon name="retry" size={18} /> Retry
            </button>
          </div>
        ) : s.blocked ? (
          <button type="button" className="lkm-vc__tap" onClick={() => void c.play()}>
            <MediaIcon name="play" size={22} /> Tap to play
          </button>
        ) : busy ? (
          <span className="lkm-vc__spin" role="status" aria-label="Loading" />
        ) : null}
      </div>

      {title && (
        <div className="lkm-vc__top" aria-hidden={hidden || undefined}>
          <p className="lkm-vc__title">{title}</p>
        </div>
      )}

      <div
        className="lkm-vc__bar"
        onPointerEnter={(e) => e.pointerType === "mouse" && (overBar.current = true)}
        onPointerLeave={() => (overBar.current = false)}
      >
        <Scrubber media={c} showTimes={false} renderPreview={renderPreview} onScrubChange={setScrubbing} label="Video position" size="sm" />
        <div className="lkm-vc__row">
          <PlayButton media={c} size="sm" />
          <TimeLabel c={c} />
          <span className="lkm-vc__sp" />
          <VolumeSlider media={c} muteButton className="lkm-vc__vol" />
          <div className="lkm-vc__menuwrap">
            <button type="button" className="lkm-iconbtn lkm-vc__txt" aria-haspopup="menu" aria-expanded={menu === "speed"} aria-controls={speedId} aria-label={`Playback speed: ${rateLabel(s.rate)}`} onClick={() => setMenu(menu === "speed" ? null : "speed")}>
              {s.rate === 1 ? <MediaIcon name="speed" size={22} /> : <span>{s.rate}×</span>}
            </button>
            {menu === "speed" && (
              <InMenu
                id={speedId}
                label="Playback speed"
                value={String(s.rate)}
                options={rates.map((r) => ({ value: String(r), label: rateLabel(r) }))}
                onPick={(v) => {
                  c.setRate(Number(v));
                  say(`Speed ${rateLabel(Number(v))}`);
                  setMenu(null);
                  rootRef.current?.querySelector<HTMLElement>(`[aria-controls="${speedId}"]`)?.focus();
                }}
                onClose={() => {
                  setMenu(null);
                  rootRef.current?.querySelector<HTMLElement>(`[aria-controls="${speedId}"]`)?.focus();
                }}
              />
            )}
          </div>
          {tracks.length > 0 && (
            <div className="lkm-vc__menuwrap">
              <button type="button" className="lkm-iconbtn" data-on={cc != null || undefined} aria-haspopup="menu" aria-expanded={menu === "captions"} aria-controls={ccId} aria-label={cc == null ? "Captions: off" : `Captions: ${trackName(tracks[cc]!, cc)}`} onClick={() => setMenu(menu === "captions" ? null : "captions")}>
                <MediaIcon name="captions" size={22} />
              </button>
              {menu === "captions" && (
                <InMenu
                  id={ccId}
                  label="Captions"
                  value={cc == null ? "off" : String(cc)}
                  options={[{ value: "off", label: "Off" }, ...tracks.map((t, i) => ({ value: String(i), label: trackName(t, i) }))]}
                  onPick={(v) => {
                    setCaptions(v === "off" ? null : Number(v));
                    setMenu(null);
                    rootRef.current?.querySelector<HTMLElement>(`[aria-controls="${ccId}"]`)?.focus();
                  }}
                  onClose={() => {
                    setMenu(null);
                    rootRef.current?.querySelector<HTMLElement>(`[aria-controls="${ccId}"]`)?.focus();
                  }}
                />
              )}
            </div>
          )}
          {output}
          {support.pip && (
            <button type="button" className="lkm-iconbtn" aria-pressed={pip} aria-label="Picture in picture" onClick={togglePip}>
              <MediaIcon name="pip" size={22} />
            </button>
          )}
          {support.fs && (
            <button type="button" className="lkm-iconbtn" aria-label={fs ? "Exit full screen" : "Full screen"} onClick={toggleFs}>
              <MediaIcon name={fs ? "exitFullscreen" : "fullscreen"} size={22} />
            </button>
          )}
        </div>
      </div>
      <span id={hintId} hidden>
        Shortcuts: Space or K play and pause, J and L skip {skipSeconds} seconds, arrow keys seek 5 seconds and change volume, F full screen, M mute, C captions.
      </span>
      <p className="lk-sr-only" aria-live="polite" aria-atomic="true">{msg}</p>
    </div>
  );
}
