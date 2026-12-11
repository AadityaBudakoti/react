import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Popover, cx } from "@aadi-ui/react";
import { useMediaController, type MediaController, type MediaInput } from "./controller";
import { formatTime, spokenTime } from "./format";
import { MediaIcon } from "./icons";

/** Sleep timer state. */
export type SleepMode = { kind: "off" } | { kind: "time"; endsAt: number; minutes: number } | { kind: "track" };

/** Options for `useSleepTimer`. */
export interface UseSleepTimerOptions {
  /** Seconds of gentle fade-out before pausing. Default 10. */
  fadeSeconds?: number;
  /** Called when the timer pauses playback. */
  onSleep?: () => void;
}

/** What `useSleepTimer` returns. */
export interface SleepTimerState {
  /** Current mode. */
  mode: SleepMode;
  /** Whole seconds left (time mode), else null. Updates once a second. */
  remaining: number | null;
  /** Start a countdown in minutes (fractions allowed). */
  start: (minutes: number) => void;
  /** Pause at the end of the current track. */
  startEndOfTrack: () => void;
  /** Turn the timer off (restores full volume). */
  cancel: () => void;
}

/**
 * A sleep timer for a media controller: counts down (or waits for the end of the track), fades
 * the volume out over the last `fadeSeconds`, then pauses and restores the volume. The deadline is
 * wall-clock based, so it stays right when the tab is in the background (fade steps get coarser).
 */
export function useSleepTimer(controller: MediaController, { fadeSeconds = 10, onSleep }: UseSleepTimerOptions = {}): SleepTimerState {
  const [mode, setMode] = useState<SleepMode>({ kind: "off" });
  const [remaining, setRemaining] = useState<number | null>(null);
  const cb = useRef(onSleep);
  cb.current = onSleep;

  const sleep = useCallback(() => {
    controller.pause();
    controller.setFade(1);
    setMode({ kind: "off" });
    setRemaining(null);
    cb.current?.();
  }, [controller]);

  useEffect(() => {
    if (mode.kind !== "time") return;
    let t = 0;
    const step = () => {
      const left = mode.endsAt - Date.now();
      setRemaining(Math.max(0, Math.ceil(left / 1000)));
      if (left <= 0) return sleep();
      controller.setFade(left < fadeSeconds * 1000 ? left / (fadeSeconds * 1000) : 1);
      t = window.setTimeout(step, left < fadeSeconds * 1000 + 1000 ? 100 : Math.min(1000, left - fadeSeconds * 1000));
    };
    step();
    return () => window.clearTimeout(t);
  }, [mode, controller, fadeSeconds, sleep]);

  useEffect(() => {
    if (mode.kind !== "track") return;
    return controller.onTick(({ time, duration }) => {
      if (!Number.isFinite(duration) || duration <= 0) return;
      const left = duration - time;
      controller.setFade(left < fadeSeconds ? Math.max(0, left / fadeSeconds) : 1);
      if (left <= 0.3) sleep();
    });
  }, [mode, controller, fadeSeconds, sleep]);

  const cancel = useCallback(() => {
    controller.setFade(1);
    setMode({ kind: "off" });
    setRemaining(null);
  }, [controller]);
  const start = useCallback((minutes: number) => {
    controller.setFade(1);
    setMode({ kind: "time", minutes, endsAt: Date.now() + minutes * 60000 });
  }, [controller]);
  const startEndOfTrack = useCallback(() => {
    controller.setFade(1);
    setRemaining(null);
    setMode({ kind: "track" });
  }, [controller]);
  useEffect(() => () => controller.setFade(1), [controller]);
  return { mode, remaining, start, startEndOfTrack, cancel };
}

const presetLabel = (m: number) => (m < 1 ? spokenTime(Math.round(m * 60)) : m === 60 ? "1 hour" : `${m} minutes`);

/** Props for `SleepTimer`. */
export interface SleepTimerProps {
  /** The media element, a ref to it, or a `MediaController`. */
  media?: MediaInput;
  /** Preset lengths in minutes. Default [15, 30, 45, 60]. */
  presets?: number[];
  /** Offer "End of track". Default true. */
  endOfTrack?: boolean;
  /** Offer a custom number of minutes. Default true. */
  custom?: boolean;
  /** Seconds of fade-out before pausing. Default 10. */
  fadeSeconds?: number;
  /** Called when the timer pauses playback. */
  onSleep?: () => void;
  /** Extra class on the trigger button. */
  className?: string;
}

/**
 * Sleep timer button: presets, End of track and a custom length; the button shows the countdown;
 * the last seconds fade out gently before pausing. Turn off from the same menu.
 */
export function SleepTimer({ media, presets = [15, 30, 45, 60], endOfTrack = true, custom = true, fadeSeconds = 10, onSleep, className }: SleepTimerProps) {
  const c = useMediaController(media);
  const [ended, setEnded] = useState(false);
  const timer = useSleepTimer(c, {
    fadeSeconds,
    onSleep: () => {
      setEnded(true);
      onSleep?.();
    },
  });
  const [open, setOpen] = useState(false);
  const [mins, setMins] = useState("20");
  const [err, setErr] = useState("");
  const fieldId = useId();
  const errId = useId();
  const { mode, remaining } = timer;
  const active = mode.kind !== "off";
  useEffect(() => {
    if (!ended) return;
    const t = window.setTimeout(() => setEnded(false), 4000);
    return () => window.clearTimeout(t);
  }, [ended]);

  const minutesLeft = remaining != null ? Math.ceil(remaining / 60) : null;
  const name = mode.kind === "track" ? "Sleep timer: end of track" : minutesLeft != null ? `Sleep timer: ${minutesLeft <= 1 && remaining! < 60 ? "less than a minute" : `${minutesLeft} minutes`} left` : "Sleep timer";

  const pick = (fn: () => void) => {
    fn();
    setEnded(false);
    setOpen(false);
  };
  const content = (
    <div className="lkm-sleep" role="group" aria-label="Sleep timer">
      <p className="lkm-sleep__h">Stop playing in</p>
      <ul className="lkm-sleep__list">
        {presets.map((m) => {
          const on = mode.kind === "time" && mode.minutes === m;
          return (
            <li key={m}>
              <button type="button" className="lkm-sleep__opt" aria-pressed={on} onClick={() => pick(() => timer.start(m))}>
                {presetLabel(m)}
                {on && <MediaIcon name="check" size={18} />}
              </button>
            </li>
          );
        })}
        {endOfTrack && (
          <li>
            <button type="button" className="lkm-sleep__opt" aria-pressed={mode.kind === "track"} onClick={() => pick(() => timer.startEndOfTrack())}>
              End of track
              {mode.kind === "track" && <MediaIcon name="check" size={18} />}
            </button>
          </li>
        )}
      </ul>
      {custom && (
        <form
          className="lkm-sleep__custom"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(mins);
            if (!Number.isFinite(n) || n < 1 || n > 600) {
              setErr("Enter 1 to 600 minutes.");
              return;
            }
            setErr("");
            pick(() => timer.start(Math.round(n)));
          }}
        >
          <label htmlFor={fieldId}>Custom</label>
          <input id={fieldId} type="number" inputMode="numeric" min={1} max={600} value={mins} onChange={(e) => setMins(e.target.value)} aria-invalid={!!err || undefined} aria-describedby={err ? errId : undefined} />
          <span aria-hidden="true">min</span>
          <button type="submit" className="lkm-sleep__start">Start</button>
          {err && <span id={errId} className="lkm-sleep__err" role="alert">{err}</span>}
        </form>
      )}
      {active && (
        <button type="button" className="lkm-sleep__off" onClick={() => pick(timer.cancel)}>
          Turn off timer
        </button>
      )}
    </div>
  );
  return (
    <>
      <Popover open={open} onOpenChange={setOpen} content={content} align="end" label="Sleep timer">
        <button type="button" className={cx("lkm-sleepbtn", className)} data-on={active || undefined}>
          <span className="lk-sr-only">{name}</span>
          <MediaIcon name="moon" size={20} />
          {mode.kind === "time" && remaining != null && <span className="lkm-sleepbtn__t" aria-hidden="true">{formatTime(remaining)}</span>}
          {mode.kind === "track" && <span className="lkm-sleepbtn__t" aria-hidden="true">End</span>}
        </button>
      </Popover>
      <span className="lk-sr-only" role="status">{ended ? "Sleep timer ended. Paused." : ""}</span>
    </>
  );
}
