export type DiffPart = { type: "same" | "add" | "del"; text: string };

/** Splits into words and the whitespace/punctuation between them (kept as tokens). */
function tokenize(s: string): string[] {
  return s.match(/[\p{L}\p{N}’'_-]+|\s+|[^\s\p{L}\p{N}]/gu) ?? [];
}

/**
 * Word-level diff (LCS). Fine for paragraphs; for very long inputs it falls back
 * to a whole-paragraph replace instead of using quadratic memory.
 */
export function diffWords(a: string, b: string, maxCells = 4_000_000): DiffPart[] {
  if (a === b) return a ? [{ type: "same", text: a }] : [];
  const x = tokenize(a);
  const y = tokenize(b);
  if (x.length * y.length > maxCells) return [...(a ? [{ type: "del" as const, text: a }] : []), ...(b ? [{ type: "add" as const, text: b }] : [])];
  // Trim common prefix/suffix to keep the table small.
  let pre = 0;
  while (pre < x.length && pre < y.length && x[pre] === y[pre]) pre++;
  let suf = 0;
  while (suf < x.length - pre && suf < y.length - pre && x[x.length - 1 - suf] === y[y.length - 1 - suf]) suf++;
  const xs = x.slice(pre, x.length - suf);
  const ys = y.slice(pre, y.length - suf);
  const n = xs.length;
  const m = ys.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i]![j] = xs[i] === ys[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const out: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    const last = out[out.length - 1];
    if (last && last.type === type) last.text += text;
    else out.push({ type, text });
  };
  if (pre) push("same", x.slice(0, pre).join(""));
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (xs[i] === ys[j]) push("same", xs[i++]!), j++;
    else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) push("del", xs[i++]!);
    else push("add", ys[j++]!);
  }
  while (i < n) push("del", xs[i++]!);
  while (j < m) push("add", ys[j++]!);
  if (suf) push("same", x.slice(x.length - suf).join(""));
  // Whitespace-only changes between two edits read better attached to them.
  return out;
}

export type ParaDiff = { type: "same" | "changed" | "add" | "del"; before?: string; after?: string; parts?: DiffPart[] };

/** Paragraph alignment (LCS on exact paragraphs), then word diffs inside changed pairs. */
export function diffParagraphs(a: string[], b: string[]): ParaDiff[] {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const raw: ParaDiff[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) raw.push({ type: "same", before: a[i], after: b[j] }), i++, j++;
    else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) raw.push({ type: "del", before: a[i++] });
    else raw.push({ type: "add", after: b[j++] });
  }
  while (i < n) raw.push({ type: "del", before: a[i++] });
  while (j < m) raw.push({ type: "add", after: b[j++] });
  // Pair runs of deleted and added paragraphs that are similar into "changed" ones.
  const out: ParaDiff[] = [];
  let k = 0;
  while (k < raw.length) {
    if (raw[k]!.type !== "del" && raw[k]!.type !== "add") {
      out.push(raw[k++]!);
      continue;
    }
    const dels: string[] = [];
    const adds: string[] = [];
    while (k < raw.length && (raw[k]!.type === "del" || raw[k]!.type === "add")) {
      const r = raw[k++]!;
      if (r.type === "del") dels.push(r.before!);
      else adds.push(r.after!);
    }
    // One paragraph swapped for one paragraph in the same place reads as an edit.
    if (dels.length === 1 && adds.length === 1) {
      out.push({ type: "changed", before: dels[0], after: adds[0], parts: diffWords(dels[0]!, adds[0]!) });
      continue;
    }
    let ai = 0;
    for (const d of dels) {
      // Find the next added paragraph similar enough to be an edit of this one.
      let match = -1;
      for (let j = ai; j < adds.length; j++) {
        if (similarity(d, adds[j]!) >= 0.5) {
          match = j;
          break;
        }
      }
      if (match < 0) {
        out.push({ type: "del", before: d });
        continue;
      }
      while (ai < match) out.push({ type: "add", after: adds[ai++] });
      out.push({ type: "changed", before: d, after: adds[ai], parts: diffWords(d, adds[ai]!) });
      ai++;
    }
    while (ai < adds.length) out.push({ type: "add", after: adds[ai++] });
  }
  return out;
}

/** Share of words two paragraphs have in common (0–1), by word-diff. */
function similarity(a: string, b: string): number {
  const parts = diffWords(a, b, 250_000);
  let same = 0;
  let total = 0;
  for (const p of parts) {
    const n = p.text.match(/[\p{L}\p{N}’']+/gu)?.length ?? 0;
    if (p.type === "same") same += n * 2;
    total += n;
  }
  const words = (a.match(/[\p{L}\p{N}’']+/gu)?.length ?? 0) + (b.match(/[\p{L}\p{N}’']+/gu)?.length ?? 0);
  return words ? same / words : 0;
}
