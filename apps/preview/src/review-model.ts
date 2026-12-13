/**
 * Demo-only document model for the batch 3b preview: a few pages of blocks made
 * of runs. Just enough to drive the review / insert / layout UI for real.
 */
import { face } from "@photos";
import type { BorderPreset, BreakKind, CropRect, FieldValue, Indents, Person, WrapMode } from "@aadi-ui/editor";

export type Run =
  | { t: "text"; s: string }
  | { t: "ins"; s: string; cid: string }
  | { t: "del"; s: string; cid: string }
  | { t: "link"; s: string; href: string }
  | { t: "field"; f: FieldValue }
  | { t: "fn"; id: string; text: string }
  | { t: "math"; tex: string };

export type TextBlock = { id: string; kind: "h1" | "h2" | "h3" | "p"; runs: Run[]; ind?: Indents };
export type Block =
  | TextBlock
  | { id: string; kind: "toc" }
  | { id: string; kind: "image"; src: string; alt: string; decorative: boolean; w: number; h: number; wrap: WrapMode; crop: CropRect }
  | { id: string; kind: "table"; rows: string[][]; widths: number[]; header: boolean; border: BorderPreset; shading: string | null; spans?: Record<string, { cs: number; rs: number }> }
  | { id: string; kind: "equation"; tex: string }
  | { id: string; kind: "shape"; shape: string }
  | { id: string; kind: "chart"; chart: string }
  | { id: string; kind: "break"; br: BreakKind };

export type Doc = Block[][]; // pages → blocks

export const isText = (b: Block): b is TextBlock => b.kind === "h1" || b.kind === "h2" || b.kind === "h3" || b.kind === "p";

let n = 0;
export const uid = (p = "b") => `${p}${Date.now().toString(36)}${(n++).toString(36)}`;

/** Visible text of a block (deleted text excluded) and each run's offset range. */
export function blockText(b: TextBlock): { text: string; ranges: Array<[number, number]> } {
  let text = "";
  const ranges: Array<[number, number]> = [];
  for (const r of b.runs) {
    const s = r.t === "text" || r.t === "ins" || r.t === "link" ? r.s : "";
    ranges.push([text.length, text.length + s.length]);
    text += s;
  }
  return { text, ranges };
}

/** Merge neighbouring plain text runs and drop empty ones. */
export function normalize(runs: Run[]): Run[] {
  const out: Run[] = [];
  for (const r of runs) {
    if ((r.t === "text" || r.t === "ins" || r.t === "del" || r.t === "link") && !r.s) continue;
    const last = out[out.length - 1];
    if (last && last.t === "text" && r.t === "text") out[out.length - 1] = { t: "text", s: last.s + r.s };
    else out.push(r);
  }
  return out;
}

/**
 * Replace [start,end) inside one text/ins run. Returns null when the range spans
 * several runs (a real engine would handle that; the demo just skips it).
 */
export function replaceRange(b: TextBlock, start: number, end: number, next: string, track: { cid: string } | null): TextBlock | null {
  const { ranges } = blockText(b);
  const i = b.runs.findIndex((r, k) => (r.t === "text" || r.t === "ins") && ranges[k]![0] <= start && end <= ranges[k]![1] && ranges[k]![1] > ranges[k]![0]);
  if (i < 0) return null;
  const r = b.runs[i] as { t: "text" | "ins"; s: string; cid?: string };
  const a = start - ranges[i]![0];
  const z = end - ranges[i]![0];
  const before = r.s.slice(0, a);
  const old = r.s.slice(a, z);
  const after = r.s.slice(z);
  let mid: Run[];
  if (r.t === "ins") mid = [{ t: "ins", s: before + next + after, cid: r.cid! }];
  else if (track) mid = [{ t: "text", s: before }, ...(old ? [{ t: "del" as const, s: old, cid: track.cid }] : []), ...(next ? [{ t: "ins" as const, s: next, cid: track.cid }] : []), { t: "text", s: after }];
  else mid = [{ t: "text", s: before + next + after }];
  return { ...b, runs: normalize([...b.runs.slice(0, i), ...mid, ...b.runs.slice(i + 1)]) };
}

export function insertRun(b: TextBlock, run: Run): TextBlock {
  return { ...b, runs: normalize([...b.runs, run]) };
}

export function resolveChange(doc: Doc, cid: string, accept: boolean): Doc {
  return doc.map((pg) =>
    pg.map((b) => {
      if (!isText(b) || !b.runs.some((r) => (r.t === "ins" || r.t === "del") && r.cid === cid)) return b;
      const runs = b.runs.flatMap((r): Run[] => {
        if ((r.t === "ins" || r.t === "del") && r.cid === cid) {
          const keep = r.t === "ins" ? accept : !accept;
          return keep ? [{ t: "text", s: r.s }] : [];
        }
        return [r];
      });
      return { ...b, runs: normalize(runs) };
    }),
  );
}

export interface ChangeMeta {
  author: Person;
  createdAt: number;
}

export interface DerivedChange {
  cid: string;
  kind: "insert" | "delete" | "replace";
  text?: string;
  oldText?: string;
  blockId: string;
}

export function deriveChanges(doc: Doc): DerivedChange[] {
  const map = new Map<string, { ins: string; del: string; blockId: string; hasIns: boolean; hasDel: boolean }>();
  for (const pg of doc)
    for (const b of pg) {
      if (!isText(b)) continue;
      for (const r of b.runs) {
        if (r.t !== "ins" && r.t !== "del") continue;
        const c = map.get(r.cid) ?? { ins: "", del: "", blockId: b.id, hasIns: false, hasDel: false };
        if (r.t === "ins") (c.ins += r.s), (c.hasIns = true);
        else (c.del += r.s), (c.hasDel = true);
        map.set(r.cid, c);
      }
    }
  return [...map.entries()].map(([cid, c]) =>
    c.hasIns && c.hasDel
      ? { cid, kind: "replace" as const, text: c.ins, oldText: c.del, blockId: c.blockId }
      : c.hasIns
        ? { cid, kind: "insert" as const, text: c.ins, blockId: c.blockId }
        : { cid, kind: "delete" as const, text: c.del, blockId: c.blockId },
  );
}

// ------------------------------------------------------------------ people
export const people: Record<string, Person> = {
  me: { id: "me", name: "Aaditya B.", color: "#0a84ff" },
  priya: { id: "priya", name: "Priya Sharma", color: "#ff375f", image: face("priya") },
  marcus: { id: "marcus", name: "Marcus Chen", color: "#30d158", image: face("marcus") },
  elena: { id: "elena", name: "Elena Ruiz", color: "#ff9f0a", image: face("elena") },
};

// ------------------------------------------------------------------ image
export const demoImage = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e9bff"/><stop offset="0.55" stop-color="#ffb38a"/><stop offset="1" stop-color="#ffd9a8"/></linearGradient><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4a7a"/><stop offset="1" stop-color="#1e2747"/></linearGradient></defs><rect width="640" height="400" fill="url(#s)"/><circle cx="460" cy="190" r="46" fill="#fff4d6" opacity="0.9"/><path d="M0 300 120 190 210 260 330 140 450 250 540 200 640 270V400H0z" fill="url(#m)"/><path d="M0 340 160 270 300 330 430 280 640 340V400H0z" fill="#16203d"/></svg>`)}`;

// ------------------------------------------------------------------ content
const T = (s: string): Run => ({ t: "text", s });

export function initialDoc(): Doc {
  return [
    [
      { id: "h-title", kind: "h1", runs: [T("Northwind Field Study 2026")] },
      { id: "p-intro", kind: "p", runs: [T("This report summarises eight weeks of field work across three regions. We wanted to recieve honest feedback from the people who use our tools every day, so every visit was unannounced and every interview was recorded with consent.")] },
      { id: "toc", kind: "toc" },
      { id: "h-method", kind: "h3", runs: [T("Method")] },
      {
        id: "p-method",
        kind: "p",
        runs: [
          T("We visited 42 sites and spoke with 118 people. Each visit followed the same script"),
          { t: "fn", id: "fn1", text: "The full interview script is in Appendix A." },
          T(", and two researchers took "),
          { t: "del", s: "separate ", cid: "c1" },
          { t: "ins", s: "independent ", cid: "c1" },
          T("notes so we could compare them later. Notes were merged within 24 hours."),
        ],
      },
      { id: "p-method2", kind: "p", runs: [T("Sites were chosen at random from the customer list, weighted by region. Where a site declined, we moved to the next one on the list rather than replacing it by hand.")] },
      { id: "brk1", kind: "break", br: "page" },
    ],
    [
      { id: "h-find", kind: "h2", runs: [T("Findings")] },
      { id: "h-sub", kind: "h3", runs: [T("Setup takes too long")] },
      {
        id: "p-find1",
        kind: "p",
        runs: [
          T("Setup was the most common complaint. On average it took 47 minutes to get a new device working, and the longest setup took over three hours. "),
          { t: "ins", s: "Most of that time was spent waiting for updates. ", cid: "c2" },
          T("People definately noticed the difference when a colleague had already set things up for them."),
        ],
      },
      { id: "img1", kind: "image", src: demoImage, alt: "", decorative: false, w: 300, h: 188, wrap: "inline", crop: { x: 0, y: 0, width: 1, height: 1 } },
      { id: "p-find2", kind: "p", runs: [T("Teams that used the setup checklist finished in half the time. The checklist is one page long and fits on the back of the box. For details, "), { t: "link", s: "click here", href: "https://example.com/checklist" }, T(".")] },
      {
        id: "tbl1",
        kind: "table",
        rows: [
          ["Region", "Sites", "Avg. setup", "Satisfaction"],
          ["North", "14", "52 min", "71%"],
          ["Central", "16", "41 min", "78%"],
          ["South", "12", "49 min", "69%"],
        ],
        widths: [150, 90, 120, 120],
        header: false,
        border: "horizontal",
        shading: null,
      },
      { id: "brk2", kind: "break", br: "sectionNext" },
    ],
    [
      { id: "h-next", kind: "h2", runs: [T("What we’ll do next")] },
      { id: "p-next1", kind: "p", runs: [T("First, ship the checklist in every box. Second, pre-load updates at the warehouse so devices arrive current. Third, measure setup time again in the spring and compare it with this study.")] },
      { id: "eq1", kind: "equation", tex: "\\bar{t} = \\frac{1}{n}\\sum_{i=1}^{n} t_i" },
      { id: "p-next2", kind: "p", runs: [T("We expect average setup time to fall below 25 minutes. If it doesn’t, we’ll look at the account sign-in step next, since it was the second most common complaint.")] },
      { id: "h-thanks", kind: "h2", runs: [T("Thanks")] },
      { id: "p-thanks", kind: "p", runs: [T("Thanks to everyone who let us into their workplace, and to teh support team who answered our questions at odd hours.")] },
    ],
  ];
}

export const MISSPELLINGS: Record<string, string[]> = {
  recieve: ["receive"],
  definately: ["definitely", "defiantly"],
  teh: ["the", "tech", "ten"],
  seperate: ["separate"],
};
