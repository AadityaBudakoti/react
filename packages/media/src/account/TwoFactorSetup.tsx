/**
 * TwoFactorSetup: turn on two-factor authentication in steps (the kit's `Steps`): choose a method
 * (authenticator app, text message, security key), set it up (a setup key and a decorative,
 * clearly labelled QR-like pattern), verify a code with `OTPInput`, save backup codes (copy,
 * download as .txt, “I've saved these”), done; then a manage screen (turn off, regenerate codes).
 * UI only: the app supplies the checks and the codes.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Checkbox, CopyButton, cx, Dialog, OTPInput, RadioGroup, Steps, useControllableState } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, useAnnouncer } from "../browse/shared";
import { demoQrSvg } from "../store/art";

/** Second-factor methods. */
export type TwoFactorMethod = "app" | "sms" | "key";

/** Props for `TwoFactorSetup`. */
export interface TwoFactorSetupProps {
  /** Two-factor is on (controlled). On shows the manage screen. */
  enabled?: boolean;
  /** Initially on when uncontrolled. */
  defaultEnabled?: boolean;
  /** Called with true when setup finishes and false when it is turned off. */
  onEnabledChange?: (enabled: boolean) => void;
  /** The method in use (manage screen) or picked first (setup). Default "app". */
  method?: TwoFactorMethod;
  /** Called with the method chosen in setup. */
  onMethodChange?: (method: TwoFactorMethod) => void;
  /** Setup key for authenticator apps (shown in groups of four). */
  secret: string;
  /** Account name shown with the key (“mira@example.test”). */
  accountLabel?: string;
  /** Last digits of the phone for text messages (“4821”). */
  phoneEnding?: string;
  /** Checks a code (app or text message). Return true when it is right. */
  verifyCode: (code: string, method: TwoFactorMethod) => boolean | Promise<boolean>;
  /** Backup codes to show. */
  backupCodes: string[];
  /** Makes new backup codes (manage screen). Return the new list. */
  onRegenerateCodes?: () => string[];
  /** Text shown under the code box in previews (“Demo: the code is 123456”). */
  demoHint?: ReactNode;
  /** File name for the downloaded codes. Default "backup-codes.txt". */
  fileName?: string;
  /** Mark the key and codes as demo values (default true; turn off with real codes). */
  demo?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

type Step = "method" | "setup" | "verify" | "backup" | "done";
const STEPS = [
  { id: "method", title: "Method" },
  { id: "setup", title: "Set up" },
  { id: "verify", title: "Verify" },
  { id: "backup", title: "Backup codes" },
];
const METHOD_NAME: Record<TwoFactorMethod, string> = { app: "Authenticator app", sms: "Text message", key: "Security key" };

/** Groups a key in fours (“JBSW Y3DP EHPK 3PXP”). */
export function groupKey(k: string): string {
  return k.replace(/\s+/g, "").replace(/(.{4})/g, "$1 ").trim();
}

/**
 * Setup and manage. Each step moves focus to its heading; a wrong code keeps you on the step with
 * an error (and a shake, unless Reduce Motion); the backup step needs the “saved” box ticked.
 */
export function TwoFactorSetup({ enabled: enabledProp, defaultEnabled = false, onEnabledChange, method: methodProp = "app", onMethodChange, secret, accountLabel, phoneEnding, verifyCode, backupCodes, onRegenerateCodes, demoHint, fileName = "backup-codes.txt", demo = true, className }: TwoFactorSetupProps) {
  const [enabled, setEnabled] = useControllableState(enabledProp, defaultEnabled, onEnabledChange, "TwoFactorSetup");
  const [step, setStep] = useState<Step>("method");
  const [method, setMethod] = useState<TwoFactorMethod>(methodProp);
  const [codes, setCodes] = useState(backupCodes);
  const [manageCodes, setManageCodes] = useState<string[] | null>(null);
  const [confirmOff, setConfirmOff] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [changing, setChanging] = useState(false);
  const [msg, say] = useAnnouncer();
  const head = useRef<HTMLHeadingElement>(null);
  const hid = useId();
  useEffect(() => setCodes(backupCodes), [backupCodes]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // The code step focuses its first box instead (OTPInput autoFocus); the heading is just above it.
    if (step === "verify" && method !== "key") return;
    head.current?.focus();
  }, [step, enabled, manageCodes]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (s: Step) => setStep(s);
  const pick = (m: TwoFactorMethod) => {
    setMethod(m);
    onMethodChange?.(m);
  };

  if (enabled && !changing && step !== "done") {
    return (
      <section className={cx("lkm-2fa", className)} aria-labelledby={hid}>
        {manageCodes ? (
          <>
            <h2 id={hid} ref={head} tabIndex={-1} className="lkm-2fa__h">New backup codes</h2>
            <p className="lkm-muted">Your old codes no longer work.</p>
            <BackupCodes codes={manageCodes} demo={demo} fileName={fileName} onDone={() => (setManageCodes(null), say("New backup codes saved"))} />
          </>
        ) : (
          <>
            <div className="lkm-2fa__on">
              <span className="lkm-2fa__badge" aria-hidden="true"><MediaIcon name="shield" size={28} /></span>
              <div>
                <h2 id={hid} ref={head} tabIndex={-1} className="lkm-2fa__h">Two-factor authentication is on</h2>
                <p className="lkm-muted">Signing in on a new device needs your password and a code from your {METHOD_NAME[methodProp ?? method].toLowerCase()}.</p>
              </div>
            </div>
            <dl className="lkm-facts">
              <div><dt>Method</dt><dd>{METHOD_NAME[methodProp ?? method]}</dd></div>
              <div><dt>Backup codes</dt><dd>{codes.length} unused</dd></div>
            </dl>
            <div className="lkm-2fa__acts">
              {onRegenerateCodes && <button type="button" className="lkm-btn" data-size="sm" onClick={() => setConfirmRegen(true)}><MediaIcon name="retry" size={16} /> Regenerate backup codes</button>}
              <button type="button" className="lkm-btn" data-size="sm" onClick={() => { setStep("method"); setChanging(true); }}>Change method</button>
              <button type="button" className="lkm-btn" data-size="sm" data-kind="outline" onClick={() => setConfirmOff(true)}>Turn off</button>
            </div>
          </>
        )}
        <Dialog
        className="lkm-7c"
          open={confirmOff}
          onOpenChange={setConfirmOff}
          title="Turn off two-factor authentication?"
          description="Your account will be protected by your password only. Anyone who learns it could sign in."
          width={440}
          footer={
            <>
              <button type="button" className="lkm-btn" data-size="sm" data-autofocus="" onClick={() => setConfirmOff(false)}>Keep it on</button>
              <button type="button" className="lkm-btn" data-size="sm" data-kind="danger" onClick={() => { setConfirmOff(false); setEnabled(false); setStep("method"); say("Two-factor authentication turned off"); }}>Turn off</button>
            </>
          }
        />
        <Dialog
        className="lkm-7c"
          open={confirmRegen}
          onOpenChange={setConfirmRegen}
          title="Make new backup codes?"
          description="Your current codes stop working straight away."
          width={420}
          footer={
            <>
              <button type="button" className="lkm-btn" data-size="sm" data-autofocus="" onClick={() => setConfirmRegen(false)}>Cancel</button>
              <button type="button" className="lkm-btn" data-size="sm" data-kind="accent" onClick={() => { setConfirmRegen(false); const n = onRegenerateCodes?.() ?? codes; setCodes(n); setManageCodes(n); }}>Make new codes</button>
            </>
          }
        />
        <Announcer message={msg} />
      </section>
    );
  }

  return (
    <section className={cx("lkm-2fa", className)} aria-labelledby={hid}>
      {step !== "done" && <Steps steps={STEPS} value={step} onValueChange={(v) => go(v as Step)} label="Two-factor setup" size="sm" className="lkm-2fa__steps" />}
      {step === "method" && (
        <>
          <h2 id={hid} ref={head} tabIndex={-1} className="lkm-2fa__h">Choose how you’ll get codes</h2>
          <RadioGroup
            label="Method"
            hideLabel
            variant="cards"
            value={method}
            onValueChange={(v) => pick(v as TwoFactorMethod)}
            options={[
              { value: "app", label: "Authenticator app", description: "Codes from an app on your phone. Works offline. Recommended.", icon: <MediaIcon name="phone" size={22} /> },
              { value: "sms", label: "Text message", description: phoneEnding ? `We text a code to your number ending ${phoneEnding}.` : "We text a code to your phone.", icon: <MediaIcon name="message" size={22} /> },
              { value: "key", label: "Security key", description: "A physical key you plug in or tap. The strongest option.", icon: <MediaIcon name="key" size={22} /> },
            ]}
          />
          <div className="lkm-2fa__acts" data-end="">
            <button type="button" className="lkm-btn" data-size="sm" data-kind="accent" onClick={() => go("setup")}>Continue</button>
          </div>
        </>
      )}
      {step === "setup" && (
        <>
          <h2 id={hid} ref={head} tabIndex={-1} className="lkm-2fa__h">{method === "app" ? "Add your account to the app" : method === "sms" ? "Confirm your phone" : "Get your key ready"}</h2>
          {method === "app" && (
            <div className="lkm-2fa__setup">
              <figure className="lkm-2fa__qr">
                <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(demoQrSvg(secret))}`} alt="" width={168} height={168} />
                <figcaption><span className="lkm-demo">Demo</span> Decorative pattern, not a real QR code. Use the setup key.</figcaption>
              </figure>
              <div className="lkm-2fa__key">
                <p>In your authenticator app, choose <strong>Add account</strong>, then <strong>Enter a setup key</strong>:</p>
                {accountLabel && <p className="lkm-muted">Account: {accountLabel}</p>}
                <p className="lkm-2fa__secret">{demo && <><span className="lkm-demo">Demo</span> </>}<code aria-hidden="true">{groupKey(secret)}</code><span className="lk-sr-only">Setup key: {secret.replace(/\s+/g, "").split("").join(" ")}</span></p>
                <CopyButton value={secret.replace(/\s+/g, "")} label="Copy key" copiedLabel="Key copied" className="lkm-btn" data-size="sm" />
                <p className="lkm-muted">Time-based, 6 digits.</p>
              </div>
            </div>
          )}
          {method === "sms" && <p className="lkm-2fa__p">We’ll send a 6-digit code to your number ending <strong>{phoneEnding ?? "••••"}</strong>. Standard text rates may apply.</p>}
          {method === "key" && <p className="lkm-2fa__p">Have your security key nearby. On the next step, plug it in (or hold it to your phone) and touch it when it blinks.</p>}
          <div className="lkm-2fa__acts" data-end="">
            <button type="button" className="lkm-btn" data-size="sm" onClick={() => go("method")}>Back</button>
            <button type="button" className="lkm-btn" data-size="sm" data-kind="accent" onClick={() => { go("verify"); if (method === "sms") say(`Code sent to your number ending ${phoneEnding ?? ""}`); }}>{method === "sms" ? "Send code" : "Next"}</button>
          </div>
        </>
      )}
      {step === "verify" && (
        <>
          <h2 id={hid} ref={head} tabIndex={-1} className="lkm-2fa__h">{method === "key" ? "Touch your security key" : "Enter the 6-digit code"}</h2>
          {method === "key" ? (
            <KeyTouch onDone={() => (go("backup"), say("Security key registered"))} />
          ) : (
            <Verify method={method} verifyCode={verifyCode} demoHint={demoHint} onOk={() => (go("backup"), say("Code accepted"))} />
          )}
        </>
      )}
      {step === "backup" && (
        <>
          <h2 id={hid} ref={head} tabIndex={-1} className="lkm-2fa__h">Save your backup codes</h2>
          <p className="lkm-muted">If you lose your {method === "key" ? "key" : "phone"}, each code lets you sign in once. Keep them somewhere safe and private.</p>
          <BackupCodes codes={codes} demo={demo} fileName={fileName} onDone={() => { go("done"); setChanging(false); setEnabled(true); say("Two-factor authentication is on"); }} />
        </>
      )}
      {step === "done" && (
        <div className="lkm-2fa__done">
          <span className="lkm-2fa__badge" data-ok="" aria-hidden="true"><MediaIcon name="check" size={30} /></span>
          <h2 id={hid} ref={head} tabIndex={-1} className="lkm-2fa__h">You’re protected</h2>
          <p className="lkm-muted">Next time you sign in on a new device, we’ll ask for a code from your {METHOD_NAME[method].toLowerCase()}.</p>
          <button type="button" className="lkm-btn" data-size="sm" data-kind="accent" onClick={() => go("method")}>Manage two-factor</button>
        </div>
      )}
      <Announcer message={msg} />
    </section>
  );
}

function Verify({ method, verifyCode, demoHint, onOk }: { method: TwoFactorMethod; verifyCode: TwoFactorSetupProps["verifyCode"]; demoHint?: ReactNode; onOk: () => void }) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [errKey, setErrKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const id = useId();
  const check = async (c: string) => {
    setBusy(true);
    const ok = await verifyCode(c, method);
    setBusy(false);
    if (ok) {
      setErr("");
      onOk();
    } else {
      setErr("That code didn’t work. Check that your device’s time is right, then try the newest code.");
      setErrKey((k) => k + 1);
      setCode("");
      window.setTimeout(() => document.getElementById(id)?.querySelector<HTMLInputElement>("input")?.focus(), 60);
    }
  };
  return (
    <div className="lkm-2fa__verify">
      <p className="lkm-2fa__p">{method === "sms" ? "Enter the code we just texted you." : "Enter the code your authenticator app shows for this account."}</p>
      <div id={id}>
        <OTPInput length={6} value={code} onValueChange={(v) => (setCode(v), err && setErr(""))} onComplete={check} invalid={!!err} errorKey={errKey} disabled={busy} aria-label="Verification code" aria-describedby={err ? `${id}-e` : undefined} autoFocus />
      </div>
      {err && <p id={`${id}-e`} className="lkm-2fa__err" role="alert">{err}</p>}
      {demoHint && <p className="lkm-2fa__hint"><span className="lkm-demo">Demo</span> {demoHint}</p>}
    </div>
  );
}

function KeyTouch({ onDone }: { onDone: () => void }) {
  return (
    <div className="lkm-2fa__keytouch">
      <span className="lkm-2fa__keyicon" aria-hidden="true"><MediaIcon name="key" size={40} /></span>
      <p className="lkm-2fa__p">Waiting for your key… Plug it in and touch it.</p>
      <button type="button" className="lkm-btn" data-size="sm" data-kind="accent" onClick={onDone}>
        <span className="lkm-demo">Demo</span> Simulate a key touch
      </button>
    </div>
  );
}

function BackupCodes({ codes, fileName, demo, onDone }: { codes: string[]; fileName: string; demo?: boolean; onDone: () => void }) {
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState(false);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const download = () => {
    const blob = new Blob([`Backup codes (each works once)\n\n${codes.join("\n")}\n`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="lkm-2fa__codes">
      {demo && <p className="lkm-2fa__hint"><span className="lkm-demo">Demo</span> Made-up codes for this preview.</p>}
      <ol className="lkm-2fa__list" aria-label="Backup codes">
        {codes.map((c) => (
          <li key={c}><code>{c}</code></li>
        ))}
      </ol>
      <div className="lkm-2fa__acts">
        <CopyButton value={codes.join("\n")} label="Copy all" copiedLabel="Codes copied" className="lkm-btn" data-size="sm" />
        <button type="button" className="lkm-btn" data-size="sm" onClick={download}><MediaIcon name="download" size={16} /> Download .txt</button>
      </div>
      <div ref={box} className="lkm-2fa__ack">
        <Checkbox checked={saved} onCheckedChange={(v) => (setSaved(v), v && setErr(false))} aria-invalid={err || undefined} aria-describedby={err ? `${id}-e` : undefined}>
          I’ve saved these codes somewhere safe
        </Checkbox>
        {err && <p id={`${id}-e`} className="lkm-2fa__err" role="alert">Save your codes first, then tick the box.</p>}
      </div>
      <div className="lkm-2fa__acts" data-end="">
        <button
          type="button"
          className="lkm-btn"
          data-size="sm"
          data-kind="accent"
          onClick={() => {
            if (!saved) {
              setErr(true);
              box.current?.querySelector<HTMLInputElement>("input")?.focus();
              return;
            }
            onDone();
          }}
        >
          Continue
        </button>
      </div>
    </div>
  );
}
