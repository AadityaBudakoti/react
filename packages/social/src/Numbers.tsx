import { useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@aadi-ui/react";
import { formatCount } from "./format";

export interface RollingCountProps {
  /** The number; digits roll when it changes. */
  value: number;
  /** Spoken unit ("likes"), read with the full number. */
  label?: string;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A compact count (1.2K) that rolls up or down when it changes, like iOS.
 * The visible text is hidden from screen readers; pass `label` for the spoken form.
 */
export function RollingCount({ value, label, locale, className }: RollingCountProps) {
  const reduced = useReducedMotion();
  const prev = useRef(value);
  const dir = value >= prev.current ? 1 : -1;
  prev.current = value;
  const text = formatCount(value, locale);
  return (
    <span className={className} style={{ position: "relative", display: "inline-grid", overflow: "hidden", verticalAlign: "bottom" }}>
      <AnimatePresence initial={false} mode="popLayout" custom={dir}>
        <motion.span
          key={text}
          aria-hidden={label ? true : undefined}
          style={{ gridArea: "1 / 1", fontVariantNumeric: "tabular-nums" }}
          custom={dir}
          variants={{ enter: (d: number) => ({ y: reduced ? 0 : `${d * 70}%`, opacity: 0 }), center: { y: 0, opacity: 1 }, exit: (d: number) => ({ y: reduced ? 0 : `${d * -70}%`, opacity: 0 }) }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: "spring", stiffness: 520, damping: 34 }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
      {label && <span className="lk-sr-only">{label}</span>}
    </span>
  );
}
