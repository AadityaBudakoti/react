import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion, cx } from "@aadi-ui/react";
import { Icon } from "./icons";
import type { IconName } from "./icons";
import "./social.css";

export interface BurstProps {
  /** Change this value to fire a burst (e.g. a counter or timestamp). */
  trigger: number;
  /** Where (px, relative to the positioned parent). Default: centre. */
  x?: number;
  /** Origin y in px, relative to the positioned parent. */
  y?: number;
  /** "heart" = the big heart for double-tap; "particles" = small trail around a button. */
  kind?: "heart" | "particles";
  /** Particle icon for kind "icons". Default "heart". */
  icon?: IconName;
  /** Any CSS colour for the particles. Default system pink. */
  color?: string;
  /** Number of particles. Default 7. */
  count?: number;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * One-shot celebration: a big heart that pops and floats away (double-tap), or a
 * ring of small particles that fly out and fade (button press). Pointer-transparent.
 * With reduced motion it shows a brief, static fade instead.
 */
export function Burst({ trigger, x, y, kind = "particles", icon = "heart", color = "#ff2d55", count = 7, className }: BurstProps) {
  const reduced = useReducedMotion();
  const [shots, setShots] = useState<Array<{ id: number; x?: number; y?: number; seed: number }>>([]);
  useEffect(() => {
    if (!trigger) return;
    const id = trigger;
    setShots((s) => [...s.slice(-2), { id, x, y, seed: Math.random() }]);
    const t = window.setTimeout(() => setShots((s) => s.filter((p) => p.id !== id)), 1100);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);

  return (
    <span className={cx("lks-burst", className)} aria-hidden="true">
      <AnimatePresence>
        {shots.map((s) => {
          const pos = { left: s.x ?? "50%", top: s.y ?? "50%" };
          if (kind === "heart")
            return (
              <motion.span
                key={s.id}
                className="lks-burst__heart"
                style={{ ...pos, color }}
                initial={reduced ? { opacity: 0 } : { scale: 0.2, opacity: 0, rotate: (s.seed - 0.5) * 30 }}
                animate={reduced ? { opacity: [0, 1, 0] } : { scale: [0.2, 1.25, 1, 1], opacity: [0, 1, 1, 0], y: [0, 0, 0, -60] }}
                transition={reduced ? { duration: 0.6 } : { duration: 1, times: [0, 0.25, 0.5, 1], ease: [0.32, 0.72, 0, 1] }}
              >
                <Icon name={icon} filled size={96} />
              </motion.span>
            );
          return Array.from({ length: reduced ? 0 : count }, (_, i) => {
            const a = (i / count) * Math.PI * 2 + s.seed * 2;
            const r = 22 + ((i * 7 + s.seed * 13) % 10);
            return (
              <motion.span
                key={`${s.id}-${i}`}
                className="lks-burst__p"
                style={{ ...pos, color: i % 3 === 0 ? color : i % 3 === 1 ? "#ff9f0a" : "#ff375f" }}
                initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, scale: [0.4, 1, 0.2], opacity: [1, 1, 0] }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                {i % 2 ? <Icon name={icon} filled size={9} /> : <span className="lks-burst__dot" />}
              </motion.span>
            );
          });
        })}
      </AnimatePresence>
    </span>
  );
}
