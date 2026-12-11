// haptic / setHapticBridge live in @aadi-ui/core since 2.3; re-exported here so imports keep working.
export { haptic, setHapticBridge } from "@aadi-ui/core";
export type { HapticKind } from "@aadi-ui/core";

/** setPointerCapture that never throws (pointer already released, synthetic events). */
export function capturePointer(el: Element, id: number) {
  try {
    el.setPointerCapture(id);
  } catch {
    /* ignore */
  }
}
