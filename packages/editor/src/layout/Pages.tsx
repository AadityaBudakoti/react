import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, Checkbox, cx, useReducedMotion } from "@aadi-ui/react";
import "./layout.css";

/* ---------------- Breaks ---------------- */

export type BreakKind = "page" | "column" | "sectionNext" | "sectionContinuous" | "sectionEven" | "sectionOdd";
const BREAK_LABEL: Record<BreakKind, string> = {
  page: "Page Break",
  column: "Column Break",
  sectionNext: "Section Break (Next Page)",
  sectionContinuous: "Section Break (Continuous)",
  sectionEven: "Section Break (Even Page)",
  sectionOdd: "Section Break (Odd Page)",
};

export interface BreakMarkerProps {
  /** Page, section or column break. */
  kind: BreakKind;
  /** Shows the selection outline. */
  selected?: boolean;
  /** Only visible when invisibles are shown (Pages' "Show Invisibles"). */
  showInvisibles?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Visual marker for page/section/column breaks inside the text flow. */
export function BreakMarker({ kind, selected, showInvisibles = true, className }: BreakMarkerProps) {
  return (
    <div
      className={cx("lk-break", className)}
      data-kind={kind.startsWith("section") ? "section" : kind}
      data-selected={selected || undefined}
      data-hidden={!showInvisibles || undefined}
      contentEditable={false}
      role="separator"
      aria-label={BREAK_LABEL[kind]}
    >
      <span className="lk-break__label" aria-hidden="true">{BREAK_LABEL[kind]}</span>
    </div>
  );
}

/* ---------------- Header / footer ---------------- */

export interface HeaderFooterBarProps {
  /** Editing the header or the footer. */
  region: "header" | "footer";
  /** Section number, from 1. */
  section?: number;
  /** "First Page", "Even Page", "Odd Page" — which variant is being edited. */
  variant?: string;
  /** Different first page. */
  differentFirst: boolean;
  /** Called with the new Different first page state. */
  onDifferentFirstChange: (v: boolean) => void;
  /** Different odd and even pages. */
  differentOddEven: boolean;
  /** Called with the new Different odd and even state. */
  onDifferentOddEvenChange: (v: boolean) => void;
  /** Same as previous section. Hidden for section 1. */
  linkToPrevious?: boolean;
  /** Shows Link to previous (sections after the first) and is called with its state. */
  onLinkToPreviousChange?: (v: boolean) => void;
  /** Called by Close (Esc): leave header/footer editing. */
  onClose: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Bar shown along the header/footer while it's being edited. Esc closes. */
export function HeaderFooterBar({
  region,
  section = 1,
  variant,
  differentFirst,
  onDifferentFirstChange,
  differentOddEven,
  onDifferentOddEvenChange,
  linkToPrevious,
  onLinkToPreviousChange,
  onClose,
  className,
}: HeaderFooterBarProps) {
  const name = region === "header" ? "Header" : "Footer";
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={cx("lk-hfbar", className)}
      data-region={region}
      role="toolbar"
      aria-label={`${name} options`}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: region === "header" ? -4 : 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <span className="lk-hfbar__tag">
        {variant ? `${variant} ${name}` : name}
        {section > 1 && ` — Section ${section}`}
      </span>
      <Checkbox checked={differentFirst} onCheckedChange={onDifferentFirstChange}>Different first page</Checkbox>
      <Checkbox checked={differentOddEven} onCheckedChange={onDifferentOddEvenChange}>Different odd &amp; even</Checkbox>
      {section > 1 && onLinkToPreviousChange && (
        <Checkbox checked={!!linkToPrevious} onCheckedChange={onLinkToPreviousChange}>Same as previous</Checkbox>
      )}
      <span className="lk-hfbar__spacer" />
      <Button size="sm" variant="plain" magnetic={false} onClick={onClose}>Close {name}</Button>
    </motion.div>
  );
}

/* ---------------- Page thumbnails ---------------- */

export interface PageThumbnailsProps {
  /** Number of pages. */
  count: number;
  /** 0-based current page. */
  current: number;
  /** Called with the page index clicked. */
  onSelect: (index: number) => void;
  /** Render a page's miniature (an image, or a scaled-down DOM). Default: a blank page. */
  renderPage?: (index: number) => ReactNode;
  /** width / height. Default A4 portrait. */
  aspect?: number;
  /** Thumbnail width in px. */
  width?: number;
  /** Labels per page (section restarts, roman numerals). Default 1…n. */
  labels?: string[];
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Page thumbnails sidebar. Virtualises long documents (only thumbnails near the
 * viewport render). Up/Down move, Home/End jump, current page auto-scrolls into view.
 */
export function PageThumbnails({ count, current, onSelect, renderPage, aspect = 210 / 297, width = 120, labels, className }: PageThumbnailsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const itemH = Math.round(width / aspect) + 34;
  const [range, setRange] = useState<[number, number]>([0, Math.min(count, 12)]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const a = Math.max(0, Math.floor(el.scrollTop / itemH) - 3);
      const b = Math.min(count, Math.ceil((el.scrollTop + el.clientHeight) / itemH) + 3);
      setRange((r) => (r[0] === a && r[1] === b ? r : [a, b]));
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro?.disconnect();
    };
  }, [count, itemH]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const top = current * itemH;
    if (top < el.scrollTop) el.scrollTo({ top, behavior: "smooth" });
    else if (top + itemH > el.scrollTop + el.clientHeight) el.scrollTo({ top: top + itemH - el.clientHeight, behavior: "smooth" });
  }, [current, itemH]);

  const label = (i: number) => labels?.[i] ?? String(i + 1);

  return (
    <div
      ref={ref}
      className={cx("lk-thumbs", className)}
      role="listbox"
      aria-label="Pages"
      tabIndex={0}
      aria-activedescendant={count ? `lk-thumb-${current}` : undefined}
      onKeyDown={(e) => {
        let n = -1;
        if (e.key === "ArrowDown" || e.key === "PageDown") n = Math.min(count - 1, current + 1);
        else if (e.key === "ArrowUp" || e.key === "PageUp") n = Math.max(0, current - 1);
        else if (e.key === "Home") n = 0;
        else if (e.key === "End") n = count - 1;
        if (n >= 0) {
          e.preventDefault();
          onSelect(n);
        }
      }}
    >
      <div style={{ height: count * itemH, position: "relative" }}>
        {Array.from({ length: Math.max(0, range[1] - range[0]) }, (_, j) => {
          const i = range[0] + j;
          return (
            <div
              key={i}
              id={`lk-thumb-${i}`}
              role="option"
              aria-selected={i === current}
              aria-setsize={count}
              aria-posinset={i + 1}
              className="lk-thumb"
              style={{ top: i * itemH, height: itemH }}
              onClick={() => onSelect(i)}
            >
              <span className="lk-thumb__page" aria-hidden="true" style={{ width, aspectRatio: String(aspect) }}>
                {renderPage?.(i)}
              </span>
              <span className="lk-thumb__num">
                <span className="lk-sr-only">Page </span>
                {label(i)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Outline ---------------- */

export interface OutlineItem {
  id: string;
  level: number;
  text: string;
}

export interface OutlinePaneProps {
  /** Headings: id, text, level. */
  items: OutlineItem[];
  /** The heading the caret / viewport is in. */
  currentId: string | null;
  /** Called with the heading id chosen. */
  onJump: (id: string) => void;
  /** Extra class on the root element. */
  className?: string;
}

interface Node {
  item: OutlineItem;
  children: Node[];
  parent: Node | null;
}

function buildTree(items: OutlineItem[]): Node[] {
  const roots: Node[] = [];
  const stack: Node[] = [];
  for (const item of items) {
    const node: Node = { item, children: [], parent: null };
    while (stack.length && stack[stack.length - 1]!.item.level >= item.level) stack.pop();
    const parent = stack[stack.length - 1] ?? null;
    node.parent = parent;
    (parent ? parent.children : roots).push(node);
    stack.push(node);
  }
  return roots;
}

/**
 * Document outline as a tree (ARIA treeview). Headings nest by level even when
 * levels are skipped (H1 → H3). Collapse/expand with arrows; Enter jumps.
 */
export function OutlinePane({ items, currentId, onJump, className }: OutlinePaneProps) {
  const reduced = useReducedMotion();
  const tree = useMemo(() => buildTree(items), [items]);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [focusId, setFocusId] = useState<string | null>(null);
  const labelId = useId();
  const ref = useRef<HTMLUListElement>(null);

  // Visible order for keyboard navigation.
  const visible: Node[] = [];
  const walk = (ns: Node[]) => ns.forEach((n) => (visible.push(n), !collapsed.has(n.item.id) && walk(n.children)));
  walk(tree);
  const tabId = focusId && visible.some((n) => n.item.id === focusId) ? focusId : currentId && visible.some((n) => n.item.id === currentId) ? currentId : visible[0]?.item.id;

  const focus = (id: string) => {
    setFocusId(id);
    ref.current?.querySelector<HTMLElement>(`[data-oid="${CSS.escape(id)}"]`)?.focus();
  };
  const toggle = (id: string, open?: boolean) =>
    setCollapsed((s) => {
      const n = new Set(s);
      const isOpen = !n.has(id);
      if (open ?? !isOpen) n.delete(id);
      else n.add(id);
      return n;
    });

  const onKeyDown = (e: React.KeyboardEvent, node: Node) => {
    const i = visible.indexOf(node);
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const right = rtl ? "ArrowLeft" : "ArrowRight";
    const left = rtl ? "ArrowRight" : "ArrowLeft";
    const open = !collapsed.has(node.item.id);
    if (e.key === "ArrowDown") visible[i + 1] && focus(visible[i + 1]!.item.id);
    else if (e.key === "ArrowUp") visible[i - 1] && focus(visible[i - 1]!.item.id);
    else if (e.key === "Home") visible[0] && focus(visible[0].item.id);
    else if (e.key === "End") visible.length && focus(visible[visible.length - 1]!.item.id);
    else if (e.key === right) {
      if (node.children.length && !open) toggle(node.item.id, true);
      else if (node.children[0] && open) focus(node.children[0].item.id);
    } else if (e.key === left) {
      if (node.children.length && open) toggle(node.item.id, false);
      else if (node.parent) focus(node.parent.item.id);
    } else if (e.key === "Enter" || e.key === " ") onJump(node.item.id);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const render = (ns: Node[], level: number): ReactNode =>
    ns.map((n) => {
      const open = !collapsed.has(n.item.id);
      const has = n.children.length > 0;
      return (
        <li
          key={n.item.id}
          role="treeitem"
          aria-level={level}
          aria-expanded={has ? open : undefined}
          aria-selected={n.item.id === currentId}
          aria-current={n.item.id === currentId ? "location" : undefined}
          tabIndex={n.item.id === tabId ? 0 : -1}
          data-oid={n.item.id}
          className="lk-outline__item"
          onKeyDown={(e) => onKeyDown(e, n)}
          onFocus={(e) => e.target === e.currentTarget && setFocusId(n.item.id)}
        >
          <div className="lk-outline__row" style={{ paddingInlineStart: 6 + (level - 1) * 14 }} onClick={() => onJump(n.item.id)}>
            {has ? (
              <span
                className="lk-outline__tri"
                data-open={open || undefined}
                aria-hidden="true"
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(n.item.id);
                }}
              >
                <svg viewBox="0 0 10 10"><path d="M3 2l4 3-4 3z" fill="currentColor" /></svg>
              </span>
            ) : (
              <span className="lk-outline__tri" aria-hidden="true" />
            )}
            <span className="lk-outline__text" data-level={n.item.level}>{n.item.text || "Untitled"}</span>
          </div>
          <AnimatePresence initial={false}>
            {has && open && (
              <motion.ul
                role="group"
                className="lk-outline__group"
                initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 42 }}
              >
                {render(n.children, level + 1)}
              </motion.ul>
            )}
          </AnimatePresence>
        </li>
      );
    });

  return (
    <div className={cx("lk-outline", className)}>
      <h2 id={labelId} className="lk-versions__title lk-outline__title">Outline</h2>
      {items.length ? (
        <ul ref={ref} role="tree" aria-labelledby={labelId} className="lk-outline__tree">
          {render(tree, 1)}
        </ul>
      ) : (
        <p className="lk-outline__empty">Headings you add will appear here.</p>
      )}
    </div>
  );
}
