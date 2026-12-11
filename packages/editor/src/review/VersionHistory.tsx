import { useMemo, useRef, useState } from "react";
import { Button, Dialog, Switch, cx } from "@aadi-ui/react";
import { Avatar } from "../title-bar/TitleBar";
import type { Person } from "../title-bar/TitleBar";
import { dayLabel } from "./time";
import "./review.css";

export interface Version {
  id: string;
  createdAt: number;
  /** Named versions ("Sent to editor") stand out and are never auto-pruned. */
  name?: string;
  authors: Person[];
  /** The live document. Always first; can't be restored or renamed. */
  current?: boolean;
}

export interface VersionHistoryProps {
  /** Saved versions, newest first. */
  versions: Version[];
  /** Id of the version being previewed, or null. */
  selectedId: string | null;
  /** Called with the version picked. */
  onSelect: (id: string) => void;
  /** Called by Restore with the version's id. */
  onRestore: (id: string) => void;
  /** Shows Name this version and is called with the new name. */
  onRename?: (id: string, name: string) => void;
  /** Highlight changes between the selected version and the one before it. */
  showChanges?: boolean;
  /** Shows the Show changes switch and is called with its state. */
  onShowChangesChange?: (v: boolean) => void;
  /** Only list named versions. */
  onlyNamed?: boolean;
  /** Shows the Only named switch and is called with its state. */
  onOnlyNamedChange?: (v: boolean) => void;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** Version browser: grouped by day, named versions, restore with confirmation. */
export function VersionHistory({
  versions,
  selectedId,
  onSelect,
  onRestore,
  onRename,
  showChanges,
  onShowChangesChange,
  onlyNamed,
  onOnlyNamedChange,
  now,
  className,
}: VersionHistoryProps) {
  const [confirm, setConfirm] = useState<Version | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const shown = versions.filter((v) => !onlyNamed || v.name || v.current);
  const t = now ?? Date.now();

  const groups = useMemo(() => {
    const out: Array<{ label: string; items: Version[] }> = [];
    for (const v of shown) {
      const label = v.current ? "Current" : dayLabel(v.createdAt, t);
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(v);
      else out.push({ label, items: [v] });
    }
    return out;
  }, [shown, t]);

  const selected = shown.find((v) => v.id === selectedId) ?? null;
  const flat = shown.map((v) => v.id);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (renaming) return;
    const i = selectedId ? flat.indexOf(selectedId) : -1;
    let next = -1;
    if (e.key === "ArrowDown") next = Math.min(flat.length - 1, i + 1);
    else if (e.key === "ArrowUp") next = Math.max(0, i - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = flat.length - 1;
    else if (e.key === "F2" && selected && !selected.current && onRename) {
      e.preventDefault();
      setRenaming(selected.id);
      return;
    }
    if (next >= 0 && flat[next]) {
      e.preventDefault();
      onSelect(flat[next]!);
      listRef.current?.querySelector<HTMLElement>(`[data-vid="${CSS.escape(flat[next]!)}"]`)?.scrollIntoView({ block: "nearest" });
    }
  };

  const time = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  return (
    <div className={cx("lk-versions", className)}>
      <div className="lk-versions__head">
        <h2 className="lk-versions__title">Version History</h2>
      </div>
      <div
        ref={listRef}
        className="lk-versions__list"
        role="listbox"
        aria-label="Versions"
        tabIndex={0}
        aria-activedescendant={selectedId ? `lk-v-${selectedId}` : undefined}
        onKeyDown={onKeyDown}
      >
        {groups.map((g) => (
          <div key={g.label} role="group" aria-label={g.label} className="lk-versions__group">
            <div className="lk-versions__day" aria-hidden="true">{g.label}</div>
            {g.items.map((v) => (
              <div
                key={v.id}
                id={`lk-v-${v.id}`}
                data-vid={v.id}
                role="option"
                aria-selected={v.id === selectedId}
                className="lk-version"
                data-named={v.name ? "" : undefined}
                onClick={() => onSelect(v.id)}
                onDoubleClick={() => onRename && !v.current && setRenaming(v.id)}
              >
                {renaming === v.id ? (
                  <input
                    className="lk-version__rename lk-focusable"
                    defaultValue={v.name ?? ""}
                    placeholder="Name this version"
                    aria-label="Version name"
                    autoFocus
                    maxLength={80}
                    onFocus={(e) => e.currentTarget.select()}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.nativeEvent.isComposing) return;
                      if (e.key === "Enter") {
                        onRename?.(v.id, e.currentTarget.value.trim());
                        setRenaming(null);
                        listRef.current?.focus();
                      } else if (e.key === "Escape") {
                        setRenaming(null);
                        listRef.current?.focus();
                      }
                    }}
                    onBlur={(e) => {
                      if (renaming === v.id) onRename?.(v.id, e.currentTarget.value.trim());
                      setRenaming(null);
                    }}
                  />
                ) : (
                  <span className="lk-version__name">{v.current ? "Current version" : v.name || time(v.createdAt)}</span>
                )}
                <span className="lk-version__meta">
                  {v.name && !v.current && <span>{time(v.createdAt)} · </span>}
                  {v.authors.map((a) => a.name).join(", ")}
                </span>
                <span className="lk-version__avatars" aria-hidden="true">
                  {v.authors.slice(0, 3).map((a) => (
                    <Avatar key={a.id} person={a} size={18} />
                  ))}
                </span>
              </div>
            ))}
          </div>
        ))}
        {!shown.length && <p className="lk-versions__empty">No named versions yet. Name one with F2 or a double-click.</p>}
      </div>
      <div className="lk-versions__foot">
        {onShowChangesChange && (
          <Switch checked={!!showChanges} onCheckedChange={onShowChangesChange}>Show changes</Switch>
        )}
        {onOnlyNamedChange && (
          <Switch checked={!!onlyNamed} onCheckedChange={onOnlyNamedChange}>Only named versions</Switch>
        )}
        <div className="lk-versions__actions">
          {onRename && (
            <Button size="sm" variant="tinted" tone="gray" magnetic={false} disabled={!selected || selected.current} onClick={() => selected && setRenaming(selected.id)}>
              Name…
            </Button>
          )}
          <Button size="sm" magnetic={false} disabled={!selected || selected.current} onClick={() => selected && setConfirm(selected)}>
            Restore…
          </Button>
        </div>
      </div>
      <Dialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Restore this version?"
        description={
          confirm
            ? `The document will go back to ${confirm.name ? `“${confirm.name}”` : "the version"} from ${new Date(confirm.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}. The current version is kept in the history, so you can undo this.`
            : undefined
        }
        width={420}
        footer={
          <>
            <Button variant="tinted" tone="gray" magnetic={false} onClick={() => setConfirm(null)}>Cancel</Button>
            <Button
              magnetic={false}
              onClick={() => {
                if (confirm) onRestore(confirm.id);
                setConfirm(null);
              }}
            >
              Restore
            </Button>
          </>
        }
      />
    </div>
  );
}
