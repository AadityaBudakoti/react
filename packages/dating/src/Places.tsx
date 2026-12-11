import { useId, useRef, useState } from "react";
import { BottomSheet, cx, useReducedMotion } from "@aadi-ui/react";
import { haptic } from "@aadi-ui/social";
import { DatingIcon } from "./icons";
import { formatDistance, profileAges, profileName, profileSpoken, type DatingProfile, type DistanceUnit } from "./types";
import { timeAgo, timeAgoSpoken, useNow } from "./utils";
import { InFrame } from "./InFrame";
import "./places.css";

/* ================================================================== crossings */

export interface Crossing {
  id: string;
  profile: DatingProfile;
  /** "Café on Rajpur Road". */
  place: string;
  at: number;
  /** How many times you've crossed paths. */
  times: number;
  /** Map position 0–1 (left→right, top→bottom) for CrossingsMap. */
  x: number;
  y: number;
  charmed?: boolean;
  saved?: boolean;
  /** You both sent a charm: chat is open. */
  mutual?: boolean;
}

export interface CrossingActions {
  /** Shows Charm and is called by it. */
  onCharm?: (c: Crossing) => void;
  /** Shows Pass and is called by it. */
  onPass?: (c: Crossing) => void;
  /** Shows Save and is called with the new saved state. */
  onSave?: (c: Crossing, on: boolean) => void;
  /** Called when a crossing's person is opened. */
  onOpen?: (c: Crossing) => void;
}

function CrossingButtons({ c, onCharm, onPass, onSave }: { c: Crossing } & CrossingActions) {
  const first = c.profile.members[0]?.name ?? profileName(c.profile);
  return (
    <div className="lkd-cross__acts">
      {onPass && (
        <button type="button" className="lkd-cross__act" data-kind="pass" aria-label={`Remove ${first}`} onClick={() => onPass(c)}>
          <DatingIcon name="close" size={18} strokeWidth={2.6} />
        </button>
      )}
      {onSave && (
        <button type="button" className="lkd-cross__act" data-kind="save" aria-label={`Save ${first}`} aria-pressed={!!c.saved} onClick={() => onSave(c, !c.saved)}>
          <DatingIcon name="star" filled={c.saved} size={18} strokeWidth={2.2} />
        </button>
      )}
      {onCharm && (
        <button type="button" className="lkd-cross__act" data-kind="charm" aria-label={c.charmed ? `Charm sent to ${first}` : `Send ${first} a charm`} aria-disabled={c.charmed || undefined} onClick={() => !c.charmed && onCharm(c)}>
          <DatingIcon name="heart" filled={c.charmed} size={20} strokeWidth={2.2} />
        </button>
      )}
    </div>
  );
}

export interface CrossingsTimelineProps extends CrossingActions {
  /** Times and places you crossed paths, newest first. */
  crossings: Crossing[];
  /** Extra class on the root element. */
  className?: string;
}

/**
 * People you've crossed paths with, newest first, strung on a thin line: where,
 * when and how often, with Remove, Save and a one-tap Charm. Mutual charms say
 * “Chat open”. An ordered list of articles, so it reads in time order.
 */
export function CrossingsTimeline({ crossings, onCharm, onPass, onSave, onOpen, className }: CrossingsTimelineProps) {
  const now = useNow(60000);
  const list = [...crossings].sort((a, b) => b.at - a.at);
  return (
    <ol className={cx("lkd-cross", className)} aria-label="Crossed paths">
      {list.map((c) => (
        <li key={c.id} className="lkd-cross__item" data-mutual={c.mutual || undefined}>
          <span className="lkd-cross__dot" aria-hidden="true" />
          <article className="lkd-cross__card" aria-label={`${profileSpoken(c.profile)}, ${c.place}`}>
            <button type="button" className="lkd-cross__open" onClick={() => onOpen?.(c)} aria-label={`Open ${profileName(c.profile)}'s profile`}>
              <img src={c.profile.photos[0]?.src} alt="" />
            </button>
            <div className="lkd-cross__text">
              <p className="lkd-cross__name">
                {profileName(c.profile)}, {profileAges(c.profile)}
                {c.mutual && <span className="lkd-cross__mutual">Chat open</span>}
              </p>
              <p className="lkd-cross__where">
                <DatingIcon name="location" size={13} strokeWidth={2.2} /> {c.place} · <time dateTime={new Date(c.at).toISOString()}><span aria-hidden="true">{timeAgo(c.at, now)}</span><span className="lk-sr-only">{timeAgoSpoken(c.at, now)}</span></time>
              </p>
              <p className="lkd-cross__times">{c.times === 1 ? "Crossed paths once" : `Crossed paths ${c.times} times`}</p>
            </div>
            <CrossingButtons c={c} onCharm={onCharm} onPass={onPass} onSave={onSave} />
          </article>
        </li>
      ))}
    </ol>
  );
}

export interface CrossingsMapProps extends CrossingActions {
  /** Crossings to pin on the map (approximate areas, never exact spots). */
  crossings: Crossing[];
  /** Map label ("Dehradun"). */
  area: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * The same crossings as teardrop pins on a simple map. Each pin is a button
 * (“Maya, café on Rajpur Road, 11 minutes ago”); choosing one shows a callout with
 * the same actions. The map art is decorative; pins are in time order for Tab.
 */
export function CrossingsMap({ crossings, area, onCharm, onPass, onSave, onOpen, className }: CrossingsMapProps) {
  const now = useNow(60000);
  const [sel, setSel] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const list = [...crossings].sort((a, b) => b.at - a.at);
  const cur = list.find((c) => c.id === sel);
  const callId = useId();
  return (
    <div className={cx("lkd-map", className)} data-still={reduced || undefined}>
      <svg className="lkd-map__art" viewBox="0 0 400 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="400" height="520" className="lkd-map__land" />
        <path d="M-10 380 C 80 340 120 420 220 390 S 360 330 420 360 L 420 430 C 340 400 280 470 200 450 S 60 410 -10 450 Z" className="lkd-map__water" />
        <rect x="250" y="70" width="110" height="90" rx="18" className="lkd-map__park" />
        <rect x="30" y="200" width="80" height="70" rx="14" className="lkd-map__park" />
        {[60, 140, 230, 310].map((y) => (
          <path key={`h${y}`} d={`M0 ${y} L400 ${y + (y % 3) * 6}`} className="lkd-map__road" />
        ))}
        {[70, 170, 260, 340].map((x) => (
          <path key={`v${x}`} d={`M${x} 0 L${x + (x % 4) * 5} 520`} className="lkd-map__road" />
        ))}
        <path d="M0 470 L400 120" className="lkd-map__road lkd-map__road--main" />
      </svg>
      <p className="lkd-map__area" aria-hidden="true">
        {area}
      </p>
      <ul className="lkd-map__pins" aria-label={`Crossed paths on the map of ${area}`}>
        {list.map((c) => (
          <li key={c.id} style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}>
            <button
              type="button"
              className="lkd-map__pin"
              data-on={sel === c.id || undefined}
              data-mutual={c.mutual || undefined}
              aria-expanded={sel === c.id}
              aria-controls={callId}
              onClick={() => {
                haptic("selection");
                setSel((s) => (s === c.id ? null : c.id));
              }}
            >
              <svg viewBox="0 0 36 46" aria-hidden="true">
                <path d="M18 45s15-15.2 15-27A15 15 0 0 0 3 18c0 11.8 15 27 15 27z" />
              </svg>
              <img src={c.profile.members[0]?.photo ?? c.profile.photos[0]?.src} alt="" />
              <span className="lk-sr-only">{`${profileName(c.profile)}, ${c.place}, ${timeAgoSpoken(c.at, now)}`}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="lkd-map__call" id={callId} aria-live="polite">
        {cur && (
          <article className="lkd-cross__card lkd-map__card" aria-label={`${profileSpoken(cur.profile)}, ${cur.place}`}>
            <button type="button" className="lkd-cross__open" onClick={() => onOpen?.(cur)} aria-label={`Open ${profileName(cur.profile)}'s profile`}>
              <img src={cur.profile.photos[0]?.src} alt="" />
            </button>
            <div className="lkd-cross__text">
              <p className="lkd-cross__name">
                {profileName(cur.profile)}, {profileAges(cur.profile)}
              </p>
              <p className="lkd-cross__where">
                {cur.place} · {timeAgo(cur.at, now)}
              </p>
              <p className="lkd-cross__times">{cur.times === 1 ? "Crossed paths once" : `Crossed paths ${cur.times} times`}</p>
            </div>
            <CrossingButtons c={cur} onCharm={onCharm} onPass={onPass} onSave={onSave} />
          </article>
        )}
      </div>
    </div>
  );
}

/* ================================================================== nearby grid */

export type TapKind = "friendly" | "hot" | "looking";

export const TAP_LABEL: Record<TapKind, { label: string; glyph: string }> = {
  friendly: { label: "Friendly", glyph: "👋" },
  hot: { label: "Hot", glyph: "🔥" },
  looking: { label: "Looking", glyph: "👀" },
};

export interface NearbyPerson {
  id: string;
  profile: DatingProfile;
  online?: boolean;
  favourite?: boolean;
  /** A tap you sent them. */
  tapped?: TapKind;
}

export interface NearbyGridProps {
  /** People nearby with distance and last-active. */
  people: NearbyPerson[];
  /** Distance and height units: "km" (metric) or "mi" (imperial). */
  units?: DistanceUnit;
  /** Called when a person is opened. */
  onOpen?: (p: NearbyPerson) => void;
  /** Shows a star and is called with the new favourite state. */
  onFavourite?: (p: NearbyPerson, on: boolean) => void;
  /** Send a lightweight tap (opens a small picker). */
  onTap?: (p: NearbyPerson, kind: TapKind) => void;
  /** Tap kinds to offer, in order. */
  tapKinds?: TapKind[];
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A dense grid of faces nearest first, with an online dot and distance. Each tile
 * opens the person; a star saves them; long-press or the tap button sends a quick
 * “tap” (friendly, hot, looking: or your own set) without typing.
 */
export function NearbyGrid({ people, units = "km", onOpen, onFavourite, onTap, tapKinds = ["friendly", "hot", "looking"], contained, className }: NearbyGridProps) {
  const [tapFor, setTapFor] = useState<NearbyPerson | null>(null);
  const sorted = [...people].sort((a, b) => (a.profile.distanceKm ?? 1e9) - (b.profile.distanceKm ?? 1e9));
  const press = useRef<number>(0);
  return (
    <>
      <ul className={cx("lkd-near", className)} aria-label="Nearby, closest first">
        {sorted.map((n) => {
          const name = profileName(n.profile);
          return (
            <li key={n.id} className="lkd-near__tile">
              <button
                type="button"
                className="lkd-near__open"
                onClick={() => onOpen?.(n)}
                onPointerDown={() => {
                  if (!onTap) return;
                  press.current = window.setTimeout(() => {
                    press.current = -1;
                    haptic("medium");
                    setTapFor(n);
                  }, 500);
                }}
                onPointerUp={() => press.current > 0 && clearTimeout(press.current)}
                onPointerLeave={() => press.current > 0 && clearTimeout(press.current)}
                onClickCapture={(e) => {
                  if (press.current === -1) {
                    press.current = 0;
                    e.preventDefault();
                    e.stopPropagation();
                  }
                }}
              >
                <img src={n.profile.members[0]?.photo ?? n.profile.photos[0]?.src} alt="" />
                <span className="lkd-near__info">
                  <span className="lkd-near__name">
                    {n.online && <span className="lkd-near__dot" aria-hidden="true" />}
                    {n.profile.members.length > 1 ? name : n.profile.members[0]?.name}
                  </span>
                  {n.profile.distanceKm != null && <span className="lkd-near__dist" aria-hidden="true">{formatDistance(n.profile.distanceKm, units).replace(" away", "")}</span>}
                </span>
                {n.tapped && (
                  <span className="lkd-near__tapped" aria-hidden="true">
                    {TAP_LABEL[n.tapped].glyph}
                  </span>
                )}
                <span className="lk-sr-only">{`${profileSpoken(n.profile)}${n.online ? ", online now" : ""}${n.profile.distanceKm != null ? `, ${formatDistance(n.profile.distanceKm, units)}` : ""}${n.tapped ? `, you sent a ${TAP_LABEL[n.tapped].label.toLowerCase()} tap` : ""}`}</span>
              </button>
              <div className="lkd-near__btns">
                {onTap && (
                  <button type="button" className="lkd-near__mini" aria-label={`Tap ${name}`} aria-haspopup="dialog" onClick={() => setTapFor(n)}>
                    <DatingIcon name="hand" size={15} strokeWidth={2.2} />
                  </button>
                )}
                {onFavourite && (
                  <button type="button" className="lkd-near__mini" data-on={n.favourite || undefined} aria-label={`Favourite ${name}`} aria-pressed={!!n.favourite} onClick={() => onFavourite(n, !n.favourite)}>
                    <DatingIcon name="star" filled={n.favourite} size={15} strokeWidth={2.2} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {onTap && (
        <InFrame contained={contained}>
        <BottomSheet open={tapFor != null} onOpenChange={(o) => !o && setTapFor(null)} title={tapFor ? `Tap ${profileName(tapFor.profile)}` : "Tap"} detents={[0.4]} contained={contained}>
          <div className="lkd-taps" role="group" aria-label="Kind of tap">
            {tapKinds.map((k) => (
              <button
                key={k}
                type="button"
                className="lkd-taps__btn"
                data-kind={k}
                aria-pressed={tapFor?.tapped === k}
                onClick={() => {
                  if (!tapFor) return;
                  haptic(k === "hot" ? "success" : "light");
                  onTap(tapFor, k);
                  setTapFor(null);
                }}
              >
                <span className="lkd-taps__glyph" aria-hidden="true">
                  {TAP_LABEL[k].glyph}
                </span>
                {TAP_LABEL[k].label}
              </button>
            ))}
          </div>
          <p className="lkd-taps__note">They'll see it in their Taps. No message needed.</p>
        </BottomSheet>
        </InFrame>
      )}
    </>
  );
}
