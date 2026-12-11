/**
 * Demo only: a Pages-style window driving every batch 3b component against a small
 * in-memory document model (review-model.ts). Find, comments, track changes,
 * spelling, versions, accessibility, inserts and page layout all change real data.
 */
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button, Dialog, DropdownMenu, Popover, SegmentedControl, Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator, ToolbarSpacer, TooltipProvider, useToast } from "@aadi-ui/react";
import type { MenuEntry } from "@aadi-ui/react";
import {
  A11yChecker,
  AltTextDialog,
  AvatarStack,
  BreakMarker,
  ChangeCard,
  ColumnResizer,
  ColumnsPicker,
  CommentsSidebar,
  CropOverlay,
  EquationEditor,
  FindReplaceBar,
  FootnoteMarker,
  Gallery,
  HeaderFooterBar,
  Icons,
  ImageFrame,
  InsertFieldMenu,
  LinkPopover,
  OutlinePane,
  PX,
  PageSetupDialog,
  PageThumbnails,
  PrintDialog,
  ReviewBar,
  Ruler,
  SaveStatus,
  SpellingPopover,
  StatusBar,
  SymbolPicker,
  TableGridPicker,
  TableToolbar,
  TitleBar,
  TocBlock,
  VersionCompare,
  VersionHistory,
  WrapPicker,
  defaultCharts,
  defaultShapes,
  findMatches,
  formatField,
  loadKatex,
  paperSizes,
  renderMath,
  type A11yIssue,
  type ColumnsValue,
  type CommentThread,
  type CropRect,
  type FindOptions,
  type Indents,
  type MarkupMode,
  type PageSetupValue,
  type Rect,
  type TabStop,
  type TableCommand,
  type TocEntry,
  type Unit,
  type Version,
} from "@aadi-ui/editor";
import {
  MISSPELLINGS,
  blockText,
  deriveChanges,
  initialDoc,
  insertRun,
  isText,
  normalize,
  people,
  replaceRange,
  resolveChange,
  uid,
  type Block,
  type ChangeMeta,
  type Doc,
  type Run,
  type TextBlock,
} from "./review-model";
import "katex/dist/katex.min.css";
import "./review-demo.css";

const ME = people.me!;
const MIN = 60000;
const DAY = 86400000;

type Panel = "comments" | "changes" | "history" | "a11y" | "none";
type Side = "pages" | "outline" | "none";

interface Thread {
  id: string;
  blockId: string;
  start: number;
  end: number;
  quote: string;
  comments: CommentThread["comments"];
  resolved?: boolean;
}

interface VersionRec extends Version {
  snapshot?: Doc;
}

interface Deco {
  start: number;
  end: number;
  rank: number;
  wrap: (child: ReactNode, key: string) => ReactNode;
}

// ------------------------------------------------------------------ helpers
const headingLevel = (b: Block) => (b.kind === "h1" ? 1 : b.kind === "h2" ? 2 : b.kind === "h3" ? 3 : 0);

function tocFrom(doc: Doc): TocEntry[] {
  const out: TocEntry[] = [];
  doc.forEach((pg, p) =>
    pg.forEach((b) => {
      const l = headingLevel(b);
      if (l && isText(b) && b.id !== "h-title") out.push({ id: b.id, level: l, text: blockText(b).text, page: p + 1 });
    }),
  );
  return out;
}

function findBlock(doc: Doc, id: string): { p: number; i: number; b: Block } | null {
  for (let p = 0; p < doc.length; p++) {
    const i = doc[p]!.findIndex((b) => b.id === id);
    if (i >= 0) return { p, i, b: doc[p]![i]! };
  }
  return null;
}

function mapBlock(doc: Doc, id: string, fn: (b: Block) => Block | null): Doc {
  return doc.map((pg) => pg.flatMap((b) => (b.id === id ? (fn(b) ? [fn(b)!] : []) : [b])));
}

function insertAfter(doc: Doc, afterId: string | null, block: Block): Doc {
  const at = afterId ? findBlock(doc, afterId) : null;
  if (!at) return doc.map((pg, p) => (p === doc.length - 1 ? [...pg, block] : pg));
  return doc.map((pg, p) => (p === at.p ? [...pg.slice(0, at.i + 1), block, ...pg.slice(at.i + 1)] : pg));
}

const wordCount = (doc: Doc) =>
  doc.flat().reduce((n, b) => (isText(b) ? n + (blockText(b).text.match(/[\p{L}\p{N}’']+/gu)?.length ?? 0) : n), 0);

const charCount = (doc: Doc) => doc.flat().reduce((n, b) => (isText(b) ? n + blockText(b).text.length : n), 0);

function initialVersions(doc: Doc): VersionRec[] {
  const now = Date.now();
  const older = doc.map((pg) => pg.map((b) => (b.id === "h-title" && isText(b) ? { ...b, runs: [{ t: "text" as const, s: "Northwind Field Study (draft)" }] } : b)));
  return [
    { id: "current", createdAt: now, authors: [ME], current: true },
    { id: "v4", createdAt: now - 22 * MIN, authors: [people.marcus!] , snapshot: doc },
    { id: "v3", createdAt: now - DAY - 3 * 3600000, name: "Sent to Priya", authors: [ME, people.priya!], snapshot: older },
    { id: "v2", createdAt: now - DAY - 5 * 3600000, authors: [ME], snapshot: older },
    { id: "v1", createdAt: now - 6 * DAY, name: "First draft", authors: [ME], snapshot: older.map((pg, p) => (p === 2 ? pg.slice(0, 2) : pg)) },
  ];
}

const A4: PageSetupValue = {
  width: paperSizes[0]!.width,
  height: paperSizes[0]!.height,
  orientation: "portrait",
  margins: { top: PX.cm * 2.2, right: PX.cm * 2.2, bottom: PX.cm * 2.2, left: PX.cm * 2.2 },
};

/** Renders KaTeX lazily (shared by blocks and inline runs). */
function MathView({ tex, display }: { tex: string; display: boolean }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    loadKatex().then(
      (k) => {
        const r = renderMath(k, tex, display);
        if (live) setHtml(r.ok ? r.html : null);
      },
      () => live && setHtml(null),
    );
    return () => {
      live = false;
    };
  }, [tex, display]);
  return html ? <span className="rv-math" dangerouslySetInnerHTML={{ __html: html }} /> : <code className="rv-math rv-math--raw">{tex}</code>;
}

/** Sets each thread's start/end from its quote, so demo data can't drift from the text. */
function anchorQuotes(doc: Doc, ts: Thread[]): Thread[] {
  return ts.map((t) => {
    const at = findBlock(doc, t.blockId);
    if (!at || !isText(at.b)) return t;
    const i = blockText(at.b).text.indexOf(t.quote);
    return i < 0 ? t : { ...t, start: i, end: i + t.quote.length };
  });
}

// ------------------------------------------------------------------ the demo
export function ReviewDemo() {
  const { toast } = useToast();
  const [doc, setDoc] = useState<Doc>(initialDoc);
  const docRef = useRef(doc);
  const [versions, setVersions] = useState<VersionRec[]>(() => initialVersions(doc));
  const [versionSel, setVersionSel] = useState<string>("current");
  const lastAutosave = useRef(0);
  const [save, setSave] = useState<"saved" | "saving" | "edited">("saved");

  /** Every edit goes through here: keeps an autosave version of what was there before. */
  const commit = useCallback((fn: (d: Doc) => Doc) => {
    const prev = docRef.current;
    const next = fn(prev);
    if (next === prev) return;
    docRef.current = next;
    setDoc(next);
    setSave("saving");
    window.setTimeout(() => setSave("saved"), 700);
    const now = Date.now();
    if (now - lastAutosave.current > 45000) {
      lastAutosave.current = now;
      setVersions((v) => [v[0]!, { id: uid("v"), createdAt: now, authors: [ME], snapshot: prev }, ...v.slice(1)].slice(0, 40));
    }
  }, []);

  // ---- page & view
  const [setup, setSetup] = useState<PageSetupValue>(A4);
  const [unit, setUnit] = useState<Unit>("cm");
  const [zoom, setZoom] = useState(75);
  const [side, setSide] = useState<Side>("pages");
  const [panel, setPanel] = useState<Panel>("comments");
  const [invisibles, setInvisibles] = useState(false);
  const [columns, setColumns] = useState<ColumnsValue>({ count: 1, gap: PX.cm * 0.8, line: false, preset: "equal" });
  const [hf, setHf] = useState<{ region: "header" | "footer"; page: number } | null>(null);
  const [diffFirst, setDiffFirst] = useState(true);
  const [diffOddEven, setDiffOddEven] = useState(false);
  const [pageSetupOpen, setPageSetupOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [currentHeading, setCurrentHeading] = useState<string | null>(null);

  const pw = setup.orientation === "portrait" ? setup.width : setup.height;
  const ph = setup.orientation === "portrait" ? setup.height : setup.width;
  const m = setup.margins;
  const textWidth = pw - m.left - m.right;
  const scale = zoom / 100;

  // ---- selection
  const [activeBlock, setActiveBlock] = useState<string>("p-intro");
  const [selectedObj, setSelectedObj] = useState<string | null>(null);
  const [tabsByBlock, setTabsByBlock] = useState<Record<string, TabStop[]>>({ "p-intro": [{ pos: PX.cm * 4, type: "left" }, { pos: PX.cm * 10, type: "decimal" }] });

  // ---- find
  const [findOpen, setFindOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [replacement, setReplacement] = useState("");
  const [findOpts, setFindOpts] = useState<FindOptions>({});
  const [showReplace, setShowReplace] = useState(false);
  const [hit, setHit] = useState(0);

  // ---- review
  const [showReview, setShowReview] = useState(true);
  const [tracking, setTracking] = useState(true);
  const [markup, setMarkup] = useState<MarkupMode>("all");
  const [changeMeta, setChangeMeta] = useState<Record<string, ChangeMeta>>(() => ({
    c1: { author: people.priya!, createdAt: Date.now() - 3 * 3600000 },
    c2: { author: people.marcus!, createdAt: Date.now() - 40 * MIN },
  }));
  const [activeChange, setActiveChange] = useState<string | null>(null);
  const [threads, setThreads] = useState<Thread[]>(() => anchorQuotes(doc, [
    {
      id: "t1",
      blockId: "p-intro",
      start: 85,
      end: 107,
      quote: "recieve honest feedback",
      comments: [
        { id: "c-a", author: people.priya!, body: "Can we say how many people declined to be recorded?", createdAt: Date.now() - 5 * 3600000 },
        { id: "c-b", author: ME, body: "Nine. I’ll add it to the method section.", createdAt: Date.now() - 4 * 3600000 },
      ],
    },
    {
      id: "t2",
      blockId: "p-method",
      start: 0,
      end: 24,
      quote: "We visited 42 sites",
      comments: [{ id: "c-c", author: people.marcus!, body: "42 or 43? The spreadsheet says 43 — one site was visited twice.", createdAt: Date.now() - 50 * MIN }],
    },
    {
      id: "t3",
      blockId: "p-method",
      start: 25,
      end: 47,
      quote: "spoke with 118 people",
      comments: [{ id: "c-d", author: people.elena!, body: "Should we break this down by role?", createdAt: Date.now() - 30 * MIN }],
    },
    {
      id: "t4",
      blockId: "p-find1",
      start: 0,
      end: 39,
      quote: "Setup was the most common complaint",
      comments: [{ id: "c-e", author: people.priya!, body: "Lead with this in the summary.", createdAt: Date.now() - 2 * DAY }],
      resolved: true,
    },
  ]));
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [showResolved, setShowResolved] = useState(false);

  // ---- spelling
  const [ignored, setIgnored] = useState<Set<string>>(() => new Set());
  const [spell, setSpell] = useState<{ blockId: string; start: number; end: number; word: string; rect: Rect; keyboard: boolean } | null>(null);

  // ---- inserts
  const [link, setLink] = useState<{ rect: Rect; edit?: { blockId: string; run: number }; href: string; text: string } | null>(null);
  const [eq, setEq] = useState<{ tex: string; display: boolean; editId?: string } | null>(null);
  const [alt, setAlt] = useState<string | null>(null);
  const [crop, setCrop] = useState<{ id: string; rect: CropRect } | null>(null);
  const [recentSymbols, setRecentSymbols] = useState<string[]>(["—", "€", "→", "©"]);
  const [openPop, setOpenPop] = useState<string | null>(null);

  // ---- versions / a11y
  const [onlyNamed, setOnlyNamed] = useState(false);
  const [showChanges, setShowChanges] = useState(false);
  const [a11yIgnored, setA11yIgnored] = useState<Set<string>>(() => new Set());
  const [checking, setChecking] = useState(false);

  // ---- TOC
  const [tocSnap, setTocSnap] = useState<TocEntry[]>(() => tocFrom(doc));
  const [tocUpdating, setTocUpdating] = useState(false);

  const viewing = versionSel !== "current" ? versions.find((v) => v.id === versionSel)?.snapshot ?? null : null;
  const shown = viewing ?? doc;
  const interactive = !viewing;

  const canvasRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);

  // ================================================================ derived
  const allText = useMemo(() => shown.flat().filter(isText), [shown]);

  const findResult = useMemo(() => {
    const out: Array<{ blockId: string; start: number; end: number }> = [];
    if (!findOpen || !query) return { matches: out, error: null as string | null };
    for (const b of allText) {
      const r = findMatches(blockText(b).text, query, findOpts);
      if (!r.ok) return { matches: out, error: r.error };
      for (const mt of r.matches) out.push({ blockId: b.id, ...mt });
    }
    return { matches: out, error: null };
  }, [allText, query, findOpts, findOpen]);
  const matches = findResult.matches;
  const curHit = matches.length ? Math.min(hit, matches.length - 1) : -1;

  const changes = useMemo(() => deriveChanges(shown), [shown]);
  const changeIdx = activeChange ? changes.findIndex((c) => c.cid === activeChange) : -1;

  const misspellings = useMemo(() => {
    const out: Array<{ blockId: string; start: number; end: number; word: string }> = [];
    for (const b of allText) {
      const t = blockText(b).text;
      for (const mt of t.matchAll(/\p{L}+/gu)) {
        const w = mt[0].toLowerCase();
        if (MISSPELLINGS[w] && !ignored.has(w)) out.push({ blockId: b.id, start: mt.index, end: mt.index + mt[0].length, word: mt[0] });
      }
    }
    return out;
  }, [allText, ignored]);

  const fnNumbers = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of shown.flat()) if (isText(b)) for (const r of b.runs) if (r.t === "fn") map.set(r.id, map.size + 1);
    return map;
  }, [shown]);

  const toc = useMemo(() => tocFrom(shown), [shown]);
  const tocStale = JSON.stringify(toc) !== JSON.stringify(tocSnap);

  const issues: A11yIssue[] = useMemo(() => {
    const out: A11yIssue[] = [];
    let prev = 0;
    shown.forEach((pg, p) =>
      pg.forEach((b) => {
        if (b.kind === "image" && !b.alt && !b.decorative)
          out.push({ id: `alt:${b.id}`, severity: "error", title: "Image has no description", location: `Image on page ${p + 1}`, description: "Screen readers will announce it as “image” with no other information. Describe what it shows, or mark it decorative.", fixLabel: "Add Description…" });
        const l = headingLevel(b);
        if (l) {
          if (prev && l > prev + 1)
            out.push({ id: `h:${b.id}`, severity: "warning", title: `Heading level skips from ${prev} to ${l}`, location: `“${isText(b) ? blockText(b).text : ""}”, page ${p + 1}`, description: "People who navigate by headings may think they missed a section.", fixLabel: `Make it Heading ${prev + 1}` });
          prev = l;
        }
        if (b.kind === "table" && !b.header)
          out.push({ id: `th:${b.id}`, severity: "warning", title: "Table has no header row", location: `Table on page ${p + 1}`, description: "Without a header row, screen readers can’t say which column a value belongs to.", fixLabel: "Use First Row as Header" });
        if (isText(b))
          for (const r of b.runs)
            if (r.t === "link" && /^(click here|here|read more|link)$/i.test(r.s.trim()))
              out.push({ id: `ln:${b.id}`, severity: "tip", title: "Link text doesn’t say where it goes", location: `“${r.s}”, page ${p + 1}`, description: "Links are often read out of context. Use words that describe the destination, like “the setup checklist”." });
      }),
    );
    return out.filter((i) => !a11yIgnored.has(i.id));
  }, [shown, a11yIgnored]);

  // ================================================================ scrolling
  const scrollToEl = useCallback((el: Element | null | undefined, block: "start" | "center" = "center") => {
    const c = canvasRef.current;
    if (!el || !c) return;
    const r = el.getBoundingClientRect();
    const cr = c.getBoundingClientRect();
    const top = block === "start" ? r.top - cr.top + c.scrollTop - 56 : r.top - cr.top + c.scrollTop - c.clientHeight / 2 + r.height / 2;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.lkMotion === "reduce";
    c.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
  }, []);

  const onCanvasScroll = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const cr = c.getBoundingClientRect();
    const mid = cr.top + c.clientHeight / 2;
    const pages = Array.from(c.querySelectorAll<HTMLElement>(".rv-page:not(.rv-page--mini)"));
    let cur = 0;
    pages.forEach((p, i) => {
      if (p.getBoundingClientRect().top <= mid) cur = i;
    });
    setCurrentPage(cur);
    const heads = Array.from(c.querySelectorAll<HTMLElement>("[data-heading]"));
    let h: string | null = heads[0]?.dataset.block ?? null;
    for (const el of heads) if (el.getBoundingClientRect().top <= cr.top + c.clientHeight / 3) h = el.dataset.block ?? h;
    setCurrentHeading(h);
  }, []);
  useEffect(() => {
    onCanvasScroll();
  }, [onCanvasScroll, zoom, setup, shown]);

  const jumpToPage = (i: number) => scrollToEl(canvasRef.current?.querySelectorAll(".rv-page:not(.rv-page--mini)")[i], "start");
  const jumpToBlock = (id: string) => {
    const el = canvasRef.current?.querySelector(`[data-block="${CSS.escape(id)}"]`);
    scrollToEl(el, "start");
    if (el instanceof HTMLElement) {
      el.classList.remove("rv-flash");
      void el.offsetWidth;
      el.classList.add("rv-flash");
    }
  };

  // Keep the current find hit / change in view.
  useEffect(() => {
    if (curHit >= 0) scrollToEl(canvasRef.current?.querySelector("[data-hit-current]"));
  }, [curHit, query, findOpts, scrollToEl]);
  useEffect(() => {
    if (activeChange) scrollToEl(canvasRef.current?.querySelector(`[data-cid="${CSS.escape(activeChange)}"]`));
  }, [activeChange, scrollToEl]);

  // ⌘F / Ctrl+F (only while focus is inside the demo window, never hijacking the page).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!windowRef.current?.contains(document.activeElement) && document.activeElement !== document.body) return;
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFindOpen(true);
        setShowReplace(e.shiftKey || showReplace);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showReplace]);

  // ================================================================ comment anchors
  const [anchors, setAnchors] = useState<Record<string, number>>({});
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row || panel !== "comments") return;
    const measure = () => {
      const top = row.getBoundingClientRect().top;
      const next: Record<string, number> = {};
      for (const t of threads) {
        const el = row.querySelector(`[data-thread="${CSS.escape(t.id)}"]`) ?? row.querySelector(`[data-block="${CSS.escape(t.blockId)}"]`);
        if (el) next[t.id] = el.getBoundingClientRect().top - top;
      }
      setAnchors((a) => (JSON.stringify(a) === JSON.stringify(next) ? a : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    return () => ro.disconnect();
  }, [threads, shown, zoom, setup, panel, side, columns, showResolved]);

  // ================================================================ actions
  const newCid = (author = ME) => {
    const cid = uid("c");
    setChangeMeta((m0) => ({ ...m0, [cid]: { author, createdAt: Date.now() } }));
    return cid;
  };

  const replaceCurrent = () => {
    const mt = matches[curHit];
    if (!mt) return;
    let ok = true;
    commit((d) =>
      mapBlock(d, mt.blockId, (b) => {
        if (!isText(b)) return b;
        const r = replaceRange(b, mt.start, mt.end, replacement, tracking ? { cid: newCid() } : null);
        if (!r) ok = false;
        return r ?? b;
      }),
    );
    if (!ok) toast({ title: "Couldn’t replace this match", description: "It spans formatted text. (Demo limitation.)", kind: "warning" });
  };

  const replaceAll = () => {
    let done = 0;
    let skipped = 0;
    commit((d) => {
      let out = d;
      const byBlock = new Map<string, typeof matches>();
      for (const mt of matches) byBlock.set(mt.blockId, [...(byBlock.get(mt.blockId) ?? []), mt]);
      for (const [id, ms] of byBlock)
        out = mapBlock(out, id, (b) => {
          if (!isText(b)) return b;
          let cur = b;
          for (const mt of [...ms].reverse()) {
            const r = replaceRange(cur, mt.start, mt.end, replacement, tracking ? { cid: newCid() } : null);
            if (r) (cur = r), done++;
            else skipped++;
          }
          return cur;
        });
      return out;
    });
    toast({ title: `Replaced ${done} ${done === 1 ? "match" : "matches"}`, description: skipped ? `${skipped} skipped (spans formatted text).` : tracking ? "Recorded as tracked changes." : undefined });
  };

  const accept = (cid: string, yes: boolean) => {
    const list = changes;
    const i = list.findIndex((c) => c.cid === cid);
    commit((d) => resolveChange(d, cid, yes));
    const next = list[i + 1] ?? list[i - 1];
    setActiveChange(next && next.cid !== cid ? next.cid : null);
  };

  const insertIntoActive = (run: Run) => {
    commit((d) =>
      mapBlock(d, activeBlock, (b) => {
        if (!isText(b)) return b;
        if (tracking && (run.t === "text" || run.t === "link")) {
          const cid = newCid();
          return insertRun(b, run.t === "text" ? { t: "ins", s: run.s, cid } : run);
        }
        return insertRun(b, run);
      }),
    );
  };

  const insertBlock = (b: Block) => {
    commit((d) => insertAfter(d, activeBlock, b));
    setSelectedObj(b.id);
    requestAnimationFrame(() => requestAnimationFrame(() => jumpToBlock(b.id)));
  };

  const removeBlock = (id: string) => {
    commit((d) => mapBlock(d, id, () => null));
    setSelectedObj(null);
  };

  const tableCmd = (id: string, cmd: TableCommand, cell: { r: number; c: number }) => {
    if (cmd === "deleteTable") return removeBlock(id);
    commit((d) =>
      mapBlock(d, id, (b) => {
        if (b.kind !== "table") return b;
        const rows = b.rows.map((r) => r.slice());
        let widths = b.widths.slice();
        const cols = widths.length;
        const blank = () => Array.from({ length: cols }, () => "");
        switch (cmd) {
          case "rowAbove":
            rows.splice(cell.r, 0, blank());
            break;
          case "rowBelow":
            rows.splice(cell.r + 1, 0, blank());
            break;
          case "colBefore":
          case "colAfter": {
            const at = cmd === "colBefore" ? cell.c : cell.c + 1;
            rows.forEach((r) => r.splice(at, 0, ""));
            const w = Math.max(48, Math.floor(widths[cell.c]! / 2));
            widths[cell.c] = widths[cell.c]! - w;
            widths.splice(at, 0, w);
            break;
          }
          case "deleteRow":
            if (rows.length > 1) rows.splice(cell.r, 1);
            break;
          case "deleteCol":
            if (cols > 1) {
              rows.forEach((r) => r.splice(cell.c, 1));
              const w = widths.splice(cell.c, 1)[0]!;
              widths[Math.min(cell.c, widths.length - 1)]! += w;
            }
            break;
          case "headerRow":
            return { ...b, header: !b.header };
          case "distributeCols": {
            const total = widths.reduce((a, x) => a + x, 0);
            widths = widths.map(() => total / widths.length);
            break;
          }
        }
        // Demo simplification: changing rows/columns clears merged cells.
        return { ...b, rows, widths, spans: {} };
      }),
    );
  };

  // ================================================================ rendering pieces
  const decorationsFor = (b: TextBlock): Deco[] => {
    if (!interactive) return [];
    const out: Deco[] = [];
    for (const t of threads) {
      if (t.blockId !== b.id || (t.resolved && !showResolved && t.id !== activeThread) || panel !== "comments") continue;
      out.push({
        start: t.start,
        end: t.end,
        rank: 0,
        wrap: (ch, k) => (
          <mark
            key={k}
            className="lk-commented"
            data-thread={t.id}
            data-active={t.id === activeThread || undefined}
            onClick={(e) => {
              e.stopPropagation();
              setActiveThread(t.id);
            }}
          >
            {ch}
          </mark>
        ),
      });
    }
    for (const s of misspellings) {
      if (s.blockId !== b.id) continue;
      out.push({
        start: s.start,
        end: s.end,
        rank: 1,
        wrap: (ch, k) => (
          <span
            key={k}
            className="lk-misspelled rv-spell"
            role="button"
            tabIndex={0}
            aria-label={`${s.word}, possibly misspelled. Press Enter for suggestions.`}
            onClick={(e) => {
              e.stopPropagation();
              setSpell({ ...s, rect: e.currentTarget.getBoundingClientRect(), keyboard: false });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " " || (e.key === "F10" && e.shiftKey) || e.key === "ContextMenu") {
                e.preventDefault();
                setSpell({ ...s, rect: e.currentTarget.getBoundingClientRect(), keyboard: true });
              }
            }}
          >
            {ch}
          </span>
        ),
      });
    }
    matches.forEach((mt, i) => {
      if (mt.blockId !== b.id) return;
      out.push({
        start: mt.start,
        end: mt.end,
        rank: 2,
        wrap: (ch, k) => (
          <mark key={k} className="lk-find-hit" data-current={i === curHit || undefined} data-hit-current={i === curHit || undefined}>
            {ch}
          </mark>
        ),
      });
    });
    return out;
  };

  const slice = (s: string, a: number, decos: Deco[], keyBase: string): ReactNode[] => {
    const z = a + s.length;
    const cuts = new Set([a, z]);
    for (const d of decos) {
      if (d.start > a && d.start < z) cuts.add(d.start);
      if (d.end > a && d.end < z) cuts.add(d.end);
    }
    const pts = [...cuts].sort((x, y) => x - y);
    const out: ReactNode[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const x = pts[i]!;
      const y = pts[i + 1]!;
      let node: ReactNode = s.slice(x - a, y - a);
      const cover = decos.filter((d) => d.start <= x && d.end >= y && d.end > d.start).sort((p, q) => q.rank - p.rank);
      cover.forEach((d, j) => (node = d.wrap(node, `${keyBase}-${x}-${j}`)));
      out.push(<Fragment key={`${keyBase}-${x}`}>{node}</Fragment>);
    }
    return out;
  };

  const renderRuns = (b: TextBlock, pageIdx: number, mini: boolean): ReactNode[] => {
    const { ranges } = blockText(b);
    const decos = mini ? [] : decorationsFor(b);
    return b.runs.map((r, i) => {
      const k = `${b.id}-${i}`;
      const a = ranges[i]![0];
      switch (r.t) {
        case "del":
          return (
            <del key={k} className="lk-del" data-cid={mini ? undefined : r.cid} data-active={(!mini && r.cid === activeChange) || undefined} onClick={() => !mini && setActiveChange(r.cid)}>
              {r.s}
            </del>
          );
        case "ins":
          return (
            <ins key={k} className="lk-ins" data-cid={mini ? undefined : r.cid} data-active={(!mini && r.cid === activeChange) || undefined} onClick={() => !mini && setActiveChange(r.cid)}>
              {slice(r.s, a, decos, k)}
            </ins>
          );
        case "link":
          return mini ? (
            <span key={k} className="rv-link">{r.s}</span>
          ) : (
            <a
              key={k}
              className="rv-link"
              href={r.href}
              onClick={(e) => {
                e.preventDefault();
                if (!interactive) return;
                setLink({ rect: e.currentTarget.getBoundingClientRect(), edit: { blockId: b.id, run: i }, href: r.href, text: r.s });
              }}
            >
              {slice(r.s, a, decos, k)}
            </a>
          );
        case "field":
          return (
            <span key={k} className="rv-field" title={mini ? undefined : "Field — updates automatically"}>
              {formatField(r.f, { page: pageIdx + 1, pages: shown.length })}
            </span>
          );
        case "fn": {
          const num = String(fnNumbers.get(r.id) ?? "?");
          return mini || !interactive ? (
            <sup key={k} className="rv-fnref">{num}</sup>
          ) : (
            <FootnoteMarker
              key={k}
              label={num}
              text={r.text}
              onGoTo={() => jumpToBlock(`fn-${r.id}`)}
              onEdit={(text) => commit((d) => mapBlock(d, b.id, (x) => (isText(x) ? { ...x, runs: x.runs.map((y) => (y.t === "fn" && y.id === r.id ? { ...y, text } : y)) } : x)))}
              onDelete={() => commit((d) => mapBlock(d, b.id, (x) => (isText(x) ? { ...x, runs: normalize(x.runs.filter((y) => !(y.t === "fn" && y.id === r.id))) } : x)))}
            />
          );
        }
        case "math":
          return <MathView key={k} tex={r.tex} display={false} />;
        default:
          return <Fragment key={k}>{slice(r.s, a, decos, k)}</Fragment>;
      }
    });
  };

  return (
    <TooltipProvider>
      <div ref={windowRef} className="ed-window rv-window">
        <TitleBar
          leading={<span className="rv-traffic" aria-hidden="true"><i /><i /><i /></span>}
          title={<span className="rv-doctitle">Field Study</span>}
          status={<SaveStatus state={save} />}
          trailing={<AvatarStack people={[people.priya!, people.marcus!, people.elena!]} />}
        />
        <RvToolbar
          side={side}
          setSide={setSide}
          panel={panel}
          setPanel={setPanel}
          openPop={openPop}
          setOpenPop={setOpenPop}
          disabled={!interactive}
          invisibles={invisibles}
          setInvisibles={setInvisibles}
          showReview={showReview}
          setShowReview={setShowReview}
          onFind={() => setFindOpen(true)}
          onComment={() => {
            const at = findBlock(docRef.current, activeBlock);
            if (!at || !isText(at.b)) return;
            const t = blockText(at.b).text;
            const end = Math.max(1, Math.min(t.length, (t.search(/[.!?](\s|$)/) + 1) || t.length));
            const id = uid("t");
            setThreads((ts) => [...ts, { id, blockId: activeBlock, start: 0, end, quote: t.slice(0, end), comments: [] }]);
            setPanel("comments");
            setActiveThread(id);
          }}
          onTable={(size) => {
            setOpenPop(null);
            const cols = Math.max(1, size.cols);
            insertBlock({
              id: uid("tbl"),
              kind: "table",
              rows: Array.from({ length: size.rows }, () => Array.from({ length: cols }, () => "")),
              widths: Array.from({ length: cols }, () => Math.floor(textWidth / cols)),
              header: true,
              border: "all",
              shading: null,
            });
          }}
          onShape={(id) => {
            setOpenPop(null);
            insertBlock({ id: uid("shp"), kind: "shape", shape: id });
          }}
          onChart={(id) => {
            setOpenPop(null);
            insertBlock({ id: uid("cht"), kind: "chart", chart: id });
          }}
          onEquation={() => setEq({ tex: "", display: true })}
          onSymbol={(ch) => {
            insertIntoActive({ t: "text", s: ch });
            setRecentSymbols((r) => [ch, ...r.filter((x) => x !== ch)].slice(0, 8));
          }}
          recentSymbols={recentSymbols}
          onLink={(rect) => setLink({ rect, href: "", text: "" })}
          onFootnote={() => insertIntoActive({ t: "fn", id: uid("fn"), text: "New footnote. Click the number to edit it." })}
          onField={(f) => insertIntoActive({ t: "field", f })}
          page={currentPage + 1}
          pages={shown.length}
          onPageSetup={() => setPageSetupOpen(true)}
          columns={columns}
          setColumns={setColumns}
          unit={unit}
          textWidth={textWidth}
          onPrint={() => setPrintOpen(true)}
        />
        {showReview && interactive && (
          <ReviewBar
            className="rv-reviewbar"
            tracking={tracking}
            onTrackingChange={setTracking}
            count={changes.length}
            current={changeIdx}
            onPrevious={() => changes.length && setActiveChange(changes[(changeIdx - 1 + changes.length) % changes.length]!.cid)}
            onNext={() => changes.length && setActiveChange(changes[(changeIdx + 1) % changes.length]!.cid)}
            onAccept={() => activeChange && accept(activeChange, true)}
            onReject={() => activeChange && accept(activeChange, false)}
            onAcceptAll={() => {
              commit((d) => changes.reduce((acc, c) => resolveChange(acc, c.cid, true), d));
              setActiveChange(null);
              toast({ title: `Accepted ${changes.length} changes` });
            }}
            onRejectAll={() => {
              commit((d) => changes.reduce((acc, c) => resolveChange(acc, c.cid, false), d));
              setActiveChange(null);
              toast({ title: `Rejected ${changes.length} changes` });
            }}
            markup={markup}
            onMarkupChange={setMarkup}
          />
        )}
        <div className="ed-body rv-body">
          {side !== "none" && (
            <aside className="rv-side" aria-label={side === "pages" ? "Page thumbnails" : "Outline"}>
              {side === "pages" ? (
                <PageThumbnails
                  count={shown.length}
                  current={currentPage}
                  onSelect={(i) => {
                    setCurrentPage(i);
                    jumpToPage(i);
                  }}
                  aspect={pw / ph}
                  width={112}
                  renderPage={(i) => <MiniPage width={112} pw={pw}>{renderPage(i, true)}</MiniPage>}
                  className="rv-thumbs"
                />
              ) : (
                <OutlinePane
                  items={toc.map((t) => ({ id: t.id, level: t.level, text: t.text }))}
                  currentId={currentHeading}
                  onJump={jumpToBlock}
                  className="rv-outline"
                />
              )}
            </aside>
          )}
          <div className="rv-canvas-wrap">
            {viewing && (
              <div className="rv-viewing lk-glass" role="status">
                <span>
                  Viewing <b>{versions.find((v) => v.id === versionSel)?.name ?? new Date(versions.find((v) => v.id === versionSel)?.createdAt ?? 0).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</b> — read only
                </span>
                <Button size="sm" variant="plain" magnetic={false} onClick={() => setVersionSel("current")}>Back to Current</Button>
              </div>
            )}
            <div className="rv-find-slot">
              <FindReplaceBar
                open={findOpen && interactive}
                onOpenChange={() => {
                  setFindOpen(false);
                  canvasRef.current?.focus();
                }}
                query={query}
                onQueryChange={(q) => {
                  setQuery(q);
                  setHit(0);
                }}
                replacement={replacement}
                onReplacementChange={setReplacement}
                options={findOpts}
                onOptionsChange={(o) => {
                  setFindOpts(o);
                  setHit(0);
                }}
                count={matches.length}
                current={curHit}
                onNext={() => setHit((h) => (matches.length ? (Math.min(h, matches.length - 1) + 1) % matches.length : 0))}
                onPrevious={() => setHit((h) => (matches.length ? (Math.min(h, matches.length - 1) - 1 + matches.length) % matches.length : 0))}
                onReplace={replaceCurrent}
                onReplaceAll={replaceAll}
                showReplace={showReplace}
                onShowReplaceChange={setShowReplace}
                error={findResult.error}
              />
            </div>
            <div ref={canvasRef} className="rv-canvas" tabIndex={-1} onScroll={onCanvasScroll} data-view={viewing ? "history" : undefined}>
              {interactive && (
                <div className="rv-ruler-slot">
                  {(() => {
                    const at = findBlock(doc, activeBlock);
                    const ind: Indents = (at && isText(at.b) && at.b.ind) || { firstLine: 0, left: 0, right: 0 };
                    return (
                      <Ruler
                        pageWidth={pw}
                        marginLeft={m.left}
                        marginRight={m.right}
                        indents={ind}
                        onIndentsChange={(i) => commit((d) => mapBlock(d, activeBlock, (b) => (isText(b) ? { ...b, ind: i } : b)))}
                        tabs={tabsByBlock[activeBlock] ?? []}
                        onTabsChange={(t) => setTabsByBlock((x) => ({ ...x, [activeBlock]: t }))}
                        unit={unit}
                        scale={scale}
                      />
                    );
                  })()}
                </div>
              )}
              {viewing && showChanges && (
                <div className="rv-compare">
                  <VersionCompare
                    before={viewing.flat().filter(isText).map((b) => blockText(b).text)}
                    after={doc.flat().filter(isText).map((b) => blockText(b).text)}
                    beforeLabel="This version"
                    afterLabel="Current"
                  />
                </div>
              )}
              <div ref={rowRef} className="rv-row" hidden={!!(viewing && showChanges)} data-comments={(panel === "comments" && interactive) || undefined}>
                <div className="rv-pages" style={{ zoom: scale }} data-lk-markup={markup} data-invisibles={invisibles || undefined}>
                  {shown.map((_, p) => (
                    <Fragment key={p}>{renderPage(p, false)}</Fragment>
                  ))}
                </div>
                {panel === "comments" && interactive && (
                  <div className="rv-comments-col">
                    <div className="rv-comments-head">
                      <Button size="sm" variant="plain" magnetic={false} onClick={() => setShowResolved((v) => !v)}>
                        {showResolved ? "Hide Resolved" : `Show Resolved (${threads.filter((t) => t.resolved).length})`}
                      </Button>
                    </div>
                    <CommentsSidebar
                      threads={threads.map((t) => ({ id: t.id, anchor: anchors[t.id] ?? 0, quote: t.quote, comments: t.comments, resolved: t.resolved }))}
                      currentUser={ME}
                      activeId={activeThread}
                      onActiveChange={setActiveThread}
                      showResolved={showResolved}
                      onSubmit={(id, body) =>
                        setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, comments: [...t.comments, { id: uid("cm"), author: ME, body, createdAt: Date.now() }] } : t)))
                      }
                      onCancelNew={(id) => {
                        setThreads((ts) => ts.filter((t) => t.id !== id));
                        setActiveThread(null);
                      }}
                      onResolve={(id, resolved) => {
                        setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, resolved } : t)));
                        if (resolved) setActiveThread(null);
                      }}
                      onEdit={(id, cid, body) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, comments: t.comments.map((c) => (c.id === cid ? { ...c, body, edited: true } : c)) } : t)))}
                      onDelete={(id, cid) =>
                        setThreads((ts) =>
                          ts.flatMap((t) => (t.id !== id ? [t] : t.comments[0]?.id === cid ? [] : [{ ...t, comments: t.comments.filter((c) => c.id !== cid) }])),
                        )
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
          {panel !== "comments" && panel !== "none" && (
            <aside className="rv-panel" aria-label="Review panel">
              {panel === "changes" && (
                <div className="rv-changes">
                  <h2 className="lk-versions__title">Changes</h2>
                  {changes.length === 0 ? (
                    <p className="rv-empty">No tracked changes. Turn on Track Changes and edit to record them.</p>
                  ) : (
                    changes.map((c) => {
                      const meta = changeMeta[c.cid] ?? { author: ME, createdAt: Date.now() };
                      return (
                        <ChangeCard
                          key={c.cid}
                          change={{ id: c.cid, kind: c.kind, text: c.text, oldText: c.oldText, author: meta.author, createdAt: meta.createdAt }}
                          active={c.cid === activeChange}
                          onSelect={() => setActiveChange(c.cid)}
                          onAccept={() => accept(c.cid, true)}
                          onReject={() => accept(c.cid, false)}
                        />
                      );
                    })
                  )}
                </div>
              )}
              {panel === "history" && (
                <VersionHistory
                  versions={versions}
                  selectedId={versionSel}
                  onSelect={setVersionSel}
                  onRestore={(id) => {
                    const v = versions.find((x) => x.id === id);
                    if (!v?.snapshot) return;
                    const snap = v.snapshot;
                    lastAutosave.current = 0;
                    commit(() => snap);
                    setVersionSel("current");
                    toast({ title: "Version restored", description: "The previous version is still in the history." });
                  }}
                  onRename={(id, name) => setVersions((vs) => vs.map((v) => (v.id === id ? { ...v, name: name || undefined } : v)))}
                  onlyNamed={onlyNamed}
                  onOnlyNamedChange={setOnlyNamed}
                  showChanges={showChanges}
                  onShowChangesChange={setShowChanges}
                  className="rv-versions"
                />
              )}
              {panel === "a11y" && (
                <A11yChecker
                  issues={issues}
                  checking={checking}
                  onRecheck={() => {
                    setChecking(true);
                    window.setTimeout(() => setChecking(false), 700);
                  }}
                  onGoTo={(id) => {
                    const blockId = id.split(":")[1]!;
                    jumpToBlock(blockId);
                    const at = findBlock(doc, blockId);
                    if (at && !isText(at.b)) setSelectedObj(blockId);
                  }}
                  onFix={(id) => {
                    const [kind, blockId] = id.split(":") as [string, string];
                    if (kind === "alt") setAlt(blockId);
                    else if (kind === "th") commit((d) => mapBlock(d, blockId, (b) => (b.kind === "table" ? { ...b, header: true } : b)));
                    else if (kind === "h")
                      commit((d) => {
                        let prev = 0;
                        let target: Block["kind"] = "h2";
                        for (const b of d.flat()) {
                          if (b.id === blockId) {
                            target = (`h${Math.min(3, prev + 1)}` as "h1" | "h2" | "h3");
                            break;
                          }
                          prev = headingLevel(b) || prev;
                        }
                        return mapBlock(d, blockId, (b) => (isText(b) ? { ...b, kind: target as TextBlock["kind"] } : b));
                      });
                  }}
                  onIgnore={(id) => setA11yIgnored((s) => new Set(s).add(id))}
                  className="rv-a11y"
                />
              )}
            </aside>
          )}
        </div>
        <StatusBar
          page={currentPage + 1}
          pageCount={shown.length}
          stats={{ words: wordCount(shown), characters: charCount(shown), pages: shown.length }}
          zoom={zoom}
          onZoomChange={(z) => setZoom(Math.max(30, Math.min(200, z)))}
          onFitWidth={() => {
            const c = canvasRef.current;
            if (c) setZoom(Math.max(30, Math.min(200, Math.floor(((c.clientWidth - (panel === "comments" ? 320 : 60)) / pw) * 100))));
          }}
        >
          <span className="rv-status-extra">{misspellings.length ? `${misspellings.length} spelling ${misspellings.length === 1 ? "issue" : "issues"}` : "No spelling issues"}</span>
        </StatusBar>
      </div>

      {/* --------------------------------------------------------- floating & dialogs */}
      <SpellingPopover
        open={!!spell}
        onOpenChange={(o) => !o && setSpell(null)}
        rect={spell?.rect ?? null}
        word={spell?.word ?? ""}
        suggestions={spell ? MISSPELLINGS[spell.word.toLowerCase()] ?? [] : []}
        focusOnOpen={spell?.keyboard}
        onReplace={(s) => {
          if (!spell) return;
          const cased = spell.word[0] === spell.word[0]?.toUpperCase() ? s[0]!.toUpperCase() + s.slice(1) : s;
          commit((d) => mapBlock(d, spell.blockId, (b) => (isText(b) ? replaceRange(b, spell.start, spell.end, cased, tracking ? { cid: newCid() } : null) ?? b : b)));
        }}
        onIgnore={() => spell && setIgnored((s) => new Set(s).add(spell.word.toLowerCase()))}
        onAddToDictionary={() => {
          if (!spell) return;
          setIgnored((s) => new Set(s).add(spell.word.toLowerCase()));
          toast({ title: `Learned “${spell.word}”` });
        }}
        onDone={() => canvasRef.current?.focus()}
      />
      <LinkPopover
        open={!!link}
        onOpenChange={(o) => !o && setLink(null)}
        rect={link?.rect ?? null}
        href={link?.href}
        text={link?.text}
        onSave={({ href, text }) => {
          if (!link) return;
          if (link.edit) {
            const { blockId, run } = link.edit;
            commit((d) => mapBlock(d, blockId, (b) => (isText(b) ? { ...b, runs: b.runs.map((r, i) => (i === run && r.t === "link" ? { ...r, href, s: text } : r)) } : b)));
          } else {
            insertIntoActive({ t: "text", s: " " });
            insertIntoActive({ t: "link", s: text, href });
          }
        }}
        onRemove={
          link?.edit
            ? () => {
                const { blockId, run } = link.edit!;
                commit((d) => mapBlock(d, blockId, (b) => (isText(b) ? { ...b, runs: normalize(b.runs.map((r, i) => (i === run && r.t === "link" ? { t: "text" as const, s: r.s } : r))) } : b)));
              }
            : undefined
        }
      />
      <Dialog open={!!eq} onOpenChange={(o) => !o && setEq(null)} title={eq?.editId ? "Edit Equation" : "Insert Equation"} width={520}>
        {eq && (
          <EquationEditor
            value={eq.tex}
            onValueChange={(tex) => setEq((e) => (e ? { ...e, tex } : e))}
            display={eq.display}
            onDisplayChange={(display) => setEq((e) => (e ? { ...e, display } : e))}
            submitLabel={eq.editId ? "Update" : "Insert"}
            onCancel={() => setEq(null)}
            onInsert={({ tex, display }) => {
              if (eq.editId) commit((d) => mapBlock(d, eq.editId!, (b) => (b.kind === "equation" ? { ...b, tex } : b)));
              else if (display) insertBlock({ id: uid("eq"), kind: "equation", tex });
              else insertIntoActive({ t: "math", tex });
              setEq(null);
            }}
          />
        )}
      </Dialog>
      {(() => {
        const at = alt ? findBlock(doc, alt) : null;
        const img = at && at.b.kind === "image" ? at.b : null;
        return (
          <AltTextDialog
            open={!!img}
            onOpenChange={(o) => !o && setAlt(null)}
            value={img?.alt ?? ""}
            decorative={img?.decorative}
            src={img?.src}
            onSave={({ alt: a, decorative }) => img && commit((d) => mapBlock(d, img.id, (b) => (b.kind === "image" ? { ...b, alt: a, decorative } : b)))}
          />
        );
      })()}
      <PageSetupDialog open={pageSetupOpen} onOpenChange={setPageSetupOpen} value={setup} onApply={setSetup} unit={unit} onUnitChange={setUnit} />
      <PrintDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        pageCount={shown.length}
        currentPage={currentPage + 1}
        printers={[
          { id: "office", name: "Office LaserJet", status: "Ready · 2nd floor" },
          { id: "photo", name: "Studio Photo Printer", status: "Low on cyan ink" },
        ]}
        aspect={pw / ph}
        renderPage={(p) => <MiniPage width={200} pw={pw}>{renderPage(p - 1, true)}</MiniPage>}
        onPrint={(o) => toast({ title: `Sent ${o.pages.length} ${o.pages.length === 1 ? "page" : "pages"} to the printer`, description: `${o.copies} ${o.copies === 1 ? "copy" : "copies"}${o.twoSided ? ", two-sided" : ""}. (Demo — nothing was printed.)` })}
        onSavePdf={() => toast({ title: "Saved as PDF", description: "(Demo — no file was written.)" })}
      />
    </TooltipProvider>
  );

  // ================================================================ page renderer
  function renderPage(p: number, mini: boolean): ReactNode {
    const blocks = shown[p] ?? [];
    const pageNo = p + 1;
    const first = p === 0;
    const even = pageNo % 2 === 0;
    const headerText = diffFirst && first ? "" : diffOddEven && even ? "Field Study · Northwind" : "Northwind — Field Study 2026";
    const footer = diffFirst && first ? "" : formatField({ kind: "pageOfCount", format: { id: "d" } }, { page: pageNo, pages: shown.length });
    const fns = blocks.flatMap((b) => (isText(b) ? b.runs.filter((r): r is Extract<Run, { t: "fn" }> => r.t === "fn") : []));
    const editing = !mini && hf?.page === p ? hf.region : null;
    const sectionCols = p === 2 && columns.count > 1;
    const region = (kind: "header" | "footer", text: string) => (
      <div
        className="rv-hf"
        data-region={kind}
        data-editing={editing === kind || undefined}
        data-align={kind === "header" && diffOddEven && even ? "start" : undefined}
        style={kind === "header" ? { top: 0, height: m.top, paddingInline: m.left } : { bottom: 0, height: m.bottom, paddingInline: m.left }}
        onDoubleClick={() => !mini && interactive && setHf({ region: kind, page: p })}
        title={mini ? undefined : `Double-click to edit the ${kind}`}
      >
        <span className="rv-hf__text">{text || (editing === kind ? <span className="rv-hf__ph">{first && diffFirst ? `First page ${kind}` : kind}</span> : null)}</span>
        {editing === kind && (
          <HeaderFooterBar
            className="rv-hfbar"
            region={kind}
            variant={first && diffFirst ? "First Page" : diffOddEven ? (even ? "Even Page" : "Odd Page") : undefined}
            section={p === 2 ? 2 : 1}
            differentFirst={diffFirst}
            onDifferentFirstChange={setDiffFirst}
            differentOddEven={diffOddEven}
            onDifferentOddEvenChange={setDiffOddEven}
            linkToPrevious
            onLinkToPreviousChange={() => {}}
            onClose={() => setHf(null)}
          />
        )}
      </div>
    );

    return (
      <article
        className={mini ? "rv-page rv-page--mini" : "rv-page"}
        data-page={p}
        aria-label={mini ? undefined : `Page ${pageNo}`}
        style={{ width: pw, minHeight: ph, padding: `${m.top}px ${m.right}px ${m.bottom}px ${m.left}px` }}
        onClick={(e) => {
          if (mini || !interactive) return;
          if (e.target === e.currentTarget) setSelectedObj(null);
        }}
      >
        {region("header", headerText)}
        <div
          className="rv-body"
          style={sectionCols ? { columnCount: columns.count, columnGap: columns.gap, columnRule: columns.line ? "1px solid #d1d1d6" : undefined } : undefined}
          data-cols={sectionCols ? columns.preset : undefined}
        >
          {blocks.map((b) => renderBlock(b, p, mini))}
        </div>
        {fns.length > 0 && (
          <ol className="rv-footnotes" aria-label={mini ? undefined : "Footnotes"}>
            {fns.map((f) => (
              <li key={f.id} id={mini ? undefined : `fnli-${f.id}`} data-block={mini ? undefined : `fn-${f.id}`} value={fnNumbers.get(f.id)}>
                {f.text}
              </li>
            ))}
          </ol>
        )}
        {region("footer", footer)}
      </article>
    );
  }

  function renderBlock(b: Block, p: number, mini: boolean): ReactNode {
    const sel = !mini && interactive && selectedObj === b.id;
    const objProps = mini
      ? {}
      : {
          "data-block": b.id,
          tabIndex: interactive ? 0 : undefined,
          "data-selected": sel || undefined,
          onClick: (e: React.MouseEvent) => {
            if (!interactive) return;
            e.stopPropagation();
            setSelectedObj(b.id);
          },
          onKeyDown: (e: React.KeyboardEvent) => {
            if (!interactive || e.target !== e.currentTarget) return;
            if (e.key === "Delete" || e.key === "Backspace") {
              e.preventDefault();
              removeBlock(b.id);
            } else if (e.key === "Escape") setSelectedObj(null);
            else if (e.key === "Enter" && b.kind === "equation") setEq({ tex: b.tex, display: true, editId: b.id });
          },
        };

    if (isText(b)) {
      const Tag = b.kind;
      const ind = b.ind;
      const style = ind ? { paddingInlineStart: ind.left, paddingInlineEnd: ind.right, textIndent: ind.firstLine - ind.left } : undefined;
      return (
        <Tag
          key={b.id}
          data-block={mini ? undefined : b.id}
          data-heading={!mini && headingLevel(b) ? "" : undefined}
          data-active-para={(!mini && interactive && b.id === activeBlock) || undefined}
          style={style}
          className="rv-text"
          onClick={() => {
            if (mini || !interactive) return;
            setActiveBlock(b.id);
            setSelectedObj(null);
          }}
        >
          {renderRuns(b, p, mini)}
        </Tag>
      );
    }

    switch (b.kind) {
      case "toc":
        return (
          <div key={b.id} data-block={mini ? undefined : b.id} className="rv-tocwrap">
            {mini ? (
              <div className="lk-toc">
                <p className="lk-toc__title">Contents</p>
                {tocSnap.map((e) => (
                  <div key={e.id} className="rv-mini-toc" style={{ paddingInlineStart: (e.level - 2) * 14 }}>
                    <span>{e.text}</span>
                    <span>{e.page}</span>
                  </div>
                ))}
              </div>
            ) : (
              <TocBlock
                entries={tocSnap}
                stale={tocStale && interactive}
                updating={tocUpdating}
                selected={sel}
                onJump={jumpToBlock}
                onUpdate={() => {
                  setTocUpdating(true);
                  window.setTimeout(() => {
                    setTocSnap(toc);
                    setTocUpdating(false);
                  }, 450);
                }}
              />
            )}
          </div>
        );
      case "break":
        return mini ? null : <BreakMarker key={b.id} kind={b.br} showInvisibles={invisibles} />;
      case "image": {
        const cropping = !mini && crop?.id === b.id;
        const c = b.crop;
        const fullW = b.w / c.width;
        const fullH = b.h / c.height;
        return (
          <figure key={b.id} className="rv-figure" data-wrap={b.wrap} {...objProps} aria-label={mini ? undefined : b.alt || "Image without description"}>
            {sel && !cropping && (
              <div className="rv-objbar lk-glass" onClick={(e) => e.stopPropagation()}>
                <WrapPicker value={b.wrap} onValueChange={(wrap) => commit((d) => mapBlock(d, b.id, (x) => (x.kind === "image" ? { ...x, wrap } : x)))} />
                <Button size="sm" variant="plain" magnetic={false} leadingIcon={<Icons.alt />} onClick={() => setAlt(b.id)}>Description</Button>
                <Button size="sm" variant="plain" magnetic={false} leadingIcon={<Icons.crop />} onClick={() => setCrop({ id: b.id, rect: c })}>Crop</Button>
              </div>
            )}
            {cropping ? (
              <span className="rv-cropstage" style={{ width: fullW, height: fullH }}>
                <img src={b.src} alt="" draggable={false} />
                <CropOverlay
                  crop={crop.rect}
                  imageWidth={fullW}
                  imageHeight={fullH}
                  onCropChange={(rect) => setCrop({ id: b.id, rect })}
                  onCancel={() => setCrop(null)}
                  onDone={() => {
                    const r = crop.rect;
                    commit((d) => mapBlock(d, b.id, (x) => (x.kind === "image" ? { ...x, crop: r, w: Math.round(fullW * r.width), h: Math.round(fullH * r.height) } : x)));
                    setCrop(null);
                  }}
                />
              </span>
            ) : mini ? (
              <span className="rv-cropview" style={{ width: b.w, height: b.h }}>
                <img src={b.src} alt="" style={{ width: fullW, height: fullH, marginLeft: -c.x * fullW, marginTop: -c.y * fullH }} />
              </span>
            ) : (
              <ImageFrame
                width={b.w}
                height={b.h}
                selected={sel}
                maxWidth={textWidth}
                onResize={({ width, height }) => setDoc((d) => (docRef.current = mapBlock(d, b.id, (x) => (x.kind === "image" ? { ...x, w: width, h: height } : x))))}
                onResizeEnd={() => setSave("saved")}
              >
                <span className="rv-cropview" style={{ width: b.w, height: b.h }}>
                  <img src={b.src} alt={b.decorative ? "" : b.alt} draggable={false} style={{ width: fullW, height: fullH, marginLeft: -c.x * fullW, marginTop: -c.y * fullH }} />
                </span>
              </ImageFrame>
            )}
            {!mini && !b.alt && !b.decorative && interactive && <figcaption className="rv-alt-warn">No description</figcaption>}
          </figure>
        );
      }
      case "table":
        return <TableView key={b.id} b={b} sel={sel} mini={mini} objProps={objProps} onCmd={tableCmd} commit={commit} />;
      case "equation":
        return (
          <div
            key={b.id}
            className="rv-eqblock"
            {...objProps}
            role={mini ? undefined : "img"}
            aria-label={mini ? undefined : `Equation: ${b.tex}`}
            onDoubleClick={() => !mini && interactive && setEq({ tex: b.tex, display: true, editId: b.id })}
          >
            <MathView tex={b.tex} display />
            {sel && <span className="rv-eqhint">Double-click or press Enter to edit</span>}
          </div>
        );
      case "shape": {
        const item = defaultShapes.flatMap((g) => g.items).find((i) => i.id === b.shape);
        return (
          <div key={b.id} className="rv-shape" {...objProps} role={mini ? undefined : "img"} aria-label={mini ? undefined : item?.label ?? "Shape"}>
            {item?.icon}
          </div>
        );
      }
      case "chart": {
        const item = defaultCharts.flatMap((g) => g.items).find((i) => i.id === b.chart);
        return (
          <figure key={b.id} className="rv-chart" {...objProps} aria-label={mini ? undefined : `${item?.label ?? ""} chart (placeholder data)`}>
            <div className="rv-chart__art">{item?.icon}</div>
            <figcaption>{item?.label} chart · placeholder data</figcaption>
          </figure>
        );
      }
    }
  }
}

// ------------------------------------------------------------------ mini page wrapper
function MiniPage({ width, pw, children }: { width: number; pw: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.setAttribute("inert", "");
  }, []);
  return (
    <div ref={ref} className="rv-mini" aria-hidden="true" style={{ width, height: "100%" }}>
      <div style={{ transform: `scale(${width / pw})`, transformOrigin: "top left", width: pw }}>{children}</div>
    </div>
  );
}

// ------------------------------------------------------------------ toolbar
function RvToolbar(p: {
  side: Side;
  setSide: (s: Side) => void;
  panel: Panel;
  setPanel: (p: Panel) => void;
  openPop: string | null;
  setOpenPop: (s: string | null) => void;
  disabled: boolean;
  invisibles: boolean;
  setInvisibles: (v: boolean) => void;
  showReview: boolean;
  setShowReview: (v: boolean) => void;
  onFind: () => void;
  onComment: () => void;
  onTable: (s: { rows: number; cols: number }) => void;
  onShape: (id: string) => void;
  onChart: (id: string) => void;
  onEquation: () => void;
  onSymbol: (ch: string) => void;
  recentSymbols: string[];
  onLink: (r: Rect) => void;
  onFootnote: () => void;
  onField: (f: Parameters<NonNullable<React.ComponentProps<typeof InsertFieldMenu>["onInsert"]>>[0]) => void;
  page: number;
  pages: number;
  onPageSetup: () => void;
  columns: ColumnsValue;
  setColumns: (c: ColumnsValue) => void;
  unit: Unit;
  textWidth: number;
  onPrint: () => void;
}) {
  const pop = (id: string) => ({ open: p.openPop === id, onOpenChange: (o: boolean) => p.setOpenPop(o ? id : null) });
  const sideItems: MenuEntry[] = [
    { type: "radio", value: p.side, onValueChange: (v) => p.setSide(v as Side), options: [{ value: "pages", label: "Page Thumbnails" }, { value: "outline", label: "Outline" }, { value: "none", label: "Hide Sidebar" }] },
  ];
  const d = p.disabled;
  return (
    <Toolbar aria-label="Document" className="rv-toolbar">
      <ToolbarGroup>
        <DropdownMenu items={sideItems}>
          <ToolbarButton label="View" icon={<Icons.sidebar />} hasMenu />
        </DropdownMenu>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup>
        <Popover {...pop("table")} label="Insert table" content={<TableGridPicker onPick={p.onTable} />}>
          <ToolbarButton label="Table" icon={<Icons.table />} disabled={d} />
        </Popover>
        <Popover {...pop("shape")} label="Shapes" content={<Gallery label="Shapes" groups={defaultShapes} columns={4} onPick={p.onShape} />}>
          <ToolbarButton label="Shape" icon={<Icons.shape />} disabled={d} />
        </Popover>
        <Popover {...pop("chart")} label="Charts" content={<Gallery label="Charts" groups={defaultCharts} columns={4} tileSize={52} onPick={p.onChart} />}>
          <ToolbarButton label="Chart" icon={<Icons.chart />} disabled={d} />
        </Popover>
        <ToolbarButton label="Equation" icon={<Icons.equation />} disabled={d} onClick={p.onEquation} />
        <Popover {...pop("symbol")} label="Symbols" content={<SymbolPicker recent={p.recentSymbols} onPick={p.onSymbol} />}>
          <ToolbarButton label="Symbol" icon={<Icons.symbol />} disabled={d} />
        </Popover>
        <ToolbarButton label="Link" icon={<Icons.link />} disabled={d} onClick={(e) => p.onLink(e.currentTarget.getBoundingClientRect())} />
        <ToolbarButton label="Footnote" icon={<Icons.footnote />} disabled={d} onClick={p.onFootnote} />
        <InsertFieldMenu onInsert={p.onField} page={p.page} pages={p.pages}>
          <ToolbarButton label="Field" icon={<Icons.field />} disabled={d} hasMenu />
        </InsertFieldMenu>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup>
        <ToolbarButton label="Page Setup" icon={<Icons.pageSetup />} disabled={d} onClick={p.onPageSetup} />
        <Popover {...pop("columns")} label="Columns" content={<div className="rv-pop-pad"><p className="rv-pop-note">Applies to section 2 (page 3).</p><ColumnsPicker value={p.columns} onValueChange={p.setColumns} unit={p.unit} textWidth={p.textWidth} /></div>}>
          <ToolbarButton label="Columns" icon={<Icons.columns />} disabled={d} />
        </Popover>
        <ToolbarButton label="Invisibles" icon={<Icons.invisibles />} pressed={p.invisibles} onClick={() => p.setInvisibles(!p.invisibles)} />
        <ToolbarButton label="Print" icon={<Icons.print />} shortcut="Mod+P" onClick={p.onPrint} />
      </ToolbarGroup>
      <ToolbarSpacer />
      <ToolbarGroup>
        <ToolbarButton label="Find" icon={<Icons.search />} shortcut="Mod+F" disabled={d} onClick={p.onFind} />
        <ToolbarButton label="Comment" icon={<Icons.comment />} disabled={d} onClick={p.onComment} />
        <ToolbarButton label="Track" icon={<Icons.review />} pressed={p.showReview} onClick={() => p.setShowReview(!p.showReview)} />
      </ToolbarGroup>
      <ToolbarSeparator />
      <div className="rv-panelpick">
        <SegmentedControl
          size="sm"
          iconOnly
          aria-label="Side panel"
          value={p.panel}
          onValueChange={p.setPanel}
          options={[
            { value: "comments", label: "Comments", icon: <Icons.comment /> },
            { value: "changes", label: "Changes", icon: <Icons.review /> },
            { value: "history", label: "Version History", icon: <Icons.history /> },
            { value: "a11y", label: "Accessibility", icon: <Icons.accessibility /> },
            { value: "none", label: "Hide Panel", icon: <Icons.view /> },
          ]}
        />
      </div>
    </Toolbar>
  );
}

// ------------------------------------------------------------------ table
function TableView({
  b,
  sel,
  mini,
  objProps,
  onCmd,
  commit,
}: {
  b: Extract<Block, { kind: "table" }>;
  sel: boolean;
  mini: boolean;
  objProps: Record<string, unknown>;
  onCmd: (id: string, cmd: TableCommand, cell: { r: number; c: number }) => void;
  commit: (fn: (d: Doc) => Doc) => void;
}) {
  const [cell, setCell] = useState({ r: 0, c: 0 });
  const [anchor, setAnchor] = useState<{ r: number; c: number } | null>(null);
  const [widths, setWidths] = useState(b.widths);
  const tableRef = useRef<HTMLTableElement>(null);
  const [h, setH] = useState(0);
  useEffect(() => setWidths(b.widths), [b.widths]);
  useLayoutEffect(() => {
    const t = tableRef.current;
    if (!t || mini) return;
    const ro = new ResizeObserver(() => setH(t.offsetHeight));
    ro.observe(t);
    return () => ro.disconnect();
  }, [mini]);
  useEffect(() => {
    if (!sel) setAnchor(null);
  }, [sel]);
  const set = (fn: (x: Extract<Block, { kind: "table" }>) => Partial<Extract<Block, { kind: "table" }>>) =>
    commit((d) => d.map((pg) => pg.map((x) => (x.id === b.id && x.kind === "table" ? { ...x, ...fn(x) } : x))));
  const spans = b.spans ?? {};
  // Cells hidden under a merged cell.
  const covered = new Set<string>();
  for (const [k, v] of Object.entries(spans)) {
    const [r0, c0] = k.split(",").map(Number) as [number, number];
    for (let r = r0; r < r0 + v.rs; r++) for (let c = c0; c < c0 + v.cs; c++) if (r !== r0 || c !== c0) covered.add(`${r},${c}`);
  }
  const range = anchor
    ? { r0: Math.min(anchor.r, cell.r), r1: Math.max(anchor.r, cell.r), c0: Math.min(anchor.c, cell.c), c1: Math.max(anchor.c, cell.c) }
    : null;
  const inRange = (r: number, c: number) => !!range && r >= range.r0 && r <= range.r1 && c >= range.c0 && c <= range.c1;
  const canMerge = !!range && (range.r1 > range.r0 || range.c1 > range.c0);
  const curSpan = spans[`${cell.r},${cell.c}`];
  const canSplit = !!curSpan && (curSpan.cs > 1 || curSpan.rs > 1);
  const merge = () => {
    if (!range) return;
    set((x) => {
      const ns: Record<string, { cs: number; rs: number }> = {};
      for (const [k, v] of Object.entries(x.spans ?? {})) {
        const [r, c] = k.split(",").map(Number) as [number, number];
        if (!(r >= range.r0 && r <= range.r1 && c >= range.c0 && c <= range.c1)) ns[k] = v;
      }
      ns[`${range.r0},${range.c0}`] = { cs: range.c1 - range.c0 + 1, rs: range.r1 - range.r0 + 1 };
      const texts: string[] = [];
      const rows = x.rows.map((row, r) =>
        row.map((v, c) => {
          if (r >= range.r0 && r <= range.r1 && c >= range.c0 && c <= range.c1) {
            if (v.trim()) texts.push(v.trim());
            return "";
          }
          return v;
        }),
      );
      rows[range.r0]![range.c0] = texts.join(" ");
      return { rows, spans: ns };
    });
    setCell({ r: range.r0, c: range.c0 });
    setAnchor(null);
  };
  const split = () => {
    set((x) => {
      const ns = { ...(x.spans ?? {}) };
      delete ns[`${cell.r},${cell.c}`];
      return { spans: ns };
    });
  };
  const bd = b.border;
  return (
    <div className="rv-tablewrap" {...objProps} aria-label={mini ? undefined : "Table"}>
      {sel && (
        <div className="rv-objbar rv-objbar--table lk-glass" onClick={(e) => e.stopPropagation()}>
          <TableToolbar
            onCommand={(cmd) => (cmd === "headerRow" ? set((x) => ({ header: !x.header })) : cmd === "merge" ? merge() : cmd === "split" ? split() : onCmd(b.id, cmd, cell))}
            canMerge={canMerge}
            canSplit={canSplit}
            headerRow={b.header}
            border={b.border}
            onBorderChange={(border) => set(() => ({ border }))}
            shading={b.shading}
            onShadingChange={(shading) => set(() => ({ shading }))}
          />
        </div>
      )}
      <div className="rv-tablebox" style={{ width: widths.reduce((a, w) => a + w, 0) }}>
        <table ref={tableRef} className="rv-table" data-border={bd} style={{ width: widths.reduce((a, w) => a + w, 0) }}>
          <colgroup>
            {widths.map((w, i) => (
              <col key={i} style={{ width: w }} />
            ))}
          </colgroup>
          <tbody>
            {b.rows.map((row, r) => (
              <tr key={r}>
                {row.map((v, c) => {
                  if (covered.has(`${r},${c}`)) return null;
                  const Cell = b.header && r === 0 ? "th" : "td";
                  const sp = spans[`${r},${c}`];
                  return (
                    <Cell
                      key={c}
                      scope={Cell === "th" ? "col" : undefined}
                      colSpan={sp?.cs}
                      rowSpan={sp?.rs}
                      style={{ background: b.shading && !(b.header && r === 0) ? b.shading : undefined }}
                      data-current={(sel && cell.r === r && cell.c === c) || undefined}
                      data-inrange={(sel && inRange(r, c)) || undefined}
                      contentEditable={!mini && sel}
                      suppressContentEditableWarning
                      onFocus={() => setCell({ r, c })}
                      onMouseDown={(e) => {
                        if (e.shiftKey && sel) {
                          e.preventDefault();
                          setAnchor((a) => a ?? cell);
                          setCell({ r, c });
                        } else {
                          setAnchor(null);
                          setCell({ r, c });
                        }
                      }}
                      onKeyDown={(e) => {
                        const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
                        if (!e.shiftKey || !d) return;
                        e.preventDefault();
                        setAnchor((a) => a ?? cell);
                        setCell((cur) => ({ r: Math.max(0, Math.min(b.rows.length - 1, cur.r + d[0]!)), c: Math.max(0, Math.min(row.length - 1, cur.c + d[1]!)) }));
                      }}
                      onBlur={(e) => {
                        const text = e.currentTarget.textContent ?? "";
                        if (text !== v) set((x) => ({ rows: x.rows.map((rr, i) => (i === r ? rr.map((cc, j) => (j === c ? text : cc)) : rr)) }));
                      }}
                    >
                      {v}
                    </Cell>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {sel && !mini && (
          <ColumnResizer widths={widths} height={h} onWidthsChange={setWidths} onCommit={(w) => set(() => ({ widths: w }))} />
        )}
      </div>
    </div>
  );
}
