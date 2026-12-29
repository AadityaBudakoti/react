import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button, cx, useControllableState } from "@aadi-ui/react";
import { LocateIcon } from "@aadi-ui/icons";
import { useCivic } from "./lang";
import type { Place, WardArea } from "./types";
import { findWard } from "./utils";
import { WardMap, type MapPin } from "./WardMap";
import "./civic.css";

export const EMPTY_PLACE: Place = { address: "", landmark: "" };
export const hasPin = (p: Place): p is Place & { lng: number; lat: number } => Number.isFinite(p.lng) && Number.isFinite(p.lat);

export interface LocationFieldProps {
  /** The place (controlled). */
  value?: Place;
  defaultValue?: Place;
  onValueChange?: (place: Place) => void;
  /** Ward outlines: gives a map to put the pin on, a ward list, and the ward for each pin. */
  wards?: WardArea[];
  /** Your own map (streets, satellite) instead of the ward outlines. Call `setPin` when it's pressed. */
  renderMap?: (ctx: { place: Place; setPin: (pin: MapPin) => void }) => ReactNode;
  /** Turns a pin into an address. A slow, failed or outdated answer is ignored, and typed text is never replaced. */
  lookUp?: (pin: MapPin, signal: AbortSignal) => Promise<string | null>;
  /** Error to show, e.g. when nothing was given. */
  error?: string;
  /** Seconds to wait for the device's position. Default 12. */
  timeout?: number;
  className?: string;
}

/**
 * Where the problem is: the device's position, a pin, or just an address and a
 * landmark. Every way location can fail has its own message, and typing always works.
 */
export function LocationField({ value, defaultValue = EMPTY_PLACE, onValueChange, wards, renderMap, lookUp, error, timeout = 12, className }: LocationFieldProps) {
  const { s, t, num } = useCivic();
  const id = useId();
  const [place, setPlace] = useControllableState(value, defaultValue, onValueChange, "LocationField");
  const [state, setState] = useState<"idle" | "finding" | "geoDenied" | "geoOff" | "geoSlow" | "geoNone">("idle");
  const now = useRef(place), run = useRef(0), looking = useRef<AbortController | null>(null), auto = useRef<string | null>(null);
  now.current = place;
  useEffect(() => () => { run.current++; looking.current?.abort(); }, []);
  const put = (p: Partial<Place>) => { now.current = { ...now.current, ...p }; setPlace(now.current); };
  const setPin = (pin: MapPin, accuracy?: number) => {
    const w = wards && findWard(wards, pin.lng, pin.lat);
    // Six decimals is about 10 cm: enough, and it keeps stored addresses short.
    put({ lng: +pin.lng.toFixed(6), lat: +pin.lat.toFixed(6), accuracy, ...(wards ? { ward: w?.id } : null) });
    looking.current?.abort();
    if (!lookUp) return;
    const c = (looking.current = new AbortController());
    lookUp(pin, c.signal).then((a) => {
      const typed = now.current.address.trim();
      if (c.signal.aborted || !a || (typed && typed !== auto.current)) return;
      auto.current = a; put({ address: a });
    }, () => {});
  };
  const find = () => {
    if (state === "finding") return;
    if (typeof navigator === "undefined" || !navigator.geolocation || !window.isSecureContext) return setState("geoNone");
    const mine = ++run.current;
    setState("finding");
    const end = (st: typeof state) => mine === run.current && (run.current++, setState(st));
    // Some browsers never answer while the permission question is left open, so keep our own clock too.
    const guard = window.setTimeout(() => end("geoSlow"), (timeout + 20) * 1000);
    navigator.geolocation.getCurrentPosition(
      (p) => { clearTimeout(guard); if (mine !== run.current) return; end("idle"); setPin({ lng: p.coords.longitude, lat: p.coords.latitude }, p.coords.accuracy); },
      (e) => { clearTimeout(guard); end(e.code === 1 ? "geoDenied" : e.code === 3 ? "geoSlow" : "geoOff"); },
      { enableHighAccuracy: true, timeout: timeout * 1000, maximumAge: 0 },
    );
  };
  const pinned = hasPin(place), inside = pinned && wards ? findWard(wards, place.lng, place.lat) : null;
  const pin = pinned ? { lng: place.lng, lat: place.lat } : null;
  const byHand = (p: MapPin) => { run.current++; setState("idle"); setPin(p); };
  const off = pinned && place.accuracy !== undefined ? place.accuracy : null;
  const wardName = (w: WardArea) => `${w.number !== undefined ? `${typeof w.number === "number" ? num(w.number) : w.number}, ` : ""}${t(w.name)}`;
  return (
    <div className={cx("lkv-place", className)}>
      <Button variant="tinted" tone="blue" leadingIcon={<LocateIcon size={18} />} loading={state === "finding"} loadingLabel={s("finding")} onClick={find}>{s("useMine")}</Button>
      <div role="status" className="lkv-place__say">
        {state !== "idle" && state !== "finding" && <p data-tone="orange">{s(state)}</p>}
        {state === "idle" && pinned && wards && !inside && <p data-tone="red">{s("outside")}</p>}
        {state === "idle" && inside && <p>{s("pinIn", { ward: `${s("ward", { n: "" }).trim()} ${wardName(inside)}` })}</p>}
        {state === "idle" && off !== null && <p data-tone={off > 80 ? "orange" : undefined}>{s(off > 80 ? "inaccurate" : "accurateTo", { n: num(Math.max(1, Math.round(off > 20 ? off / 10 : off) * (off > 20 ? 10 : 1))) })}</p>}
      </div>
      {renderMap ? renderMap({ place, setPin: byHand }) : wards && <><WardMap wards={wards} title={s("where")} hideTitle pin={pin} onPinChange={byHand} /><p className="lkv-hint">{s("movePin")}</p></>}
      {pinned && <button type="button" className="lkv-link" onClick={() => put({ lng: undefined, lat: undefined, accuracy: undefined, ward: undefined })}>{s("removePin")}</button>}
      <div className="lkv-field"><label className="lkv-label" htmlFor={`${id}-a`}>{s("address")}</label><input id={`${id}-a`} className="lkv-input" autoComplete="street-address" placeholder={s("addressPh")} value={place.address} aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-e` : undefined} onChange={(e) => put({ address: e.target.value })} />{error && <p className="lkv-error" id={`${id}-e`}>{error}</p>}</div>
      <div className="lkv-field"><label className="lkv-label" htmlFor={`${id}-l`}>{s("landmark")} <small>{s("optional")}</small></label><input id={`${id}-l`} className="lkv-input" placeholder={s("landmarkPh")} value={place.landmark} onChange={(e) => put({ landmark: e.target.value })} /></div>
      {wards && (
        <div className="lkv-field"><label className="lkv-label" htmlFor={`${id}-w`}>{s("chooseWard")} <small>{s("optional")}</small></label>
          <select id={`${id}-w`} className="lkv-input" value={place.ward ?? ""} onChange={(e) => put({ ward: e.target.value || undefined })}><option value="">{s("wardUnknown")}</option>{wards.map((w) => <option key={w.id} value={w.id}>{wardName(w)}</option>)}</select></div>
      )}
    </div>
  );
}
