import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button, ContextMenu, DropdownMenu, SegmentedControl, cx } from "@aadi-ui/react";
import type { MenuEntry } from "@aadi-ui/react";
import { Icons } from "../icons";
import { relativeTime } from "../review/time";
import "./files.css";

export interface DocItem {
  id: string;
  name: string;
  modified: number;
  owner?: string;
  starred?: boolean;
  /** In the trash (shown only in the Trash view). */
  trashed?: boolean;
  thumbnail?: ReactNode;
  /** e.g. "Shared", "Offline". */
  badge?: string;
}

export type BrowserView = "recents" | "starred" | "trash";
export type SortKey = "modified" | "name";

export interface DocumentBrowserProps {
  /** Documents to show. */
  docs: DocItem[];
  /** "grid" or "list". */
  view: BrowserView;
  /** Called with the view picked. */
  onViewChange: (v: BrowserView) => void;
  /** Called with the id of the document opened. */
  onOpen: (id: string) => void;
  /** Called with the id and the new name. */
  onRename: (id: string, name: string) => void;
  /** Called with the id and the new starred state. */
  onStar: (id: string, starred: boolean) => void;
  /** Called with the id of the document moved to Trash. */
  onTrash: (id: string) => void;
  /** Called with the id of a document restored from Trash. */
  onRestore: (id: string) => void;
  /** Called with the id of a document deleted from Trash. */
  onDeleteForever: (id: string) => void;
  /** Shows New and is called by it. */
  onNew?: () => void;
  /** Shows skeletons. */
  loading?: boolean;
  /** Error message with Try again, or null. */
  error?: string | null;
  /** Called when the user presses Try again; show the button only when you pass it. */
  onRetry?: () => void;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** Thumbnail aspect ratio (width / height). */
  aspect?: number;
  /** Extra class on the root element. */
  className?: string;
}

const INVALID = /[\\/:*?"<>|]/;

/** Grid/list document browser with sorting, inline rename, star, trash and restore. */
export function DocumentBrowser(p: DocumentBrowserProps) {
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [sort, setSort] = useState<SortKey>("modified");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [clock, setClock] = useState(p.now ?? 0);
  useEffect(() => {
    if (p.now !== undefined) return;
    setClock(Date.now());
  }, [p.now]);
  const t = p.now ?? clock;

  const shown = useMemo(() => {
    const base = p.docs.filter((d) => (p.view === "trash" ? d.trashed : !d.trashed && (p.view !== "starred" || d.starred)));
    return [...base].sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }) : b.modified - a.modified));
  }, [p.docs, p.view, sort]);

  const menuFor = (d: DocItem): MenuEntry[] =>
    p.view === "trash"
      ? [
          { label: "Restore", onSelect: () => p.onRestore(d.id) },
          { type: "separator" },
          { label: "Delete Forever…", destructive: true, onSelect: () => p.onDeleteForever(d.id) },
        ]
      : [
          { label: "Open", onSelect: () => p.onOpen(d.id) },
          { label: "Rename", shortcut: "Enter", onSelect: () => setRenaming(d.id) },
          { label: d.starred ? "Remove from Starred" : "Add to Starred", onSelect: () => p.onStar(d.id, !d.starred) },
          { type: "separator" },
          { label: "Move to Trash", shortcut: "Mod+Backspace", destructive: true, onSelect: () => p.onTrash(d.id) },
        ];

  const onKey = (e: React.KeyboardEvent, d: DocItem) => {
    if (renaming) return;
    if (e.key === "Enter" && p.view !== "trash") {
      e.preventDefault();
      if (e.metaKey || e.ctrlKey) p.onOpen(d.id);
      else setRenaming(d.id);
    } else if (e.key === " ") {
      e.preventDefault();
      p.onOpen(d.id);
    } else if ((e.key === "Backspace" || e.key === "Delete") && (e.metaKey || e.ctrlKey || e.key === "Delete") && p.view !== "trash") {
      e.preventDefault();
      p.onTrash(d.id);
    } else {
      const items = Array.from(e.currentTarget.parentElement?.querySelectorAll<HTMLElement>("[data-doc]") ?? []);
      const i = items.indexOf(e.currentTarget as HTMLElement);
      const cols = layout === "list" ? 1 : Math.max(1, Math.round((e.currentTarget.parentElement!.clientWidth + 16) / ((e.currentTarget as HTMLElement).offsetWidth + 16)));
      const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
      const dd = { ArrowRight: layout === "list" ? 0 : rtl ? -1 : 1, ArrowLeft: layout === "list" ? 0 : rtl ? 1 : -1, ArrowDown: cols, ArrowUp: -cols, Home: -i, End: items.length - 1 - i }[e.key];
      if (!dd) return;
      e.preventDefault();
      items[Math.max(0, Math.min(items.length - 1, i + dd))]?.focus();
    }
  };

  const title = { recents: "Recents", starred: "Starred", trash: "Trash" }[p.view];
  let content: ReactNode;
  if (p.loading) {
    content = (
      <div className={`lk-docs__${layout}`} aria-busy="true" aria-label="Loading documents">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="lk-doc lk-doc--skeleton" aria-hidden="true">
            <span className="lk-doc__thumb" style={{ aspectRatio: String(p.aspect ?? 210 / 297) }} />
            <span className="lk-doc__name" />
          </div>
        ))}
      </div>
    );
  } else if (p.error) {
    content = (
      <div className="lk-docs__state" role="alert">
        <p><b>Couldn’t load your documents.</b> {p.error}</p>
        {p.onRetry && <Button size="sm" magnetic={false} onClick={p.onRetry}>Try Again</Button>}
      </div>
    );
  } else if (!shown.length) {
    content = (
      <div className="lk-docs__state">
        <p>
          {p.view === "trash" ? "Trash is empty." : p.view === "starred" ? "Star documents to keep them here." : "No documents yet."}
        </p>
        {p.view === "recents" && p.onNew && <Button size="sm" magnetic={false} onClick={p.onNew}>New Document</Button>}
      </div>
    );
  } else {
    content = (
      <div className={`lk-docs__${layout}`} role="list" aria-label={title}>
        {shown.map((d) => {
          const days = p.view === "trash" ? Math.max(0, 30 - Math.floor((t - d.modified) / 86400000)) : null;
          return (
            <ContextMenu key={d.id} items={menuFor(d)}>
              <div
                role="listitem"
                data-doc=""
                tabIndex={0}
                className="lk-doc lk-focusable"
                data-selected={selected === d.id || undefined}
                aria-label={`${d.name}${d.starred ? ", starred" : ""}, edited ${t ? relativeTime(d.modified, t) : ""}`}
                onFocus={() => setSelected(d.id)}
                onClick={() => setSelected(d.id)}
                onDoubleClick={() => p.view !== "trash" && p.onOpen(d.id)}
                onKeyDown={(e) => onKey(e, d)}
              >
                <span className="lk-doc__thumb" style={{ aspectRatio: String(p.aspect ?? 210 / 297) }} aria-hidden="true">
                  {d.thumbnail}
                  {d.badge && <span className="lk-doc__badge">{d.badge}</span>}
                </span>
                <span className="lk-doc__info">
                  {renaming === d.id ? (
                    <RenameField
                      initial={d.name}
                      taken={p.docs.filter((x) => x.id !== d.id && !x.trashed).map((x) => x.name.toLowerCase())}
                      onDone={(name) => {
                        setRenaming(null);
                        if (name && name !== d.name) p.onRename(d.id, name);
                      }}
                    />
                  ) : (
                    <span className="lk-doc__name" onDoubleClick={(e) => { if (p.view !== "trash") { e.stopPropagation(); setRenaming(d.id); } }}>
                      {d.name}
                    </span>
                  )}
                  <span className="lk-doc__meta">
                    {days !== null ? `Deleted forever in ${days} ${days === 1 ? "day" : "days"}` : t ? relativeTime(d.modified, t) : ""}
                    {d.owner && layout === "list" && ` · ${d.owner}`}
                  </span>
                </span>
                {p.view !== "trash" && (
                  <button
                    type="button"
                    className="lk-doc__star lk-focusable"
                    aria-pressed={!!d.starred}
                    aria-label={d.starred ? `Unstar ${d.name}` : `Star ${d.name}`}
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      p.onStar(d.id, !d.starred);
                    }}
                  >
                    <svg viewBox="0 0 20 20" aria-hidden="true" fill={d.starred ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="m10 3 2.2 4.5 4.9.7-3.5 3.4.8 4.9L10 14.2l-4.4 2.3.8-4.9-3.5-3.4 4.9-.7z" /></svg>
                  </button>
                )}
                <DropdownMenu items={menuFor(d)} align="end">
                  <button type="button" className="lk-iconbtn lk-focusable lk-doc__more" aria-label={`Actions for ${d.name}`} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="10" r="1.5" /><circle cx="10" cy="10" r="1.5" /><circle cx="15" cy="10" r="1.5" /></svg>
                  </button>
                </DropdownMenu>
              </div>
            </ContextMenu>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cx("lk-docs", p.className)}>
      <div className="lk-docs__bar">
        <SegmentedControl size="sm" aria-label="Show" value={p.view} onValueChange={p.onViewChange} options={[{ value: "recents", label: "Recents" }, { value: "starred", label: "Starred" }, { value: "trash", label: "Trash" }]} />
        <span style={{ flex: 1 }} />
        <DropdownMenu items={[{ type: "label", label: "Sort By" }, { type: "radio", value: sort, onValueChange: (v) => setSort(v as SortKey), options: [{ value: "modified", label: "Date Edited" }, { value: "name", label: "Name" }] }]} align="end">
          <button type="button" className="lk-share__role lk-focusable" aria-label={`Sort by ${sort === "name" ? "name" : "date edited"}`}>
            {sort === "name" ? "Name" : "Date Edited"}
            <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
          </button>
        </DropdownMenu>
        <SegmentedControl
          size="sm"
          iconOnly
          aria-label="Layout"
          value={layout}
          onValueChange={setLayout}
          options={[
            { value: "grid", label: "Icons", icon: <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3.5" y="3.5" width="5" height="5" rx="1" /><rect x="11.5" y="3.5" width="5" height="5" rx="1" /><rect x="3.5" y="11.5" width="5" height="5" rx="1" /><rect x="11.5" y="11.5" width="5" height="5" rx="1" /></svg> },
            { value: "list", label: "List", icon: <Icons.listBullet /> },
          ]}
        />
        {p.onNew && p.view !== "trash" && <Button size="sm" magnetic={false} leadingIcon={<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 4.5v11M4.5 10h11" /></svg>} onClick={p.onNew}>New</Button>}
      </div>
      {content}
    </div>
  );
}

function RenameField({ initial, taken, onDone }: { initial: string; taken: string[]; onDone: (name: string | null) => void }) {
  const [v, setV] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    // Select the name without the extension, like Finder.
    const dot = initial.lastIndexOf(".");
    el.setSelectionRange(0, dot > 0 ? dot : initial.length);
  }, [initial]);
  const name = v.trim();
  const err = !name ? "Name can’t be empty" : INVALID.test(name) ? "Names can’t contain / \\ : * ? \" < > |" : taken.includes(name.toLowerCase()) ? "You already have a document with this name" : null;
  const finish = (save: boolean) => {
    if (done.current) return;
    done.current = true;
    onDone(save && !err ? name : null);
  };
  return (
    <span className="lk-doc__rename">
      <input
        ref={ref}
        className="lk-version__rename lk-focusable"
        value={v}
        maxLength={120}
        aria-label="Document name"
        aria-invalid={!!err || undefined}
        onChange={(e) => setV(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter") {
            e.preventDefault();
            if (!err) finish(true);
          } else if (e.key === "Escape") {
            e.preventDefault();
            finish(false);
          }
        }}
        onBlur={() => finish(true)}
      />
      {err && <span className="lk-doc__err" role="alert">{err}</span>}
    </span>
  );
}
