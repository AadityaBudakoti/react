import { useEffect, useState, version, type RefObject } from "react";

const R19 = +version.split(".")[0]! >= 19;

/** `inert` that works on React 18 (string attribute) and 19 (boolean prop). */
export function inertAttr(on: boolean | undefined): Record<string, unknown> {
  return on ? { inert: R19 ? true : "" } : {};
}

/**
 * Where a `contained` sheet should live: the nearest `[data-lks-bounds]` box (a phone
 * frame, a panel) instead of a tall scrolling card, so it sizes to what you see.
 */
export function useBoundsHost(ref: RefObject<HTMLElement | null>, on: boolean | undefined): HTMLElement | null {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (on) setHost((ref.current?.closest("[data-lks-bounds]") as HTMLElement | null) ?? null);
  }, [on, ref]);
  return host;
}
