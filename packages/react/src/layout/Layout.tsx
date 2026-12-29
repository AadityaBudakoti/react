import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { HoverCard as HC } from "radix-ui";
import { cx } from "../utils";
import "./layout.css";

export interface ScrollAreaProps {
  children: ReactNode;
  /** Accessible name. Give one when the content has no focusable parts, so keyboard users can reach and scroll it. */
  label?: string;
  /** Soft fade at the edges that have more to scroll to. Default true. */
  fade?: boolean;
  /** Which way it scrolls. Default "vertical". */
  orientation?: "vertical" | "horizontal" | "both";
  /** Called near the end of the content: load more here. */
  onEndReached?: () => void;
  className?: string;
  style?: CSSProperties;
}

/** Native scrolling with a slim scrollbar and edge fades that only show where there is more. */
export function ScrollArea({ children, label, fade = true, orientation = "vertical", onEndReached, className, style }: ScrollAreaProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ t: false, b: false, l: false, r: false });
  const end = useRef(onEndReached);
  end.current = onEndReached;
  const near = useRef(false);
  const read = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const x = Math.abs(el.scrollLeft);
    const rtl = getComputedStyle(el).direction === "rtl";
    const maxX = el.scrollWidth - el.clientWidth;
    const maxY = el.scrollHeight - el.clientHeight;
    const s = x > 1, e = x < maxX - 1;
    const n = { t: el.scrollTop > 1, b: el.scrollTop < maxY - 1, l: rtl ? e : s, r: rtl ? s : e };
    setEdge((p) => (p.t === n.t && p.b === n.b && p.l === n.l && p.r === n.r ? p : n));
    const close = orientation === "horizontal" ? maxX - x < 80 : maxY - el.scrollTop < 80;
    if (close && !near.current && (maxY > 0 || maxX > 0)) end.current?.();
    near.current = close;
  }, [orientation]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [read, children]);
  return (
    <div
      ref={ref}
      className={cx("lk-scroll", className)}
      data-orientation={orientation}
      data-top={(fade && edge.t) || undefined}
      data-bottom={(fade && edge.b) || undefined}
      data-left={(fade && edge.l) || undefined}
      data-right={(fade && edge.r) || undefined}
      role={label ? "region" : undefined}
      aria-label={label}
      tabIndex={label ? 0 : undefined}
      style={style}
      onScroll={read}
    >
      {children}
    </div>
  );
}

export interface HoverCardProps {
  /** The link or name it belongs to: one element that takes a ref and focus. */
  children: ReactNode;
  /** The preview. Extra information only: touch users never see it, so nothing essential goes here. */
  content: ReactNode;
  /** Whether it shows (controlled). */
  open?: boolean;
  /** Initial state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Rest time before it opens, in ms. Default 450. */
  openDelay?: number;
  /** Default "bottom". Flips when there is no room. */
  side?: "top" | "bottom" | "left" | "right";
  /** Default "center". */
  align?: "start" | "center" | "end";
  className?: string;
}

/** Preview card for a link or a name, on hover or keyboard focus. You can move the pointer into it. */
export function HoverCard({ children, content, open, defaultOpen, onOpenChange, openDelay = 450, side = "bottom", align = "center", className }: HoverCardProps) {
  return (
    <HC.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} openDelay={openDelay} closeDelay={180}>
      <HC.Trigger asChild>{children}</HC.Trigger>
      <HC.Portal>
        <HC.Content className={cx("lk-popover lk-hovercard lk-glass", className)} side={side} align={align} sideOffset={8} collisionPadding={10}>
          {content}
        </HC.Content>
      </HC.Portal>
    </HC.Root>
  );
}
