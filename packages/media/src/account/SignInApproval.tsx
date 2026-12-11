/**
 * SignInApproval: a “New sign-in request” card or sheet. Device, approximate location (text only),
 * time, a matching number to compare or pick, Approve / Deny, a countdown to expiry and a
 * “Wasn't me? Secure your account” path. UI only: it never talks to a server.
 */
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { BottomSheet, cx, useControllableState, useNow } from "@aadi-ui/react";
import { MediaIcon, type MediaIconName } from "../icons";
import { Announcer, useAnnouncer } from "../browse/shared";
import { InBounds } from "../store/shared";

/** Generic device kinds (drawn as plain outline icons). */
export type DeviceKind = "phone" | "tablet" | "laptop" | "desktop" | "tv" | "console";

/** Icon name for a device kind. */
export const deviceIcon = (k: DeviceKind | undefined): MediaIconName => (k === "tv" ? "tv" : k === "console" ? "console" : k === "laptop" ? "laptop" : k === "desktop" ? "desktop" : k === "tablet" ? "tablet" : "phone");

/** A sign-in attempt waiting for approval. */
export interface SignInRequest {
  /** Stable id. */
  id: string;
  /** Device description (“Laptop · Web browser”). */
  device: string;
  /** Device kind for the icon. */
  deviceKind?: DeviceKind;
  /** Approximate location as text (“Near Pune, Maharashtra”). */
  location: string;
  /** When it was requested (ms). */
  time: number;
  /** The matching number shown on the device that's signing in. */
  code: string;
  /** Numbers to pick from (one of them is `code`). Omit to just show the code to compare. */
  choices?: string[];
}

/** Where a request stands. */
export type SignInStatus = "pending" | "approved" | "denied" | "expired" | "mismatch";

/** Props for `SignInApproval`. */
export interface SignInApprovalProps {
  /** The request. */
  request: SignInRequest;
  /** When it expires (ms). */
  expiresAt: number;
  /** Status (controlled). */
  status?: SignInStatus;
  /** Called with the new status (approve, deny, expiry, a wrong number). */
  onStatusChange?: (status: SignInStatus) => void;
  /** “Wasn't me? Secure your account”. */
  onSecure?: () => void;
  /** "card" (default, in the page) or "sheet" (a modal bottom sheet). */
  variant?: "card" | "sheet";
  /** Sheet shown (variant "sheet"). */
  open?: boolean;
  /** Called with false when the sheet is dismissed (it does not deny the request). */
  onOpenChange?: (open: boolean) => void;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, an app window) instead of over the whole viewport. */
  contained?: boolean;
  /** Clock (ms). Default a live clock after mount. */
  now?: number;
  /** Locale for the time. Default "en-IN". */
  locale?: string;
  /** Show the “Demo” label (default true): nothing here signs anyone in. */
  demo?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * Approve or deny a sign-in. Picking the wrong number blocks the request. The countdown is a timer
 * that is not read aloud; expiry, approval and denial are announced once.
 */
export function SignInApproval({ request: r, expiresAt, status: statusProp, onStatusChange, onSecure, variant = "card", open = true, onOpenChange, contained, now, locale = "en-IN", demo = true, className }: SignInApprovalProps) {
  const [status, setStatus] = useControllableState<SignInStatus>(statusProp, "pending", onStatusChange, "SignInApproval");
  const live = useNow(1000, now == null);
  const t = now ?? live;
  const left = t == null ? null : expiresAt - t;
  const [msg, say] = useAnnouncer();
  const hid = useId();
  const total = Math.max(1, expiresAt - r.time);
  useEffect(() => {
    if (status === "pending" && left != null && left <= 0) {
      setStatus("expired");
    }
  }, [left, status, setStatus]);
  const prev = useRef(status);
  useEffect(() => {
    if (prev.current !== status) {
      if (status === "approved") say("Sign-in approved");
      else if (status === "denied") say("Sign-in denied. Nobody was signed in.");
      else if (status === "mismatch") say("That number didn’t match, so the sign-in was blocked.");
      else if (status === "expired") say("This sign-in request expired.");
    }
    prev.current = status;
  }, [status, say]);

  const when = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(r.time);
  const pending = status === "pending";
  const Heading = variant === "sheet" ? "p" : "h2";
  const body: ReactNode = (
    <div className={cx("lkm-sia", className)} data-status={status} data-variant={variant}>
      <div className="lkm-sia__top">
        <span className="lkm-sia__icon" aria-hidden="true"><MediaIcon name="shield" size={26} /></span>
        <div className="lkm-sia__title">
          <Heading id={variant === "card" ? hid : undefined} className="lkm-sia__h">{variant === "card" ? "New sign-in request" : "Is this you signing in?"}</Heading>
          <p className="lkm-sia__sub">Someone is trying to sign in to your account.</p>
        </div>
        {demo && <span className="lkm-demo">Demo</span>}
      </div>
      <dl className="lkm-sia__facts">
        <div><dt><MediaIcon name={deviceIcon(r.deviceKind)} size={18} /><span className="lk-sr-only">Device</span></dt><dd>{r.device}</dd></div>
        <div><dt><MediaIcon name="pin" size={18} /><span className="lk-sr-only">Location</span></dt><dd>{r.location} <span className="lkm-sia__approx">(approximate)</span></dd></div>
        <div><dt><MediaIcon name="clock" size={18} /><span className="lk-sr-only">Time</span></dt><dd>Today at {when}</dd></div>
      </dl>

      {pending && (
        <>
          {r.choices?.length ? (
            <div className="lkm-sia__match" role="group" aria-labelledby={`${hid}-m`}>
              <p id={`${hid}-m`} className="lkm-sia__mq">Tap the number shown on the device that’s signing in:</p>
              <div className="lkm-sia__nums">
                {r.choices.map((c) => (
                  <button key={c} type="button" className="lkm-sia__num" onClick={() => setStatus(c === r.code ? "approved" : "mismatch")}>
                    {c}<span className="lk-sr-only">: approve if this matches</span>
                  </button>
                ))}
              </div>
              <button type="button" className="lkm-btn lkm-sia__deny" data-size="sm" data-kind="outline" onClick={() => setStatus("denied")}>No, it’s not me</button>
            </div>
          ) : (
            <div className="lkm-sia__match">
              <p className="lkm-sia__mq">Check that this number matches the one on the other device:</p>
              <p className="lkm-sia__code"><span aria-hidden="true">{r.code}</span><span className="lk-sr-only">Matching number {r.code.split("").join(" ")}</span></p>
              <div className="lkm-sia__acts">
                <button type="button" className="lkm-btn" data-size="sm" data-kind="outline" onClick={() => setStatus("denied")}>Deny</button>
                <button type="button" className="lkm-btn" data-size="sm" data-kind="accent" onClick={() => setStatus("approved")}>Approve</button>
              </div>
            </div>
          )}
          {left != null && (
            <div className="lkm-sia__timer">
              <span className="lkm-sia__tbar" aria-hidden="true" style={{ "--w": `${Math.max(0, Math.min(1, left / total)) * 100}%` } as CSSProperties} />
              <span role="timer" aria-live="off">Expires in {clock(left)}</span>
            </div>
          )}
        </>
      )}

      {!pending && (
        <div className="lkm-sia__result" data-tone={status === "approved" ? "ok" : "bad"}>
          <MediaIcon name={status === "approved" ? "downloaded" : "alert"} size={22} />
          <p>
            {status === "approved" && "Approved. The other device is now signed in."}
            {status === "denied" && "Denied. Nobody was signed in."}
            {status === "mismatch" && "That number didn’t match, so we blocked this sign-in."}
            {status === "expired" && "This request expired. If it was you, start again on that device."}
          </p>
        </div>
      )}

      {onSecure && (
        <p className="lkm-sia__secure">
          Wasn’t you?{" "}
          <button type="button" className="lkm-link" onClick={onSecure}>Secure your account</button>
        </p>
      )}
      <Announcer message={msg} />
    </div>
  );
  if (variant === "sheet")
    return (
      <InBounds contained={contained}>
        <BottomSheet open={open} onOpenChange={(o) => onOpenChange?.(o)} title="New sign-in request" detents={[0.86]} contained={contained} className="lkm-sia__sheet">
          {body}
        </BottomSheet>
      </InBounds>
    );
  return (
    <section className="lkm-sia__card" aria-labelledby={hid}>
      {body}
    </section>
  );
}
