import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useBoundsHost } from "./utils";

export interface InFrameProps {
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, a panel) instead of over the whole viewport. */
  contained?: boolean;
  /** The sheet or dialog to place. */
  children: ReactNode;
}

/**
 * Renders `contained` sheets in the nearest `[data-lks-bounds]` frame (a phone, a
 * panel) instead of inside a scrolling list or card, so they size to what you see.
 */
export function InFrame({ contained, children }: InFrameProps) {
  const a = useRef<HTMLSpanElement>(null);
  const host = useBoundsHost(a, contained);
  return (
    <>
      <span ref={a} hidden />
      {contained && host ? createPortal(children, host) : children}
    </>
  );
}
