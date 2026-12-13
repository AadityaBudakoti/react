/**
 * Demo only: wires the editor UI kit to a plain contentEditable page using the
 * browser's built-in (deprecated but universal) execCommand. The kit itself is
 * engine-agnostic: in a real app these callbacks would call Tiptap, Lexical, etc.
 */
import { face } from "@photos";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, ContextMenu, MenuBar, Switch, Checkbox, NumberField, SegmentedControl, DropdownMenu, TooltipProvider, useToast } from "@aadi-ui/react";
import {
  AlignmentControl,
  AvatarStack,
  ColorWell,
  DocumentTitle,
  EditorToolbar,
  FloatingToolbar,
  FontPicker,
  FontSizeField,
  Icons,
  Inspector,
  InspectorRow,
  InspectorSection,
  ListStylePicker,
  ParagraphStyleList,
  SaveStatus,
  ShortcutSheet,
  SlashMenu,
  SpacingControl,
  StatusBar,
  TextStyleButtons,
  TitleBar,
  ToggleRow,
  defaultShortcutGroups,
  editorMenus,
  fontStack,
  type Alignment,
  type ListStyle,
  type Rect,
  type SaveState,
  type SlashItem,
  type SpacingValue,
  type Tri,
} from "@aadi-ui/editor";

const exec = (cmd: string, value?: string) => {
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  document.execCommand(cmd, false, value);
};

const SLASH_ITEMS: SlashItem[] = [
  { id: "h1", title: "Heading", description: "Large section heading", icon: <Icons.heading />, keywords: ["h1", "title"], group: "Text" },
  { id: "h2", title: "Heading 2", description: "Medium heading", icon: <Icons.heading />, keywords: ["h2", "subheading"], group: "Text" },
  { id: "p", title: "Body", description: "Plain paragraph", icon: <Icons.text />, keywords: ["paragraph", "text"], group: "Text" },
  { id: "quote", title: "Quote", description: "Indented quotation", icon: <Icons.quote />, keywords: ["blockquote"], group: "Text" },
  { id: "code", title: "Code", description: "Monospaced block", icon: <Icons.code />, keywords: ["pre", "snippet"], group: "Text" },
  { id: "ul", title: "Bulleted List", description: "Simple bullet list", icon: <Icons.listBullet />, keywords: ["bullet", "ul"], group: "Lists" },
  { id: "ol", title: "Numbered List", description: "1, 2, 3…", icon: <Icons.listNumber />, keywords: ["number", "ol"], group: "Lists" },
  { id: "hr", title: "Divider", description: "Horizontal line", icon: <Icons.divider />, keywords: ["line", "rule", "hr"], group: "Insert" },
  { id: "table", title: "Table", description: "Rows and columns", icon: <Icons.table />, group: "Insert" },
  { id: "image", title: "Image", description: "Upload or embed", icon: <Icons.media />, keywords: ["photo", "picture"], group: "Insert" },
];

const PEOPLE = [
  { id: "1", name: "Aanya Sharma", color: "#ff9500", image: face("aanya") },
  { id: "2", name: "Rohan Mehta", color: "#34c759", image: face("rohan") },
  { id: "3", name: "Meera Iyer", color: "#af52de", image: face("meera") },
  { id: "4", name: "Kabir Singh", color: "#007aff", image: face("kabir") },
  { id: "5", name: "李明", color: "#ff2d55", image: face("li-ming") },
];

export function EditorDemo() {
  const { toast } = useToast();
  const page = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState("Product Launch Plan");
  const [save, setSave] = useState<SaveState>("saved");
  const [panel, setPanel] = useState<"format" | "document" | null>("format");
  const [tab, setTab] = useState<"text" | "layout" | "more">("text");
  const [zoom, setZoom] = useState(100);
  const [view, setView] = useState<"page" | "text">("page");
  const [shortcuts, setShortcuts] = useState(false);
  const [painter, setPainter] = useState(false);
  const [ruler, setRuler] = useState(false);

  // Formatting state shown in the UI (in a real app, read from the editor's selection).
  const [font, setFont] = useState<string | null>("Helvetica Neue");
  const [size, setSize] = useState<number | null>(13);
  const [styles, setStyles] = useState<Record<string, Tri>>({ bold: false, italic: false, underline: false, strike: false });
  const [color, setColor] = useState<string | null>("#1d1d1f");
  const [highlight, setHighlight] = useState<string | null>(null);
  const [align, setAlign] = useState<Alignment>("left");
  const [list, setList] = useState<ListStyle>("none");
  const [pstyle, setPstyle] = useState<string | null>("body");
  const [spacing, setSpacing] = useState<SpacingValue>({ line: 1.4, mode: "lines", before: 0, after: 8 });
  const [recentColors, setRecentColors] = useState<string[]>([]);
  const [recentFonts, setRecentFonts] = useState<string[]>(["Helvetica Neue", "Georgia"]);

  // Document settings
  const [paper, setPaper] = useState("a4");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("portrait");
  const [margins, setMargins] = useState({ top: 2.5, bottom: 2.5, left: 2, right: 2 });
  const [headers, setHeaders] = useState(true);

  // Selection-driven UI
  const [selRect, setSelRect] = useState<Rect | null>(null);
  const [slash, setSlash] = useState<{ rect: Rect; node: Node; offset: number; query: string } | null>(null);
  const [stats, setStats] = useState({ words: 0, characters: 0, charactersNoSpaces: 0, paragraphs: 0, selectedWords: 0 });

  const recount = useCallback(() => {
    const t = page.current?.innerText ?? "";
    const sel = window.getSelection()?.toString() ?? "";
    const words = (s: string) => (s.trim().match(/\S+/g) ?? []).length;
    setStats({
      words: words(t),
      characters: t.replace(/\n/g, "").length,
      charactersNoSpaces: t.replace(/\s/g, "").length,
      paragraphs: t.split(/\n+/).filter((p) => p.trim()).length,
      selectedWords: words(sel),
    });
  }, []);

  // Read formatting at the caret / selection, and position the floating toolbar.
  useEffect(() => {
    const onSel = () => {
      const s = window.getSelection();
      const inPage = !!s && s.rangeCount > 0 && !!page.current?.contains(s.anchorNode);
      if (!inPage) {
        setSelRect(null);
        return;
      }
      const q = (c: string) => document.queryCommandState(c);
      setStyles({ bold: q("bold"), italic: q("italic"), underline: q("underline"), strike: q("strikeThrough") });
      const r = s!.getRangeAt(0);
      setSelRect(s!.isCollapsed ? null : (r.getBoundingClientRect().toJSON() as Rect));
      recount();
      if (slash && s!.anchorNode === slash.node) {
        const text = slash.node.textContent ?? "";
        const caret = s!.anchorOffset;
        if (caret <= slash.offset || /\s/.test(text.slice(slash.offset + 1, caret))) setSlash(null);
        else setSlash((x) => (x ? { ...x, query: text.slice(x.offset + 1, caret) } : x));
      } else if (slash) setSlash(null);
    };
    document.addEventListener("selectionchange", onSel);
    const onScroll = () => {
      const s = window.getSelection();
      if (s && !s.isCollapsed && s.rangeCount && page.current?.contains(s.anchorNode)) setSelRect(s.getRangeAt(0).getBoundingClientRect().toJSON() as Rect);
    };
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("selectionchange", onSel);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [recount, slash]);

  useEffect(recount, [recount]);

  // Simulated autosave: Edited → Saving… → Saved.
  const timer = useRef(0);
  const onInput = () => {
    setSave("edited");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setSave("saving");
      timer.current = window.setTimeout(() => setSave("saved"), 900);
    }, 700);
    recount();
  };

  const toggleStyle = (k: string, on: boolean) => {
    page.current?.focus();
    exec(k === "strike" ? "strikeThrough" : k);
    setStyles((s) => ({ ...s, [k]: on }));
  };

  const command = useCallback(
    (id: string) => {
      const map: Record<string, () => void> = {
        "panel.format": () => setPanel((p) => (p === "format" ? null : "format")),
        "panel.document": () => setPanel((p) => (p === "document" ? null : "document")),
        "view.toggleInspector": () => setPanel((p) => (p ? null : "format")),
        "view.toggleRuler": () => setRuler((r) => !r),
        "view.page": () => setView("page"),
        "view.text": () => setView("text"),
        "zoom.in": () => setZoom((z) => Math.min(500, z + 10)),
        "zoom.out": () => setZoom((z) => Math.max(10, z - 10)),
        "zoom.actual": () => setZoom(100),
        "zoom.fit": () => setZoom(125),
        "help.shortcuts": () => setShortcuts(true),
        "format.painter": () => setPainter((p) => !p),
        "edit.undo": () => exec("undo"),
        "edit.redo": () => exec("redo"),
        "format.bold": () => toggleStyle("bold", true),
        "format.italic": () => toggleStyle("italic", true),
        "format.underline": () => toggleStyle("underline", true),
        "format.strike": () => toggleStyle("strike", true),
        "format.alignLeft": () => setAlign("left"),
        "format.alignCenter": () => setAlign("center"),
        "format.alignRight": () => setAlign("right"),
        "format.alignJustify": () => setAlign("justify"),
        "file.save": () => {
          setSave("saving");
          window.setTimeout(() => setSave("saved"), 700);
        },
        "collaborate": () => toast({ title: "Share link copied", description: "Anyone with the link can view." }),
      };
      (map[id] ?? (() => toast({ title: `“${id}”`, description: "Wired to your editor in a real app." })))();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [toast],
  );

  // App-level shortcuts the demo supports.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key === "/") {
        e.preventDefault();
        setShortcuts(true);
      }
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        command("file.save");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [command]);

  const menus = useMemo(
    () => editorMenus(command, { inspector: !!panel, ruler, view, hasSelection: !!selRect, recent: ["Q3 Report", "Reading List"] }),
    [command, panel, ruler, view, selRect],
  );

  const applySlash = (it: SlashItem) => {
    const s = window.getSelection();
    if (slash && s) {
      // Remove the "/query" text, then apply the block.
      const r = document.createRange();
      r.setStart(slash.node, slash.offset);
      r.setEnd(slash.node, Math.min((slash.node.textContent ?? "").length, slash.offset + 1 + slash.query.length));
      s.removeAllRanges();
      s.addRange(r);
      exec("delete");
    }
    setSlash(null);
    const blocks: Record<string, () => void> = {
      h1: () => exec("formatBlock", "h2"),
      h2: () => exec("formatBlock", "h3"),
      p: () => exec("formatBlock", "p"),
      quote: () => exec("formatBlock", "blockquote"),
      code: () => exec("formatBlock", "pre"),
      ul: () => exec("insertUnorderedList"),
      ol: () => exec("insertOrderedList"),
      hr: () => exec("insertHorizontalRule"),
    };
    (blocks[it.id] ?? (() => toast({ title: `Insert ${it.title}`, description: "Wired to your editor in a real app." })))();
    onInput();
  };

  const scale = zoom / 100;
  const pageW = paper === "letter" ? 816 : 794;
  const widthPx = orientation === "landscape" ? pageW * 1.414 : pageW;

  return (
    <TooltipProvider>
      <div className="ed-window">
        <MenuBar menus={menus} className="ed-menubar" />
        <TitleBar
          leading={
            <Button variant="plain" tone="gray" size="sm" iconOnly aria-label={panel ? "Hide inspector" : "Show inspector"} magnetic={false} onClick={() => command("view.toggleInspector")}>
              <Icons.sidebar />
            </Button>
          }
          title={<DocumentTitle value={title} onRename={setTitle} />}
          status={<SaveStatus state={save} onRetry={() => command("file.save")} />}
          trailing={
            <>
              <AvatarStack people={PEOPLE} />
              <Button size="sm" leadingIcon={<Icons.share />} onClick={() => command("collaborate")}>Share</Button>
            </>
          }
        />
        <EditorToolbar
          onCommand={command}
          panel={panel}
          formatPainter={painter}
          menus={{
            view: [
              { type: "radio", value: view, onValueChange: (v) => setView(v as "page" | "text"), options: [{ value: "page", label: "Page View" }, { value: "text", label: "Text View" }] },
              { type: "separator" },
              { type: "checkbox", label: "Show Ruler", checked: ruler, onCheckedChange: setRuler },
              { type: "checkbox", label: "Show Inspector", checked: !!panel, onCheckedChange: (v) => setPanel(v ? "format" : null) },
            ],
            zoom: [
              { type: "radio", value: String(zoom), onValueChange: (v) => setZoom(Number(v)), options: [50, 75, 100, 125, 150, 200].map((z) => ({ value: String(z), label: `${z}%` })) },
              { type: "separator" },
              { label: "Fit Width", onSelect: () => setZoom(125) },
            ],
            chart: [
              { label: "2D Column", onSelect: () => command("insert.chart.column") },
              { label: "2D Bar", onSelect: () => command("insert.chart.bar") },
              { label: "Line", onSelect: () => command("insert.chart.line") },
              { label: "3D Column", onSelect: () => command("insert.chart.3d") },
            ],
            shape: [
              { label: "Rectangle", onSelect: () => command("insert.shape.rect") },
              { label: "Rounded Rectangle", onSelect: () => command("insert.shape.rounded") },
              { label: "Circle", onSelect: () => command("insert.shape.circle") },
              { label: "Arrow", onSelect: () => command("insert.shape.arrow") },
            ],
            media: [
              { label: "Photo or Video…", onSelect: () => command("insert.media") },
              { label: "Image from URL…", onSelect: () => command("insert.media.url") },
              { type: "separator" },
              { label: "Record Audio", onSelect: () => command("insert.audio") },
            ],
          }}
        />
        <div className="ed-body">
          <div className="ed-canvas" data-view={view} tabIndex={0} role="region" aria-label="Document canvas">
            {ruler && <div className="ed-ruler" aria-hidden="true" style={{ width: widthPx * scale }} />}
            <ContextMenu
              items={[
                { label: "Cut", shortcut: "Mod+X", onSelect: () => exec("cut") },
                { label: "Copy", shortcut: "Mod+C", onSelect: () => exec("copy") },
                { label: "Paste", shortcut: "Mod+V", onSelect: () => command("edit.paste") },
                { type: "separator" },
                { label: "Add Comment", shortcut: "Mod+Alt+K", onSelect: () => command("insert.comment") },
                { label: "Add Link…", shortcut: "Mod+K", onSelect: () => command("insert.link") },
                { type: "separator" },
                {
                  type: "submenu",
                  label: "Format",
                  items: [
                    { label: "Bold", shortcut: "Mod+B", onSelect: () => toggleStyle("bold", true) },
                    { label: "Italic", shortcut: "Mod+I", onSelect: () => toggleStyle("italic", true) },
                    { label: "Underline", shortcut: "Mod+U", onSelect: () => toggleStyle("underline", true) },
                    { type: "separator" },
                    { label: "Clear Formatting", onSelect: () => exec("removeFormat") },
                  ],
                },
                { label: "Look Up", onSelect: () => command("lookup") },
                { type: "separator" },
                { label: "Delete", destructive: true, onSelect: () => exec("delete") },
              ]}
            >
              <div
                ref={page}
                className="ed-page"
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-multiline="true"
                aria-label={`${title}, document`}
                spellCheck
                onInput={onInput}
                onKeyDown={(e) => {
                  if (e.key === "/" && !slash) {
                    const s = window.getSelection();
                    if (!s || !s.rangeCount) return;
                    const r = s.getRangeAt(0);
                    const before = (r.startContainer.textContent ?? "").slice(0, r.startOffset);
                    if (before === "" || /\s$/.test(before)) {
                      // Open after the "/" is inserted, anchored at the caret.
                      requestAnimationFrame(() => {
                        const s2 = window.getSelection();
                        if (!s2 || !s2.rangeCount) return;
                        const r2 = s2.getRangeAt(0);
                        const rect = r2.getClientRects()[0] ?? r2.getBoundingClientRect();
                        setSlash({ rect: rect.toJSON() as Rect, node: r2.startContainer, offset: r2.startOffset - 1, query: "" });
                      });
                    }
                  }
                }}
                style={{
                  width: widthPx,
                  transform: `scale(${scale})`,
                  marginBottom: (scale - 1) * 1100,
                  fontFamily: font ? fontStack(font) : undefined,
                  fontSize: size ? `${size}pt` : undefined,
                  color: color ?? undefined,
                  textAlign: align,
                  lineHeight: spacing.mode === "lines" ? spacing.line : `${spacing.line}pt`,
                  padding: `${margins.top}cm ${margins.right}cm ${margins.bottom}cm ${margins.left}cm`,
                  ["--ed-after" as string]: `${spacing.after}pt`,
                  ["--ed-before" as string]: `${spacing.before}pt`,
                  ["--ed-highlight" as string]: highlight ?? "transparent",
                }}
              >
                <h2>Product Launch Plan</h2>
                <p>
                  This document outlines how we will introduce the new app to customers in <b>March</b>. Select any text to see the floating
                  toolbar, right-click for the context menu, or type <kbd>/</kbd> at the start of a line to insert a block.
                </p>
                <h3>Goals</h3>
                <p>Reach ten thousand active users in the first month, keep the crash rate under one percent, and collect feedback from our earliest adopters.</p>
                <p>
                  Everything around this page is a component from the kit: the menu bar, title, toolbar, inspector, status bar, colour and font pickers.
                  The page itself is just a demo.
                </p>
                <p><br /></p>
              </div>
            </ContextMenu>
          </div>
          {panel === "format" && (
            <Inspector
              tab={tab}
              onTabChange={setTab}
              tabs={[{ value: "text", label: "Text" }, { value: "layout", label: "Layout" }, { value: "more", label: "More" }]}
            >
              {tab === "text" && (
                <>
                  <InspectorSection title="Paragraph Style">
                    <ParagraphStyleList value={pstyle} onValueChange={(id) => {
                      setPstyle(id);
                      const tag: Record<string, string> = { title: "h1", subtitle: "h4", h1: "h2", h2: "h3", h3: "h4", body: "p", caption: "p", quote: "blockquote", code: "pre" };
                      page.current?.focus();
                      exec("formatBlock", tag[id] ?? "p");
                    }} />
                  </InspectorSection>
                  <InspectorSection title="Font">
                    <FontPicker
                      value={font}
                      recent={recentFonts}
                      onValueChange={(f) => {
                        setFont(f);
                        setRecentFonts((r) => [f, ...r.filter((x) => x !== f)].slice(0, 5));
                      }}
                    />
                    <div className="ed-row">
                      <FontSizeField value={size} onValueChange={setSize} />
                      <ColorWell kind="text" label="Text colour" value={color} onValueChange={(c) => { setColor(c); if (c) setRecentColors((r) => [c, ...r.filter((x) => x !== c)].slice(0, 10)); }} recent={recentColors} />
                      <ColorWell kind="highlight" label="Highlight" value={highlight} onValueChange={setHighlight} allowNone recent={recentColors} />
                    </div>
                    <TextStyleButtons value={styles} onToggle={toggleStyle} />
                    <div className="ed-row">
                      <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => setSize(null)}>Simulate mixed size</Button>
                      <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => setFont(null)}>Mixed font</Button>
                    </div>
                  </InspectorSection>
                  <InspectorSection title="Alignment">
                    <AlignmentControl value={align} onValueChange={setAlign} />
                  </InspectorSection>
                  <InspectorSection title="Bullets & Lists">
                    <ListStylePicker value={list} onValueChange={(l) => {
                      setList(l);
                      page.current?.focus();
                      if (l === "number" || l === "letter" || l === "roman" || l === "outline") exec("insertOrderedList");
                      else if (l !== "none") exec("insertUnorderedList");
                    }} onIndent={() => exec("indent")} onOutdent={() => exec("outdent")} />
                  </InspectorSection>
                </>
              )}
              {tab === "layout" && (
                <>
                  <InspectorSection title="Spacing">
                    <SpacingControl value={spacing} onValueChange={setSpacing} />
                  </InspectorSection>
                  <InspectorSection title="Indents">
                    <div className="ed-row">
                      <NumberField label="First" value={0} onValueChange={() => {}} unit="cm" step={0.1} min={0} max={10} width={3} />
                      <NumberField label="Left" value={0} onValueChange={() => {}} unit="cm" step={0.1} min={0} max={10} width={3} />
                      <NumberField label="Right" value={0} onValueChange={() => {}} unit="cm" step={0.1} min={0} max={10} width={3} />
                    </div>
                  </InspectorSection>
                </>
              )}
              {tab === "more" && (
                <>
                  <InspectorSection title="Pagination & Breaks">
                    <Checkbox defaultChecked>Keep lines together</Checkbox>
                    <Checkbox>Keep with next paragraph</Checkbox>
                    <Checkbox defaultChecked>Prevent widows &amp; orphans</Checkbox>
                  </InspectorSection>
                  <InspectorSection title="Text Options">
                    <Switch defaultChecked>Hyphenation</Switch>
                    <Switch>Remove paragraph spacing</Switch>
                  </InspectorSection>
                  <InspectorSection title="Character Styles" defaultOpen={false}>
                    <ToggleRow
                      aria-label="Baseline"
                      items={[
                        { key: "sup", label: "Superscript", icon: <Icons.superscript />, shortcut: "Mod+." },
                        { key: "sub", label: "Subscript", icon: <Icons.subscript />, shortcut: "Mod+," },
                      ]}
                      value={{ sup: false, sub: false }}
                      onToggle={(k) => exec(k === "sup" ? "superscript" : "subscript")}
                    />
                  </InspectorSection>
                </>
              )}
            </Inspector>
          )}
          {panel === "document" && (
            <Inspector tab="document" onTabChange={() => {}} tabs={[{ value: "document", label: "Document" }]} label="Document">
              <InspectorSection title="Printer & Paper Size">
                <InspectorRow label="Paper">
                  <DropdownMenu items={[{ type: "radio", value: paper, onValueChange: setPaper, options: [{ value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }, { value: "legal", label: "US Legal" }] }]}>
                    <button type="button" className="lk-popup" aria-label={`Paper size: ${paper.toUpperCase()}`}>
                      <span className="lk-popup__value">{paper === "a4" ? "A4" : paper === "letter" ? "US Letter" : "US Legal"}</span>
                      <Icons.chevronDown className="lk-popup__chev" />
                    </button>
                  </DropdownMenu>
                </InspectorRow>
                <InspectorRow label="Orientation">
                  <SegmentedControl size="sm" value={orientation} onValueChange={setOrientation} aria-label="Orientation" options={[{ value: "portrait", label: "Portrait" }, { value: "landscape", label: "Landscape" }]} />
                </InspectorRow>
              </InspectorSection>
              <InspectorSection title="Document Margins">
                <div className="ed-grid2">
                  {(["top", "bottom", "left", "right"] as const).map((k) => (
                    <NumberField key={k} label={k[0]!.toUpperCase() + k.slice(1)} value={margins[k]} onValueChange={(v) => setMargins((m) => ({ ...m, [k]: v }))} unit="cm" min={0} max={10} step={0.1} width={3} />
                  ))}
                </div>
              </InspectorSection>
              <InspectorSection title="Header & Footer">
                <Switch checked={headers} onCheckedChange={setHeaders}>Show header and footer</Switch>
                <Checkbox defaultChecked>Page numbers</Checkbox>
              </InspectorSection>
            </Inspector>
          )}
        </div>
        <StatusBar
          page={1}
          pageCount={1}
          stats={{ ...stats, pages: 1 }}
          zoom={zoom}
          onZoomChange={setZoom}
          onFitWidth={() => setZoom(125)}
          view={view}
          views={[{ value: "page", label: "Page" }, { value: "text", label: "Text" }]}
          onViewChange={(v) => setView(v as "page" | "text")}
        />
      </div>

      <FloatingToolbar rect={slash ? null : selRect} open={!!selRect && !slash} onEscape={() => page.current?.focus()}>
        <TextStyleButtons value={styles} onToggle={toggleStyle} />
        <span className="lk-floating__sep" />
        <button type="button" className="lk-iconbtn" aria-label="Add link" onClick={() => command("insert.link")}><Icons.link /></button>
        <button type="button" className="lk-iconbtn" aria-label="Add comment" onClick={() => command("insert.comment")}><Icons.comment /></button>
      </FloatingToolbar>
      <SlashMenu open={!!slash} rect={slash?.rect ?? null} query={slash?.query ?? ""} items={SLASH_ITEMS} onSelect={applySlash} onOpenChange={() => setSlash(null)} />
      <ShortcutSheet open={shortcuts} onOpenChange={setShortcuts} groups={defaultShortcutGroups} />
    </TooltipProvider>
  );
}
