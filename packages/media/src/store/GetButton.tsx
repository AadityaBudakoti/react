/**
 * GetButton: the store's one action button. Get → spinner → a progress ring with a stop square →
 * Open; a price that asks for a second press to buy; Update, re-download from the cloud, Paused,
 * Waiting and Error with Retry. Width never changes between states (every label is measured in an
 * invisible sizer), the pill morphs into a circle (instantly under Reduce Motion), the name always
 * says the state, and changes are announced politely once (never the progress).
 */
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, useAnnouncer } from "../browse/shared";
import { priceText } from "./shared";

/** What the button shows. */
export type GetState = "get" | "loading" | "downloading" | "paused" | "waiting" | "installing" | "open" | "update" | "redownload" | "error";

/** What a press asks for. "buy" comes after a second press on a price. */
export type GetAction = "get" | "buy" | "stop" | "resume" | "cancel" | "open" | "update" | "redownload" | "retry";

/** Props for `GetButton`. */
export interface GetButtonProps {
  /** Current state (controlled: the app owns the download). */
  state: GetState;
  /** Download progress 0–1 for "downloading" and "paused". */
  progress?: number;
  /** App name, used in every accessible name ("Get Lumen Notes"). */
  appName: string;
  /** Price in whole currency units; 0 or undefined = free. A price asks for a second press. */
  price?: number;
  /** ISO currency for the price. Default "INR". */
  currency?: string;
  /** Locale for the price. Default "en-IN". */
  locale?: string;
  /** Show the “In‑App Purchases” note under the button (and read it as its description). */
  inAppPurchases?: boolean;
  /** Called with what the press asks for. */
  onAction?: (action: GetAction) => void;
  /** Text for the open state. Default "Open" (games often say "Play"). */
  openLabel?: string;
  /** sm: 28 px, md: 32 px (default). The hit area is 44 px on touch either way. */
  size?: "sm" | "md";
  /** "tinted" (grey pill, default), "filled" (accent pill) or "glass" (over artwork). */
  variant?: "tinted" | "filled" | "glass";
  /** Any CSS colour for the label, ring and filled pill. Default the system blue. */
  accent?: string;
  /** Announce state changes in a polite live region. Default true. */
  announce?: boolean;
  /** Disable the button (e.g. offline). */
  disabled?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const CIRCLE: GetState[] = ["loading", "downloading", "paused", "waiting", "installing", "redownload"];

function nameFor(state: GetState, app: string, price: string | null, pct: number, openLabel: string, confirming: boolean): string {
  if (state === "get") return confirming ? `Confirm: buy ${app} for ${price}` : price ? `Buy ${app} for ${price}` : `Get ${app}`;
  switch (state) {
    case "loading": return `Getting ${app}`;
    case "downloading": return `Stop downloading ${app}, ${pct}%`;
    case "paused": return `Resume downloading ${app}, paused at ${pct}%`;
    case "waiting": return `Cancel download of ${app}, waiting`;
    case "installing": return `Installing ${app}`;
    case "open": return `${openLabel} ${app}`;
    case "update": return `Update ${app}`;
    case "redownload": return `Download ${app} again`;
    case "error": return `Retry downloading ${app}, download failed`;
  }
}

function sayFor(prev: GetState, next: GetState, app: string): string | null {
  if (prev === next) return null;
  if (next === "downloading" && prev !== "installing") return prev === "paused" ? `Resumed ${app}` : `Downloading ${app}`;
  if (next === "paused") return `${app} paused`;
  if (next === "waiting") return `${app} is waiting to download`;
  if (next === "installing") return `Installing ${app}`;
  if (next === "open") return prev === "update" || prev === "open" ? null : `${app} installed`;
  if (next === "error") return `${app} couldn’t download`;
  if ((next === "get" || next === "redownload" || next === "update") && (prev === "downloading" || prev === "paused" || prev === "waiting")) return `Download of ${app} stopped`;
  return null;
}

/**
 * The store's Get / price / progress / Open button. Put it next to the app's name. Space and Enter
 * press it; on a price, the first press turns it into “Buy” for 5 seconds (Esc or leaving resets).
 */
export function GetButton({ state, progress = 0, appName, price, currency = "INR", locale = "en-IN", inAppPurchases, onAction, openLabel = "Open", size = "md", variant = "tinted", accent, announce = true, disabled, className }: GetButtonProps) {
  const reduced = useReducedMotion();
  const [msg, say] = useAnnouncer();
  const [confirming, setConfirming] = useState(false);
  const noteId = useId();
  const priced = price ? priceText(price, currency, locale) : null;
  const pct = Math.round(Math.max(0, Math.min(1, progress)) * 100);
  const prev = useRef(state);
  useEffect(() => {
    const s = sayFor(prev.current, state, appName);
    prev.current = state;
    if (s && announce) say(s);
    if (state !== "get") setConfirming(false);
  }, [state, appName, announce, say]);
  useEffect(() => {
    if (!confirming) return;
    const t = window.setTimeout(() => setConfirming(false), 5000);
    return () => window.clearTimeout(t);
  }, [confirming]);

  const busy = state === "loading" || state === "installing";
  const press = () => {
    if (disabled || busy) return;
    switch (state) {
      case "get":
        if (priced && !confirming) {
          setConfirming(true);
          if (announce) say(`Press again to buy ${appName} for ${priced}`);
          return;
        }
        setConfirming(false);
        onAction?.(priced ? "buy" : "get");
        return;
      case "downloading": return onAction?.("stop");
      case "paused": return onAction?.("resume");
      case "waiting": return onAction?.("cancel");
      case "open": return onAction?.("open");
      case "update": return onAction?.("update");
      case "redownload": return onAction?.("redownload");
      case "error": return onAction?.("retry");
    }
  };

  const circle = CIRCLE.includes(state);
  const label = state === "get" ? (confirming ? "Buy" : priced ?? "Get") : state === "open" ? openLabel : state === "update" ? "Update" : state === "error" ? "Retry" : "";
  const sizer = ["Get", "Buy", openLabel, "Update", "Retry", priced ?? ""].filter(Boolean);

  return (
    <span
      className={cx("lkm-get", className)}
      data-state={confirming ? "confirm" : state}
      data-size={size}
      data-variant={variant}
      data-still={reduced || undefined}
      style={accent ? ({ "--lkm-get": accent } as CSSProperties) : undefined}
    >
      <button
        type="button"
        className="lkm-get__btn"
        disabled={disabled}
        aria-disabled={busy || undefined}
        aria-describedby={inAppPurchases ? noteId : undefined}
        onClick={press}
        onBlur={() => setConfirming(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && confirming) {
            e.preventDefault();
            e.stopPropagation();
            setConfirming(false);
          }
        }}
      >
        <span className="lkm-get__sizer" aria-hidden="true">
          {sizer.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </span>
        <span className="lkm-get__face" data-circle={circle || undefined} aria-hidden="true" style={{ "--p": pct / 100 } as CSSProperties}>
          {label && <span className="lkm-get__label">{state === "error" && <MediaIcon name="alert" size={14} />}{label}</span>}
          {(state === "loading" || state === "installing" || state === "waiting") && (
            <svg className="lkm-get__spin" viewBox="0 0 32 32" data-kind={state}>
              <circle cx="16" cy="16" r="13" />
            </svg>
          )}
          {(state === "downloading" || state === "paused") && (
            <>
              <svg className="lkm-get__ring" viewBox="0 0 32 32">
                <circle cx="16" cy="16" r="13" className="lkm-get__track" />
                <circle cx="16" cy="16" r="13" className="lkm-get__bar" pathLength={100} />
              </svg>
              <span className="lkm-get__glyph">{state === "paused" ? <MediaIcon name="arrowDown" size={14} /> : <MediaIcon name="stop" size={14} />}</span>
            </>
          )}
          {state === "waiting" && <span className="lkm-get__glyph"><MediaIcon name="stop" size={12} /></span>}
          {state === "redownload" && <span className="lkm-get__glyph" data-cloud=""><MediaIcon name="cloudDown" size={24} /></span>}
        </span>
        <span className="lk-sr-only">{nameFor(state, appName, priced, pct, openLabel, confirming)}</span>
      </button>
      {inAppPurchases && (
        <span id={noteId} className="lkm-get__iap">
          In‑App Purchases
        </span>
      )}
      {announce && <Announcer message={msg} />}
    </span>
  );
}
