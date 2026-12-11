import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { BottomSheet, Button, Checkbox, cx, useReducedMotion } from "@aadi-ui/react";
import { haptic } from "@aadi-ui/social";
import { DatingIcon, type DatingIconName } from "./icons";
import { InFrame } from "./InFrame";
import "./safety.css";

/* ================================================================== report */

export interface ReportReason {
  id: string;
  label: string;
  hint?: string;
}

export const DEFAULT_REPORT_REASONS: ReportReason[] = [
  { id: "fake", label: "Fake profile or catfishing" },
  { id: "photos", label: "Inappropriate photos" },
  { id: "harass", label: "Harassment or threats" },
  { id: "minor", label: "They may be under 18" },
  { id: "scam", label: "Scam, spam or selling" },
  { id: "offline", label: "Something happened when we met" },
  { id: "other", label: "Something else" },
];

export interface ReportSubmission {
  reason: string;
  details: string;
  block: boolean;
}

export interface ReportFlowProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (o: boolean) => void;
  /** Whose profile ("Arjun"). */
  name: string;
  /** Reasons to choose from. Default `DEFAULT_REPORT_REASONS`. */
  reasons?: ReportReason[];
  /** Called with the reason, details and whether to block. */
  onSubmit: (r: ReportSubmission) => void;
  /** Shown on the last step, e.g. a link to local help lines. */
  help?: ReactNode;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Report in three short steps: why (one choice), optional details with “Also block”
 * already on, then a calm confirmation that says what happens next and that they
 * won't be told. Each step moves focus to its heading.
 */
export function ReportFlow({ open, onOpenChange, name, reasons = DEFAULT_REPORT_REASONS, onSubmit, help, contained , className }: ReportFlowProps) {
  const [step, setStep] = useState(0);
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [block, setBlock] = useState(true);
  const [err, setErr] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const id = useId();
  useEffect(() => {
    if (open) {
      setStep(0);
      setReason(null);
      setDetails("");
      setBlock(true);
      setErr(false);
    }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => head.current?.focus({ preventScroll: true }), step === 0 ? 120 : 30);
    return () => clearTimeout(t);
  }, [step, open]);
  const r = reasons.find((x) => x.id === reason);
  return (
    <InFrame contained={contained}>
      <BottomSheet className={className} open={open} onOpenChange={onOpenChange} title={`Report ${name}`} hideTitle detents={[0.9]} contained={contained}>
        <div className="lkd-report">
          <p className="lkd-report__step" aria-hidden="true">
            Step {Math.min(step + 1, 3)} of 3
          </p>
          {step === 0 && (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!reason) return setErr(true);
                setStep(1);
              }}
            >
              <h2 ref={head} tabIndex={-1} className="lkd-report__h">
                Why are you reporting {name}?
              </h2>
              <p className="lkd-report__lead">Only our safety team sees this.</p>
              <fieldset className="lkd-report__reasons" aria-describedby={err ? `${id}-e` : undefined}>
                <legend className="lk-sr-only">Reason</legend>
                {reasons.map((x) => (
                  <label key={x.id} className="lkd-report__reason" data-on={reason === x.id || undefined}>
                    <input
                      type="radio"
                      name={`${id}-r`}
                      checked={reason === x.id}
                      onChange={() => {
                        setReason(x.id);
                        setErr(false);
                      }}
                    />
                    <span>{x.label}</span>
                  </label>
                ))}
              </fieldset>
              {err && (
                <p className="lkd-err" id={`${id}-e`} role="alert">
                  Choose a reason to continue.
                </p>
              )}
              <Button type="submit" variant="filled" size="lg" className="lkd-report__next">
                Continue
              </Button>
            </form>
          )}
          {step === 1 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmit({ reason: reason!, details: details.trim(), block });
                haptic("success");
                setStep(2);
              }}
            >
              <h2 ref={head} tabIndex={-1} className="lkd-report__h">
                {r?.label}
              </h2>
              <label className="lkd-compose__label" htmlFor={`${id}-d`}>
                Anything else we should know? <span>(optional)</span>
              </label>
              <textarea id={`${id}-d`} className="lkd-compose__field" rows={4} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="What happened, and when" />
              <div className="lkd-report__block">
                <Checkbox checked={block} onCheckedChange={setBlock} description="They won't be able to see you or message you.">
                  Also block {name}
                </Checkbox>
              </div>
              <div className="lkd-report__row">
                <button type="button" className="lkd-textbtn" onClick={() => setStep(0)}>
                  Back
                </button>
                <Button type="submit" variant="filled" size="lg" tone="red">
                  Send report
                </Button>
              </div>
            </form>
          )}
          {step === 2 && (
            <div className="lkd-report__done">
              <span className="lkd-report__check" aria-hidden="true">
                <DatingIcon name="check" size={28} strokeWidth={3} />
              </span>
              <h2 ref={head} tabIndex={-1} className="lkd-report__h">
                Thanks for telling us
              </h2>
              <p>We'll review it, usually within 24 hours. {name} won't know you reported them.{block ? ` You've blocked ${name}.` : ""}</p>
              {help}
              <Button variant="filled" size="lg" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </div>
          )}
        </div>
      </BottomSheet>
    </InFrame>
  );
}

/* ================================================================== share date */

export interface DatePlan {
  with: string;
  where: string;
  when: string;
  contact: string;
}

export interface ShareDateSheetProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (o: boolean) => void;
  /** Prefill "with". */
  withName?: string;
  /** Sends the summary to your contact. Defaults to the system share sheet, then copying. */
  onShare?: (text: string, plan: DatePlan) => void | Promise<void>;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Tell a friend who you're meeting, where and when, in one message. Fields are labelled, required ones say so, and the summary is shown before sending. */
export function ShareDateSheet({ open, onOpenChange, withName = "", onShare, contained , className }: ShareDateSheetProps) {
  const [plan, setPlan] = useState<DatePlan>({ with: withName, where: "", when: "", contact: "" });
  const [errs, setErrs] = useState<Partial<Record<keyof DatePlan, string>>>({});
  const [said, setSaid] = useState("");
  const id = useId();
  const refs = useRef<Partial<Record<keyof DatePlan, HTMLInputElement | null>>>({});
  useEffect(() => {
    if (open) {
      setPlan({ with: withName, where: "", when: "", contact: "" });
      setErrs({});
      setSaid("");
    }
  }, [open, withName]);
  const when = plan.when ? new Date(plan.when) : null;
  const text = `I'm meeting ${plan.with || "someone"} at ${plan.where || "…"}${when && !Number.isNaN(+when) ? `, ${when.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : ""}. I'll check in after. If you don't hear from me, call me.`;
  const field = (k: keyof DatePlan, label: string, type = "text", auto?: string) => (
    <div className="lkd-field">
      <label htmlFor={`${id}-${k}`}>
        {label} <span aria-hidden="true">*</span>
      </label>
      <input
        ref={(el) => {
          refs.current[k] = el;
        }}
        id={`${id}-${k}`}
        type={type}
        required
        autoComplete={auto}
        value={plan[k]}
        aria-invalid={errs[k] ? true : undefined}
        aria-describedby={errs[k] ? `${id}-${k}-e` : undefined}
        onChange={(e) => {
          setPlan({ ...plan, [k]: e.target.value });
          setErrs({ ...errs, [k]: undefined });
        }}
      />
      {errs[k] && (
        <p className="lkd-err" id={`${id}-${k}-e`}>
          {errs[k]}
        </p>
      )}
    </div>
  );
  return (
    <InFrame contained={contained}>
      <BottomSheet className={className} open={open} onOpenChange={onOpenChange} title="Share my date" detents={[0.92]} contained={contained}>
        <form
          className="lkd-share"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const E: Partial<Record<keyof DatePlan, string>> = {};
            if (!plan.with.trim()) E.with = "Who are you meeting?";
            if (!plan.where.trim()) E.where = "Add the place.";
            if (!plan.when) E.when = "Add the date and time.";
            if (!plan.contact.trim()) E.contact = "Add who should get this.";
            setErrs(E);
            const first = (Object.keys(E) as (keyof DatePlan)[])[0];
            if (first) return refs.current[first]?.focus();
            try {
              const canShare = typeof navigator !== "undefined" && "share" in navigator;
              if (onShare) await onShare(text, plan);
              else if (canShare) await navigator.share({ text });
              else await navigator.clipboard.writeText(text);
              setSaid(onShare || canShare ? `Shared with ${plan.contact}.` : "Copied. Paste it to your friend.");
            } catch {
              setSaid("Couldn't share. Copy the message below instead.");
            }
          }}
        >
          <p className="lkd-share__lead">
            <DatingIcon name="shield" size={16} strokeWidth={2.2} /> A friend will know where you are. Nothing is sent to your match.
          </p>
          {field("with", "Who you're meeting")}
          {field("where", "Where", "text", "off")}
          {field("when", "When", "datetime-local")}
          {field("contact", "Send to (name or number)", "text", "off")}
          <div className="lkd-share__preview" aria-label="Message preview" role="group">
            <small>Message</small>
            {text}
          </div>
          <Button type="submit" variant="filled" size="lg" className="lkd-compose__send">
            Share
          </Button>
          <p className="lkd-share__said" role="status">
            {said}
          </p>
        </form>
      </BottomSheet>
    </InFrame>
  );
}

/* ================================================================== toolkit */

export interface SafetyToolkitProps {
  /** Whose chat this is for. */
  name: string;
  /** Shows Share my date and is called by it. */
  onShareDate?: () => void;
  /** Shows Report and is called by it. */
  onReport?: () => void;
  /** Shows Block and is called by it. */
  onBlock?: () => void;
  /** Shows Unmatch and is called by it. */
  onUnmatch?: () => void;
  /** Shows Safety tips and is called by it. */
  onTips?: () => void;
  /** Local emergency number ("112", "911"). */
  emergency?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Everything safety in one list: share your date, unmatch, block, report, tips, and the local emergency number as a real phone link. */
export function SafetyToolkit({ name, onShareDate, onReport, onBlock, onUnmatch, onTips, emergency, className }: SafetyToolkitProps) {
  const row = (icon: DatingIconName, label: string, sub: string, on?: () => void, danger?: boolean) =>
    on && (
      <li>
        <button type="button" className="lkd-kit__row" data-danger={danger || undefined} onClick={on}>
          <span className="lkd-kit__icon" aria-hidden="true">
            <DatingIcon name={icon} size={18} strokeWidth={2.1} />
          </span>
          <span className="lkd-kit__text">
            <span>{label}</span>
            <small>{sub}</small>
          </span>
          <DatingIcon name="chevronRight" size={16} strokeWidth={2.4} />
        </button>
      </li>
    );
  return (
    <section className={cx("lkd-kit", className)} aria-label="Safety">
      <ul className="lkd-kit__list">
        {row("pin", "Share my date", "Send a friend who, where and when", onShareDate)}
        {row("eyeOff", `Unmatch ${name}`, "Removes the chat for both of you", onUnmatch)}
        {row("lock", `Block ${name}`, "They can't see or contact you", onBlock, true)}
        {row("flag", `Report ${name}`, "Only our safety team sees it", onReport, true)}
        {row("info", "Safety tips", "Meeting someone new", onTips)}
      </ul>
      {emergency && (
        <a className="lkd-kit__sos" href={`tel:${emergency}`}>
          <DatingIcon name="phone" size={18} strokeWidth={2.2} /> Emergency: call {emergency}
        </a>
      )}
    </section>
  );
}

/* ================================================================== selfie verification */

export type VerifyStatus = "idle" | "camera" | "checking" | "verified" | "failed";

export interface SelfieVerificationProps {
  /** Step: "intro", "capturing", "checking", "verified" or "failed". */
  status: VerifyStatus;
  /** Start → ask for the camera (status becomes "camera"). */
  onStart: () => void;
  /** The pose photo was taken. Resolve to true/false, or just update `status`. */
  onCapture: () => void;
  /** Called when the user presses Try again; show the button only when you pass it. */
  onRetry: () => void;
  /** Called by Done once verified. */
  onDone?: () => void;
  /** Live camera. Without one a placeholder face shows (previews). */
  stream?: MediaStream | null;
  /** The pose to copy ("Hold up two fingers"). */
  pose?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Photo verification in four states: why and how it's private → copy a pose in the
 * camera (a 3-2-1 count, or capture now) → checking → verified or try again. Each
 * state's heading takes focus and the outcome is announced. UI only: compare faces
 * on your server.
 */
export function SelfieVerification({ status, onStart, onCapture, onRetry, onDone, stream, pose = "Hold up two fingers next to your face", className }: SelfieVerificationProps) {
  const reduced = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const [count, setCount] = useState<number | null>(null);
  const hid = useId();
  useEffect(() => {
    if (video.current && stream) video.current.srcObject = stream;
  }, [stream, status]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    head.current?.focus({ preventScroll: true });
  }, [status]);
  useEffect(() => {
    if (count == null) return;
    if (count === 0) {
      setCount(null);
      haptic("success");
      onCapture();
      return;
    }
    const t = setTimeout(() => setCount((c) => (c == null ? c : c - 1)), 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  return (
    <section className={cx("lkd-verify", className)} data-status={status} data-still={reduced || undefined} aria-labelledby={hid}>
      {status === "idle" && (
        <>
          <span className="lkd-verify__badge" aria-hidden="true">
            <DatingIcon name="check" size={30} strokeWidth={3} />
          </span>
          <h2 ref={head} tabIndex={-1} id={hid} className="lkd-verify__h">
            Get the blue tick
          </h2>
          <p className="lkd-verify__p">Take a quick selfie copying a pose. We compare it with your photos so people know you're really you.</p>
          <ul className="lkd-verify__points">
            <li>Takes about a minute</li>
            <li>The selfie is used only to check, never shown on your profile</li>
            <li>Deleted after the check</li>
          </ul>
          <Button variant="filled" size="lg" onClick={onStart}>
            Start
          </Button>
        </>
      )}
      {status === "camera" && (
        <>
          <h2 ref={head} tabIndex={-1} id={hid} className="lkd-verify__h">
            {pose}
          </h2>
          <div className="lkd-verify__cam">
            {stream ? <video ref={video} autoPlay playsInline muted aria-label="Your camera" /> : <span className="lkd-verify__ph" aria-hidden="true" />}
            <span className="lkd-verify__oval" aria-hidden="true" />
            <span className="lkd-verify__pose" aria-hidden="true">
              ✌️
            </span>
            {count != null && (
              <span className="lkd-verify__count" key={count} aria-hidden="true">
                {count}
              </span>
            )}
          </div>
          <p className="lk-sr-only" aria-live="assertive">
            {count != null ? String(count) : ""}
          </p>
          <div className="lkd-verify__row">
            <Button variant="filled" size="lg" onClick={() => setCount(3)} disabled={count != null}>
              {count != null ? "Hold still…" : "Take photo in 3 s"}
            </Button>
            <button type="button" className="lkd-textbtn" onClick={() => onCapture()} disabled={count != null}>
              Take it now
            </button>
          </div>
        </>
      )}
      {status === "checking" && (
        <>
          <span className="lkd-verify__spin" aria-hidden="true" />
          <div aria-live="polite">
            <h2 ref={head} tabIndex={-1} id={hid} className="lkd-verify__h">
              Checking your photo…
            </h2>
          </div>
          <p className="lkd-verify__p">This usually takes a few seconds.</p>
        </>
      )}
      {status === "verified" && (
        <>
          <span className="lkd-verify__badge" data-ok="" aria-hidden="true">
            <DatingIcon name="check" size={30} strokeWidth={3} />
          </span>
          <div role="status">
            <h2 ref={head} tabIndex={-1} id={hid} className="lkd-verify__h">
              You're verified
            </h2>
          </div>
          <p className="lkd-verify__p">The blue tick now shows on your profile.</p>
          {onDone && (
            <Button variant="filled" size="lg" onClick={onDone}>
              Done
            </Button>
          )}
        </>
      )}
      {status === "failed" && (
        <>
          <span className="lkd-verify__badge" data-bad="" aria-hidden="true">
            <DatingIcon name="close" size={28} strokeWidth={3} />
          </span>
          <div role="alert">
            <h2 ref={head} tabIndex={-1} id={hid} className="lkd-verify__h">
              We couldn't match that one
            </h2>
          </div>
          <p className="lkd-verify__p">Try in good light, with your face in the oval, copying the pose.</p>
          <Button variant="filled" size="lg" onClick={onRetry}>
            Try again
          </Button>
        </>
      )}
    </section>
  );
}
