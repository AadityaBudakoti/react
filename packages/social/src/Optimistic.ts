import { useCallback, useEffect, useRef, useState } from "react";
import { haptic } from "./haptics";

/**
 * Optimistic on/off with a count (likes, saves, reposts). Flips immediately; if
 * `commit` returns a promise that rejects, it rolls back and bumps `failed`
 * (use it to shake the button). Only the latest request can roll back.
 */
export function useOptimisticToggle(serverOn: boolean, serverCount: number, commit?: (next: boolean) => void | Promise<unknown>) {
  const [override, setOverride] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(0);
  const seq = useRef(0);
  useEffect(() => setOverride(null), [serverOn, serverCount]);
  const on = override ?? serverOn;
  const count = Math.max(0, serverCount + (on === serverOn ? 0 : on ? 1 : -1));
  const toggle = useCallback(
    (next?: boolean) => {
      const want = next ?? !(override ?? serverOn);
      if (want === (override ?? serverOn)) return;
      setOverride(want);
      const id = ++seq.current;
      const r = commit?.(want);
      if (r && typeof (r as Promise<unknown>).then === "function")
        (r as Promise<unknown>).catch(() => {
          if (id !== seq.current) return;
          setOverride(null);
          setFailed((f) => f + 1);
          haptic("error");
        });
    },
    [commit, override, serverOn],
  );
  return { on, count, toggle, failed };
}
