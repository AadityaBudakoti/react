import { useMemo, useState } from "react";
import { SegmentedControl, cx } from "@aadi-ui/react";
import { diffParagraphs } from "./diff";
import type { DiffPart, ParaDiff } from "./diff";
import "./extras.css";

export interface VersionCompareProps {
  /** Paragraph texts of the older version. */
  before: string[];
  /** Lines of the newer version. */
  after: string[];
  /** Heading of the older side. */
  beforeLabel?: string;
  /** Heading of the newer side. */
  afterLabel?: string;
  /** Collapse runs of unchanged paragraphs longer than this. */
  context?: number;
  /** Extra class on the root element. */
  className?: string;
}

function Parts({ parts, side }: { parts: DiffPart[]; side: "inline" | "before" | "after" }) {
  return (
    <>
      {parts.map((p, i) => {
        if (p.type === "same") return <span key={i}>{p.text}</span>;
        if (p.type === "del" && side !== "after") return <del key={i} className="lk-del">{p.text}</del>;
        if (p.type === "add" && side !== "before") return <ins key={i} className="lk-ins">{p.text}</ins>;
        return null;
      })}
    </>
  );
}

/** Compare two versions: inline (one column) or side by side, with change counts. */
export function VersionCompare({ before, after, beforeLabel = "Before", afterLabel = "After", context = 1, className }: VersionCompareProps) {
  const [mode, setMode] = useState<"inline" | "side">("inline");
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const diff = useMemo(() => diffParagraphs(before, after), [before, after]);
  const stats = useMemo(() => {
    let add = 0;
    let del = 0;
    for (const d of diff) {
      if (d.type === "add") add += wc(d.after);
      else if (d.type === "del") del += wc(d.before);
      else if (d.type === "changed") for (const p of d.parts ?? []) p.type === "add" ? (add += wc(p.text)) : p.type === "del" ? (del += wc(p.text)) : 0;
    }
    return { add, del, changed: diff.filter((d) => d.type !== "same").length };
  }, [diff]);

  // Group unchanged paragraphs far from any change into collapsible gaps.
  const near = diff.map((_, i) => diff.slice(Math.max(0, i - context), i + context + 1).some((d) => d.type !== "same"));
  const rows: Array<{ kind: "row"; d: ParaDiff; i: number } | { kind: "gap"; from: number; to: number }> = [];
  for (let i = 0; i < diff.length; i++) {
    if (diff[i]!.type === "same" && !near[i] && !expanded.has(i)) {
      let k = i;
      while (k + 1 < diff.length && diff[k + 1]!.type === "same" && !near[k + 1] && !expanded.has(k + 1)) k++;
      rows.push({ kind: "gap", from: i, to: k });
      i = k;
    } else rows.push({ kind: "row", d: diff[i]!, i });
  }

  return (
    <div className={cx("lk-compare", className)} data-mode={mode}>
      <div className="lk-compare__bar">
        <span className="lk-compare__stats" aria-live="polite">
          {stats.changed === 0 ? "No differences" : (
            <>
              <span className="lk-compare__add">+{stats.add} {stats.add === 1 ? "word" : "words"}</span>
              <span className="lk-compare__del">−{stats.del} {stats.del === 1 ? "word" : "words"}</span>
              <span>in {stats.changed} {stats.changed === 1 ? "paragraph" : "paragraphs"}</span>
            </>
          )}
        </span>
        <SegmentedControl size="sm" aria-label="Layout" value={mode} onValueChange={setMode} options={[{ value: "inline", label: "Inline" }, { value: "side", label: "Side by Side" }]} />
      </div>
      {mode === "side" && (
        <div className="lk-compare__heads" aria-hidden="true">
          <span>{beforeLabel}</span>
          <span>{afterLabel}</span>
        </div>
      )}
      <div className="lk-compare__body">
        {rows.map((r) =>
          r.kind === "gap" ? (
            <button
              key={`g${r.from}`}
              type="button"
              className="lk-compare__gap lk-focusable"
              onClick={() => setExpanded((s) => { const n = new Set(s); for (let k = r.from; k <= r.to; k++) n.add(k); return n; })}
            >
              {r.to - r.from + 1} unchanged {r.to - r.from === 0 ? "paragraph" : "paragraphs"} — show
            </button>
          ) : mode === "inline" ? (
            <p key={r.i} className="lk-compare__p" data-type={r.d.type}>
              {r.d.type === "changed" ? <Parts parts={r.d.parts!} side="inline" /> : r.d.type === "add" ? <ins className="lk-ins">{r.d.after}</ins> : r.d.type === "del" ? <del className="lk-del">{r.d.before}</del> : r.d.after}
              {(r.d.type === "add" || r.d.type === "del") && <span className="lk-sr-only">{r.d.type === "add" ? " (added paragraph)" : " (deleted paragraph)"}</span>}
            </p>
          ) : (
            <div key={r.i} className="lk-compare__pair" data-type={r.d.type}>
              <p className="lk-compare__p">
                <span className="lk-sr-only">{beforeLabel}: </span>
                {r.d.type === "changed" ? <Parts parts={r.d.parts!} side="before" /> : r.d.type === "del" ? <del className="lk-del">{r.d.before}</del> : r.d.type === "add" ? <span className="lk-compare__empty" /> : r.d.before}
              </p>
              <p className="lk-compare__p">
                <span className="lk-sr-only">{afterLabel}: </span>
                {r.d.type === "changed" ? <Parts parts={r.d.parts!} side="after" /> : r.d.type === "add" ? <ins className="lk-ins">{r.d.after}</ins> : r.d.type === "del" ? <span className="lk-compare__empty" /> : r.d.after}
              </p>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

function wc(s = "") {
  return s.match(/[\p{L}\p{N}’']+/gu)?.length ?? 0;
}
