import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { motion } from "motion/react";
import { cx, useMagnetic, useReducedMotion } from "@aadi-ui/react";
import { haptic } from "./haptics";
import type { HapticKind } from "./haptics";
import "./social.css";

export interface PressableProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"> {
  /** Button content. */
  children: ReactNode;
  /** Pull toward the pointer on hover (mouse/trackpad only). */
  magnetic?: boolean;
  /** Haptic on press (Android; iOS via setHapticBridge). */
  hapticKind?: HapticKind | false;
  /** Scale when pressed. Default 0.9 (icon buttons). */
  pressScale?: number;
}

/**
 * Icon-button feel: iOS press (shrink + dim, spring back) on touch, magnetic pull
 * and a soft lift on hover with a pointer. Respects reduced motion.
 */
export const Pressable = forwardRef<HTMLButtonElement, PressableProps>(function Pressable(
  { children, magnetic = true, hapticKind = "light", pressScale = 0.9, className, onClick, onPointerEnter, onPointerMove, onPointerLeave, ...rest },
  ref,
) {
  const reduced = useReducedMotion();
  const mag = useMagnetic({ enabled: magnetic, strength: 0.3, max: 5 });
  return (
    <motion.button
      ref={ref}
      type="button"
      className={cx("lks-press", className)}
      style={mag.active ? { x: mag.x, y: mag.y } : undefined}
      whileTap={reduced ? undefined : { scale: pressScale, opacity: 0.72 }}
      transition={{ type: "spring", stiffness: 600, damping: 30 }}
      onPointerEnter={(e) => {
        mag.handlers.onPointerEnter(e);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        mag.handlers.onPointerMove(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        mag.handlers.onPointerLeave(e);
        onPointerLeave?.(e);
      }}
      onClick={(e) => {
        if (hapticKind) haptic(hapticKind);
        onClick?.(e);
      }}
      {...(rest as object)}
    >
      {children}
    </motion.button>
  );
});
