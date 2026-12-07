export interface CardBox {
  id: string;
  /** Desired top (the y of the text it belongs to), in sidebar coordinates. */
  anchor: number;
  height: number;
}

/**
 * Places margin cards beside their text without overlapping, the way Pages/Docs do:
 * the active card sits exactly at its anchor; cards above it are pushed up, cards
 * below are pushed down. Ties keep input order. Returns top positions by id.
 */
export function layoutCards(boxes: CardBox[], activeId: string | null = null, gap = 8): Map<string, number> {
  const sorted = boxes
    .map((b, i) => ({ ...b, i, anchor: Number.isFinite(b.anchor) ? b.anchor : 0 }))
    .sort((a, b) => a.anchor - b.anchor || a.i - b.i);
  const out = new Map<string, number>();
  if (!sorted.length) return out;
  let pivot = activeId ? sorted.findIndex((b) => b.id === activeId) : -1;
  if (pivot < 0) {
    // No active card: flow everything downward from the first.
    let y = -Infinity;
    for (const b of sorted) {
      const top = Math.max(b.anchor, y);
      out.set(b.id, top);
      y = top + b.height + gap;
    }
    return out;
  }
  const active = sorted[pivot]!;
  out.set(active.id, active.anchor);
  // Downward from the active card.
  let y = active.anchor + active.height + gap;
  for (let i = pivot + 1; i < sorted.length; i++) {
    const b = sorted[i]!;
    const top = Math.max(b.anchor, y);
    out.set(b.id, top);
    y = top + b.height + gap;
  }
  // Upward from the active card.
  let limit = active.anchor - gap;
  for (let i = pivot - 1; i >= 0; i--) {
    const b = sorted[i]!;
    const top = Math.min(b.anchor, limit - b.height);
    out.set(b.id, top);
    limit = top - gap;
  }
  // If pushing up went above 0, shift everything down so nothing is clipped.
  const min = Math.min(...out.values());
  if (min < 0) for (const [k, v] of out) out.set(k, v - min);
  return out;
}
