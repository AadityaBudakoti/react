import { useEffect, useId, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { cx, useReducedMotion } from "@aadi-ui/react";
import { VerifiedBadge, haptic } from "@aadi-ui/social";
import { DatingIcon } from "./icons";
import { ActiveBadge, MatchPercent, MemberAvatars } from "./Badges";
import { formatDistance, profileAges, profileName, profileSpoken, type DatingProfile, type Decision, type DistanceUnit } from "./types";
import { inertAttr } from "./utils";
import "./deck.css";

/* ================================================================== swipe deck */

export interface SwipeDeckHandle {
  /** Send the top card away as if swiped (for the action row and shortcuts). */
  swipe: (d: Decision) => void;
}

export interface SwipeDeckProps<T extends { id: string }> {
  /** Cards still to decide on, top first. Remove an item in `onDecision`. */
  items: T[];
  /** Draws one card; `top` is true for the card you can swipe. */
  renderCard: (item: T, state: { top: boolean }) => ReactNode;
  /** Called with the item and the decision ("like", "pass", "super"); remove it from `items` here. */
  onDecision: (item: T, d: Decision) => void;
  /** Spoken name for announcements ("Maya, 27"). */
  getLabel: (item: T) => string;
  /** Allow swipe up / ↑ for a super like. */
  allowSuper?: boolean;
  /** An item put back by Undo: it flies back in from the side it left. */
  returning?: { id: string; from: Decision; n: number } | null;
  /** Shown when there are no cards. */
  empty?: ReactNode;
  /** Accessible name of the deck. Default "Profiles". */
  label?: string;
  /** Handle with `swipe(decision)` so an ActionRow can drive the deck. */
  deckRef?: Ref<SwipeDeckHandle>;
  /** Real 3D tilt: the card turns on its vertical axis as you drag and a light sheen slides across it (CSS 3D; off with Reduced Motion). */
  depth?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

interface Ghost<T> {
  key: number;
  item: T;
  d: Decision;
  x0: number;
  y0: number;
}

const WORD: Record<Decision, string> = { like: "Liked", pass: "Passed on", super: "Super liked" };

/**
 * A stack of cards to drag right (like), left (pass) or up (super like). The card
 * tilts with the drag and a Like / Nope / Super label fades in; let go past the line
 * (or flick) and it flies off, otherwise it springs back. The same decisions work
 * from the keyboard (← → ↑ on the focused deck) and from the action row via
 * `deckRef.swipe()`. Each decision is announced with the next profile's name.
 */
export function SwipeDeck<T extends { id: string }>({ items, renderCard, onDecision, getLabel, allowSuper = true, returning, empty, label = "Profiles", deckRef, depth, className }: SwipeDeckProps<T>) {
  const reduced = useReducedMotion();
  const region = useRef<HTMLDivElement>(null);
  const topEl = useRef<HTMLDivElement>(null);
  const hint = useId();
  const [ghosts, setGhosts] = useState<Ghost<T>[]>([]);
  const [said, setSaid] = useState("");
  const drag = useRef<{ id: number; x: number; y: number; dx: number; dy: number; on: boolean; s: { t: number; dx: number; dy: number }[] } | null>(null);
  const suppressClick = useRef(false);
  const top = items[0];

  const setVars = (dx: number, dy: number) => {
    const el = topEl.current;
    const w = el?.offsetWidth || 320;
    const h = el?.offsetHeight || 480;
    if (el) {
      el.style.setProperty("--dx", `${dx}px`);
      el.style.setProperty("--dy", `${dy}px`);
      el.style.setProperty("--r", `${dx * 0.055}`);
      el.style.setProperty("--ry", `${Math.max(-1, Math.min(1, dx / (w * 0.5)))}`);
      el.style.setProperty("--rx", `${Math.max(-1, Math.min(1, -dy / (h * 0.5)))}`);
      el.style.setProperty("--like", `${Math.max(0, Math.min(1, dx / (w * 0.28)))}`);
      el.style.setProperty("--pass", `${Math.max(0, Math.min(1, -dx / (w * 0.28)))}`);
      el.style.setProperty("--super", allowSuper ? `${Math.max(0, Math.min(1, -dy / (h * 0.22))) * (Math.abs(dx) < w * 0.2 ? 1 : 0)}` : "0");
    }
    region.current?.style.setProperty("--p", `${Math.min(1, Math.hypot(dx, dy) / (w * 0.5))}`);
  };

  const decide = (d: Decision, from: { x: number; y: number } = { x: 0, y: 0 }) => {
    if (!top) return;
    const hadFocus = topEl.current?.contains(document.activeElement);
    setGhosts((g) => [...g, { key: Date.now() + Math.random(), item: top, d, x0: from.x, y0: from.y }]);
    const next = items[1];
    setSaid(`${WORD[d]} ${getLabel(top)}. ${next ? `Next: ${getLabel(next)}.` : "No more profiles."}`);
    haptic(d === "super" ? "success" : d === "like" ? "medium" : "light");
    region.current?.style.setProperty("--p", "0");
    onDecision(top, d);
    if (hadFocus) region.current?.focus();
  };

  useImperativeHandle(deckRef, () => ({ swipe: (d: Decision) => decide(d) }));

  // Drop ghosts once their fly-off has played.
  useEffect(() => {
    if (!ghosts.length) return;
    const t = setTimeout(() => setGhosts((g) => g.slice(1)), reduced ? 180 : 420);
    return () => clearTimeout(t);
  }, [ghosts, reduced]);

  // A fresh top card starts centred.
  useEffect(() => {
    setVars(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [top?.id]);

  return (
    <div
      ref={region}
      className={cx("lkd-deck", className)}
      data-3d={depth && !reduced ? "" : undefined}
      role="region"
      aria-roledescription="card stack"
      aria-label={label}
      aria-describedby={hint}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || !top) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
          decide((e.key === "ArrowRight") !== rtl ? "like" : "pass");
        } else if (e.key === "ArrowUp" && allowSuper) {
          e.preventDefault();
          decide("super");
        }
      }}
    >
      <p className="lk-sr-only" id={hint}>
        {`Right arrow to like, left arrow to pass${allowSuper ? ", up arrow to super like" : ""}.`}
      </p>
      <div className="lkd-deck__stack">
        {items.length === 0 && <div className="lkd-deck__empty">{empty}</div>}
        {items
          .slice(0, 3)
          .map((it, i) => {
            const isTop = i === 0;
            const enter = isTop && returning && returning.id === it.id ? returning : null;
            return (
              <div
                key={enter ? `${it.id}-r${enter.n}` : it.id}
                ref={isTop ? topEl : undefined}
                className="lkd-deck__card"
                data-depth={i}
                data-enter={enter && !reduced ? enter.from : undefined}
                aria-hidden={isTop ? undefined : true}
                {...inertAttr(!isTop)}
                onPointerDown={
                  isTop
                    ? (e) => {
                        if (e.button !== 0) return;
                        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, on: false, s: [{ t: performance.now(), dx: 0, dy: 0 }] };
                      }
                    : undefined
                }
                onPointerMove={
                  isTop
                    ? (e) => {
                        const d = drag.current;
                        if (!d || d.id !== e.pointerId) return;
                        const dx = e.clientX - d.x;
                        const dy = e.clientY - d.y;
                        if (!d.on) {
                          if (Math.hypot(dx, dy) < 8) return;
                          d.on = true;
                          e.currentTarget.setPointerCapture(e.pointerId);
                          e.currentTarget.dataset.drag = "";
                        }
                        const now = performance.now();
                        d.dx = dx;
                        d.dy = dy;
                        d.s.push({ t: now, dx, dy });
                        while (d.s.length > 2 && now - d.s[0]!.t > 200) d.s.shift();
                        setVars(dx, dy);
                      }
                    : undefined
                }
                onPointerUp={
                  isTop
                    ? (e) => {
                        const d = drag.current;
                        drag.current = null;
                        if (!d || d.id !== e.pointerId || !d.on) return;
                        // Swallow the click this release may produce, but never a later one.
                        suppressClick.current = true;
                        setTimeout(() => (suppressClick.current = false), 0);
                        delete e.currentTarget.dataset.drag;
                        const w = e.currentTarget.offsetWidth;
                        const h = e.currentTarget.offsetHeight;
                        // Release speed over the last ~120 ms of movement (px/ms); zero if the finger rested.
                        const now = performance.now();
                        const last = d.s[d.s.length - 1]!;
                        const s0 = d.s.find((q) => last.t - q.t <= 120) ?? last;
                        const span = Math.max(16, last.t - s0.t);
                        const fresh = now - last.t < 80;
                        const vx = fresh ? (last.dx - s0.dx) / span : 0;
                        const vy = fresh ? (last.dy - s0.dy) / span : 0;
                        const up = allowSuper && (d.dy < -h * 0.22 || (vy < -0.9 && d.dy < -40)) && Math.abs(d.dx) < w * 0.25;
                        if (up) return decide("super", { x: d.dx, y: d.dy });
                        if (d.dx > w * 0.28 || (vx > 0.6 && d.dx > 40)) return decide("like", { x: d.dx, y: d.dy });
                        if (d.dx < -w * 0.28 || (vx < -0.6 && d.dx < -40)) return decide("pass", { x: d.dx, y: d.dy });
                        setVars(0, 0); // spring back (CSS transition)
                      }
                    : undefined
                }
                onPointerCancel={
                  isTop
                    ? (e) => {
                        drag.current = null;
                        delete e.currentTarget.dataset.drag;
                        setVars(0, 0);
                      }
                    : undefined
                }
                onClickCapture={
                  isTop
                    ? (e) => {
                        if (suppressClick.current) {
                          suppressClick.current = false;
                          e.stopPropagation();
                          e.preventDefault();
                        }
                      }
                    : undefined
                }
              >
                {renderCard(it, { top: isTop })}
                {isTop && <Stamps allowSuper={allowSuper} />}
              </div>
            );
          })
          .reverse()}
        {ghosts.map((g) => (
          <div
            key={g.key}
            className="lkd-deck__card lkd-deck__ghost"
            data-leave={g.d}
            data-still={reduced || undefined}
            aria-hidden="true"
            {...inertAttr(true)}
            style={{ ["--x0" as string]: `${g.x0}px`, ["--y0" as string]: `${g.y0}px`, ["--r0" as string]: g.x0 * 0.055, ["--like" as string]: g.d === "like" ? 1 : 0, ["--pass" as string]: g.d === "pass" ? 1 : 0, ["--super" as string]: g.d === "super" ? 1 : 0 }}
          >
            {renderCard(g.item, { top: false })}
            <Stamps allowSuper={allowSuper} />
          </div>
        ))}
      </div>
      <p className="lk-sr-only" role="status">
        {said}
      </p>
    </div>
  );
}

function Stamps({ allowSuper }: { allowSuper: boolean }) {
  return (
    <div className="lkd-stamps" aria-hidden="true">
      <span className="lkd-stamp" data-kind="like">
        <DatingIcon name="heart" filled size={20} /> Like
      </span>
      <span className="lkd-stamp" data-kind="pass">
        <DatingIcon name="close" size={18} strokeWidth={3} /> Nope
      </span>
      {allowSuper && (
        <span className="lkd-stamp" data-kind="super">
          <DatingIcon name="star" filled size={20} /> Super
        </span>
      )}
    </div>
  );
}

/* ================================================================== deck card */

export interface DeckCardProps {
  /** The profile on the card. */
  profile: DatingProfile;
  /** Distance and height units: "km" (metric) or "mi" (imperial). */
  units?: DistanceUnit;
  /** Opens the full profile. */
  onOpen?: () => void;
  /** One line under the name (first prompt answer, job…). */
  tagline?: ReactNode;
  /** Only the top card's controls are reachable. */
  interactive?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * The photo card used in the deck: tap the left or right half to step through
 * photos (progress bars at the top), name and age over a soft gradient, verified,
 * distance, activity, match %, and an info button for the full profile. Couples
 * and groups show every name and age plus their faces.
 */
export function DeckCard({ profile: p, units = "km", onOpen, tagline, interactive = true, className }: DeckCardProps) {
  const [i, setI] = useState(0);
  const n = p.photos.length;
  const photo = p.photos[Math.min(i, n - 1)];
  const name = profileName(p);
  const paired = p.members.length > 1;
  return (
    <article className={cx("lkd-dcard", className)} aria-label={profileSpoken(p)}>
      <div className="lkd-dcard__media">
        {photo && <img src={photo.src} alt={photo.alt} draggable={false} />}
        {n > 1 && (
          <div className="lkd-dcard__bars" aria-hidden="true">
            {p.photos.map((ph, k) => (
              <span key={ph.id} data-on={k === i || undefined} />
            ))}
          </div>
        )}
        {n > 1 && interactive && (
          <>
            <button type="button" className="lkd-dcard__tap" data-side="prev" aria-label="Previous photo" aria-disabled={i === 0 || undefined} onClick={() => setI((v) => Math.max(0, v - 1))} />
            <button type="button" className="lkd-dcard__tap" data-side="next" aria-label="Next photo" aria-disabled={i === n - 1 || undefined} onClick={() => setI((v) => Math.min(n - 1, v + 1))} />
            <span className="lk-sr-only" aria-live="polite">{`Photo ${i + 1} of ${n}`}</span>
          </>
        )}
        {p.match != null && <MatchPercent value={p.match} size="sm" className="lkd-dcard__match" />}
      </div>
      <div className="lkd-dcard__info">
        <ActiveBadge active={p.active} isNew={p.isNew} className="lkd-dcard__active" />
        <h3 className="lkd-dcard__name">
          {paired && p.members.every((m) => m.photo) && <MemberAvatars photos={p.members.map((m) => m.photo!)} size={26} />}
          <span>{name}</span>
          <span className="lkd-dcard__age">{profileAges(p)}</span>
          {p.verified && <VerifiedBadge size={20} label="Photo verified" />}
        </h3>
        {(p.distanceKm != null || paired) && (
          <p className="lkd-dcard__meta">
            {paired && (
              <span className="lkd-dcard__pair">
                <DatingIcon name="couple" size={15} strokeWidth={2} /> {p.members.length === 2 ? "Couple" : `Group of ${p.members.length}`}
              </span>
            )}
            {p.distanceKm != null && (
              <span>
                <DatingIcon name="location" size={14} strokeWidth={2} /> {formatDistance(p.distanceKm, units)}
              </span>
            )}
          </p>
        )}
        {tagline && <p className="lkd-dcard__tag">{tagline}</p>}
        {onOpen && interactive && (
          <button type="button" className="lkd-dcard__open" onClick={onOpen} aria-label={`Open ${name}'s profile`}>
            <DatingIcon name="chevronUp" size={20} strokeWidth={2.4} />
          </button>
        )}
      </div>
    </article>
  );
}
