import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { SegmentedControl, Slider, Switch, useToast } from "@aadi-ui/react";
import {
  AlignmentControl,
  BottomSheet,
  EditMenu,
  FontSizeField,
  Icons,
  KeyboardToolbar,
  KeyboardToolbarButton,
  ResponsiveToolbar,
  SelectionHandles,
  type Alignment,
  type Rect,
  type ResponsiveItem,
} from "@aadi-ui/editor";

const TEXT =
  "Setup took an average of forty-seven minutes. The longest took over three hours, almost all of it spent waiting for updates to download. People who had the one-page checklist finished in half the time.";

export function MobileDemo() {
  const { toast } = useToast();
  const [kb, setKb] = useState(true);
  const [sheet, setSheet] = useState(false);
  const [tab, setTab] = useState<"text" | "paragraph" | "style">("text");
  const [fmt, setFmt] = useState({ bold: false, italic: false, underline: false, list: false });
  const [size, setSize] = useState(17);
  const [align, setAlign] = useState<Alignment>("left");
  const [sel, setSel] = useState<[number, number]>([4, 6]);
  const [menu, setMenu] = useState(true);
  const words = useMemo(() => TEXT.split(" "), []);
  const textRef = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<Rect[]>([]);
  const [box, setBox] = useState({ width: 360 });

  const measure = useCallback(() => {
    const root = textRef.current;
    if (!root) return;
    const rr = root.getBoundingClientRect();
    setBox({ width: rr.width });
    setRects(
      Array.from(root.querySelectorAll<HTMLElement>("[data-mw]")).map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - rr.left, y: r.top - rr.top, width: r.width, height: r.height };
      }),
    );
  }, []);
  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (textRef.current) ro.observe(textRef.current);
    return () => ro.disconnect();
  }, [measure, size, align, fmt.bold]);

  const nearest = (pt: { x: number; y: number }) => {
    let best = 0;
    let bd = Infinity;
    rects.forEach((r, i) => {
      const dy = pt.y < r.y ? r.y - pt.y : pt.y > r.y + r.height ? pt.y - r.y - r.height : 0;
      const dx = pt.x < r.x ? r.x - pt.x : pt.x > r.x + r.width ? pt.x - r.x - r.width : 0;
      const d = dy * 4 + dx;
      if (d < bd) (bd = d), (best = i);
    });
    return best;
  };

  const [a, b] = sel;
  const selRect: Rect | null = rects[a] && rects[b] ? { x: Math.min(...rects.slice(a, b + 1).map((r) => r.x)), y: rects[a]!.y, width: Math.max(...rects.slice(a, b + 1).map((r) => r.x + r.width)) - Math.min(...rects.slice(a, b + 1).map((r) => r.x)), height: rects[b]!.y + rects[b]!.height - rects[a]!.y } : null;
  const KB_H = 260;
  const toggle = (k: keyof typeof fmt) => setFmt((f) => ({ ...f, [k]: !f[k] }));

  return (
    <div className="md-wrap">
      <div className="md-controls">
        <Switch checked={kb} onCheckedChange={setKb}>Show keyboard</Switch>
        <Switch checked={menu} onCheckedChange={setMenu}>Edit menu</Switch>
      </div>
      <div className="md-phone" role="group" aria-label="Phone preview">
        <div className="md-notch" aria-hidden="true" />
        <div className="md-screen">
          <div className="md-nav">
            <span className="md-nav__back">‹ Documents</span>
            <span className="md-nav__title">Field Study</span>
            <span className="md-nav__done">Done</span>
          </div>
          <div className="md-doc" style={{ paddingBottom: kb ? KB_H + 60 : 30 }}>
            <h2 className="md-h">Setup</h2>
            <div ref={textRef} className="md-text" style={{ fontSize: size, textAlign: align === "justify" ? "justify" : align, fontWeight: fmt.bold ? 700 : 400, fontStyle: fmt.italic ? "italic" : undefined, textDecoration: fmt.underline ? "underline" : undefined }}>
              {words.map((w, i) => (
                <span key={i}>
                  <span data-mw={i} className={i >= a && i <= b ? "md-sel" : undefined} onClick={() => { setSel([i, i]); setMenu(true); }}>{w}</span>{" "}
                </span>
              ))}
              <SelectionHandles
                start={rects[a] ?? null}
                end={rects[b] ?? null}
                onDrag={(which, pt) => {
                  const i = nearest(pt);
                  setSel(([s, e]) => (which === "start" ? [Math.min(i, e), e] : [s, Math.max(i, s)]));
                }}
              />
              <EditMenu
                open={menu}
                rect={selRect}
                bounds={box}
                items={[
                  { id: "cut", label: "Cut", onSelect: () => toast({ title: "Cut" }) },
                  { id: "copy", label: "Copy", onSelect: () => toast({ title: "Copied" }) },
                  { id: "paste", label: "Paste", onSelect: () => toast({ title: "Pasted" }) },
                  { id: "format", label: "Format…", onSelect: () => { setSheet(true); setMenu(false); } },
                  { id: "comment", label: "Comment", onSelect: () => toast({ title: "Comment" }) },
                  { id: "lookup", label: "Look Up", onSelect: () => toast({ title: "Look Up" }) },
                  { id: "translate", label: "Translate", onSelect: () => toast({ title: "Translate" }) },
                ]}
              />
            </div>
          </div>
          {kb && (
            <>
              <KeyboardToolbar
                contained
                mode="always"
                inset={KB_H}
                aria-label="Formatting"
                trailing={<KeyboardToolbarButton label="Hide keyboard" icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><rect x="3" y="4" width="18" height="11" rx="2" /><path d="M7 8h.01M11 8h.01M15 8h.01M8 12h8M9 19l3 2 3-2" /></svg>} onClick={() => setKb(false)} />}
              >
                <KeyboardToolbarButton label="Format" icon={<span className="md-aa">Aa</span>} onClick={() => setSheet(true)} />
                <KeyboardToolbarButton label="Bold" icon={<Icons.bold />} pressed={fmt.bold} onClick={() => toggle("bold")} />
                <KeyboardToolbarButton label="Italic" icon={<Icons.italic />} pressed={fmt.italic} onClick={() => toggle("italic")} />
                <KeyboardToolbarButton label="Underline" icon={<Icons.underline />} pressed={fmt.underline} onClick={() => toggle("underline")} />
                <KeyboardToolbarButton label="Bulleted list" icon={<Icons.listBullet />} pressed={fmt.list} onClick={() => toggle("list")} />
                <KeyboardToolbarButton label="Insert table" icon={<Icons.table />} onClick={() => toast({ title: "Insert table" })} />
                <KeyboardToolbarButton label="Insert image" icon={<Icons.media />} onClick={() => toast({ title: "Insert image" })} />
                <KeyboardToolbarButton label="Comment" icon={<Icons.comment />} onClick={() => toast({ title: "Comment" })} />
                <KeyboardToolbarButton label="Link" icon={<Icons.link />} onClick={() => toast({ title: "Link" })} />
                <KeyboardToolbarButton label="Undo" icon={<Icons.undo />} onClick={() => toast({ title: "Undo" })} />
              </KeyboardToolbar>
              <div className="md-kb" style={{ height: KB_H }} aria-hidden="true">
                {["qwertyuiop", "asdfghjkl", "zxcvbnm"].map((row) => (
                  <div key={row} className="md-kb__row">
                    {row.split("").map((k) => <span key={k} className="md-kb__key">{k}</span>)}
                  </div>
                ))}
                <div className="md-kb__row"><span className="md-kb__key md-kb__key--wide">123</span><span className="md-kb__key md-kb__key--space">space</span><span className="md-kb__key md-kb__key--wide">return</span></div>
              </div>
            </>
          )}
          <BottomSheet open={sheet} onOpenChange={setSheet} title="Format" contained detents={[0.48, 0.9]}>
            <div className="md-sheet">
              <SegmentedControl block aria-label="Section" value={tab} onValueChange={setTab} options={[{ value: "text", label: "Text" }, { value: "paragraph", label: "Paragraph" }, { value: "style", label: "Style" }]} />
              {tab === "text" && (
                <>
                  <div className="md-sheet__row">
                    <span>Size</span>
                    <FontSizeField value={size} onValueChange={(v) => setSize(Math.max(10, Math.min(40, v)))} />
                  </div>
                  <div className="md-sheet__toggles">
                    {(["bold", "italic", "underline"] as const).map((k) => (
                      <button key={k} type="button" className="md-sheet__toggle" aria-pressed={fmt[k]} onClick={() => toggle(k)}>
                        {k === "bold" ? <b>B</b> : k === "italic" ? <i>I</i> : <u>U</u>}
                        <span className="lk-sr-only">{k}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {tab === "paragraph" && (
                <div className="md-sheet__row">
                  <span>Alignment</span>
                  <AlignmentControl value={align} onValueChange={setAlign} />
                </div>
              )}
              {tab === "style" && (
                <ul className="md-styles">
                  {["Title", "Heading", "Subheading", "Body", "Caption"].map((s) => (
                    <li key={s}><button type="button" className="md-styles__btn" data-s={s} onClick={() => toast({ title: `Style: ${s}` })}>{s}</button></li>
                  ))}
                </ul>
              )}
            </div>
          </BottomSheet>
        </div>
      </div>
    </div>
  );
}

export function ResponsiveDemo() {
  const [width, setWidth] = useState(720);
  const [pressed, setPressed] = useState<Record<string, boolean>>({});
  const { toast } = useToast();
  const t = (id: string) => () => setPressed((p) => ({ ...p, [id]: !p[id] }));
  const items: ResponsiveItem[] = [
    { id: "undo", label: "Undo", icon: <Icons.undo />, priority: 9, onSelect: () => toast({ title: "Undo" }) },
    { id: "bold", label: "Bold", icon: <Icons.bold />, priority: 10, pressed: pressed.bold, onSelect: t("bold") },
    { id: "italic", label: "Italic", icon: <Icons.italic />, priority: 10, pressed: pressed.italic, onSelect: t("italic") },
    { id: "underline", label: "Underline", icon: <Icons.underline />, priority: 8, pressed: pressed.underline, onSelect: t("underline") },
    { id: "strike", label: "Strikethrough", icon: <Icons.strike />, priority: 3, pressed: pressed.strike, onSelect: t("strike") },
    { id: "color", label: "Text Colour", icon: <Icons.textColor />, priority: 5, onSelect: () => toast({ title: "Text colour" }) },
    { id: "list", label: "Bullets", icon: <Icons.listBullet />, priority: 7, onSelect: () => toast({ title: "Bullets" }) },
    { id: "align", label: "Align Left", icon: <Icons.alignLeft />, priority: 4, onSelect: () => toast({ title: "Align" }) },
    { id: "table", label: "Table", icon: <Icons.table />, priority: 2, onSelect: () => toast({ title: "Table" }) },
    { id: "image", label: "Image", icon: <Icons.media />, priority: 2, onSelect: () => toast({ title: "Image" }) },
    { id: "link", label: "Link", icon: <Icons.link />, priority: 6, onSelect: () => toast({ title: "Link" }) },
    { id: "comment", label: "Comment", icon: <Icons.comment />, priority: 6, onSelect: () => toast({ title: "Comment" }) },
  ];
  return (
    <div className="md-resp">
      <Slider aria-label="Toolbar width" min={240} max={900} step={10} value={width} onValueChange={setWidth} formatValue={(v) => `${v} pixels`} />
      <div className="md-resp__box" style={{ width }}>
        <ResponsiveToolbar aria-label="Formatting (responsive)" items={items} />
      </div>
      <p className="cd-muted">{width}px wide</p>
    </div>
  );
}
