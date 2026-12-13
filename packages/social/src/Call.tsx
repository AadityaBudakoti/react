import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode, RefObject } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useSpring, useTransform } from "motion/react";
import type { MotionValue } from "motion/react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { Avatar } from "./Avatar";
import type { SocialPerson } from "./Avatar";
import { Icon } from "./icons";
import type { IconName } from "./icons";
import { Pressable } from "./Press";
import { ActionSheet } from "./Nav";
import type { ActionSheetAction } from "./Nav";
import { formatDuration, shortTime } from "./format";
import { capturePointer, haptic } from "./haptics";
import "./call.css";

/* ================================================================== types */

export type CallKind = "audio" | "video";
/** Lifecycle of one call, as the UI shows it. */
export type CallState = "outgoing" | "ringing" | "connecting" | "active" | "reconnecting" | "onHold" | "ended";
export type CallEndReason = "hungUp" | "remoteHungUp" | "declined" | "busy" | "noAnswer" | "failed";
export type AudioRoute = "phone" | "speaker" | "headphones" | "bluetooth";
export type ConnectionLevel = "good" | "fair" | "poor" | "lost";

const END_TEXT: Record<CallEndReason, string> = {
  hungUp: "Call ended",
  remoteHungUp: "Call ended",
  declined: "Declined",
  busy: "Busy",
  noAnswer: "No answer",
  failed: "Call failed",
};

/* ================================================================== hooks */

/** Seconds since `startedAt`, ticking on the second boundary. Null until mounted (no SSR mismatch). */
export function useCallSeconds(startedAt: number | undefined, running = true): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (startedAt == null) return;
    setNow(Date.now());
    if (!running) return;
    let t = 0;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      // Align to the next whole second of the call, so 0:59 → 1:00 lands on time.
      t = window.setTimeout(tick, 1000 - ((n - startedAt) % 1000) + 5);
    };
    t = window.setTimeout(tick, 1000 - ((Date.now() - startedAt) % 1000) + 5);
    return () => window.clearTimeout(t);
  }, [startedAt, running]);
  if (startedAt == null || now == null) return null;
  return Math.max(0, Math.floor((now - startedAt) / 1000));
}

/**
 * Live microphone/remote audio level (0–1) from a MediaStream, as a motion value
 * (no React re-render per frame). Stays at 0 without a stream or audio track.
 */
export function useAudioLevel(stream: MediaStream | null | undefined): MotionValue<number> {
  const level = useMotionValue(0);
  useEffect(() => {
    if (!stream || typeof window === "undefined" || !stream.getAudioTracks().length) {
      level.set(0);
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    let ctx: AudioContext;
    try {
      ctx = new AC();
    } catch {
      return;
    }
    const src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    an.smoothingTimeConstant = 0.6;
    src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    let raf = 0;
    let smooth = 0;
    const loop = () => {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i]! - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / buf.length);
      // Speech sits around 0.02–0.2 RMS; map to 0–1 with a soft knee.
      const target = Math.min(1, Math.max(0, (rms - 0.015) * 6));
      smooth += (target - smooth) * (target > smooth ? 0.5 : 0.12);
      level.set(smooth);
      raf = requestAnimationFrame(loop);
    };
    void ctx.resume().catch(() => undefined);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      src.disconnect();
      void ctx.close().catch(() => undefined);
      level.set(0);
    };
  }, [stream, level]);
  return level;
}

/**
 * Show/hide for call chrome (top bar + controls) during video. Hides after
 * `delay` ms of no input, but never while focus is inside `keepWhileFocusIn`
 * (keyboard and screen-reader users) or while `enabled` is false.
 */
export function useCallChrome(rootRef: RefObject<HTMLElement | null>, { enabled = true, delay = 4000 }: { enabled?: boolean; delay?: number } = {}) {
  const [visible, setVisible] = useState(true);
  const timer = useRef(0);
  /** Last input inside the call was the keyboard (Tab, arrows, shortcuts). */
  const keyboard = useRef(false);
  const schedule = useCallback(() => {
    window.clearTimeout(timer.current);
    if (!enabled) return;
    timer.current = window.setTimeout(() => {
      const root = rootRef.current;
      const active = typeof document !== "undefined" ? document.activeElement : null;
      // Keep the controls while a control has keyboard focus.
      const kbFocus = !!active && (keyboard.current || active.matches(":focus-visible"));
      if (root && active && active !== root && root.contains(active) && kbFocus) return schedule();
      setVisible(false);
    }, delay);
  }, [enabled, delay, rootRef]);
  const show = useCallback(() => {
    setVisible(true);
    schedule();
  }, [schedule]);
  const toggle = useCallback(() => {
    setVisible((v) => {
      if (!v) schedule();
      else window.clearTimeout(timer.current);
      return !v;
    });
  }, [schedule]);
  useEffect(() => {
    if (!enabled) {
      window.clearTimeout(timer.current);
      setVisible(true);
      return;
    }
    schedule();
    const root = rootRef.current;
    if (!root) return;
    const onKey = () => {
      keyboard.current = true;
      show();
    };
    const onFocus = () => show();
    const onPointer = () => (keyboard.current = false);
    root.addEventListener("keydown", onKey);
    root.addEventListener("focusin", onFocus);
    root.addEventListener("pointerdown", onPointer);
    return () => {
      window.clearTimeout(timer.current);
      root.removeEventListener("keydown", onKey);
      root.removeEventListener("focusin", onFocus);
      root.removeEventListener("pointerdown", onPointer);
    };
  }, [enabled, schedule, show, rootRef]);
  return { visible, show, toggle };
}

/** Sets the inert attribute (works on React 18 and 19). */
function useInert(ref: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (on) el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  }, [ref, on]);
}

/* ================================================================== 1. control button */

export interface CallControlButtonProps {
  /** Icon name from the social icon set. */
  icon: IconName;
  /** Icon while `active` (e.g. micOff). Defaults to `icon`. */
  activeIcon?: IconName;
  /** Visible label under the button, and its accessible name. */
  label: string;
  /** Shorter visible text when the accessible name is longer (e.g. "Car audio" for "Audio: Car audio"). */
  caption?: string;
  /** Toggle state. Leave undefined for a plain (non-toggle) button. */
  active?: boolean;
  /** Called when the button is pressed (not while `unavailable`). */
  onClick?: () => void;
  /**
   * Old name for `onClick`; still works.
   * @deprecated Use `onClick`.
   */
  onPress?: () => void;
  /** Present but unusable (e.g. "Camera access is off"). Still focusable so the reason can be read. */
  unavailable?: string;
  /** Called when an `unavailable` control is pressed (e.g. open settings to explain). */
  onUnavailablePress?: () => void;
  /** "glass" over video/blur (default), "plain" on a normal surface. */
  variant?: "glass" | "plain";
  /**
   * Old name for `variant`; still works.
   * @deprecated Use `variant` (`tone` is for colours).
   */
  tone?: "glass" | "plain";
  /** Diameter of the round button in px. Default 64. */
  size?: number;
  /** Hide the visible label (still announced). */
  hideLabel?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Round call control: frosted when off, solid white when on (iOS), with a label
 * underneath. Toggles expose aria-pressed. Unavailable controls stay focusable
 * and explain why.
 */
export function CallControlButton({ icon, activeIcon, label, caption, active, onClick, onPress: onPressDeprecated, unavailable, onUnavailablePress, variant, tone: toneDeprecated, size = 64, hideLabel, className }: CallControlButtonProps) {
  const onPress = onClick ?? onPressDeprecated;
  const tone = variant ?? toneDeprecated ?? "glass";
  const descId = useId();
  return (
    <span className={cx("lks-cbtn", className)} data-tone={tone} style={{ ["--cb" as string]: `${size}px` }}>
      <Pressable
        className="lks-cbtn__btn"
        aria-label={label}
        aria-pressed={active === undefined ? undefined : active}
        aria-disabled={unavailable ? true : undefined}
        aria-describedby={unavailable ? descId : undefined}
        data-on={active || undefined}
        data-unavailable={unavailable ? "" : undefined}
        magnetic={!unavailable}
        hapticKind={unavailable ? false : "light"}
        pressScale={0.92}
        onClick={() => (unavailable ? onUnavailablePress?.() : onPress?.())}
      >
        <Icon name={active && activeIcon ? activeIcon : icon} filled={!!active && !activeIcon} size={Math.round(size * 0.44)} strokeWidth={2} />
        {unavailable && <span className="lks-cbtn__warn" aria-hidden="true">!</span>}
      </Pressable>
      {!hideLabel && (
        <span className="lks-cbtn__label" aria-hidden="true">
          {caption ?? label}
        </span>
      )}
      {unavailable && (
        <span id={descId} className="lk-sr-only">
          {unavailable}
        </span>
      )}
    </span>
  );
}

/* ================================================================== 2. action button */

export type CallActionKind = "end" | "accept" | "acceptVideo" | "decline" | "redial";
const ACTION: Record<CallActionKind, { icon: IconName; label: string; haptic: "heavy" | "medium" | "success" }> = {
  end: { icon: "phoneDown", label: "End", haptic: "heavy" },
  decline: { icon: "phoneDown", label: "Decline", haptic: "heavy" },
  accept: { icon: "phone", label: "Accept", haptic: "success" },
  acceptVideo: { icon: "video", label: "Accept", haptic: "success" },
  redial: { icon: "phone", label: "Call again", haptic: "medium" },
};

export interface CallActionButtonProps {
  /** Which button: "end", "decline", "accept" or "acceptVideo"; sets colour, icon and default label. */
  kind: CallActionKind;
  /** Visible label. Defaults by kind ("End", "Accept"…). */
  label?: string;
  /** Full accessible name when the short label isn't enough ("Accept video call from Mira"). */
  accessibleLabel?: string;
  /** Called when the button is pressed. */
  onClick?: () => void;
  /**
   * Old name for `onClick`; still works.
   * @deprecated Use `onClick`.
   */
  onPress?: () => void;
  /** Diameter of the round button in px. Default 72. */
  size?: number;
  /** Disables the control: not focusable or clickable, shown dimmed. */
  disabled?: boolean;
  /** Hide the visible label (still announced). */
  hideLabel?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** The red End/Decline and green Accept buttons. */
export function CallActionButton({ kind, label, accessibleLabel, onClick, onPress: onPressDeprecated, size = 72, disabled, hideLabel, className }: CallActionButtonProps) {
  const onPress = onClick ?? onPressDeprecated ?? (() => {});
  const a = ACTION[kind];
  const text = label ?? a.label;
  return (
    <span className={cx("lks-cbtn lks-cact", className)} data-kind={kind} style={{ ["--cb" as string]: `${size}px` }}>
      <Pressable className="lks-cbtn__btn" aria-label={accessibleLabel ?? text} hapticKind={a.haptic} pressScale={0.9} disabled={disabled} onClick={onPress}>
        <Icon name={a.icon} filled size={Math.round(size * 0.44)} strokeWidth={2.4} />
      </Pressable>
      {!hideLabel && (
        <span className="lks-cbtn__label" aria-hidden="true">
          {text}
        </span>
      )}
    </span>
  );
}

/* ================================================================== 3. tray */

export interface CallControlsTrayProps {
  /** The call control buttons, in order. */
  children: ReactNode;
  /** Slide away (video chrome hidden). Hidden trays are inert. */
  hidden?: boolean;
  /** "grid" = 3-column phone-call grid; "row" = single row (video). */
  layout?: "grid" | "row";
  /** Accessible name of the toolbar. Default "Call controls". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Frosted tray that groups call controls. Becomes inert while hidden. */
export function CallControlsTray({ children, hidden, layout = "row", label = "Call controls", className }: CallControlsTrayProps) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  useInert(ref, !!hidden);
  return (
    <motion.div
      ref={ref}
      role="toolbar"
      aria-label={label}
      aria-hidden={hidden || undefined}
      className={cx("lks-ctray", className)}
      data-layout={layout}
      initial={false}
      animate={hidden ? (reduced ? { opacity: 0 } : { opacity: 0, y: 40 }) : { opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0.15 } : { type: "spring", stiffness: 380, damping: 34 }}
      onKeyDown={(e) => {
        // Roving arrows across the tray (Tab still works too).
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
        const btns = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
        const i = btns.indexOf(document.activeElement as HTMLButtonElement);
        if (i < 0) return;
        e.preventDefault();
        const rtl = getComputedStyle(ref.current!).direction === "rtl";
        const step = (e.key === "ArrowRight") !== rtl ? 1 : -1;
        const next = e.key === "Home" ? 0 : e.key === "End" ? btns.length - 1 : (i + step + btns.length) % btns.length;
        btns[next]?.focus();
      }}
    >
      {children}
    </motion.div>
  );
}

/* ================================================================== 4. status / timer */

export interface CallStatusProps {
  /** Call state: ringing, connecting, active, on hold, reconnecting or ended. */
  state: CallState;
  /** When the call connected (ms). Drives the timer. */
  startedAt?: number;
  /** Why an ended call ended (declined, missed, busy, failed…); worded for the status line. */
  endReason?: CallEndReason;
  /** "audio" or "video"; changes the wording ("Calling…" / "Video calling…"). */
  kind?: CallKind;
  /** Extra text after the time, e.g. "Mobile" or "Moments Audio". */
  detail?: string;
  /** Extra class on the root element. */
  className?: string;
}

function stateText(state: CallState, kind: CallKind, endReason?: CallEndReason) {
  switch (state) {
    case "outgoing":
      return "Calling…";
    case "ringing":
      return "Ringing…";
    case "connecting":
      return "Connecting…";
    case "reconnecting":
      return "Reconnecting…";
    case "onHold":
      return "On hold";
    case "ended":
      return END_TEXT[endReason ?? "hungUp"];
    default:
      return kind === "video" ? "Video call" : "Call";
  }
}

const spokenDuration = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const part = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  return [h && part(h, "hour"), (h || m) && part(m, "minute"), part(r, "second")].filter(Boolean).join(" ");
};

/**
 * "Calling…", "Ringing…", the running time ("4:12", "1:02:09"), "Reconnecting…",
 * or the end reason. State changes are announced politely; the ticking time is
 * not (it would talk over the call) but is available as a timer.
 */
export function CallStatus({ state, startedAt, endReason, kind = "audio", detail, className }: CallStatusProps) {
  const running = state === "active" || state === "reconnecting" || state === "onHold";
  const secs = useCallSeconds(startedAt, running);
  const [finalSecs, setFinalSecs] = useState<number | null>(null);
  const lastSecs = useRef<number | null>(null);
  if (secs != null && running) lastSecs.current = secs;
  useEffect(() => {
    if (state === "ended") setFinalSecs(lastSecs.current);
    else setFinalSecs(null);
  }, [state]);
  const showTime = state === "active" && secs != null;
  const text = stateText(state, kind, endReason);
  return (
    <p className={cx("lks-cstatus", className)} data-state={state}>
      {/* Visible line */}
      <span className="lks-cstatus__line" aria-hidden="true">
        {showTime ? <span className="lks-cstatus__time">{formatDuration(secs)}</span> : <span>{text}</span>}
        {state === "ended" && finalSecs != null && finalSecs > 0 && <span className="lks-cstatus__time"> · {formatDuration(finalSecs)}</span>}
        {detail && <span className="lks-cstatus__detail"> · {detail}</span>}
      </span>
      {/* Screen readers: state changes are announced, the clock is a silent timer. */}
      <span className="lk-sr-only" role="status">
        {state === "active" ? (kind === "video" ? "Video call connected" : "Call connected") : text}
        {state === "ended" && finalSecs ? `, ${spokenDuration(finalSecs)}` : ""}
      </span>
      {showTime && (
        <span className="lk-sr-only" role="timer" aria-live="off">
          Call duration {spokenDuration(secs)}
        </span>
      )}
    </p>
  );
}

/* ================================================================== 5. audio route */

const ROUTE: Record<AudioRoute, { label: string; icon: IconName }> = {
  phone: { label: "iPhone", icon: "phone" },
  speaker: { label: "Speaker", icon: "speaker" },
  headphones: { label: "Headphones", icon: "headphones" },
  bluetooth: { label: "Bluetooth", icon: "bluetooth" },
};

export interface AudioRouteSheetProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** The route audio plays through now (ticked). */
  value: AudioRoute;
  /** Called with the route the user picks. */
  onValueChange?: (route: AudioRoute) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (route: AudioRoute) => void;
  /** Routes to offer, in order (phone, speaker, bluetooth, headphones…). */
  available: AudioRoute[];
  /** Device names, e.g. { bluetooth: "Car audio", phone: "This phone" }. */
  names?: Partial<Record<AudioRoute, string>>;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Choose where call audio plays. Built on ActionSheet; the current route is ticked. */
export function AudioRouteSheet({ open, onOpenChange, value, onValueChange, onChange: onChangeDeprecated, available, names, contained, className }: AudioRouteSheetProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const actions: ActionSheetAction[] = available.map((r) => ({
    label: names?.[r] ?? ROUTE[r].label,
    icon: ROUTE[r].icon,
    checked: r === value,
    onSelect: () => onChange(r),
  }));
  return <ActionSheet className={className} open={open} onOpenChange={onOpenChange} title="Audio output" actions={actions} contained={contained} />;
}

export interface AudioRouteButtonProps extends Omit<AudioRouteSheetProps, "open" | "onOpenChange"> {
  /** "glass" over video/blur (default), "plain" on a normal surface. */
  variant?: CallControlButtonProps["variant"];
  /**
   * Old name for `variant`; still works.
   * @deprecated Use `variant`.
   */
  tone?: CallControlButtonProps["variant"];
  /** Diameter of the round button in px. Default 64. */
  size?: number;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * The "Speaker" control. With only phone + speaker it toggles; with headphones or
 * Bluetooth connected it opens the route sheet and shows the current device (iOS).
 */
export function AudioRouteButton({ value, onValueChange, onChange: onChangeDeprecated, available, names, contained, variant, tone, size, className }: AudioRouteButtonProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const [open, setOpen] = useState(false);
  const simple = available.every((r) => r === "phone" || r === "speaker");
  const label = simple ? "Speaker" : names?.[value] ?? ROUTE[value].label;
  return (
    <>
      <CallControlButton className={className}
        icon={simple ? "speaker" : ROUTE[value].icon}
        label={simple ? "Speaker" : `Audio output: ${label}`}
        caption={label}
        active={simple ? value === "speaker" : value !== "phone"}
        variant={variant ?? tone}
        size={size}
        onClick={() => (simple ? onChange(value === "speaker" ? "phone" : "speaker") : setOpen(true))}
      />
      {!simple && <AudioRouteSheet open={open} onOpenChange={setOpen} value={value} onValueChange={onChange} available={available} names={names} contained={contained} />}
    </>
  );
}

/* ================================================================== 6. connection quality */

const BARS: Record<ConnectionLevel, number> = { good: 4, fair: 3, poor: 1, lost: 0 };
const QUALITY_TEXT: Record<ConnectionLevel, string> = { good: "Good connection", fair: "Fair connection", poor: "Poor connection", lost: "No connection" };

export interface ConnectionQualityProps {
  /** Signal level: "good", "fair", "poor" or "lost". */
  level: ConnectionLevel;
  /** Show the level as text next to the bars (always announced). */
  showLabel?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

export function ConnectionQuality({ level, showLabel, className }: ConnectionQualityProps) {
  const n = BARS[level];
  return (
    <span className={cx("lks-cq", className)} data-level={level} role="img" aria-label={QUALITY_TEXT[level]}>
      <svg viewBox="0 0 17 12" width="17" height="12" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={i * 4.4} y={9 - i * 3} width="3" height={3 + i * 3} rx="1" data-on={i < n || undefined} />
        ))}
      </svg>
      {showLabel && <span aria-hidden="true">{QUALITY_TEXT[level]}</span>}
    </span>
  );
}

export interface CallNoticeProps {
  /** The message. */
  children: ReactNode;
  /** Icon before the message. */
  icon?: IconName;
  /** "warning" (amber) or "neutral". */
  tone?: "neutral" | "warning";
  /** Optional button at the end, e.g. `{ label: "Turn on", onPress }`. */
  action?: { label: string; onPress: () => void };
  /** Called when the user dismisses it. */
  onDismiss?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Small pill banner over the call ("Poor connection", "You're sharing your screen"). Announced politely. */
export function CallNotice({ children, icon = "alert", tone = "neutral", action, onDismiss, className }: CallNoticeProps) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={cx("lks-cnotice", className)}
      data-tone={tone}
      role="status"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
    >
      <Icon name={icon} size={16} strokeWidth={2.2} />
      <span className="lks-cnotice__text">{children}</span>
      {action && (
        <button type="button" className="lks-cnotice__act" onClick={action.onPress}>
          {action.label}
        </button>
      )}
      {onDismiss && (
        <button type="button" className="lks-cnotice__x" aria-label="Dismiss" onClick={onDismiss}>
          <Icon name="close" size={14} strokeWidth={2.4} />
        </button>
      )}
    </motion.div>
  );
}

/* ================================================================== 7. speaking ring */

export interface SpeakingRingProps {
  /** 0–1. A number, or a motion value (e.g. from useAudioLevel) for per-frame updates without re-renders. */
  level?: number | MotionValue<number>;
  /** What the ring surrounds (usually an Avatar). */
  children: ReactNode;
  /** Diameter of the child (px); the ring sits just outside it. */
  size: number;
  /** Any CSS colour for the ring. Defaults to the green speaking colour. */
  color?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A soft ring that swells with voice level around an avatar or tile. With reduced
 * motion it's a steady ring that appears while speaking. Purely visual.
 */
export function SpeakingRing({ level = 0, children, size, color = "#30d158", className }: SpeakingRingProps) {
  const reduced = useReducedMotion();
  const local = useMotionValue(typeof level === "number" ? level : 0);
  const src = typeof level === "number" ? local : level;
  useEffect(() => {
    if (typeof level === "number") local.set(level);
  }, [level, local]);
  const smooth = useSpring(src, { stiffness: 300, damping: 24, mass: 0.5 });
  const scale = useTransform(smooth, [0, 1], [1, 1.22]);
  const opacity = useTransform(smooth, [0, 0.06, 1], [0, 0.55, 0.95]);
  const outer = useTransform(smooth, [0, 1], [1, 1.42]);
  const outerOpacity = useTransform(smooth, [0, 0.15, 1], [0, 0.12, 0.32]);
  const [on, setOn] = useState(false);
  useMotionValueEvent(src, "change", (v) => reduced && setOn(v > 0.12));
  return (
    <span className={cx("lks-sring", className)} style={{ width: size, height: size, ["--sr" as string]: color }}>
      {reduced ? (
        <span className="lks-sring__ring" data-static="" style={{ opacity: on ? 1 : 0 }} aria-hidden="true" />
      ) : (
        <>
          <motion.span className="lks-sring__ring lks-sring__ring--outer" style={{ scale: outer, opacity: outerOpacity }} aria-hidden="true" />
          <motion.span className="lks-sring__ring" style={{ scale, opacity }} aria-hidden="true" />
        </>
      )}
      {children}
    </span>
  );
}

/* ================================================================== media */

export interface CallVideoProps {
  /** A real MediaStream (WebRTC / getUserMedia). */
  stream?: MediaStream | null;
  /** Shown when there's no stream (demo scenes, a paused frame). */
  fallback?: ReactNode;
  /** Mirror (self-view). */
  mirror?: boolean;
  /** Mute playback (always true for your own camera to avoid echo). */
  muted?: boolean;
  /** "cover" fills the frame; "contain" for screen shares. */
  fit?: "cover" | "contain";
  /** Extra class on the root element. */
  className?: string;
}

/** A <video> bound to a MediaStream, or a fallback node. Decorative to screen readers. */
export function CallVideo({ stream, fallback, mirror, muted = true, fit = "cover", className }: CallVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.srcObject = stream ?? null;
    if (stream) void v.play().catch(() => undefined);
  }, [stream]);
  return (
    <span className={cx("lks-cvideo", className)} data-mirror={mirror || undefined} aria-hidden="true">
      {stream ? <video ref={ref} autoPlay playsInline muted={muted} style={{ objectFit: fit }} /> : fallback}
    </span>
  );
}

export interface CallBackdropProps {
  /** Whose photo or colour fills the backdrop (blurred). */
  person: SocialPerson;
  /** How much to darken it, 0–1, so white text reads. Default 0.35. */
  dim?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** Blurred backdrop built from the person (photo or colour). Solid with Reduce Transparency. */
export function CallBackdrop({ person, dim = 0.35, className }: CallBackdropProps) {
  const color = person.color ?? "#3a3a3c";
  return (
    <span className={cx("lks-cbackdrop", className)} aria-hidden="true" style={{ ["--cb-c" as string]: color, ["--cb-dim" as string]: dim }}>
      {person.avatar ? <img src={person.avatar} alt="" loading="lazy" decoding="async" draggable={false} /> : <span className="lks-cbackdrop__wash" />}
    </span>
  );
}

/* ================================================================== keypad */

const KEYS: Array<[string, string]> = [
  ["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"], ["*", ""], ["0", "+"], ["#", ""],
];

export interface CallKeypadProps {
  /** Digits typed so far (shown above the keys). */
  value: string;
  /** Called with each key pressed ("0"–"9", "*", "#"); also send it as DTMF. */
  onDigit: (d: string) => void;
  /** Called by the Hide button. */
  onHide: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** In-call keypad (tones for menus). Accepts typed digits too. */
export function CallKeypad({ value, onDigit, onHide, className }: CallKeypadProps) {
  const reduced = useReducedMotion();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, []);
  return (
    <motion.div
      className={cx("lks-ckeypad", className)}
      role="group"
      aria-label="Keypad"
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      onKeyDown={(e) => {
        if (/^[0-9*#]$/.test(e.key)) {
          e.preventDefault();
          haptic("selection");
          onDigit(e.key);
        } else if (e.key === "Escape") {
          e.stopPropagation();
          onHide();
        }
      }}
    >
      <output className="lks-ckeypad__value" aria-live="polite" aria-label="Entered digits">
        {value.slice(-18)}
      </output>
      <div className="lks-ckeypad__grid">
        {KEYS.map(([d, l], i) => (
          <Pressable
            key={d}
            ref={i === 0 ? first : undefined}
            className="lks-ckey"
            aria-label={d === "*" ? "Star" : d === "#" ? "Pound" : undefined}
            hapticKind="selection"
            pressScale={0.92}
            onClick={() => onDigit(d)}
          >
            {/* Digits are named by their visible text ("2 ABC"), as VoiceOver reads the phone keypad. */}
            <span className="lks-ckey__d">{d}</span>
            {l && <span className="lks-ckey__l"> {l}</span>}
          </Pressable>
        ))}
      </div>
      <button type="button" className="lks-ckeypad__hide" onClick={onHide}>
        Hide
      </button>
    </motion.div>
  );
}

/* ================================================================== 8. incoming */

export interface IncomingCallScreenProps {
  /** Who is calling. */
  caller: SocialPerson;
  /** "audio" or "video" call. */
  kind?: CallKind;
  /** Small line under the name ("Moments Audio", "Mobile"). */
  subtitle?: string;
  /** Called when the call is answered (button, slide or keyboard). */
  onAccept: () => void;
  /** Called when the call is declined. */
  onDecline: () => void;
  /** "buttons" (unlocked phone) or "slide" (lock screen). */
  answerStyle?: "buttons" | "slide";
  /** Ready replies for "Message". Leave out to hide the button. */
  quickReplies?: string[];
  /** Called with a quick reply (null for "Custom…"); shows the Message button when passed. */
  onMessage?: (text: string | null) => void;
  /** Reminder options for "Remind me". Leave out to hide the button. */
  reminders?: string[];
  /** Called with the chosen reminder ("In 1 hour"…); shows the Remind Me button when passed. */
  onRemind?: (option: string) => void;
  /** Group call: other people in it. */
  others?: SocialPerson[];
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Full-screen incoming call: blurred backdrop from the caller, gently pulsing
 * avatar, Accept/Decline (or slide to answer), Message and Remind Me. It's an
 * alertdialog; focus starts on the answer control.
 */
export function IncomingCallScreen({
  caller,
  kind = "audio",
  subtitle,
  onAccept,
  onDecline,
  answerStyle = "buttons",
  quickReplies,
  onMessage,
  reminders,
  onRemind,
  others,
  className,
}: IncomingCallScreenProps) {
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const [sheet, setSheet] = useState<"message" | "remind" | null>(null);
  const titleId = useId();
  const what = kind === "video" ? "video call" : "call";
  const groupText = others?.length ? ` with ${others.length === 1 ? others[0]!.name : `${others.length} others`}` : "";
  useEffect(() => {
    const raf = requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("button[data-answer], [data-answer] button")?.focus({ preventScroll: true }));
    haptic("medium");
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div ref={root} className={cx("lks-call lks-incoming", className)} role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={`${titleId}-d`}>
      <CallBackdrop person={caller} />
      <div className="lks-incoming__top">
        <p className="lks-incoming__sub" id={`${titleId}-d`}>
          {subtitle ?? (kind === "video" ? "Video call" : "Audio call")}
          {groupText}
        </p>
        <h2 className="lks-call__name" id={titleId}>
          <span className="lk-sr-only">Incoming {what} from </span>
          {caller.name}
        </h2>
        <div className="lks-incoming__avatar">
          {!reduced && (
            <>
              <span className="lks-pulse" aria-hidden="true" />
              <span className="lks-pulse" style={{ animationDelay: "1s" }} aria-hidden="true" />
            </>
          )}
          <Avatar person={caller} size={132} />
        </div>
      </div>
      <div className="lks-incoming__bottom">
        {(quickReplies || reminders) && (
          <div className="lks-incoming__extras">
            {reminders && (
              <button type="button" className="lks-incoming__extra" onClick={() => setSheet("remind")}>
                <Icon name="clock" size={22} />
                Remind Me
              </button>
            )}
            {quickReplies && (
              <button type="button" className="lks-incoming__extra" onClick={() => setSheet("message")}>
                <Icon name="comment" size={22} />
                Message
              </button>
            )}
          </div>
        )}
        {answerStyle === "slide" ? (
          <SlideToAnswer label={`Slide to answer ${what} from ${caller.name}`} onAnswer={onAccept} onDecline={onDecline} />
        ) : (
          <div className="lks-incoming__actions">
            <CallActionButton kind="decline" accessibleLabel={`Decline ${what} from ${caller.name}`} onClick={onDecline} />
            <span data-answer="" style={{ display: "contents" }}>
              <CallActionButton kind={kind === "video" ? "acceptVideo" : "accept"} accessibleLabel={`Accept ${what} from ${caller.name}`} onClick={onAccept} />
            </span>
          </div>
        )}
      </div>
      <ActionSheet
        contained
        open={sheet === "message"}
        onOpenChange={(o) => !o && setSheet(null)}
        title={`Reply to ${caller.name}`}
        actions={[...(quickReplies ?? []).map((t) => ({ label: t, onSelect: () => onMessage?.(t) })), { label: "Custom…", onSelect: () => onMessage?.(null) }]}
      />
      <ActionSheet contained open={sheet === "remind"} onOpenChange={(o) => !o && setSheet(null)} title="Remind me" actions={(reminders ?? []).map((t) => ({ label: t, onSelect: () => onRemind?.(t) }))} />
    </div>
  );
}

/** Lock-screen slider. The knob is a real button: Enter/Space answers; Decline sits under it. */
function SlideToAnswer({ label, onAnswer, onDecline }: { label: string; onAnswer: () => void; onDecline: () => void }) {
  const reduced = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [range, setRange] = useState(0);
  const dragging = useRef<{ id: number; start: number; dir: 1 | -1 } | null>(null);
  const done = useRef(false);
  const fade = useTransform(x, (v) => 1 - Math.min(1, Math.abs(v) / Math.max(1, range * 0.6)));
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => setRange(Math.max(0, el.clientWidth - 72));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const answer = () => {
    if (done.current) return;
    done.current = true;
    haptic("success");
    onAnswer();
  };
  return (
    <div className="lks-slide">
      <div ref={track} className="lks-slide__track">
        <motion.span className="lks-slide__hint" aria-hidden="true" style={{ opacity: fade }} data-shimmer={reduced ? undefined : ""}>
          slide to answer
        </motion.span>
        <motion.button
          type="button"
          className="lks-slide__knob"
          data-answer=""
          aria-label={label}
          style={{ x }}
          onClick={(e) => {
            // Keyboard / screen reader activation (detail 0) answers straight away.
            if (e.detail === 0) answer();
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            const dir = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
            dragging.current = { id: e.pointerId, start: e.clientX - x.get(), dir };
            capturePointer(e.currentTarget, e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = dragging.current;
            if (!d || d.id !== e.pointerId) return;
            const raw = (e.clientX - d.start) * d.dir;
            x.set(Math.max(0, Math.min(range, raw)) * d.dir);
          }}
          onPointerUp={(e) => {
            const d = dragging.current;
            if (!d || d.id !== e.pointerId) return;
            dragging.current = null;
            if (Math.abs(x.get()) >= range * 0.86 && range > 0) {
              x.set(range * d.dir);
              answer();
            } else animate(x, 0, reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 32 });
          }}
          onPointerCancel={() => {
            dragging.current = null;
            animate(x, 0, { duration: 0.2 });
          }}
        >
          <Icon name="phone" filled size={28} />
        </motion.button>
      </div>
      <button type="button" className="lks-slide__decline" onClick={onDecline}>
        Decline
      </button>
    </div>
  );
}

/* ================================================================== 9. voice call */

export interface VoiceCallScreenProps {
  /** The person on the other end. */
  peer: SocialPerson;
  /** Call state; drives the status line and which controls show. */
  state: CallState;
  /** When the call connected (ms), for the running timer. */
  startedAt?: number;
  /** Why the call ended, once `state` is "ended". */
  endReason?: CallEndReason;
  /** Extra text after the status ("HD", "Wi-Fi"). */
  detail?: string;
  /** Whether your microphone is muted. */
  muted: boolean;
  /** Called with the new muted state (button or M key). */
  onMutedChange: (muted: boolean) => void;
  /** Current audio route. */
  route: AudioRoute;
  /** Called with the route the user picks. */
  onRouteChange: (r: AudioRoute) => void;
  /** Routes to offer. Default phone and speaker. */
  routes?: AudioRoute[];
  /** Device names per route, e.g. `{ bluetooth: "Car audio" }`. */
  routeNames?: Partial<Record<AudioRoute, string>>;
  /** Called by the red End button. */
  onEnd: () => void;
  /** Switch to video. Leave out to hide. */
  onVideo?: () => void;
  /** Shows Add and is called by it. */
  onAddPerson?: () => void;
  /** Keypad digits (tones). Leave out to hide the keypad button. */
  onDigit?: (d: string) => void;
  /** Collapse to the "return to call" bar. */
  onMinimize?: () => void;
  /** After a failed/unanswered/busy call. */
  onRedial?: () => void;
  /** After the call ended: shows a Close button and is called by it. */
  onClose?: () => void;
  /** Connection level; poor or lost shows a notice. */
  quality?: ConnectionLevel;
  /** Their voice level, 0–1 or a motion value. */
  peerLevel?: number | MotionValue<number>;
  /** Microphone permission denied. */
  micUnavailable?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Phone call screen: avatar with speaking ring, name, status/time, the 3×2 control grid. */
export function VoiceCallScreen(p: VoiceCallScreenProps) {
  const { peer, state, startedAt, endReason, detail, muted, onMutedChange, route, onRouteChange, routes = ["phone", "speaker"], routeNames, onEnd, onVideo, onAddPerson, onDigit, onMinimize, onRedial, onClose, quality, peerLevel, micUnavailable, className } = p;
  const [keypad, setKeypad] = useState(false);
  const [digits, setDigits] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);
  const ended = state === "ended";
  const canRedial = ended && endReason && ["busy", "noAnswer", "failed"].includes(endReason);
  return (
    <div ref={rootRef} className={cx("lks-call lks-acall", className)} data-state={state} role="region" aria-label={`Call with ${peer.name}`}>
      <CallBackdrop person={peer} dim={0.5} />
      <div className="lks-call__topbar">
        {onMinimize && !ended ? (
          <Pressable className="lks-call__icon" aria-label="Minimise call" onClick={onMinimize}>
            <Icon name="collapse" size={22} />
          </Pressable>
        ) : (
          <span />
        )}
        {quality && !ended && <ConnectionQuality level={quality} />}
      </div>
      <div className="lks-acall__head">
        {keypad ? (
          <h2 className="lks-call__name lks-call__name--sm">{peer.name}</h2>
        ) : (
          <>
            <SpeakingRing level={state === "active" ? peerLevel : 0} size={112}>
              <Avatar person={peer} size={112} />
            </SpeakingRing>
            <h2 className="lks-call__name">{peer.name}</h2>
          </>
        )}
        <CallStatus state={state} startedAt={startedAt} endReason={endReason} detail={detail} />
      </div>
      <AnimatePresence
        mode="wait"
        initial={false}
        onExitComplete={() => {
          // Keypad closed: put focus back on the button that opened it.
          if (!restoreFocus.current) return;
          restoreFocus.current = false;
          rootRef.current?.querySelector<HTMLElement>('[aria-label="Keypad"]')?.focus({ preventScroll: true });
        }}
      >
        {keypad && onDigit ? (
          <CallKeypad
            key="pad"
            value={digits}
            onDigit={(d) => {
              setDigits((s) => s + d);
              onDigit(d);
            }}
            onHide={() => {
              restoreFocus.current = true;
              setKeypad(false);
            }}
          />
        ) : canRedial ? (
          <motion.div key="redial" className="lks-acall__redial" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <CallActionButton kind="decline" label="Close" accessibleLabel="Close" onClick={() => onClose?.()} />
            <CallActionButton kind="redial" accessibleLabel={`Call ${peer.name} again`} onClick={() => onRedial?.()} />
          </motion.div>
        ) : (
          <motion.div key="grid" initial={false} animate={{ opacity: 1 }} className="lks-acall__controls">
            <CallControlsTray layout="grid">
              <AudioRouteButton value={route} onValueChange={onRouteChange} available={routes} names={routeNames} contained />
              {onVideo ? <CallControlButton icon="video" label="Video" onClick={onVideo} /> : <span />}
              <CallControlButton icon="mic" activeIcon="micOff" label="Mute" active={muted} unavailable={micUnavailable} onClick={() => onMutedChange(!muted)} />
              {onAddPerson ? <CallControlButton icon="userPlus" label="Add" onClick={onAddPerson} /> : <span />}
              <CallActionButton kind="end" accessibleLabel={`End call with ${peer.name}`} onClick={onEnd} disabled={ended} />
              {onDigit ? <CallControlButton icon="keypad" label="Keypad" onClick={() => setKeypad(true)} /> : <span />}
            </CallControlsTray>
          </motion.div>
        )}
      </AnimatePresence>
      {keypad && (
        <div className="lks-acall__padend">
          <CallActionButton kind="end" hideLabel accessibleLabel={`End call with ${peer.name}`} onClick={onEnd} />
        </div>
      )}
    </div>
  );
}

/* ================================================================== 10. video call */

export type PipCorner = "top-start" | "top-end" | "bottom-start" | "bottom-end";

export interface VideoCallScreenProps {
  /** The person on the other end. */
  peer: SocialPerson;
  /** You (for the camera-off tile). */
  self: SocialPerson;
  /** Call state; drives the status line and which controls show. */
  state: CallState;
  /** When the call connected (ms), for the running timer. */
  startedAt?: number;
  /** Why the call ended, once `state` is "ended". */
  endReason?: CallEndReason;
  /** Their camera stream (shown full screen). */
  remoteStream?: MediaStream | null;
  /** Your camera stream (the movable picture-in-picture). */
  localStream?: MediaStream | null;
  /** Demo/placeholder content for the remote feed when there's no stream. */
  remote?: ReactNode;
  /** Placeholder for your camera when there's no local stream. */
  local?: ReactNode;
  /** Replace the main stage entirely (e.g. a GroupCallGrid). */
  stage?: ReactNode;
  /** Whether your camera is on. */
  cameraOn: boolean;
  /** Called with the new camera state (button or V key). */
  onCameraChange: (on: boolean) => void;
  /** Whether your microphone is muted. */
  muted: boolean;
  /** Called with the new muted state (button or M key). */
  onMutedChange: (m: boolean) => void;
  /** They turned their camera off: shows their photo instead. */
  remoteCameraOff?: boolean;
  /** They muted: shows a muted badge. */
  remoteMuted?: boolean;
  /** Shows Flip camera and is called by it. */
  onFlip?: () => void;
  /** Whether you are sharing your screen. */
  screenSharing?: boolean;
  /** Shows Share screen and is called with the new state. */
  onScreenShareChange?: (on: boolean) => void;
  /** Current audio route. */
  route: AudioRoute;
  /** Called with the route the user picks. */
  onRouteChange: (r: AudioRoute) => void;
  /** Routes to offer. Default phone and speaker. */
  routes?: AudioRoute[];
  /** Device names per route, e.g. `{ bluetooth: "Car audio" }`. */
  routeNames?: Partial<Record<AudioRoute, string>>;
  /** Called by the red End button. */
  onEnd: () => void;
  /** Shows a Minimise button (back to the app with a return-to-call bar) and is called by it. */
  onMinimize?: () => void;
  /** Connection level; poor or lost shows a notice. */
  quality?: ConnectionLevel;
  /** Shown with a "Switch to audio" action when quality is poor. */
  onAudioOnly?: () => void;
  /** Why the camera can't be used ("Camera access is off"); the control stays focusable and says so. */
  cameraUnavailable?: string;
  /** Why the microphone can't be used; the control stays focusable and says so. */
  micUnavailable?: string;
  /** Title in the top bar for group calls ("Weekend crew · 6"). */
  title?: string;
  /** Auto-hide controls after this many ms (0 = never). */
  autoHide?: number;
  /** Extra class on the root element. */
  className?: string;
}

const CORNERS: PipCorner[] = ["top-start", "top-end", "bottom-start", "bottom-end"];
const cornerName = (c: PipCorner) => c.replace("-", " ").replace("start", "left").replace("end", "right");

/**
 * 1:1 (or group, via `stage`) video call. Tap to show/hide controls (they also
 * hide after a few seconds); drag your picture-in-picture to any corner, or move
 * it with the arrow keys; tap it to swap views. Keyboard: M mute, V camera.
 */
export function VideoCallScreen(p: VideoCallScreenProps) {
  const {
    peer, self, state, startedAt, endReason, remoteStream, localStream, remote, local, stage, cameraOn, onCameraChange, muted, onMutedChange, remoteCameraOff, remoteMuted, onFlip,
    screenSharing, onScreenShareChange, route, onRouteChange, routes = ["phone", "speaker"], routeNames, onEnd, onMinimize, quality, onAudioOnly, cameraUnavailable, micUnavailable, title, autoHide = 4000, className,
  } = p;
  const root = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const active = state === "active";
  const chrome = useCallChrome(root, { enabled: active && autoHide > 0 && !stage, delay: autoHide });
  const [corner, setCorner] = useState<PipCorner>("top-end");
  const [swapped, setSwapped] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  useEffect(() => setNoticeDismissed(false), [quality]);
  useInert(top, !chrome.visible);
  const remoteNode = remoteCameraOff ? (
    <span className="lks-vcall__off">
      <CallBackdrop person={peer} dim={0.55} />
      <Avatar person={peer} size={120} />
      <span className="lks-vcall__offtext">{peer.name.split(" ")[0]}’s camera is off</span>
    </span>
  ) : (
    <CallVideo stream={remoteStream} fallback={remote} muted={false} />
  );
  const localNode = cameraOn ? (
    <CallVideo stream={localStream} fallback={local} mirror muted />
  ) : (
    <span className="lks-vcall__selfoff">
      <Avatar person={self} size={44} />
      <Icon name="videoOff" size={18} />
    </span>
  );
  const pipIsSelf = !swapped;
  const keyShortcuts = (e: ReactKeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, [contenteditable='true']")) return;
    if (e.key === "m" || e.key === "M") {
      e.preventDefault();
      if (!micUnavailable) onMutedChange(!muted);
    } else if (e.key === "v" || e.key === "V") {
      e.preventDefault();
      if (!cameraUnavailable) onCameraChange(!cameraOn);
    }
  };
  return (
    <div
      ref={root}
      className={cx("lks-call lks-vcall", className)}
      data-state={state}
      data-chrome={chrome.visible ? "on" : "off"}
      role="region"
      aria-label={title ? `Group video call: ${title}` : `Video call with ${peer.name}`}
      aria-keyshortcuts="M V"
      onKeyDown={keyShortcuts}
    >
      <div
        className="lks-vcall__stage"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button, a, input, [role='button']")) return;
          chrome.toggle();
        }}
      >
        {stage ?? (swapped ? localNode : remoteNode)}
        {state === "reconnecting" && (
          <span className="lks-vcall__reconnect" aria-hidden="true">
            <span className="lks-spinner" />
            Reconnecting…
          </span>
        )}
        {remoteMuted && !stage && (
          <span className="lks-vcall__rmute">
            <Icon name="micOff" size={14} strokeWidth={2.2} />
            <span className="lk-sr-only">{peer.name} is muted</span>
          </span>
        )}
      </div>

      {!stage && state !== "ended" && (
        <PictureInPicture
          corner={corner}
          onCorner={(c) => {
            setCorner(c);
            setAnnounce(`Preview moved to ${cornerName(c)}`);
          }}
          trayUp={chrome.visible}
          label={pipIsSelf ? (cameraOn ? "Your camera" : "Your camera, off") : `${peer.name}’s camera`}
          onSwap={() => {
            setSwapped((s) => !s);
            setAnnounce(swapped ? `${peer.name} in the main view` : "You in the main view");
          }}
        >
          {swapped ? remoteNode : localNode}
        </PictureInPicture>
      )}
      <span className="lk-sr-only" aria-live="polite">{announce}</span>

      <motion.div ref={top} className="lks-vcall__top" initial={false} animate={{ opacity: chrome.visible ? 1 : 0, y: chrome.visible ? 0 : -16 }} transition={{ duration: 0.2 }} aria-hidden={!chrome.visible || undefined}>
        {onMinimize ? (
          <Pressable className="lks-call__icon" aria-label="Minimise call" onClick={onMinimize}>
            <Icon name="collapse" size={22} />
          </Pressable>
        ) : (
          <span />
        )}
        <div className="lks-vcall__title">
          <h2 className="lks-call__name lks-call__name--sm">{title ?? peer.name}</h2>
          <CallStatus state={state} startedAt={startedAt} endReason={endReason} kind="video" />
        </div>
        <span className="lks-vcall__topr">
          {quality && <ConnectionQuality level={quality} />}
          {onFlip && cameraOn && (
            <Pressable className="lks-call__icon" aria-label="Flip camera" onClick={onFlip}>
              <Icon name="cameraFlip" size={22} />
            </Pressable>
          )}
        </span>
      </motion.div>

      <div className="lks-vcall__notices">
        <AnimatePresence>
          {screenSharing && (
            <CallNotice key="share" icon="screenShare" action={onScreenShareChange ? { label: "Stop", onPress: () => onScreenShareChange(false) } : undefined}>
              You’re sharing your screen
            </CallNotice>
          )}
          {(quality === "poor" || quality === "lost") && active && !noticeDismissed && (
            <CallNotice key="q" tone="warning" icon="alert" action={onAudioOnly ? { label: "Audio only", onPress: onAudioOnly } : undefined} onDismiss={() => setNoticeDismissed(true)}>
              {quality === "lost" ? "Connection lost" : "Poor connection"}
            </CallNotice>
          )}
        </AnimatePresence>
      </div>

      <div className="lks-vcall__bottom">
        <CallControlsTray hidden={!chrome.visible} layout="row">
          <CallControlButton icon="video" activeIcon="videoOff" label="Camera off" active={!cameraOn} unavailable={cameraUnavailable} onClick={() => onCameraChange(!cameraOn)} size={52} hideLabel />
          <CallControlButton icon="mic" activeIcon="micOff" label="Mute" active={muted} unavailable={micUnavailable} onClick={() => onMutedChange(!muted)} size={52} hideLabel />
          <AudioRouteButton value={route} onValueChange={onRouteChange} available={routes} names={routeNames} contained size={52} />
          {onScreenShareChange && <CallControlButton icon="screenShare" label="Share screen" active={!!screenSharing} onClick={() => onScreenShareChange(!screenSharing)} size={52} hideLabel />}
          <CallActionButton kind="end" hideLabel size={52} accessibleLabel={title ? "Leave call" : `End call with ${peer.name}`} onClick={onEnd} disabled={state === "ended"} />
        </CallControlsTray>
      </div>
    </div>
  );
}

/** Draggable picture-in-picture that snaps to the nearest corner. Arrow keys move it; Enter swaps. */
function PictureInPicture({ corner, onCorner, trayUp, label, onSwap, children }: { corner: PipCorner; onCorner: (c: PipCorner) => void; trayUp: boolean; label: string; onSwap: () => void; children: ReactNode }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const drag = useRef<{ id: number; sx: number; sy: number; moved: boolean; dx: number; dy: number } | null>(null);
  const [isDragging, setDragging] = useState(false);
  // The click that follows a drag's pointerup must not count as a tap.
  const justDragged = useRef(false);
  const springBack = () => {
    const t = reduced ? { duration: 0 } : ({ type: "spring", stiffness: 420, damping: 32 } as const);
    animate(x, 0, t);
    animate(y, 0, t);
  };
  // From the resting position plus the pointer delta (not the rendered rect, which can lag a frame).
  const pickCorner = (dx: number, dy: number) => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return corner;
    const r = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
    const pr = { width: parent.clientWidth, height: parent.clientHeight };
    const cx2 = r.left + r.width / 2 + dx;
    const cy = r.top + r.height / 2 + dy;
    const rtl = getComputedStyle(parent).direction === "rtl";
    const left = cx2 < pr.width / 2;
    const top = cy < pr.height / 2;
    const h = left !== rtl ? "start" : "end";
    return `${top ? "top" : "bottom"}-${h}` as PipCorner;
  };
  return (
    <motion.button
      ref={ref}
      type="button"
      className="lks-pip"
      data-corner={corner}
      data-tray={trayUp || undefined}
      data-dragging={isDragging || undefined}
      layout={!reduced && !isDragging}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      style={{ x, y }}
      aria-label={`${label}. Tap to swap views. Arrow keys move it; it's in the ${cornerName(corner)} corner.`}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, dx: 0, dy: 0 };
        capturePointer(e.currentTarget, e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const dx = e.clientX - d.sx;
        const dy = e.clientY - d.sy;
        if (!d.moved && Math.hypot(dx, dy) > 6) {
          d.moved = true;
          setDragging(true);
        }
        if (d.moved) {
          d.dx = dx;
          d.dy = dy;
          x.set(dx);
          y.set(dy);
        }
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        drag.current = null;
        if (d.moved) {
          justDragged.current = true;
          window.setTimeout(() => (justDragged.current = false), 0);
          const c = pickCorner(e.clientX - d.sx, e.clientY - d.sy);
          setDragging(false);
          if (c !== corner) {
            // Reset offset and let layout animation carry it to the new corner.
            x.set(0);
            y.set(0);
            haptic("light");
            onCorner(c);
          } else springBack();
        }
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDragging(false);
        springBack();
      }}
      onClick={(e) => {
        if (isDragging || justDragged.current) {
          justDragged.current = false;
          return e.preventDefault();
        }
        onSwap();
      }}
      onKeyDown={(e) => {
        const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
        let [v, h] = corner.split("-") as ["top" | "bottom", "start" | "end"];
        if (e.key === "ArrowUp") v = "top";
        else if (e.key === "ArrowDown") v = "bottom";
        else if (e.key === "ArrowLeft") h = rtl ? "end" : "start";
        else if (e.key === "ArrowRight") h = rtl ? "start" : "end";
        else return;
        e.preventDefault();
        e.stopPropagation();
        const c = `${v}-${h}` as PipCorner;
        if (c !== corner && CORNERS.includes(c)) onCorner(c);
      }}
    >
      {children}
    </motion.button>
  );
}

/* ================================================================== 11. group grid */

export interface CallParticipant {
  person: SocialPerson;
  muted?: boolean;
  cameraOn?: boolean;
  stream?: MediaStream | null;
  /** Placeholder video (demo scenes). */
  video?: ReactNode;
  /** 0–1 voice level. */
  level?: number | MotionValue<number>;
  handRaised?: boolean;
  /** Still joining. */
  connecting?: boolean;
  /** This is you. */
  self?: boolean;
}

export interface GroupCallGridProps {
  /** Everyone in the call, you included; speakers are ringed. */
  participants: CallParticipant[];
  /** Who's talking. Highlighted, and swapped into view if they were in the overflow. */
  activeSpeakerId?: string;
  /** Most tiles before the "+N" tile (default 6 on phones). */
  maxTiles?: number;
  /** Shows "+n" on the last tile when there are more people than fit, and is called by it. */
  onShowAll?: () => void;
  /** Called when a tile is pressed (e.g. pin that person). */
  onTilePress?: (p: CallParticipant) => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Tiles for 1–N people: 1 fills, 2 stack, then 2 columns. Beyond `maxTiles` the
 * last tile becomes "+N more". The active speaker gets a ring and is kept on
 * screen; you stay visible too.
 */
export function GroupCallGrid({ participants, activeSpeakerId, maxTiles = 6, onShowAll, onTilePress, className }: GroupCallGridProps) {
  const visible = useMemo(() => {
    if (participants.length <= maxTiles) return { shown: participants, hidden: 0 };
    const slots = maxTiles - 1;
    const pinned = participants.filter((p) => p.self || p.person.id === activeSpeakerId);
    const rest = participants.filter((p) => !pinned.includes(p));
    // Keep order stable: original order, but guarantee pinned people are in.
    const chosen = new Set([...pinned, ...rest.slice(0, Math.max(0, slots - pinned.length))]);
    const shown = participants.filter((p) => chosen.has(p)).slice(0, slots);
    return { shown, hidden: participants.length - shown.length };
  }, [participants, activeSpeakerId, maxTiles]);
  const n = visible.shown.length + (visible.hidden ? 1 : 0);
  return (
    <ul className={cx("lks-ggrid", className)} data-count={Math.min(n, 9)} aria-label={`${participants.length} ${participants.length === 1 ? "person" : "people"} in call`}>
      {visible.shown.map((p) => {
        const speaking = p.person.id === activeSpeakerId && !p.muted;
        const name = p.self ? "You" : p.person.name;
        const bits = [name, p.muted && "muted", p.connecting && "joining", p.handRaised && "hand raised", speaking && "speaking", p.cameraOn === false && "camera off"].filter(Boolean).join(", ");
        return (
          <li key={p.person.id} className="lks-gtile" data-speaking={speaking || undefined} data-self={p.self || undefined} data-connecting={p.connecting || undefined}>
            <button type="button" className="lks-gtile__btn" aria-label={bits} onClick={() => onTilePress?.(p)} disabled={!onTilePress}>
              {p.cameraOn === false || (!p.stream && !p.video) ? (
                <span className="lks-gtile__avatar">
                  <CallBackdrop person={p.person} dim={0.5} />
                  <SpeakingRing level={p.muted ? 0 : p.level} size={64}>
                    <Avatar person={p.person} size={64} />
                  </SpeakingRing>
                </span>
              ) : (
                <CallVideo stream={p.stream} fallback={p.video} mirror={p.self} muted={p.self} />
              )}
              <span className="lks-gtile__name" aria-hidden="true">
                {p.muted && <Icon name="micOff" size={13} strokeWidth={2.2} />}
                <span className="lks-gtile__nametext">{name}</span>
              </span>
              {p.handRaised && (
                <span className="lks-gtile__hand" aria-hidden="true">
                  <Icon name="hand" size={16} />
                </span>
              )}
              {p.connecting && (
                <span className="lks-gtile__joining" aria-hidden="true">
                  <span className="lks-spinner" /> Joining…
                </span>
              )}
            </button>
          </li>
        );
      })}
      {visible.hidden > 0 && (
        <li className="lks-gtile lks-gtile--more">
          <button type="button" className="lks-gtile__btn" onClick={onShowAll} aria-label={`Show all ${participants.length} people, ${visible.hidden} more`}>
            <span className="lks-gtile__stack" aria-hidden="true">
              {participants
                .filter((p) => !visible.shown.includes(p))
                .slice(0, 3)
                .map((p) => (
                  <Avatar key={p.person.id} person={p.person} size={36} />
                ))}
            </span>
            <span className="lks-gtile__morecount" aria-hidden="true">+{visible.hidden}</span>
          </button>
        </li>
      )}
    </ul>
  );
}

/* ================================================================== 12. ongoing pill */

export interface OngoingCallPillProps {
  /** Who you are talking to. */
  name: string;
  /** When the call connected (ms), for the timer. */
  startedAt?: number;
  /** Call state (shows "Reconnecting…", "On hold"). */
  state?: CallState;
  /** "audio" or "video"; picks the icon. */
  kind?: CallKind;
  /** Shows a muted icon. */
  muted?: boolean;
  /** Called when the bar is pressed to go back to the call. */
  onReturn: () => void;
  /** "bar" spans the top of the screen; "pill" is a compact capsule. */
  variant?: "bar" | "pill";
  /** Extra class on the root element. */
  className?: string;
}

/** Green "Return to call · 4:12" bar shown while a call is minimised. */
export function OngoingCallPill({ name, startedAt, state = "active", kind = "audio", muted, onReturn, variant = "bar", className }: OngoingCallPillProps) {
  const reduced = useReducedMotion();
  const secs = useCallSeconds(startedAt, state === "active" || state === "onHold" || state === "reconnecting");
  const time = state === "active" && secs != null ? formatDuration(secs) : stateText(state, kind);
  const what = kind === "video" ? "video call" : "call";
  return (
    <motion.button
      type="button"
      className={cx("lks-opill", className)}
      data-variant={variant}
      data-state={state}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -20 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      whileTap={reduced ? undefined : { scale: 0.97 }}
      onClick={() => {
        haptic("light");
        onReturn();
      }}
    >
      <span className="lks-opill__wave" aria-hidden="true" data-still={reduced || muted || undefined}>
        <i /><i /><i /><i />
      </span>
      {/* Visible text is the accessible name; sr-only bits fill in what the eye gets from layout. */}
      <span className="lks-opill__text">
        {variant === "bar" ? <span className="lks-opill__name">{name}</span> : <span className="lk-sr-only">Return to {what} with {name}, </span>}
        <span className="lks-opill__time">{time}</span>
      </span>
      {muted && (
        <>
          <Icon name="micOff" size={14} strokeWidth={2.2} />
          <span className="lk-sr-only">, muted</span>
        </>
      )}
      {variant === "bar" && <span className="lks-opill__hint">Return to {kind === "video" ? "video call" : "call"}</span>}
    </motion.button>
  );
}

/* ================================================================== 13. history */

export type CallDirection = "incoming" | "outgoing" | "missed" | "declined";

export interface CallLogEntry {
  id: string;
  person: SocialPerson;
  /** Group calls: everyone else. */
  group?: SocialPerson[];
  direction: CallDirection;
  kind: CallKind;
  /** Start time (ms). */
  at: number;
  /** Seconds, for answered calls. */
  duration?: number;
  /** Repeated calls folded into one row: "(3)". */
  count?: number;
}

export interface CallHistoryListProps {
  /** Call log entries, newest first. */
  items: CallLogEntry[];
  /** Called to call that person back (the row's main action). */
  onCall: (e: CallLogEntry) => void;
  /** Shows the info button per row and is called by it. */
  onInfo?: (e: CallLogEntry) => void;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** Shown when there are no calls. */
  emptyText?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

const DIR_ICON: Record<CallDirection, IconName> = { incoming: "callIn", outgoing: "callOut", missed: "callMissed", declined: "callIn" };
const DIR_TEXT: Record<CallDirection, string> = { incoming: "Incoming", outgoing: "Outgoing", missed: "Missed", declined: "Declined" };

function logTime(at: number, now: number) {
  const d = new Date(at);
  const n = new Date(now);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(n) - day(d)) / 86400000);
  if (diff === 0) return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (diff === 1) return "Yesterday";
  if (diff < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
  return shortTime(at, now);
}

/** Recents: tap a row to call back, (i) for details. Missed calls in red. */
export function CallHistoryList({ items, onCall, onInfo, now, emptyText = "No recent calls", className }: CallHistoryListProps) {
  const [t, setT] = useState<number | null>(now ?? null);
  useEffect(() => {
    if (now == null) setT(Date.now());
    else setT(now);
  }, [now]);
  if (!items.length) return <p className="lks-chist__empty">{emptyText}</p>;
  return (
    <ul className={cx("lks-chist", className)}>
      {items.map((e) => {
        const name = e.group?.length ? [e.person, ...e.group].map((p) => p.name.split(" ")[0]).join(", ") : e.person.name;
        const missed = e.direction === "missed";
        const when = t == null ? "" : logTime(e.at, t);
        const dur = e.duration ? formatDuration(e.duration) : "";
        const kindText = e.kind === "video" ? "video call" : "call";
        return (
          <li key={e.id} className="lks-chist__row" data-missed={missed || undefined}>
            {/* The visible text is the accessible name, with spoken extras in sr-only spans. */}
            <button type="button" className="lks-chist__main" onClick={() => onCall(e)}>
              {e.group?.length ? (
                <span className="lks-chist__group" aria-hidden="true">
                  <Avatar person={e.person} size={30} />
                  <Avatar person={e.group[0]!} size={30} />
                </span>
              ) : (
                <Avatar person={e.person} size={44} />
              )}
              <span className="lks-chist__text">
                <span className="lks-chist__name">
                  <span className="lks-chist__nametext">{name}</span>
                  {e.count && e.count > 1 ? <span className="lks-chist__count">({e.count})</span> : null}
                  <span className="lk-sr-only">,</span>
                </span>
                <span className="lks-chist__meta">
                  <Icon name={e.kind === "video" ? "video" : "phone"} size={13} filled />
                  <Icon name={DIR_ICON[e.direction]} size={12} strokeWidth={2.2} />
                  {DIR_TEXT[e.direction]}
                  <span className="lk-sr-only"> {kindText}</span>
                  {dur && ` · ${dur}`}
                </span>
              </span>
              <span className="lks-chist__when" suppressHydrationWarning>
                {when}
              </span>
              <span className="lk-sr-only">, call back</span>
            </button>
            {onInfo && (
              <Pressable className="lks-chist__info" aria-label={`Details for ${name}`} onClick={() => onInfo(e)}>
                <Icon name="info" size={22} />
              </Pressable>
            )}
          </li>
        );
      })}
    </ul>
  );
}
