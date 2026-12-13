import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useBoundsHost } from "./utils";
import { BottomSheet, Button, Switch, cx, useReducedMotion } from "@aadi-ui/react";
import { ActionSheet, VerifiedBadge, formatDuration, haptic } from "@aadi-ui/social";
import { DatingIcon } from "./icons";
import { ActiveBadge, InterestChips, LifestyleFacts, MatchPercent, MemberAvatars } from "./Badges";
import { formatDistance, profileAges, profileName, type DatingPhoto, type DatingProfile, type DatingPrompt, type DistanceUnit, type VoiceIntroData } from "./types";
import "./profile.css";

/* ================================================================== prompt card */

export interface PromptCardProps {
  /** Question and answer. */
  prompt: DatingPrompt;
  /** Heading level of the question (default 3). */
  headingLevel?: 2 | 3 | 4 | 5;
  /** A like button or anything else for the corner. */
  action?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** A question in small type, the answer large. */
export function PromptCard({ prompt, action, headingLevel = 3, className }: PromptCardProps) {
  const id = useId();
  const H = `h${headingLevel}` as "h3";
  return (
    <div role="group" className={cx("lkd-prompt", className)} aria-labelledby={id}>
      <H className="lkd-prompt__q" id={id}>
        {prompt.question}
      </H>
      <p className="lkd-prompt__a">{prompt.answer}</p>
      {action && <div className="lkd-prompt__act">{action}</div>}
    </div>
  );
}

/* ================================================================== voice intro */

export interface VoiceIntroProps {
  /** Audio URL, duration and waveform. */
  voice: VoiceIntroData;
  /** Whose voice ("Maya"). */
  name: string;
  /** Extra button at the end (e.g. like this voice note). */
  action?: ReactNode;
  /** Heading level of the prompt (default 3). */
  headingLevel?: 2 | 3 | 4 | 5;
  /** Extra class on the root element. */
  className?: string;
}

function bars(seed: string, n: number) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return Array.from({ length: n }, (_, i) => {
    h = Math.imul(h ^ (i + 1), 2654435761);
    const r = ((h >>> 0) % 1000) / 1000;
    const env = Math.sin((i / (n - 1)) * Math.PI) * 0.6 + 0.4;
    return 0.18 + 0.82 * env * (0.45 + 0.55 * r);
  });
}

/**
 * A voice answer: play/pause, a waveform that fills as it plays and doubles as the
 * seek bar (a real slider underneath: arrow keys seek by 5 s), and the time. Plays
 * `voice.src` with an audio element; without one it runs on a timer so previews work.
 */
export function VoiceIntro({ voice, name, action, headingLevel = 3, className }: VoiceIntroProps) {
  const H = `h${headingLevel}` as "h3";
  const reduced = useReducedMotion();
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(voice.duration);
  const shape = useMemo(() => bars(name + voice.duration, 36), [name, voice.duration]);
  const id = useId();
  // Timer fallback when there's no audio file.
  useEffect(() => {
    if (!playing || voice.src) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      setT((v) => {
        const n = v + (now - last) / 1000;
        last = now;
        if (n >= dur) {
          setPlaying(false);
          return 0;
        }
        return n;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, voice.src, dur]);
  useEffect(() => () => audio.current?.pause(), []);
  const toggle = () => {
    const a = audio.current;
    if (a) {
      if (a.paused) void a.play().catch(() => setPlaying(false));
      else a.pause();
    } else setPlaying((p) => !p);
  };
  const seek = (v: number) => {
    const c = Math.max(0, Math.min(dur, v));
    if (audio.current) audio.current.currentTime = c;
    setT(c);
  };
  const p = dur ? t / dur : 0;
  return (
    <div role="group" className={cx("lkd-voice", className)} aria-labelledby={id} data-playing={playing || undefined} data-still={reduced || undefined}>
      {voice.src && (
        <audio
          ref={audio}
          src={voice.src}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setT(0);
          }}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDur(e.currentTarget.duration)}
        />
      )}
      <H className="lkd-voice__q" id={id}>
        <DatingIcon name="waveform" size={15} strokeWidth={2.2} /> {voice.prompt ?? "Voice intro"}
      </H>
      <div className="lkd-voice__row">
        <button type="button" className="lkd-voice__play" aria-label={playing ? `Pause ${name}'s voice intro` : `Play ${name}'s voice intro, ${formatDuration(dur)}`} onClick={toggle}>
          <DatingIcon name={playing ? "pause" : "play"} filled size={20} />
        </button>
        <div className="lkd-voice__wave" style={{ ["--p" as string]: p }}>
          <span className="lkd-voice__bars" aria-hidden="true">
            {shape.map((h, i) => (
              <span key={i} style={{ ["--h" as string]: h }} data-on={i / shape.length < p || undefined} />
            ))}
          </span>
          <input
            type="range"
            className="lkd-voice__seek"
            min={0}
            max={Math.max(1, Math.round(dur))}
            step={1}
            value={Math.round(t)}
            aria-label={`Seek ${name}'s voice intro`}
            aria-valuetext={`${formatDuration(t)} of ${formatDuration(dur)}`}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "ArrowDown") {
                e.preventDefault();
                seek(t + (e.key === "ArrowRight" || e.key === "ArrowUp" ? 5 : -5));
              }
            }}
            onChange={(e) => seek(+e.target.value)}
          />
        </div>
        <span className="lkd-voice__time" aria-hidden="true">
          {formatDuration(playing || t > 0 ? t : dur)}
        </span>
      </div>
      {action && <div className="lkd-voice__act">{action}</div>}
    </div>
  );
}

/* ================================================================== like target */

export type LikeTarget = { kind: "photo"; photo: DatingPhoto; index: number } | { kind: "prompt"; prompt: DatingPrompt } | { kind: "voice" } | { kind: "profile" };

export interface SentLike {
  profile: DatingProfile;
  target: LikeTarget;
  comment: string;
  rose: boolean;
}

function LikeHeart({ label, onPress, liked }: { label: string; onPress: () => void; liked?: boolean }) {
  return (
    <button type="button" className="lkd-likeheart" aria-label={label} aria-haspopup="dialog" data-liked={liked || undefined} onClick={onPress}>
      <DatingIcon name="heart" filled={liked} size={22} strokeWidth={2} />
    </button>
  );
}

/* ================================================================== like composer */

export interface LikeComposerProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (o: boolean) => void;
  /** Whose profile is being liked. */
  profile: DatingProfile | null;
  /** What is being liked (a photo or prompt); shown in the sheet. */
  target: LikeTarget | null;
  /** Called with the like: target, comment and whether a rose was sent. */
  onSend: (like: SentLike) => void;
  /** Roses left; 0 shows the option as used up, undefined hides it. */
  rosesLeft?: number;
  /** Longest comment in characters. Default 140. */
  maxComment?: number;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Like one part of a profile, with an optional comment (likes with a comment get far
 * more replies, so the field is right there and focused). Optionally send it as a
 * rose, which puts it at the top of their list.
 */
export function LikeComposer({ open, onOpenChange, profile, target, onSend, rosesLeft, maxComment = 140, contained, className }: LikeComposerProps) {
  const [comment, setComment] = useState("");
  const [rose, setRose] = useState(false);
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!open) return;
    setComment("");
    setRose(false);
    // The sheet focuses itself first; then put the caret in the comment.
    // The sheet focuses itself first (timing differs by engine); then put the caret in the field.
    const go = () => {
      const f = field.current;
      const a = document.activeElement;
      if (f && a !== f && (!a || a === document.body || f.closest("[role=dialog]")?.contains(a))) f.focus({ preventScroll: true });
    };
    const t1 = setTimeout(go, 80);
    const t2 = setTimeout(go, 320);
    return () => (clearTimeout(t1), clearTimeout(t2));
  }, [open, target]);
  if (!profile || !target) return <BottomSheet className={className} open={false} onOpenChange={onOpenChange} title="Send a like" contained={contained}>{null}</BottomSheet>;
  const first = profile.members[0]?.name ?? "";
  const name = profileName(profile);
  return (
    <BottomSheet className={className} open={open} onOpenChange={onOpenChange} title={`Like ${name}`} detents={[0.72]} contained={contained}>
      <form
        className="lkd-compose"
        onSubmit={(e) => {
          e.preventDefault();
          haptic(rose ? "success" : "medium");
          onSend({ profile, target, comment: comment.trim(), rose });
          onOpenChange(false);
        }}
      >
        <div className="lkd-compose__preview">
          {target.kind === "photo" && <img src={target.photo.src} alt={target.photo.alt} />}
          {target.kind === "prompt" && (
            <blockquote>
              <small>{target.prompt.question}</small>
              {target.prompt.answer}
            </blockquote>
          )}
          {target.kind === "voice" && (
            <p className="lkd-compose__voice">
              <DatingIcon name="waveform" size={18} /> {first}'s voice intro
            </p>
          )}
          {target.kind === "profile" && <p className="lkd-compose__voice">{name}</p>}
        </div>
        <label className="lkd-compose__label" htmlFor={`${id}-c`}>
          Add a comment <span>(optional)</span>
        </label>
        <textarea
          ref={field}
          id={`${id}-c`}
          className="lkd-compose__field"
          rows={2}
          maxLength={maxComment}
          value={comment}
          aria-describedby={`${id}-n`}
          placeholder={target.kind === "prompt" ? "Reply to their answer…" : "Say something about it…"}
          onChange={(e) => setComment(e.target.value)}
        />
        <p className="lkd-compose__count" id={`${id}-n`}>
          {comment.length}/{maxComment}
          <span className="lk-sr-only"> characters</span>
        </p>
        {rosesLeft != null && (
          <div className="lkd-compose__rose" data-on={rose || undefined}>
            <DatingIcon name="rose" size={22} strokeWidth={1.8} />
            <span className="lkd-compose__rosetext">
              <span id={`${id}-r`}>Send as a rose</span>
              <small>{rosesLeft > 0 ? `Goes to the top of their likes · ${rosesLeft} left` : "No roses left this week"}</small>
            </span>
            <Switch checked={rose} onCheckedChange={setRose} disabled={rosesLeft === 0} aria-labelledby={`${id}-r`} />
          </div>
        )}
        <Button type="submit" variant="filled" size="lg" className="lkd-compose__send" data-rose={rose || undefined}>
          {rose ? "Send rose" : comment.trim() ? "Send like with comment" : "Send like"}
        </Button>
      </form>
    </BottomSheet>
  );
}

/* ================================================================== full profile */

export interface DatingProfileCardProps {
  /** The full profile: photos, prompts, voice, facts. */
  profile: DatingProfile;
  /** Distance and height units: "km" (metric) or "mi" (imperial). */
  units?: DistanceUnit;
  /** Called with what was liked, the comment and whether it was a rose. */
  onSendLike?: (like: SentLike) => void;
  /** Shows Pass and is called by it. */
  onPass?: () => void;
  /** Remove from feed / report: shown in the ⋯ menu. */
  onHide?: () => void;
  /** Adds Report to the ⋯ menu and is called by it. */
  onReport?: () => void;
  /** Roses you can still send (0 explains why Rose is off). */
  rosesLeft?: number;
  /** The viewer's interests, to tint shared ones. */
  myInterests?: string[];
  /** Interest ids → labels. */
  interestLabels?: Record<string, string>;
  /** Render sheets inside the nearest positioned box (phone frames in demos). */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A full profile to scroll: photos, prompt answers, a voice intro and the details
 * strip, interleaved. Every photo and answer has its own heart, so a like is always
 * about something specific; it opens the like composer. Pass sits bottom-left; the
 * ⋯ menu has Hide and Report. Works for one person, a couple or a group.
 */
export function DatingProfileCard({ profile: p, units = "km", onSendLike, onPass, onHide, onReport, rosesLeft, myInterests = [], interestLabels = {}, contained, className }: DatingProfileCardProps) {
  const [target, setTarget] = useState<LikeTarget | null>(null);
  const [sheet, setSheet] = useState(false);
  const [menu, setMenu] = useState(false);
  const root = useRef<HTMLElement>(null);
  const host = useBoundsHost(root, contained);
  const name = profileName(p);
  const first = p.members[0]?.name ?? name;
  const paired = p.members.length > 1;
  const like = (t: LikeTarget) => {
    setTarget(t);
    setSheet(true);
  };
  const heart = (label: string, t: LikeTarget) => (onSendLike ? <LikeHeart label={label} onPress={() => like(t)} /> : null);
  // Interleave: photo, prompt, (facts after first prompt), photo, voice, prompt, photo, interests, rest.
  const blocks: ReactNode[] = [];
  const photos = [...p.photos];
  const prompts = [...(p.prompts ?? [])];
  let pi = 0;
  const pushPhoto = () => {
    const ph = photos.shift();
    if (!ph) return;
    const idx = pi++;
    blocks.push(
      <figure key={`ph${ph.id}`} className="lkd-pcard__photo">
        <img src={ph.src} alt={ph.alt} loading={idx > 0 ? "lazy" : undefined} decoding="async" />
        {heart(`Like ${paired ? "their" : `${first}'s`} photo ${idx + 1}: ${ph.alt}`, { kind: "photo", photo: ph, index: idx })}
      </figure>,
    );
  };
  const pushPrompt = () => {
    const pr = prompts.shift();
    if (!pr) return;
    blocks.push(<PromptCard key={`pr${pr.id}`} prompt={pr} action={heart(`Like answer to “${pr.question}”`, { kind: "prompt", prompt: pr })} />);
  };
  pushPhoto();
  pushPrompt();
  if (p.facts?.length) blocks.push(<LifestyleFacts key="facts" facts={p.facts} units={units} layout="row" className="lkd-pcard__facts" />);
  pushPhoto();
  if (p.voice) blocks.push(<VoiceIntro key="voice" voice={p.voice} name={first} action={heart(`Like ${paired ? "their" : `${first}'s`} voice intro`, { kind: "voice" })} />);
  pushPrompt();
  pushPhoto();
  if (p.interests?.length)
    blocks.push(
      <div key="int" role="group" className="lkd-pcard__block" aria-label="Interests">
        <h3 className="lkd-pcard__h">Interests</h3>
        <InterestChips label="Interests" options={p.interests.map((id) => ({ id, label: interestLabels[id] ?? id }))} highlight={myInterests} />
        {myInterests.some((i) => p.interests!.includes(i)) && (
          <p className="lkd-pcard__note">
            <span className="lkd-pcard__swatch" aria-hidden="true" /> Tinted ones you both like
          </p>
        )}
      </div>,
    );
  while (photos.length || prompts.length) {
    pushPhoto();
    pushPrompt();
  }
  return (
    <article ref={root} className={cx("lkd-pcard", className)} aria-label={`${name}'s profile`}>
      <header className="lkd-pcard__head">
        <div className="lkd-pcard__title">
          {paired && p.members.every((m) => m.photo) && <MemberAvatars photos={p.members.map((m) => m.photo!)} size={34} />}
          <h2>
            {name}
            {p.verified && <VerifiedBadge size={20} label="Photo verified" />}
          </h2>
          {(onHide || onReport) && (
            <button type="button" className="lkd-pcard__more" aria-label={`More options for ${name}`} aria-haspopup="dialog" onClick={() => setMenu(true)}>
              <DatingIcon name="more" size={22} />
            </button>
          )}
        </div>
        <p className="lkd-pcard__sub">
          {paired ? p.members.map((m) => `${m.name} ${m.age}${m.pronouns ? ` (${m.pronouns})` : ""}`).join(" · ") : `${profileAges(p)}${p.members[0]?.pronouns ? ` · ${p.members[0].pronouns}` : ""}`}
          {p.distanceKm != null && ` · ${formatDistance(p.distanceKm, units)}`}
        </p>
        <div className="lkd-pcard__badges">
          <ActiveBadge active={p.active} isNew={p.isNew} />
          {p.match != null && <MatchPercent value={p.match} size="sm" />}
        </div>
      </header>
      <div className="lkd-pcard__body">{blocks}</div>
      {onPass && (
        <button type="button" className="lkd-pcard__pass" aria-label={`Pass on ${name}`} onClick={onPass}>
          <DatingIcon name="close" size={24} strokeWidth={2.8} />
        </button>
      )}
      {(() => {
        const sheets = (
          <>
      {onSendLike && <LikeComposer open={sheet} onOpenChange={setSheet} profile={p} target={target} onSend={onSendLike} rosesLeft={rosesLeft} contained={contained} />}
            <ActionSheet
              open={menu}
              onOpenChange={setMenu}
              title={name}
              contained={contained}
              actions={[
                ...(onHide ? [{ label: "Hide from feed", icon: "eyeOff" as const, onSelect: onHide }] : []),
                ...(onReport ? [{ label: "Report", icon: "flag" as const, destructive: true, onSelect: onReport }] : []),
              ]}
            />
          </>
        );
        // Contained sheets go to the phone/panel frame, not this tall scrolling card.
        return contained && host ? createPortal(sheets, host) : sheets;
      })()}
    </article>
  );
}
