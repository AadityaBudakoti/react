/**
 * DevicesList: devices signed in to the account (phone, tablet, laptop, desktop, TV, console as
 * plain outline icons) with last active, a “This device” marker, sign out of one device (with a
 * confirmation) and sign out of all other devices.
 */
import { useId, useRef, useState } from "react";
import { cx, Dialog, useNow } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, useAnnouncer } from "../browse/shared";
import { deviceIcon, type DeviceKind } from "./SignInApproval";

/** One signed-in device. */
export interface AccountDevice {
  /** Stable id. */
  id: string;
  /** Name (“Living room TV”). */
  name: string;
  /** Kind (icon). */
  kind: DeviceKind;
  /** Second line (“App 4.2”, “Web browser”). */
  detail?: string;
  /** Approximate location text. */
  location?: string;
  /** Last active (ms). */
  lastActive: number;
  /** The device you're using now (can't be signed out from here). */
  current?: boolean;
}

/** Props for `DevicesList`. */
export interface DevicesListProps {
  /** Devices. The current one is listed first, then by last active. */
  devices: AccountDevice[];
  /** Sign out of a device (after the confirmation). Omit to hide the buttons. */
  onSignOut?: (device: AccountDevice) => void;
  /** Sign out of every other device (after the confirmation). Omit to hide the button. */
  onSignOutOthers?: () => void;
  /** Clock (ms). Default Date.now() after mount. */
  now?: number;
  /** Locale. Default "en-IN". */
  locale?: string;
  /** Title. Default "Where you're signed in". */
  heading?: string;
  /** Heading level. Default 2. */
  headingLevel?: 2 | 3;
  /** Extra class on the root element. */
  className?: string;
}

/** "Active now", "5 min ago", "3 hours ago", "Yesterday", "12 Mar". */
export function activeText(t: number, now: number | null, locale = "en-IN"): string {
  if (now == null) return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(t);
  const d = Math.max(0, now - t);
  if (d < 5 * 60_000) return "Active now";
  if (d < 3_600_000) return `${Math.round(d / 60_000)} min ago`;
  if (d < 86_400_000) return `${Math.round(d / 3_600_000)} ${Math.round(d / 3_600_000) === 1 ? "hour" : "hours"} ago`;
  if (d < 2 * 86_400_000) return "Yesterday";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(t);
}

/** The device list. Sign-outs are confirmed in a dialog that starts on Cancel, then announced. */
export function DevicesList({ devices, onSignOut, onSignOutOthers, now, locale = "en-IN", heading = "Where you’re signed in", headingLevel = 2, className }: DevicesListProps) {
  const live = useNow(60_000, now == null);
  const t = now ?? live;
  const [msg, say] = useAnnouncer();
  const [confirm, setConfirm] = useState<AccountDevice | "others" | null>(null);
  const hid = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const H = `h${headingLevel}` as "h2";
  const sorted = devices.slice().sort((a, b) => Number(!!b.current) - Number(!!a.current) || b.lastActive - a.lastActive);
  const others = sorted.filter((d) => !d.current);
  const go = () => {
    if (confirm === "others") {
      onSignOutOthers?.();
      say(`Signed out of ${others.length} other ${others.length === 1 ? "device" : "devices"}`);
    } else if (confirm) {
      const i = others.findIndex((d) => d.id === confirm.id);
      onSignOut?.(confirm);
      say(`Signed out of ${confirm.name}`);
      // Keep focus in the list: the next device's button, else the previous, else the heading.
      const nextId = others[i + 1]?.id ?? others[i - 1]?.id;
      window.setTimeout(() => (listRef.current?.querySelector<HTMLElement>(`[data-dev="${nextId}"]`) ?? document.getElementById(hid))?.focus(), 360);
    }
    setConfirm(null);
  };
  return (
    <section className={cx("lkm-devs", className)} aria-labelledby={hid}>
      <div className="lkm-devs__head">
        <H id={hid} className="lkm-sec__h" tabIndex={-1}>{heading}</H>
        {onSignOutOthers && others.length > 0 && (
          <button type="button" className="lkm-btn" data-size="sm" data-kind="outline" onClick={() => setConfirm("others")}>
            <MediaIcon name="logout" size={16} /> Sign out of all other devices
          </button>
        )}
      </div>
      {sorted.length === 0 ? (
        <p className="lkm-muted">No devices are signed in.</p>
      ) : (
        <ul ref={listRef} className="lkm-devs__list">
          {sorted.map((d) => {
            const active = activeText(d.lastActive, t, locale);
            return (
              <li key={d.id} className="lkm-dev" data-current={d.current || undefined}>
                <span className="lkm-dev__icon" aria-hidden="true"><MediaIcon name={deviceIcon(d.kind)} size={26} /></span>
                <div className="lkm-dev__text">
                  <p className="lkm-dev__name">
                    {d.name}
                    {d.current && <span className="lkm-dev__this">This device</span>}
                  </p>
                  <p className="lkm-dev__sub">{[d.detail, d.location].filter(Boolean).join(" · ")}</p>
                  <p className="lkm-dev__sub" data-now={active === "Active now" || undefined}>{active}</p>
                </div>
                {onSignOut && !d.current && (
                  <button type="button" className="lkm-btn" data-size="sm" data-dev={d.id} onClick={() => setConfirm(d)}>
                    Sign out<span className="lk-sr-only"> of {d.name}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {sorted.length > 0 && others.length === 0 && <p className="lkm-muted">You’re not signed in anywhere else.</p>}
      <Dialog
        className="lkm-7c"
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm === "others" ? `Sign out of ${others.length} other ${others.length === 1 ? "device" : "devices"}?` : `Sign out of ${confirm?.name ?? ""}?`}
        description={confirm === "others" ? "You’ll stay signed in here. Anyone using those devices will need your password to get back in." : "Anyone using it will need your password to sign in again. Downloads on it stay but won’t play until then."}
        width={440}
        footer={
          <>
            <button type="button" className="lkm-btn" data-size="sm" data-autofocus="" onClick={() => setConfirm(null)}>Cancel</button>
            <button type="button" className="lkm-btn" data-size="sm" data-kind="danger" onClick={go}>Sign out</button>
          </>
        }
      />
      <Announcer message={msg} />
    </section>
  );
}
