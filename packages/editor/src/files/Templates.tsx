import { useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button, Dialog, cx } from "@aadi-ui/react";
import { Icons } from "../icons";
import "./files.css";

export interface Template {
  id: string;
  name: string;
  category: string;
  /** Page preview (an <img> or a small rendered page). */
  thumbnail: ReactNode;
  description?: string;
  /** Larger previews for the detail sheet (pages). Falls back to the thumbnail. */
  pages?: ReactNode[];
}

export interface TemplateGalleryProps {
  /** Templates: id, name, category, preview. */
  templates: Template[];
  /** Called with the id of the template chosen. */
  onUse: (id: string) => void;
  /** Ids used recently, most recent first. */
  recent?: string[];
  /** Show a "Blank" tile first. */
  onBlank?: () => void;
  /** Page aspect ratio, width / height. */
  aspect?: number;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Template chooser (Pages' "Choose a Template"): category chips, search, recents,
 * a keyboard grid, and a preview sheet before committing.
 */
export function TemplateGallery({ templates, onUse, recent = [], onBlank, aspect = 210 / 297, className }: TemplateGalleryProps) {
  const cats = useMemo(() => ["All", ...Array.from(new Set(templates.map((t) => t.category)))], [templates]);
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState<Template | null>(null);
  const [page, setPage] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);

  const term = q.trim().toLowerCase();
  const list = templates.filter((t) => (cat === "All" || t.category === cat) && (!term || t.name.toLowerCase().includes(term) || t.category.toLowerCase().includes(term) || t.description?.toLowerCase().includes(term)));
  const recents = recent.map((id) => templates.find((t) => t.id === id)).filter((t): t is Template => !!t).slice(0, 4);

  const onGridKey = (e: React.KeyboardEvent) => {
    const tiles = Array.from(gridRef.current?.querySelectorAll<HTMLButtonElement>("[data-tile]") ?? []);
    const i = tiles.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const cols = Math.max(1, Math.round((gridRef.current!.clientWidth + 16) / (tiles[0]!.offsetWidth + 16)));
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const d = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    tiles[Math.max(0, Math.min(tiles.length - 1, i + d))]?.focus();
  };

  const tile = (t: Template, key: string) => (
    <button key={key} type="button" data-tile="" className="lk-tpl lk-focusable" onClick={() => { setPreview(t); setPage(0); }} aria-label={`${t.name}, ${t.category}`}>
      <span className="lk-tpl__thumb" style={{ aspectRatio: String(aspect) }} aria-hidden="true">{t.thumbnail}</span>
      <span className="lk-tpl__name">{t.name}</span>
    </button>
  );

  const pages = preview ? (preview.pages?.length ? preview.pages : [preview.thumbnail]) : [];

  return (
    <div className={cx("lk-tpls", className)}>
      <div className="lk-tpls__bar">
        <div className="lk-find__field lk-tpls__search">
          <Icons.search className="lk-find__icon" />
          <input className="lk-find__input" type="search" value={q} placeholder="Search templates" aria-label="Search templates" onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="lk-sym__cats" role="tablist" aria-label="Categories">
          {cats.map((c) => (
            <button key={c} type="button" role="tab" aria-selected={c === cat} tabIndex={c === cat ? 0 : -1} className="lk-sym__cat lk-focusable" onClick={() => setCat(c)}
              onKeyDown={(e) => {
                const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                const n = (cats.indexOf(cat) + d + cats.length) % cats.length;
                setCat(cats[n]!);
                (e.currentTarget.parentElement?.children[n] as HTMLElement | undefined)?.focus();
              }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <div ref={gridRef} className="lk-tpls__body" onKeyDown={onGridKey}>
        {!term && cat === "All" && recents.length > 0 && (
          <section aria-label="Recently used">
            <h3 className="lk-tpls__h">Recently Used</h3>
            <div className="lk-tpls__grid">{recents.map((t) => tile(t, `r-${t.id}`))}</div>
          </section>
        )}
        <section aria-label={term ? "Results" : cat}>
          {!term && cat === "All" && <h3 className="lk-tpls__h">All Templates</h3>}
          <div className="lk-tpls__grid">
            {onBlank && !term && (cat === "All") && (
              <button type="button" data-tile="" className="lk-tpl lk-focusable" onClick={onBlank} aria-label="Blank document">
                <span className="lk-tpl__thumb lk-tpl__thumb--blank" style={{ aspectRatio: String(aspect) }} aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M10 5v10M5 10h10" /></svg>
                </span>
                <span className="lk-tpl__name">Blank</span>
              </button>
            )}
            {list.map((t) => tile(t, t.id))}
          </div>
          {list.length === 0 && <p className="lk-versions__empty">No templates match “{q}”.</p>}
        </section>
      </div>
      <Dialog
        open={!!preview}
        onOpenChange={(o) => !o && setPreview(null)}
        title={preview?.name ?? ""}
        description={preview?.description}
        width={560}
        footer={
          <>
            <Button variant="tinted" tone="gray" magnetic={false} onClick={() => setPreview(null)}>Back</Button>
            <Button magnetic={false} data-autofocus onClick={() => { if (preview) onUse(preview.id); setPreview(null); }}>Use Template</Button>
          </>
        }
      >
        <div className="lk-tplprev">
          <div className="lk-tplprev__page" style={{ aspectRatio: String(aspect) }} aria-label={`Page ${page + 1} of ${pages.length}`} role="img">
            {pages[page]}
          </div>
          {pages.length > 1 && (
            <div className="lk-print__pager">
              <button type="button" className="lk-iconbtn lk-focusable" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 5-5 5 5 5" /></svg>
              </button>
              <span className="lk-print__pv">{page + 1} of {pages.length}</span>
              <button type="button" className="lk-iconbtn lk-focusable" aria-label="Next page" disabled={page >= pages.length - 1} onClick={() => setPage(page + 1)}>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m8 5 5 5-5 5" /></svg>
              </button>
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
}
