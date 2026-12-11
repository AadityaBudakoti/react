import { useMemo, useState } from "react";
import { Dialog, Kbd, cx } from "@aadi-ui/react";
import "./shortcuts.css";

export interface ShortcutGroup {
  title: string;
  items: Array<{ label: string; combo: string }>;
}

export interface ShortcutSheetProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Shortcut groups with their keys and descriptions. */
  groups: ShortcutGroup[];
  /** Extra class on the root element. */
  className?: string;
}

/** Searchable keyboard shortcut reference, rendered for the user's platform (⌘ vs Ctrl). */
export function ShortcutSheet({ open, onOpenChange, groups, className }: ShortcutSheetProps) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return groups;
    return groups
      .map((g) => ({ ...g, items: g.items.filter((i) => i.label.toLowerCase().includes(s)) }))
      .filter((g) => g.items.length);
  }, [groups, q]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Keyboard Shortcuts" width={640} className={cx("lk-shortcuts", className)} onAfterClose={() => setQ("")}>
      <input className="lk-shortcuts__search" placeholder="Search shortcuts" aria-label="Search shortcuts" value={q} onChange={(e) => setQ(e.target.value)} autoFocus data-autofocus />
      <div className="lk-shortcuts__cols">
        {filtered.length === 0 && <p className="lk-shortcuts__empty">No shortcuts match “{q}”</p>}
        {filtered.map((g) => (
          <section key={g.title}>
            <h3>{g.title}</h3>
            <dl>
              {g.items.map((i) => (
                <div key={i.label}>
                  <dt>{i.label}</dt>
                  <dd>
                    <Kbd combo={i.combo} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
