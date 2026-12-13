/** Gallery demos: @aadi-ui/editor (batches 3a–3c). The kit is UI only: wire the callbacks to Tiptap, Lexical, ProseMirror or your own engine. */
import { face } from "@photos";
import { useMemo, useRef, useState } from "react";
import { Button, useToast } from "@aadi-ui/react";
import {
  A11yChecker,
  AccessRequestCard,
  ActivityPanel,
  AlignmentControl,
  AltTextDialog,
  AutocorrectSettings,
  AutocorrectUndo,
  AvatarStack,
  BookmarksDialog,
  BreakMarker,
  ChangeCard,
  CodeBlock,
  ColorPanel,
  ColorWell,
  ColumnResizer,
  ColumnsPicker,
  CommentsSidebar,
  ConnectionBanner,
  CropOverlay,
  CrossReferenceDialog,
  DocumentBrowser,
  DocumentInfo,
  DocumentTitle,
  EditMenu,
  EditorToolbar,
  EquationEditor,
  ExportDialog,
  FindReplaceBar,
  FloatingToolbar,
  FontPicker,
  FontSizeField,
  FootnoteMarker,
  Gallery,
  HeaderFooterBar,
  Icons,
  ImageFrame,
  ImportDropzone,
  ImportProgress,
  InsertFieldMenu,
  Inspector,
  InspectorRow,
  InspectorSection,
  KeyboardToolbar,
  KeyboardToolbarButton,
  LinkPopover,
  ListStylePicker,
  ModeSwitcher,
  OutlinePane,
  PageSetupDialog,
  PageThumbnails,
  ParagraphStyleList,
  ParagraphStylePicker,
  PermissionBanner,
  PresencePopover,
  PrintDialog,
  RecoveryBanner,
  ResponsiveToolbar,
  ReviewBar,
  Ruler,
  SaveStatus,
  SelectionHandles,
  ShareDialog,
  ShortcutSheet,
  SlashMenu,
  SpacingControl,
  SpellingPopover,
  StatusBar,
  SymbolPicker,
  TableGridPicker,
  TableToolbar,
  TemplateGallery,
  TextStyleButtons,
  TitleBar,
  TocBlock,
  UnsavedChangesDialog,
  VersionCompare,
  VersionHistory,
  WordCountDialog,
  WrapPicker,
  defaultShapes,
  defaultShortcutGroups,
  findMatches,
  type A11yIssue,
  type ActivityItem,
  type Alignment,
  type AutocorrectSettingsValue,
  type BorderPreset,
  type BrowserView,
  type ColumnsValue,
  type CommentThread,
  type ConnectionState,
  type CropRect,
  type DocItem,
  type EditMode,
  type FindOptions,
  type ImportJob,
  type Indents,
  type ListStyle,
  type MarkupMode,
  type PageSetupValue,
  type Rect,
  type SaveState,
  type ShareMember,
  type ShareRole,
  type SharePerson,
  type SlashItem,
  type SpacingValue,
  type TabStop,
  type Template,
  type Tri,
  type Version,
  type WrapMode,
} from "@aadi-ui/editor";
import type { DemoProps } from "../types";


const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 } as const;
const col = { display: "grid", gap: 12 } as const;
const muted = { margin: 0, color: "var(--lk-text-secondary)", fontSize: 14 } as const;
const panel = { width: "min(320px, 100%)", borderRadius: 16, background: "var(--lk-surface)", boxShadow: "0 0 0 0.5px rgb(0 0 0 / 0.12)", overflow: "hidden" } as const;
/** Viewport rect of an element, for anchored popovers. */
const rectOf = (el: Element | Range): Rect => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, width: r.width, height: r.height };
};
const DAY = 86400000;
const PEOPLE = [
  { id: "1", name: "Aanya Sharma", color: "#ff9500", image: face("aanya") },
  { id: "2", name: "Rohan Mehta", color: "#34c759", image: face("rohan") },
  { id: "3", name: "Meera Iyer", color: "#af52de", image: face("meera") },
  { id: "4", name: "Kabir Singh", color: "#007aff", image: face("kabir") },
  { id: "5", name: "李明", color: "#ff2d55", image: face("li-ming") },
];
const ME: SharePerson = { id: "me", name: "Aaditya B.", email: "aaditya@northwind.com", color: "#0a84ff" };
const PRIYA: SharePerson = { id: "priya", name: "Priya Sharma", email: "priya@northwind.com", color: "#ff375f", image: face("priya") };
const MARCUS: SharePerson = { id: "marcus", name: "Marcus Chen", email: "marcus@northwind.com", color: "#30d158", image: face("marcus") };

/* ================================================================ 3a: chrome */
export function TitleBarDemo() {
  const [title, setTitle] = useState("Product Launch Plan");
  const [save, setSave] = useState<SaveState>("saved");
  return (
    <div style={{ width: "100%", borderRadius: 14, overflow: "hidden", boxShadow: "0 0 0 0.5px rgb(0 0 0 / 0.12)" }}>
      <TitleBar
        title={<DocumentTitle value={title} onRename={setTitle} />}
        status={<SaveStatus state={save} onRetry={() => setSave("saved")} />}
        trailing={
          <>
            <AvatarStack people={PEOPLE} />
            <Button size="sm" leadingIcon={<Icons.share />} onClick={() => { setSave("saving"); setTimeout(() => setSave("saved"), 900); }}>Share</Button>
          </>
        }
      />
      <div style={{ ...row, padding: 14 }}>
        {(["edited", "saving", "saved", "offline", "error"] as SaveState[]).map((s) => <Button key={s} size="sm" variant={save === s ? "filled" : "tinted"} tone="gray" magnetic={false} onClick={() => setSave(s)}>{s}</Button>)}
      </div>
    </div>
  );
}

export function EditorToolbarDemo() {
  const [panelOpen, setPanel] = useState<"format" | "document" | null>("format");
  const { toast } = useToast();
  return (
    <div style={{ width: "100%" }}>
      <EditorToolbar
        panel={panelOpen}
        onCommand={(cmd) => (cmd === "panel.format" ? setPanel((p) => (p === "format" ? null : "format")) : cmd === "panel.document" ? setPanel((p) => (p === "document" ? null : "document")) : toast({ title: `“${cmd}”` }))}
        menus={{ zoom: [{ label: "100%", onSelect: () => toast({ title: "Zoom 100%" }) }, { label: "Fit Width", onSelect: () => toast({ title: "Fit width" }) }] }}
      />
      <p style={{ ...muted, marginTop: 12 }}>Labels collapse to icons when narrow; Format and Document toggle the inspector.</p>
    </div>
  );
}

export function InspectorDemo() {
  const [tab, setTab] = useState<"text" | "layout">("text");
  const [pstyle, setPstyle] = useState<string | null>("body");
  const [font, setFont] = useState<string | null>("Helvetica Neue");
  const [size, setSize] = useState<number | null>(13);
  const [styles, setStyles] = useState<Record<string, Tri>>({ bold: false, italic: true, underline: false, strike: false });
  const [color, setColor] = useState<string | null>("#1d1d1f");
  const [align, setAlign] = useState<Alignment>("left");
  const [spacing, setSpacing] = useState<SpacingValue>({ line: 1.4, mode: "lines", before: 0, after: 8 });
  return (
    <div style={{ height: 560, display: "flex", justifyContent: "center" }}>
      <Inspector tab={tab} onTabChange={setTab} tabs={[{ value: "text", label: "Text" }, { value: "layout", label: "Layout" }]}>
        {tab === "text" ? (
          <>
            <InspectorSection title="Paragraph Style">
              <ParagraphStyleList value={pstyle} onValueChange={setPstyle} />
            </InspectorSection>
            <InspectorSection title="Font">
              <FontPicker value={font} onValueChange={setFont} recent={["Helvetica Neue", "Georgia"]} />
              <div style={row}>
                <FontSizeField value={size} onValueChange={setSize} />
                <ColorWell kind="text" label="Text colour" value={color} onValueChange={setColor} />
              </div>
              <TextStyleButtons value={styles} onToggle={(k, on) => setStyles((s) => ({ ...s, [k]: on }))} />
            </InspectorSection>
            <InspectorSection title="Alignment">
              <AlignmentControl value={align} onValueChange={setAlign} />
            </InspectorSection>
          </>
        ) : (
          <InspectorSection title="Spacing">
            <SpacingControl value={spacing} onValueChange={setSpacing} />
            <InspectorRow label="Lines">{spacing.line}</InspectorRow>
          </InspectorSection>
        )}
      </Inspector>
    </div>
  );
}

export function StatusBarDemo() {
  const [zoom, setZoom] = useState(100);
  const [view, setView] = useState("page");
  return (
    <div style={{ width: "100%", borderRadius: 14, overflow: "hidden", boxShadow: "0 0 0 0.5px rgb(0 0 0 / 0.12)" }}>
      <StatusBar page={2} pageCount={9} stats={{ words: 2846, characters: 16511, charactersNoSpaces: 13790, paragraphs: 61, selectedWords: 0 }} zoom={zoom} onZoomChange={setZoom} onFitWidth={() => setZoom(125)} view={view} views={[{ value: "page", label: "Page" }, { value: "text", label: "Text" }]} onViewChange={setView} />
    </div>
  );
}

export function FontPickerDemo() {
  const [font, setFont] = useState<string | null>("Georgia");
  const [size, setSize] = useState<number | null>(13);
  return (
    <div style={{ ...col, width: 280 }}>
      <FontPicker value={font} onValueChange={setFont} recent={["Helvetica Neue", "Georgia"]} />
      <div style={row}>
        <FontSizeField value={size} onValueChange={setSize} />
        <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => { setFont(null); setSize(null); }}>Mixed selection</Button>
      </div>
      <p style={{ ...muted, fontFamily: font ?? undefined, fontSize: size ?? 13 }}>The quick brown fox jumps over the lazy dog.</p>
    </div>
  );
}

export function TextStyleDemo() {
  const [styles, setStyles] = useState<Record<string, Tri>>({ bold: true, italic: false, underline: "mixed", strike: false });
  return (
    <div style={col}>
      <TextStyleButtons value={styles} onToggle={(k, on) => setStyles((s) => ({ ...s, [k]: on }))} />
      <p style={muted}>“Mixed” (a dash) when the selection is partly styled; the next click applies to all of it.</p>
    </div>
  );
}

export function ColorPickerDemo() {
  const [color, setColor] = useState<string | null>("#0a84ff");
  const [hl, setHl] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  return (
    <div style={{ ...row, alignItems: "flex-start", gap: 30 }}>
      <div style={{ width: 260 }}>
        <ColorPanel value={color} onValueChange={(c) => { setColor(c); if (c) setRecent((r) => [c, ...r.filter((x) => x !== c)].slice(0, 8)); }} recent={recent} alpha />
      </div>
      <div style={col}>
        <ColorWell kind="text" label="Text colour" value={color} onValueChange={setColor} recent={recent} />
        <ColorWell kind="highlight" label="Highlight" value={hl} onValueChange={setHl} allowNone recent={recent} />
        <ColorWell kind="circle" label="Fill" value={color} onValueChange={setColor} />
      </div>
    </div>
  );
}

export function ParagraphStylesDemo() {
  const [style, setStyle] = useState<string | null>("h1");
  return (
    <div style={{ ...row, alignItems: "flex-start", gap: 30 }}>
      <ParagraphStylePicker value={style} onValueChange={setStyle} modified={style === "body"} onUpdateStyle={() => undefined} />
      <div style={{ ...panel, padding: 8 }}>
        <ParagraphStyleList value={style} onValueChange={setStyle} />
      </div>
    </div>
  );
}

export function ParagraphControlsDemo() {
  const [align, setAlign] = useState<Alignment>("left");
  const [list, setList] = useState<ListStyle>("bullet");
  const [spacing, setSpacing] = useState<SpacingValue>({ line: 1.4, mode: "lines", before: 0, after: 8 });
  return (
    <div style={{ ...col, width: 300 }}>
      <AlignmentControl value={align} onValueChange={setAlign} />
      <ListStylePicker value={list} onValueChange={setList} onIndent={() => undefined} onOutdent={() => undefined} />
      <SpacingControl value={spacing} onValueChange={setSpacing} />
    </div>
  );
}

export function FloatingToolbarDemo() {
  const [rect, setRect] = useState<Rect | null>(null);
  const [styles, setStyles] = useState<Record<string, Tri>>({ bold: false, italic: false, underline: false, strike: false });
  const area = useRef<HTMLParagraphElement>(null);
  const onSel = () => {
    const s = window.getSelection();
    if (!s || s.isCollapsed || !s.rangeCount || !area.current?.contains(s.anchorNode)) return setRect(null);
    setRect(rectOf(s.getRangeAt(0)));
  };
  return (
    <div style={{ width: "min(520px, 100%)" }}>
      <p ref={area} onMouseUp={onSel} onKeyUp={onSel} tabIndex={0} style={{ fontSize: 18, lineHeight: 1.6, margin: 0 }}>
        Select some of this text with the mouse or Shift + arrows. A toolbar floats above the selection and flips below it near the top of the window.
      </p>
      <FloatingToolbar rect={rect} open={!!rect} onEscape={() => setRect(null)}>
        <TextStyleButtons value={styles} onToggle={(k, on) => setStyles((s) => ({ ...s, [k]: on }))} />
        <span className="lk-floating__sep" />
        <button type="button" className="lk-iconbtn" aria-label="Add link"><Icons.link /></button>
        <button type="button" className="lk-iconbtn" aria-label="Add comment"><Icons.comment /></button>
      </FloatingToolbar>
    </div>
  );
}

const SLASH: SlashItem[] = [
  { id: "h1", title: "Heading", description: "Large section heading", icon: <Icons.heading />, keywords: ["h1", "title"], group: "Text" },
  { id: "p", title: "Body", description: "Plain paragraph", icon: <Icons.text />, keywords: ["paragraph"], group: "Text" },
  { id: "quote", title: "Quote", description: "Indented quotation", icon: <Icons.quote />, group: "Text" },
  { id: "ul", title: "Bulleted List", description: "Simple bullet list", icon: <Icons.listBullet />, group: "Lists" },
  { id: "ol", title: "Numbered List", description: "1, 2, 3…", icon: <Icons.listNumber />, group: "Lists" },
  { id: "table", title: "Table", description: "Rows and columns", icon: <Icons.table />, group: "Insert" },
  { id: "image", title: "Image", description: "Upload or embed", icon: <Icons.media />, keywords: ["photo"], group: "Insert" },
];

export function SlashMenuDemo() {
  const [rect, setRect] = useState<Rect | null>(null);
  const [q, setQ] = useState("");
  const [last, setLast] = useState("");
  return (
    <div style={{ ...col, width: 340 }}>
      <input
        aria-label="Type / to insert a block"
        placeholder="Type / to insert a block"
        value={q}
        onChange={(e) => {
          const v = e.target.value;
          setQ(v);
          setRect(v.startsWith("/") ? rectOf(e.target) : null);
        }}
        style={{ font: "16px var(--lk-font)", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--lk-field-border)", background: "transparent", color: "var(--lk-text)" }}
      />
      <p style={muted}>{last ? `Inserted: ${last}` : "Keep typing to filter (“/ta”), ↑ ↓ and Enter."}</p>
      <SlashMenu open={!!rect} rect={rect} query={q.slice(1)} items={SLASH} onSelect={(it) => { setLast(it.title); setQ(""); setRect(null); }} onOpenChange={() => setRect(null)} />
    </div>
  );
}

export function ShortcutSheetDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="tinted" onClick={() => setOpen(true)}>Keyboard shortcuts</Button>
      <ShortcutSheet open={open} onOpenChange={setOpen} groups={defaultShortcutGroups} />
    </>
  );
}

/* ================================================================ 3b: review */
const TEXT = "The study ran for eight weeks. The longest setup took over three hours. The checklist halved the time. The team thanks everyone.";

export function FindReplaceDemo() {
  const [query, setQuery] = useState("the");
  const [rep, setRep] = useState("");
  const [opts, setOpts] = useState<FindOptions>({});
  const [hit, setHit] = useState(0);
  const [show, setShow] = useState(true);
  const [text, setText] = useState(TEXT);
  const res = findMatches(text, query, opts);
  const matches = res.ok ? res.matches : [];
  const n = matches.length;
  const cur = n ? Math.min(hit, n - 1) : 0;
  const m = matches[cur];
  return (
    <div style={{ ...col, width: "100%" }}>
      <FindReplaceBar
        open
        onOpenChange={() => setQuery("")}
        query={query}
        onQueryChange={(q) => { setQuery(q); setHit(0); }}
        replacement={rep}
        onReplacementChange={setRep}
        options={opts}
        onOptionsChange={setOpts}
        count={n}
        current={cur}
        onNext={() => setHit((h) => (n ? (h + 1) % n : 0))}
        onPrevious={() => setHit((h) => (n ? (h - 1 + n) % n : 0))}
        onReplace={() => m && setText((t) => t.slice(0, m.start) + rep + t.slice(m.end))}
        onReplaceAll={() => setText((t) => { let out = t; for (const x of [...matches].reverse()) out = out.slice(0, x.start) + rep + out.slice(x.end); return out; })}
        showReplace={show}
        onShowReplaceChange={setShow}
        error={res.ok ? null : res.error}
      />
      <p style={{ fontSize: 16, lineHeight: 1.6, margin: 0 }}>
        {m ? <>{text.slice(0, m.start)}<mark>{text.slice(m.start, m.end)}</mark>{text.slice(m.end)}</> : text}
      </p>
    </div>
  );
}

export function SpellingDemo() {
  const [spell, setSpell] = useState<{ rect: Rect; word: string } | null>(null);
  const [fixed, setFixed] = useState<Record<string, string>>({});
  const SUG: Record<string, string[]> = { recieve: ["receive", "relieve"], definately: ["definitely", "defiantly"] };
  const word = (w: string) =>
    fixed[w] ?? (
      <button type="button" onClick={(e) => setSpell({ rect: rectOf(e.currentTarget), word: w })} style={{ font: "inherit", padding: 0, border: 0, background: "none", color: "inherit", textDecoration: "underline wavy #ff3b30", textUnderlineOffset: 4, cursor: "pointer" }}>
        {w}
      </button>
    );
  return (
    <div style={{ width: "min(460px, 100%)" }}>
      <p style={{ fontSize: 18, lineHeight: 1.7, margin: 0 }}>You will {word("recieve")} the report, and it will {word("definately")} help.</p>
      <SpellingPopover
        open={!!spell}
        onOpenChange={(o) => !o && setSpell(null)}
        rect={spell?.rect ?? null}
        word={spell?.word ?? ""}
        suggestions={spell ? SUG[spell.word] ?? [] : []}
        onReplace={(s) => spell && setFixed((f) => ({ ...f, [spell.word]: s }))}
        onIgnore={() => spell && setFixed((f) => ({ ...f, [spell.word]: spell.word }))}
        onAddToDictionary={() => spell && setFixed((f) => ({ ...f, [spell.word]: spell.word }))}
      />
    </div>
  );
}

export function CommentsDemo() {
  const [threads, setThreads] = useState<CommentThread[]>(() => [
    { id: "c1", anchor: 0, quote: "forty-seven minutes", comments: [{ id: "a", author: PRIYA, body: "@Aaditya B. can we add the median too?", createdAt: Date.now() - 2 * 3600e3 }, { id: "b", author: MARCUS, body: "Median was 38 minutes.", createdAt: Date.now() - 3600e3 }] },
    { id: "c2", anchor: 160, quote: "pre-load updates", comments: [{ id: "c", author: ME, body: "Is this realistic for the warehouse team?", createdAt: Date.now() - 20 * 60e3 }] },
  ]);
  const [active, setActive] = useState<string | null>("c1");
  return (
    <div style={{ position: "relative", height: 420, width: 340 }}>
      <CommentsSidebar
        threads={threads}
        currentUser={ME}
        activeId={active}
        onActiveChange={setActive}
        mentionables={[ME, PRIYA, MARCUS]}
        onSubmit={(id, body) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, comments: [...t.comments, { id: `m${Date.now()}`, author: ME, body, createdAt: Date.now() }] } : t)))}
        onResolve={(id, resolved) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, resolved } : t)))}
        onDelete={(id, cid) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, comments: t.comments.filter((c) => c.id !== cid) } : t)).filter((t) => t.comments.length))}
        onEdit={(id, cid, body) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, comments: t.comments.map((c) => (c.id === cid ? { ...c, body, edited: true } : c)) } : t)))}
        showResolved
      />
    </div>
  );
}

export function TrackChangesDemo() {
  const [tracking, setTracking] = useState(true);
  const [markup, setMarkup] = useState<MarkupMode>("all");
  const [changes, setChanges] = useState(() => [
    { id: "x1", kind: "insert" as const, text: "(median: thirty-eight)", author: PRIYA, createdAt: Date.now() - 3600e3 },
    { id: "x2", kind: "delete" as const, text: "almost all of it", author: MARCUS, createdAt: Date.now() - 2 * 3600e3 },
    { id: "x3", kind: "replace" as const, text: "halved", oldText: "cut in half", author: PRIYA, createdAt: Date.now() - DAY },
  ]);
  const [cur, setCur] = useState(0);
  const resolve = (id: string) => setChanges((c) => c.filter((x) => x.id !== id));
  const active = changes[Math.min(cur, changes.length - 1)];
  return (
    <div style={{ ...col, width: "min(560px, 100%)" }}>
      <ReviewBar
        tracking={tracking}
        onTrackingChange={setTracking}
        count={changes.length}
        current={Math.min(cur, Math.max(0, changes.length - 1))}
        onPrevious={() => setCur((c) => (c - 1 + changes.length) % Math.max(1, changes.length))}
        onNext={() => setCur((c) => (c + 1) % Math.max(1, changes.length))}
        onAccept={() => active && resolve(active.id)}
        onReject={() => active && resolve(active.id)}
        onAcceptAll={() => setChanges([])}
        onRejectAll={() => setChanges([])}
        markup={markup}
        onMarkupChange={setMarkup}
      />
      <div style={{ ...col, width: 300 }}>
        {changes.map((c, i) => <ChangeCard key={c.id} change={c} active={i === cur} onSelect={() => setCur(i)} onAccept={() => resolve(c.id)} onReject={() => resolve(c.id)} />)}
        {!changes.length && <p style={muted}>No changes left.</p>}
      </div>
    </div>
  );
}

export function VersionHistoryDemo() {
  const now = useMemo(() => Date.now(), []);
  const [versions, setVersions] = useState<Version[]>([
    { id: "current", createdAt: now, authors: [ME], current: true },
    { id: "v3", createdAt: now - 2 * 3600e3, authors: [PRIYA, ME], name: "Sent to editor" },
    { id: "v2", createdAt: now - DAY - 3600e3, authors: [MARCUS] },
    { id: "v1", createdAt: now - 4 * DAY, authors: [ME] },
  ]);
  const [sel, setSel] = useState<string | null>("current");
  const [onlyNamed, setOnlyNamed] = useState(false);
  return (
    <div style={{ height: 440, width: 320 }}>
      <VersionHistory versions={versions} selectedId={sel} onSelect={setSel} onRestore={() => setSel("current")} onRename={(id, name) => setVersions((vs) => vs.map((v) => (v.id === id ? { ...v, name: name || undefined } : v)))} onlyNamed={onlyNamed} onOnlyNamedChange={setOnlyNamed} now={now} />
    </div>
  );
}

export function A11yCheckerDemo() {
  const [issues, setIssues] = useState<A11yIssue[]>([
    { id: "alt", severity: "error", title: "Missing alt text", location: "Image on page 2", description: "Screen readers can’t describe this image.", fixLabel: "Add alt text…" },
    { id: "h", severity: "warning", title: "Skipped heading level", location: "“Findings” jumps from Heading 1 to 3", fixLabel: "Make it Heading 2" },
    { id: "th", severity: "warning", title: "Table has no header row", location: "Table 1", fixLabel: "Use first row as header" },
    { id: "link", severity: "tip", title: "Vague link text", location: "“click here” on page 3" },
  ]);
  const [checking, setChecking] = useState(false);
  return (
    <div style={{ width: 340 }}>
      <A11yChecker issues={issues} checking={checking} onRecheck={() => { setChecking(true); setTimeout(() => setChecking(false), 700); }} onGoTo={() => undefined} onFix={(id) => setIssues((i) => i.filter((x) => x.id !== id))} onIgnore={(id) => setIssues((i) => i.filter((x) => x.id !== id))} />
    </div>
  );
}

/* ================================================================ 3b: insert */
export function TableToolsDemo() {
  const [size, setSize] = useState({ rows: 3, cols: 3 });
  const [border, setBorder] = useState<BorderPreset>("all");
  const [shading, setShading] = useState<string | null>(null);
  const [header, setHeader] = useState(true);
  const [widths, setWidths] = useState([140, 140, 140]);
  const { toast } = useToast();
  return (
    <div style={{ ...row, alignItems: "flex-start", gap: 28 }}>
      <TableGridPicker onPick={(s) => { setSize(s); setWidths(Array.from({ length: s.cols }, () => Math.floor(420 / s.cols))); }} />
      <div style={col}>
        <TableToolbar onCommand={(c) => (c === "headerRow" ? setHeader((h) => !h) : toast({ title: c }))} headerRow={header} border={border} onBorderChange={setBorder} shading={shading} onShadingChange={setShading} canMerge />
        <div style={{ position: "relative", width: widths.reduce((a, b) => a + b, 0) }}>
          <table style={{ borderCollapse: "collapse", tableLayout: "fixed", width: "100%", fontSize: 14 }}>
            <colgroup>{widths.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
            <tbody>
              {Array.from({ length: size.rows }, (_, r) => (
                <tr key={r}>
                  {widths.map((_, c) => <td key={c} style={{ border: border === "none" ? 0 : "1px solid var(--lk-field-border)", padding: 8, background: r === 0 && header ? "var(--lk-fill)" : shading ?? undefined, fontWeight: r === 0 && header ? 600 : 400 }}>{r === 0 && header ? `Column ${c + 1}` : ""}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <ColumnResizer widths={widths} onWidthsChange={setWidths} height={size.rows * 37} />
        </div>
      </div>
    </div>
  );
}

const IMG = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a8b"/><stop offset="1" stop-color="#a18cd1"/></linearGradient></defs><rect width="640" height="400" fill="url(#s)"/><circle cx="460" cy="150" r="60" fill="#fff8" /><path d="M0 300 Q160 200 320 280 T640 250 V400 H0Z" fill="#0003"/><path d="M0 340 Q200 280 400 330 T640 320 V400 H0Z" fill="#0004"/></svg>')}`;

export function ImageToolsDemo() {
  const [size, setSize] = useState({ width: 320, height: 200 });
  const [sel, setSel] = useState(true);
  const [wrap, setWrap] = useState<WrapMode>("square");
  const [alt, setAlt] = useState({ open: false, value: "", decorative: false });
  const [crop, setCrop] = useState<CropRect | null>(null);
  return (
    <div style={{ ...row, alignItems: "flex-start", gap: 26 }}>
      <div onClick={() => setSel(true)}>
        <ImageFrame width={size.width} height={size.height} selected={sel} maxWidth={480} onResize={setSize}>
          <span style={{ position: "relative", display: "block", width: size.width, height: size.height }}>
            <img src={IMG} alt={alt.decorative ? "" : alt.value} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            {crop && <CropOverlay crop={crop} imageWidth={size.width} imageHeight={size.height} onCropChange={setCrop} onCancel={() => setCrop(null)} onDone={() => setCrop(null)} />}
          </span>
        </ImageFrame>
      </div>
      <div style={col}>
        <WrapPicker value={wrap} onValueChange={setWrap} />
        <div style={row}>
          <Button size="sm" variant="tinted" magnetic={false} onClick={() => setAlt((a) => ({ ...a, open: true }))}>Description…</Button>
          <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => setCrop({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 })}>Crop</Button>
        </div>
        <p style={muted}>Drag a corner (keeps the ratio; Shift frees it).</p>
      </div>
      <AltTextDialog open={alt.open} onOpenChange={(o) => setAlt((a) => ({ ...a, open: o }))} value={alt.value} decorative={alt.decorative} src={IMG} onSave={(v) => setAlt({ open: false, value: v.alt, decorative: v.decorative })} />
    </div>
  );
}

export function LinkPopoverDemo() {
  const [rect, setRect] = useState<Rect | null>(null);
  const [link, setLink] = useState({ href: "", text: "the full study" });
  return (
    <div style={{ width: "min(460px, 100%)" }}>
      <p style={{ fontSize: 18, lineHeight: 1.6, margin: 0 }}>
        Read{" "}
        <button type="button" onClick={(e) => setRect(rectOf(e.currentTarget))} style={{ font: "inherit", padding: 0, border: 0, background: "none", color: "var(--lk-blue-text, #0066cc)", textDecoration: "underline", cursor: "pointer" }}>
          {link.text}
        </button>{" "}
        {link.href ? `(${link.href})` : "(no link yet: click it)"}.
      </p>
      <LinkPopover open={!!rect} onOpenChange={(o) => !o && setRect(null)} rect={rect} href={link.href} text={link.text} onSave={setLink} onRemove={link.href ? () => setLink((l) => ({ ...l, href: "" })) : undefined} />
    </div>
  );
}

export function SymbolPickerDemo() {
  const [recent, setRecent] = useState<string[]>(["—", "€"]);
  return (
    <div style={{ ...col, width: 340 }}>
      <SymbolPicker recent={recent} onPick={(c) => setRecent((r) => [c, ...r.filter((x) => x !== c)].slice(0, 12))} />
      <p style={muted}>Search by name or code point (U+2014).</p>
    </div>
  );
}

export function EquationEditorDemo() {
  const [tex, setTex] = useState("x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}");
  const [display, setDisplay] = useState(true);
  const { toast } = useToast();
  return (
    <div style={{ width: "min(480px, 100%)" }}>
      <EquationEditor value={tex} onValueChange={setTex} display={display} onDisplayChange={setDisplay} onInsert={() => toast({ title: "Equation inserted" })} onCancel={() => setTex("")} />
    </div>
  );
}

export function InsertGalleryDemo() {
  const { toast } = useToast();
  return (
    <div style={{ ...row, alignItems: "flex-start", gap: 26 }}>
      <div style={{ ...panel, padding: 10 }}>
        <Gallery label="Shapes" groups={defaultShapes} columns={4} onPick={(id) => toast({ title: `Shape: ${id}` })} />
      </div>
      <InsertFieldMenu onInsert={(f) => toast({ title: `Field: ${f.kind}` })} page={3} pages={9}>
        <Button variant="tinted" leadingIcon={<Icons.field />}>Insert field</Button>
      </InsertFieldMenu>
    </div>
  );
}

export function TocFootnotesDemo() {
  const [stale, setStale] = useState(true);
  const [updating, setUpdating] = useState(false);
  return (
    <div style={{ ...col, width: "min(460px, 100%)" }}>
      <TocBlock
        entries={[{ id: "a", level: 1, text: "Summary", page: 1 }, { id: "b", level: 1, text: "Method", page: 2 }, { id: "c", level: 2, text: "Sites", page: 2 }, { id: "d", level: 1, text: "Findings", page: 4 }]}
        stale={stale}
        updating={updating}
        onJump={() => undefined}
        onUpdate={() => { setUpdating(true); setTimeout(() => { setUpdating(false); setStale(false); }, 500); }}
      />
      <p style={{ fontSize: 16, margin: 0 }}>
        Setup took forty-seven minutes on average<FootnoteMarker label="1" text="Median: 38 minutes. Three sites with slow connections skew the mean." onGoTo={() => undefined} onEdit={() => undefined} onDelete={() => undefined} />.
      </p>
    </div>
  );
}

/* ================================================================ 3b: layout */
export function RulerDemo() {
  const [ind, setInd] = useState<Indents>({ firstLine: 36, left: 0, right: 0 });
  const [tabs, setTabs] = useState<TabStop[]>([{ pos: 192, type: "left" }, { pos: 360, type: "decimal" }]);
  return (
    <div style={{ ...col, width: 640 }}>
      <Ruler pageWidth={640} marginLeft={72} marginRight={72} indents={ind} onIndentsChange={setInd} tabs={tabs} onTabsChange={setTabs} unit="in" />
      <p style={{ ...muted, paddingInline: 72, textIndent: ind.firstLine, marginInlineStart: ind.left, marginInlineEnd: ind.right }}>Drag the indent markers; click the ruler to add a tab stop and drag it down to remove it. Alt drags freely.</p>
    </div>
  );
}

export function PageSetupDemo() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<PageSetupValue>({ width: 794, height: 1123, orientation: "portrait", margins: { top: 96, right: 72, bottom: 96, left: 72 } });
  const [cols, setCols] = useState<ColumnsValue>({ count: 2, gap: 24, line: false });
  return (
    <div style={{ ...row, alignItems: "flex-start", gap: 26 }}>
      <Button variant="tinted" onClick={() => setOpen(true)}>Page setup…</Button>
      <div style={{ width: 280 }}>
        <ColumnsPicker value={cols} onValueChange={setCols} unit="cm" textWidth={650} />
      </div>
      <PageSetupDialog open={open} onOpenChange={setOpen} value={value} onApply={setValue} unit="cm" />
    </div>
  );
}

export function HeaderFooterDemo() {
  const [first, setFirst] = useState(true);
  const [odd, setOdd] = useState(false);
  return (
    <div style={{ ...col, width: "100%" }}>
      <HeaderFooterBar region="header" section={1} variant={first ? "First Page" : undefined} differentFirst={first} onDifferentFirstChange={setFirst} differentOddEven={odd} onDifferentOddEvenChange={setOdd} linkToPrevious onLinkToPreviousChange={() => undefined} onClose={() => undefined} />
      <BreakMarker kind="page" showInvisibles />
      <BreakMarker kind="sectionContinuous" showInvisibles />
    </div>
  );
}

export function PageNavigationDemo() {
  const [cur, setCur] = useState(1);
  return (
    <div style={{ ...row, alignItems: "flex-start", gap: 30, height: 420 }}>
      <div style={{ height: "100%", overflow: "auto" }}>
        <PageThumbnails count={9} current={cur} onSelect={setCur} width={90} aspect={0.707} />
      </div>
      <div style={{ width: 240 }}>
        <OutlinePane items={[{ id: "a", level: 1, text: "Summary" }, { id: "b", level: 1, text: "Method" }, { id: "c", level: 2, text: "Sites" }, { id: "e", level: 3, text: "Dehradun" }, { id: "d", level: 1, text: "Findings" }]} currentId="c" onJump={() => undefined} />
      </div>
    </div>
  );
}

export function PrintDialogDemo() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  return (
    <>
      <Button variant="tinted" leadingIcon={<Icons.print />} onClick={() => setOpen(true)}>Print…</Button>
      <PrintDialog open={open} onOpenChange={setOpen} pageCount={9} currentPage={2} printers={[{ id: "office", name: "Office LaserJet", status: "Ready · 2nd floor" }, { id: "photo", name: "Studio Photo Printer", status: "Low on cyan ink" }]} onPrint={(o) => toast({ title: `Sent ${o.pages.length} pages to the printer` })} onSavePdf={() => toast({ title: "Saved as PDF" })} />
    </>
  );
}

/* ================================================================ 3c: collaboration */
export function PresenceDemo() {
  const [mode, setMode] = useState<EditMode>("editing");
  const [following, setFollowing] = useState<string | null>(null);
  return (
    <div style={row}>
      <PresencePopover
        people={[{ ...ME, status: "editing", isYou: true, location: "Page 1" }, { ...PRIYA, status: "editing", location: "Paragraph 2" }, { ...MARCUS, status: "idle", location: "Paragraph 3" }]}
        onGoTo={() => undefined}
        following={following}
        onFollowChange={setFollowing}
      />
      <ModeSwitcher value={mode} onValueChange={setMode} />
    </div>
  );
}

export function ShareDialogDemo() {
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<ShareMember[]>([{ person: ME, role: "owner" }, { person: PRIYA, role: "editor" }, { person: MARCUS, role: "commenter", pending: true }]);
  const [access, setAccess] = useState<"restricted" | "anyone">("restricted");
  const [role, setRole] = useState<ShareRole>("viewer");
  return (
    <>
      <Button leadingIcon={<Icons.share />} onClick={() => setOpen(true)}>Share</Button>
      <ShareDialog
        open={open}
        onOpenChange={setOpen}
        documentName="Field Study — Summary"
        members={members}
        currentUserId="me"
        directory={[ME, PRIYA, MARCUS]}
        onInvite={({ emails, role: r }) => setMembers((m) => [...m, ...emails.map((e) => ({ person: { id: e, name: e.split("@")[0]!, email: e }, role: r, pending: true }))])}
        onRoleChange={(id, r) => setMembers((m) => m.map((x) => (x.person.id === id ? { ...x, role: r } : x)))}
        onRemove={(id) => setMembers((m) => m.filter((x) => x.person.id !== id))}
        linkAccess={access}
        onLinkAccessChange={setAccess}
        linkRole={role}
        onLinkRoleChange={setRole}
        link="https://docs.northwind.com/d/8f2KqZ-field-study"
      />
    </>
  );
}

export function PermissionsDemo() {
  const [requested, setRequested] = useState(false);
  const [req, setReq] = useState(true);
  return (
    <div style={{ ...col, width: "min(460px, 100%)" }}>
      <PermissionBanner role="viewer" requested={requested} onRequestEdit={() => setRequested(true)} />
      <PermissionBanner role="commenter" />
      {req && <AccessRequestCard person={{ id: "sam", name: "Sam Okafor", email: "sam@northwind.com", color: "#bf5af2", image: face("sam-okafor") }} role="editor" message="I’d like to fix the numbers in the second paragraph." onApprove={() => setReq(false)} onDecline={() => setReq(false)} />}
    </div>
  );
}

export function ConnectionDemo() {
  const [net, setNet] = useState<ConnectionState>({ status: "offline", pendingChanges: 3 });
  const opts: [string, ConnectionState][] = [["Offline", { status: "offline", pendingChanges: 3 }], ["Flaky", { status: "reconnecting", retryAt: Date.now() + 8000, attempt: 2 }], ["Conflict", { status: "conflict", who: "Priya" }], ["Synced", { status: "synced" }]];
  return (
    <div style={{ ...col, width: "100%" }}>
      <div style={row}>{opts.map(([l, s]) => <Button key={l} size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => setNet(s.status === "reconnecting" ? { ...s, retryAt: Date.now() + 8000 } : s)}>{l}</Button>)}</div>
      <ConnectionBanner state={net} onRetry={() => setNet({ status: "synced" })} onKeepMine={() => setNet({ status: "synced" })} onUseTheirs={() => setNet({ status: "synced" })} onReview={() => undefined} />
    </div>
  );
}

export function ActivityPanelDemo() {
  const now = useMemo(() => Date.now(), []);
  const [items, setItems] = useState<ActivityItem[]>(() => [
    { id: "a1", kind: "mention" as const, actor: PRIYA, summary: "mentioned you in a comment", excerpt: "can we add the median too?", createdAt: now - 2 * 3600e3, unread: true },
    { id: "a2", kind: "reply" as const, actor: MARCUS, summary: "replied to a comment", excerpt: "Median was 38 minutes.", createdAt: now - 3600e3, unread: true },
    { id: "a3", kind: "share" as const, actor: MARCUS, summary: "shared “Field Study” with Jo Tanaka", createdAt: now - DAY },
    { id: "a4", kind: "resolve" as const, actor: PRIYA, summary: "resolved a comment on “Method”", createdAt: now - DAY - 5 * 3600e3 },
  ]);
  return (
    <div style={{ height: 440, width: 340 }}>
      <ActivityPanel items={items} now={now} onOpen={() => undefined} onMarkAllRead={() => setItems((a) => a.map((x) => ({ ...x, unread: false })))} onMarkRead={(id, read) => setItems((a) => a.map((x) => (x.id === id ? { ...x, unread: !read } : x)))} />
    </div>
  );
}

/* ================================================================ 3c: files */
const thumbArt = (accent: string, lines = 7) => (
  <div style={{ position: "absolute", inset: 0, padding: "14% 12%", background: "#fff", display: "grid", alignContent: "start", gap: 5 }}>
    <div style={{ height: 8, width: "60%", borderRadius: 4, background: accent }} />
    {Array.from({ length: lines }, (_, i) => <div key={i} style={{ height: 4, width: `${70 + ((i * 37) % 30)}%`, borderRadius: 2, background: "#d1d1d6" }} />)}
  </div>
);

export function TemplateGalleryDemo() {
  const { toast } = useToast();
  const templates: Template[] = [
    { id: "report", name: "Field Report", category: "Reports", thumbnail: thumbArt("#0a84ff"), description: "Cover, summary, findings and appendix." },
    { id: "proposal", name: "Proposal", category: "Reports", thumbnail: thumbArt("#30d158") },
    { id: "letter", name: "Formal Letter", category: "Letters", thumbnail: thumbArt("#8e8e93", 9) },
    { id: "resume", name: "Modern Résumé", category: "Résumés", thumbnail: thumbArt("#bf5af2") },
    { id: "essay", name: "Essay", category: "Education", thumbnail: thumbArt("#ff375f") },
    { id: "news", name: "Newsletter", category: "Newsletters", thumbnail: thumbArt("#ff9f0a") },
  ];
  return (
    <div style={{ width: "100%" }}>
      <TemplateGallery templates={templates} recent={["report"]} onBlank={() => toast({ title: "Blank document" })} onUse={(id) => toast({ title: `Using ${id}` })} />
    </div>
  );
}

export function DocumentBrowserDemo() {
  const now = useMemo(() => Date.now(), []);
  const [view, setView] = useState<BrowserView>("recents");
  const [docs, setDocs] = useState<DocItem[]>(() => [
    { id: "d1", name: "Field Study", modified: now - 20 * 60e3, owner: "You", starred: true, badge: "Shared", thumbnail: thumbArt("#0a84ff") },
    { id: "d2", name: "Q3 Proposal", modified: now - 3 * 3600e3, owner: "Priya Sharma", thumbnail: thumbArt("#30d158") },
    { id: "d3", name: "Lecture 7 notes", modified: now - 9 * DAY, owner: "You", thumbnail: thumbArt("#64d2ff") },
    { id: "d4", name: "Lecture 10 notes", modified: now - 2 * DAY, owner: "You", thumbnail: thumbArt("#64d2ff") },
    { id: "d5", name: "Old draft", modified: now - 6 * DAY, owner: "You", trashed: true, thumbnail: thumbArt("#8e8e93") },
  ]);
  const set = (id: string, patch: Partial<DocItem>) => setDocs((d) => d.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  return (
    <div style={{ width: "100%" }}>
      <DocumentBrowser docs={docs} view={view} onViewChange={setView} now={now} onOpen={() => undefined} onRename={(id, name) => set(id, { name })} onStar={(id, starred) => set(id, { starred })} onTrash={(id) => set(id, { trashed: true })} onRestore={(id) => set(id, { trashed: false })} onDeleteForever={(id) => setDocs((d) => d.filter((x) => x.id !== id))} onNew={() => undefined} />
    </div>
  );
}

export function ImportDemo() {
  const [jobs, setJobs] = useState<ImportJob[]>([
    { id: "1", name: "Interview notes.docx", size: 182000, stage: "uploading", progress: 0.42 },
    { id: "2", name: "Summary.md", size: 4200, stage: "done", warnings: [] },
    { id: "3", name: "Q2 secret.docx", size: 91000, stage: "password" },
    { id: "4", name: "broken-report.odt", size: 51000, stage: "error", error: "The file is damaged and couldn’t be read." },
    { id: "5", name: "Plan.docx", size: 240000, stage: "done", warnings: ["Font “Calibri” was replaced with “Helvetica Neue”", "Page borders aren’t supported and were removed"] },
  ]);
  const drop = (files: File[]) => setJobs((j) => [...files.map((f, i) => ({ id: `${Date.now()}${i}`, name: f.name, size: f.size, stage: "converting" as const })), ...j]);
  return (
    <div style={{ ...col, width: "100%" }}>
      <ImportDropzone accept={[".docx", ".odt", ".md", ".txt", ".pdf"]} maxSize={25 * 1024 * 1024} onFiles={drop}>
        <div style={{ display: "grid", placeItems: "center", height: 110, borderRadius: 16, border: "1.5px dashed var(--lk-field-border)", ...muted }}>Drag a .docx, .odt, .md, .txt or .pdf file here</div>
      </ImportDropzone>
      <ImportProgress jobs={jobs} onCancel={(id) => setJobs((j) => j.filter((x) => x.id !== id))} onDismiss={(id) => setJobs((j) => j.filter((x) => x.id !== id))} onRetry={(id) => setJobs((j) => j.map((x) => (x.id === id ? { ...x, stage: "done", error: undefined } : x)))} onPassword={(id) => setJobs((j) => j.map((x) => (x.id === id ? { ...x, stage: "done" } : x)))} onOpen={() => undefined} />
    </div>
  );
}

export function ExportDialogDemo() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  return (
    <>
      <Button variant="tinted" onClick={() => setOpen(true)}>Export…</Button>
      <ExportDialog open={open} onOpenChange={setOpen} documentName="Field Study: Summary" hasChanges hasComments onExport={(o) => toast({ title: `Exported ${o.fileName}` })} />
    </>
  );
}

export function DocumentInfoDemo() {
  const now = useMemo(() => Date.now(), []);
  const [tags, setTags] = useState(["research", "2026"]);
  const [wc, setWc] = useState(false);
  return (
    <div style={{ ...row, alignItems: "flex-start", gap: 24 }}>
      <div style={{ width: 300 }}>
        <DocumentInfo title="Field Study" author="Aaditya B." created={now - 40 * DAY} modified={now - 20 * 60e3} language="English (India)" stats={{ words: 2846, characters: 16511, charactersNoSpaces: 13790, paragraphs: 61, pages: 9 }} tags={tags} onTagsChange={setTags} />
      </div>
      <Button variant="tinted" onClick={() => setWc(true)}>Word count…</Button>
      <WordCountDialog open={wc} onOpenChange={setWc} stats={{ words: 2846, characters: 16511, charactersNoSpaces: 13790, paragraphs: 61, pages: 9, selection: { words: 128, characters: 731, charactersNoSpaces: 604, paragraphs: 2 } }} />
    </div>
  );
}

export function RecoveryDemo() {
  const now = useMemo(() => Date.now(), []);
  const [show, setShow] = useState(true);
  const [close, setClose] = useState(false);
  return (
    <div style={{ ...col, width: "100%" }}>
      {show ? <RecoveryBanner savedAt={now - 12 * 60e3} onRestore={() => setShow(false)} onDiscard={() => setShow(false)} onCompare={() => undefined} /> : <Button size="sm" variant="plain" onClick={() => setShow(true)}>Show recovery banner again</Button>}
      <Button variant="tinted" onClick={() => setClose(true)}>Close document…</Button>
      <UnsavedChangesDialog open={close} onOpenChange={setClose} documentName="Field Study" onSave={() => setClose(false)} onDontSave={() => setClose(false)} />
    </div>
  );
}

/* ================================================================ 3c: mobile */
export function KeyboardToolbarDemo() {
  const [fmt, setFmt] = useState({ bold: false, italic: true, underline: false, list: false });
  const t = (k: keyof typeof fmt) => setFmt((f) => ({ ...f, [k]: !f[k] }));
  return (
    <div style={{ position: "absolute", inset: 0, background: "var(--lk-bg)" }}>
      <p style={{ ...muted, padding: 20 }}>A formatting bar that rides on top of the on-screen keyboard. Buttons don’t steal focus, so the keyboard stays open.</p>
      <KeyboardToolbar contained mode="always" aria-label="Formatting">
        <KeyboardToolbarButton label="Bold" icon={<Icons.bold />} pressed={fmt.bold} onClick={() => t("bold")} />
        <KeyboardToolbarButton label="Italic" icon={<Icons.italic />} pressed={fmt.italic} onClick={() => t("italic")} />
        <KeyboardToolbarButton label="Underline" icon={<Icons.underline />} pressed={fmt.underline} onClick={() => t("underline")} />
        <KeyboardToolbarButton label="Bulleted list" icon={<Icons.listBullet />} pressed={fmt.list} onClick={() => t("list")} />
        <KeyboardToolbarButton label="Insert table" icon={<Icons.table />} />
        <KeyboardToolbarButton label="Insert image" icon={<Icons.media />} />
        <KeyboardToolbarButton label="Comment" icon={<Icons.comment />} />
        <KeyboardToolbarButton label="Link" icon={<Icons.link />} />
      </KeyboardToolbar>
    </div>
  );
}

export function SelectionHandlesDemo({ thumb }: DemoProps) {
  const words = "Drag the blue handles to change which words are selected.".split(" ");
  const [sel, setSel] = useState<[number, number]>([1, 3]);
  const [rects, setRects] = useState<Rect[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const measure = (el: HTMLDivElement | null) => {
    box.current = el;
    if (!el || rects.length) return;
    const b = el.getBoundingClientRect();
    requestAnimationFrame(() => setRects(Array.from(el.querySelectorAll("span")).map((s) => { const r = s.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, width: r.width, height: r.height }; })));
  };
  const nearest = (pt: { x: number; y: number }) => rects.reduce((best, r, i) => (Math.hypot(r.x + r.width / 2 - pt.x, r.y + r.height / 2 - pt.y) < Math.hypot(rects[best]!.x + rects[best]!.width / 2 - pt.x, rects[best]!.y + rects[best]!.height / 2 - pt.y) ? i : best), 0);
  const [a, b] = sel;
  return (
    <div style={{ position: "absolute", inset: 0, background: "var(--lk-bg)", padding: 30 }}>
      <div ref={measure} style={{ position: "relative", fontSize: 22, lineHeight: 1.8 }}>
        {words.map((w, i) => <span key={i} style={{ background: i >= a && i <= b ? "rgb(10 132 255 / 0.25)" : undefined }}>{w} </span>)}
        {!thumb && rects.length > 0 && (
          <>
            <SelectionHandles start={rects[a] ?? null} end={rects[b] ?? null} onDrag={(which, pt) => { const i = nearest(pt); setSel(([s, e]) => (which === "start" ? [Math.min(i, e), e] : [s, Math.max(i, s)])); }} />
            <EditMenu open rect={{ x: rects[a]!.x, y: rects[a]!.y, width: rects[b]!.x + rects[b]!.width - rects[a]!.x, height: rects[a]!.height }} bounds={{ width: box.current?.clientWidth ?? 330 }} items={["Cut", "Copy", "Paste", "Look Up", "Translate"].map((l) => ({ id: l, label: l, onSelect: () => undefined }))} />
          </>
        )}
      </div>
    </div>
  );
}

export function ResponsiveToolbarDemo() {
  const [w, setW] = useState(560);
  const [b, setB] = useState(false);
  const I = Icons;
  return (
    <div style={{ ...col, width: "100%" }}>
      <label style={{ ...row, fontSize: 14 }}>Width {w}px <input type="range" min={180} max={760} value={w} onChange={(e) => setW(+e.target.value)} /></label>
      <div style={{ width: w, maxWidth: "100%", borderRadius: 12, boxShadow: "0 0 0 0.5px rgb(0 0 0 / 0.15)", padding: 4 }}>
        <ResponsiveToolbar
          aria-label="Formatting (responsive)"
          items={[
            { id: "undo", label: "Undo", icon: <I.undo />, priority: 5, onSelect: () => undefined },
            { id: "bold", label: "Bold", icon: <I.bold />, priority: 9, pressed: b, onSelect: () => setB(!b), group: "style" },
            { id: "italic", label: "Italic", icon: <I.italic />, priority: 8, onSelect: () => undefined },
            { id: "underline", label: "Underline", icon: <I.underline />, priority: 7, onSelect: () => undefined },
            { id: "list", label: "Bulleted list", icon: <I.listBullet />, priority: 4, onSelect: () => undefined, group: "insert" },
            { id: "table", label: "Table", icon: <I.table />, priority: 2, onSelect: () => undefined },
            { id: "image", label: "Image", icon: <I.media />, priority: 2, onSelect: () => undefined },
            { id: "link", label: "Link", icon: <I.link />, priority: 3, onSelect: () => undefined },
            { id: "comment", label: "Comment", icon: <I.comment />, priority: 1, onSelect: () => undefined },
          ]}
        />
      </div>
    </div>
  );
}

/* ================================================================ 3c: extras */
const CODE = `function averageSetup(times: number[]): number {
  if (times.length === 0) return 0;
  const total = times.reduce((a, b) => a + b, 0);
  return total / times.length; // minutes
}`;

export function CodeBlockDemo() {
  const [lang, setLang] = useState("typescript");
  const [nums, setNums] = useState(true);
  const [wrap, setWrap] = useState(false);
  return (
    <div style={{ width: "min(560px, 100%)" }}>
      <CodeBlock code={CODE} language={lang} onLanguageChange={setLang} lineNumbers={nums} onLineNumbersChange={setNums} wrap={wrap} onWrapChange={setWrap} highlight={[4]} />
    </div>
  );
}

export function VersionCompareDemo() {
  return (
    <div style={{ width: "100%" }}>
      <VersionCompare
        before={["Setup took an average of forty-seven minutes.", "People with the one-page checklist finished in half the time.", "We recommend three changes."]}
        after={["Setup took an average of forty-seven minutes (median: thirty-eight).", "People with the checklist finished in half the time.", "New: four people asked for a printed manual.", "We recommend three changes."]}
        beforeLabel="Yesterday 9:44 AM"
        afterLabel="Current"
      />
    </div>
  );
}

export function BookmarksDemo() {
  const [bm, setBm] = useState(false);
  const [xref, setXref] = useState(false);
  const [list, setList] = useState([{ id: "b1", name: "Method", page: 1, context: "We visited 42 sites…" }, { id: "b2", name: "Appendix_A", page: 8, context: "Interview script" }]);
  const { toast } = useToast();
  return (
    <div style={row}>
      <Button variant="tinted" onClick={() => setBm(true)}>Bookmarks…</Button>
      <Button variant="tinted" tone="gray" onClick={() => setXref(true)}>Cross-reference…</Button>
      <BookmarksDialog open={bm} onOpenChange={setBm} bookmarks={list} suggestedName="Setup times" onAdd={(name) => setList((b) => [...b, { id: `b${Date.now()}`, name, page: 2, context: "Setup took an average…" }])} onGoTo={() => undefined} onDelete={(id) => setList((b) => b.filter((x) => x.id !== id))} />
      <CrossReferenceDialog open={xref} onOpenChange={setXref} targets={[{ id: "h1", kind: "heading", label: "Method", page: 1 }, { id: "h2", kind: "heading", label: "Findings", page: 2 }, ...list.map((b) => ({ id: b.id, kind: "bookmark" as const, label: b.name, page: b.page })), { id: "t1", kind: "table", label: "Setup time by region", number: "Table 1", page: 2 }]} onInsert={({ format }) => toast({ title: `Reference inserted (${format})` })} />
    </div>
  );
}

export function AutocorrectDemo() {
  const [ac, setAc] = useState<AutocorrectSettingsValue>({ smartQuotes: true, smartDashes: true, capitalizeSentences: true, correctSpelling: true, symbols: true, autoLists: true, replacements: [{ from: "teh", to: "the" }, { from: "omw", to: "On my way!" }, { from: "(c)", to: "©" }] });
  const [text, setText] = useState("");
  const [undo, setUndo] = useState<{ rect: Rect; from: string; to: string; at: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const onType = (v: string) => {
    const m = /(\S+)([\s.,!?])$/.exec(v);
    const rule = m && ac.replacements.find((r) => r.from.toLowerCase() === m[1]!.toLowerCase());
    if (m && rule) {
      const at = v.length - m[0].length;
      setText(v.slice(0, at) + rule.to + m[2]);
      const r = input.current!.getBoundingClientRect();
      setUndo({ rect: { x: r.left + Math.min(r.width - 40, 10 + at * 7.2), y: r.top, width: 40, height: r.height }, from: m[1]!, to: rule.to, at });
    } else setText(v);
  };
  return (
    <div style={{ ...row, alignItems: "flex-start", gap: 26 }}>
      <label style={{ ...col, width: 300, fontSize: 14 }}>
        Try typing “teh ” or “omw ”:
        <input ref={input} value={text} onChange={(e) => onType(e.target.value)} style={{ font: "16px var(--lk-font)", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--lk-field-border)", background: "transparent", color: "var(--lk-text)" }} />
      </label>
      <div style={{ width: 340 }}>
        <AutocorrectSettings value={ac} onValueChange={setAc} />
      </div>
      <AutocorrectUndo open={!!undo} onOpenChange={(o) => !o && setUndo(null)} rect={undo?.rect ?? null} from={undo?.from ?? ""} to={undo?.to ?? ""} onUndo={() => undo && setText((t) => t.slice(0, undo.at) + undo.from + t.slice(undo.at + undo.to.length))} onStop={() => undefined} />
    </div>
  );
}
