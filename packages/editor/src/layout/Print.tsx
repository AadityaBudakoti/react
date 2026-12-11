import { useEffect, useId, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Button, Dialog, NumberField, SegmentedControl, Switch, Tooltip } from "@aadi-ui/react";
import "./layout.css";

export type RangeResult = { ok: true; pages: number[] } | { ok: false; error: string };

/**
 * Parses "1-3, 5, 8–" style page ranges (1-based, inclusive). Accepts en dashes,
 * spaces, open ends ("8-" = 8 to last, "-3" = 1 to 3) and reversed ranges.
 * Returns sorted unique pages.
 */
export function parsePageRange(input: string, pageCount: number): RangeResult {
  const s = input.trim();
  if (!s) return { ok: false, error: "Enter pages, like 1-3, 5" };
  const set = new Set<number>();
  for (const raw of s.split(/[,;]/)) {
    const part = raw.trim();
    if (!part) continue;
    const m = /^(\d*)\s*[-–—]\s*(\d*)$/.exec(part);
    if (m) {
      if (!m[1] && !m[2]) return { ok: false, error: `“${part}” isn’t a range` };
      let a = m[1] ? parseInt(m[1], 10) : 1;
      let b = m[2] ? parseInt(m[2], 10) : pageCount;
      if (a > b) [a, b] = [b, a];
      if (a < 1 || b > pageCount) return { ok: false, error: `This document has ${pageCount} ${pageCount === 1 ? "page" : "pages"}` };
      for (let i = a; i <= b; i++) set.add(i);
    } else if (/^\d+$/.test(part)) {
      const n = parseInt(part, 10);
      if (n < 1 || n > pageCount) return { ok: false, error: `This document has ${pageCount} ${pageCount === 1 ? "page" : "pages"}` };
      set.add(n);
    } else {
      return { ok: false, error: `“${part}” isn’t a page number` };
    }
  }
  if (!set.size) return { ok: false, error: "Enter pages, like 1-3, 5" };
  return { ok: true, pages: [...set].sort((x, y) => x - y) };
}

export interface PrintOptions {
  printer: string;
  copies: number;
  collate: boolean;
  pages: number[];
  twoSided: boolean;
  /** Percent. */
  scale: number;
  color: boolean;
}

export interface PrintDialogProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Pages in the document. */
  pageCount: number;
  /** 1-based current page (for "Current Page"). */
  currentPage: number;
  /** Printers to choose from, with status. */
  printers: Array<{ id: string; name: string; status?: string }>;
  /** Called with the print options (printer, copies, range, layout). */
  onPrint: (o: PrintOptions) => void;
  /** Saves as PDF instead of printing. */
  onSavePdf?: (o: PrintOptions) => void;
  /** Draws a page for the preview. */
  renderPage?: (page: number) => ReactNode;
  /** width / height of a page. */
  aspect?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** macOS-style print sheet: printer, copies, page range, two-sided, scale, preview. */
export function PrintDialog({ open, onOpenChange, pageCount, currentPage, printers, onPrint, onSavePdf, renderPage, aspect = 210 / 297, className }: PrintDialogProps) {
  const [printer, setPrinter] = useState(printers[0]?.id ?? "");
  const [copies, setCopies] = useState(1);
  const [collate, setCollate] = useState(true);
  const [mode, setMode] = useState<"all" | "current" | "custom">("all");
  const [range, setRange] = useState("");
  const [twoSided, setTwoSided] = useState(false);
  const [scale, setScale] = useState(100);
  const [color, setColor] = useState(true);
  const [preview, setPreview] = useState(0);
  const errId = useId();

  useEffect(() => {
    if (open) setPreview(0);
  }, [open]);
  useEffect(() => {
    if (!printers.some((p) => p.id === printer)) setPrinter(printers[0]?.id ?? "");
  }, [printers, printer]);

  const parsed: RangeResult = useMemo(() => {
    if (mode === "all") return { ok: true, pages: Array.from({ length: pageCount }, (_, i) => i + 1) };
    if (mode === "current") return { ok: true, pages: [Math.min(pageCount, Math.max(1, currentPage))] };
    return parsePageRange(range, pageCount);
  }, [mode, range, pageCount, currentPage]);
  const pages = parsed.ok ? parsed.pages : [];
  const pv = Math.min(preview, Math.max(0, pages.length - 1));
  useEffect(() => setPreview(0), [mode, range]);

  const opts = (): PrintOptions => ({ printer, copies, collate, pages, twoSided, scale, color });
  const sheets = Math.ceil(pages.length / (twoSided ? 2 : 1)) * copies;
  const canPrint = parsed.ok && pages.length > 0 && !!printer && pageCount > 0;
  const status = printers.find((p) => p.id === printer)?.status;

  return (
    <Dialog className={className}
      open={open}
      onOpenChange={onOpenChange}
      title="Print"
      width={640}
      footer={
        <>
          {onSavePdf && (
            <Button variant="tinted" tone="gray" magnetic={false} disabled={!parsed.ok} onClick={() => { onSavePdf(opts()); onOpenChange(false); }}>
              Save as PDF
            </Button>
          )}
          <span style={{ flex: 1 }} />
          <Button variant="tinted" tone="gray" magnetic={false} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button magnetic={false} disabled={!canPrint} onClick={() => { onPrint(opts()); onOpenChange(false); }}>Print</Button>
        </>
      }
    >
      <div className="lk-print">
        <div className="lk-print__preview">
          <div className="lk-print__sheet" style={{ aspectRatio: String(aspect) }} aria-label={pages.length ? `Preview of page ${pages[pv]}` : "No pages selected"} role="img">
            <div className="lk-print__content" style={{ transform: `scale(${scale / 100})` }} data-mono={!color || undefined}>
              {pages.length ? renderPage?.(pages[pv]!) : null}
            </div>
          </div>
          <div className="lk-print__pager">
            <Tooltip label="Previous page">
              <button type="button" className="lk-iconbtn lk-focusable" aria-label="Previous preview page" disabled={pv <= 0} onClick={() => setPreview(pv - 1)}>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 5-5 5 5 5" /></svg>
              </button>
            </Tooltip>
            <span className="lk-print__pv" aria-live="polite">{pages.length ? `${pv + 1} of ${pages.length}` : "—"}</span>
            <Tooltip label="Next page">
              <button type="button" className="lk-iconbtn lk-focusable" aria-label="Next preview page" disabled={pv >= pages.length - 1} onClick={() => setPreview(pv + 1)}>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m8 5 5 5-5 5" /></svg>
              </button>
            </Tooltip>
          </div>
        </div>
        <div className="lk-print__form">
          <label className="lk-pagesetup__row">
            <span>Printer</span>
            <select className="lk-select lk-focusable" value={printer} data-autofocus onChange={(e) => setPrinter(e.target.value)} disabled={!printers.length}>
              {printers.length ? printers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>) : <option>No printers</option>}
            </select>
          </label>
          {status && <p className="lk-print__status">{status}</p>}
          <div className="lk-pagesetup__row">
            <span>Copies</span>
            <span className="lk-pagesetup__pair">
              <NumberField aria-label="Copies" value={copies} min={1} max={999} onValueChange={(v) => setCopies(Math.max(1, Math.round(v)))} />
              <Switch checked={collate} onCheckedChange={setCollate} disabled={copies < 2}>Collated</Switch>
            </span>
          </div>
          <div className="lk-pagesetup__row lk-pagesetup__row--top">
            <span>Pages</span>
            <span className="lk-print__pages">
              <SegmentedControl
                size="sm"
                aria-label="Pages"
                value={mode}
                onValueChange={setMode}
                options={[{ value: "all", label: "All" }, { value: "current", label: "Current" }, { value: "custom", label: "Range" }]}
              />
              {mode === "custom" && (
                <input
                  className="lk-find__input lk-linkpop__input"
                  value={range}
                  autoFocus
                  placeholder={`e.g. 1-3, 5 (of ${pageCount})`}
                  aria-label="Page range"
                  aria-invalid={(!!range && !parsed.ok) || undefined}
                  aria-describedby={errId}
                  inputMode="numeric"
                  onChange={(e) => setRange(e.target.value)}
                />
              )}
              <span id={errId} className={parsed.ok ? "lk-print__count" : "lk-print__err"} role={parsed.ok ? undefined : "alert"}>
                {mode === "custom" && !range ? "" : parsed.ok ? `${pages.length} ${pages.length === 1 ? "page" : "pages"} · ${sheets} ${sheets === 1 ? "sheet" : "sheets"}` : parsed.error}
              </span>
            </span>
          </div>
          <div className="lk-pagesetup__row">
            <span>Scale</span>
            <span className="lk-pagesetup__pair">
              <NumberField aria-label="Scale" value={scale} min={25} max={400} step={5} unit="%" onValueChange={(v) => setScale(Math.round(v))} />
            </span>
          </div>
          <Switch checked={twoSided} onCheckedChange={setTwoSided}>Two-sided</Switch>
          <Switch checked={!color} onCheckedChange={(v) => setColor(!v)}>Black &amp; white</Switch>
        </div>
      </div>
    </Dialog>
  );
}
