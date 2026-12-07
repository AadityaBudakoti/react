/**
 * "Save to tab" flight: a copy of an icon arcs from one element to another,
 * followed by a fading trail, then the target gives a small bounce.
 * Uses the Web Animations API (transform + opacity only). Reduced motion: just
 * the bounce. Safe to call on the server (no-op).
 */
export function flyTo(from: Element | null, to: Element | null, opts: { trail?: number; duration?: number; color?: string } = {}) {
  if (typeof window === "undefined" || !from || !to) return;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.lkMotion === "reduce";
  const bounce = () =>
    (to as HTMLElement).animate?.([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(0.94)" }, { transform: "scale(1)" }], {
      duration: 420,
      easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
    });
  if (reduced || typeof (from as HTMLElement).animate !== "function") {
    bounce();
    return;
  }
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const src = from.querySelector("svg") ?? from;
  const sx = a.left + a.width / 2, sy = a.top + a.height / 2;
  const ex = b.left + b.width / 2, ey = b.top + b.height / 2;
  // Control point above the higher of the two, so the path arcs up and over.
  const cx = (sx + ex) / 2, cy = Math.min(sy, ey) - Math.max(80, Math.abs(ex - sx) * 0.35);
  const steps = 14;
  const frames: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * sx + 2 * u * t * cx + t * t * ex;
    const y = u * u * sy + 2 * u * t * cy + t * t * ey;
    frames.push({ transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${1.1 - 0.6 * t})`, opacity: i === steps ? 0 : 1, offset: t });
  }
  const duration = opts.duration ?? 620;
  const n = 1 + (opts.trail ?? 3);
  let done = 0;
  for (let k = 0; k < n; k++) {
    const ghost = document.createElement("div");
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.cssText = `position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;will-change:transform,opacity;color:${opts.color ?? getComputedStyle(from).color};opacity:${k ? 0.5 / k : 1}`;
    ghost.appendChild(src.cloneNode(true));
    document.body.appendChild(ghost);
    const anim = ghost.animate(
      frames.map((f) => ({ ...f, opacity: (f.opacity as number) * (k ? 0.55 / k : 1) })),
      { duration, delay: k * 38, easing: "cubic-bezier(0.45, 0, 0.2, 1)", fill: "both" },
    );
    anim.onfinish = anim.oncancel = () => {
      ghost.remove();
      if (k === 0) bounce();
      done++;
    };
  }
  return done;
}
