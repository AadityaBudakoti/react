import { useId, useMemo, useState } from "react";
import { AnchoredPopover, Button, Switch, cx } from "@aadi-ui/react";
import type { Rect } from "../floating/FloatingToolbar";
import "./extras.css";

export interface AutocorrectRule {
  from: string;
  to: string;
}
export interface AutocorrectSettingsValue {
  smartQuotes: boolean;
  smartDashes: boolean;
  capitalizeSentences: boolean;
  correctSpelling: boolean;
  /** "(c)" → "©", "->" → "→", "1/2" → "½"… */
  symbols: boolean;
  /** Turn "- " and "1. " at a line start into lists. */
  autoLists: boolean;
  replacements: AutocorrectRule[];
}

export interface AutocorrectSettingsProps {
  /** Autocorrect options and replacements. */
  value: AutocorrectSettingsValue;
  /** Called with the new value. */
  onValueChange: (v: AutocorrectSettingsValue) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Auto-correction preferences with an editable replacement table (macOS Text settings). */
export function AutocorrectSettings({ value, onValueChange, className }: AutocorrectSettingsProps) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const errId = useId();
  const set = (k: keyof Omit<AutocorrectSettingsValue, "replacements">) => (v: boolean) => onValueChange({ ...value, [k]: v });
  const f = from.trim();
  const err = !f ? null : /\s/.test(f) ? "“Replace” can’t contain spaces" : value.replacements.some((r) => r.from === f) ? "There’s already a rule for this" : !to ? null : null;
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return value.replacements.filter((r) => !t || r.from.toLowerCase().includes(t) || r.to.toLowerCase().includes(t));
  }, [value.replacements, q]);
  const add = () => {
    if (!f || !to || err) return;
    onValueChange({ ...value, replacements: [{ from: f, to }, ...value.replacements] });
    setFrom("");
    setTo("");
  };
  return (
    <div className={cx("lk-ac", className)}>
      <div className="lk-ac__toggles">
        <Switch checked={value.smartQuotes} onCheckedChange={set("smartQuotes")}>Smart quotes (“ ” ‘ ’)</Switch>
        <Switch checked={value.smartDashes} onCheckedChange={set("smartDashes")}>Smart dashes (-- → —)</Switch>
        <Switch checked={value.symbols} onCheckedChange={set("symbols")}>Symbols ((c) → ©, 1/2 → ½)</Switch>
        <Switch checked={value.capitalizeSentences} onCheckedChange={set("capitalizeSentences")}>Capitalize sentences</Switch>
        <Switch checked={value.correctSpelling} onCheckedChange={set("correctSpelling")}>Correct spelling automatically</Switch>
        <Switch checked={value.autoLists} onCheckedChange={set("autoLists")}>Detect lists</Switch>
      </div>
      <h3 className="lk-share__h">Text Replacements</h3>
      <form className="lk-ac__add" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input className="lk-find__input lk-linkpop__input" value={from} placeholder="Replace" aria-label="Replace" aria-invalid={!!err || undefined} aria-describedby={err ? errId : undefined} spellCheck={false} maxLength={40} onChange={(e) => setFrom(e.target.value)} />
        <span aria-hidden="true">→</span>
        <input className="lk-find__input lk-linkpop__input" value={to} placeholder="With" aria-label="With" maxLength={200} onChange={(e) => setTo(e.target.value)} />
        <Button size="sm" type="submit" magnetic={false} disabled={!f || !to || !!err}>Add</Button>
      </form>
      {err && <p id={errId} className="lk-pagesetup__err" role="alert">{err}</p>}
      {value.replacements.length > 6 && (
        <input className="lk-find__input lk-linkpop__input" type="search" value={q} placeholder="Search replacements" aria-label="Search replacements" onChange={(e) => setQ(e.target.value)} />
      )}
      <table className="lk-ac__table">
        <thead><tr><th scope="col">Replace</th><th scope="col">With</th><td /></tr></thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.from}>
              <td><code>{r.from}</code></td>
              <td>{r.to}</td>
              <td>
                <button type="button" className="lk-iconbtn lk-focusable" aria-label={`Remove “${r.from}”`} onClick={() => onValueChange({ ...value, replacements: value.replacements.filter((x) => x.from !== r.from) })}>
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M5 10h10" /></svg>
                </button>
              </td>
            </tr>
          ))}
          {!list.length && <tr><td colSpan={3} className="lk-ac__none">{q ? "No matches." : "No replacements yet."}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export interface AutocorrectUndoProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Viewport rectangle of the corrected word. */
  rect: Rect | null;
  /** What was typed. */
  from: string;
  /** What it became. */
  to: string;
  /** Called by Undo (put the typed text back). */
  onUndo: () => void;
  /** Stop correcting this word (adds an exception). */
  onStop?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Small hint after an autocorrection ("teh" → "the"): Undo, or stop correcting it.
 * Never takes focus — typing continues; Cmd/Ctrl+Z is still the fast path.
 */
export function AutocorrectUndo({ open, onOpenChange, rect, from, to, onUndo, onStop, className }: AutocorrectUndoProps) {
  return (
    <AnchoredPopover rect={rect} open={open} onOpenChange={onOpenChange} side="bottom" align="start" label="Autocorrect" className={cx("lk-acundo", className)}>
      <div className="lk-acundo__row">
        <span className="lk-acundo__text">
          <s>{from}</s> → <b>{to}</b>
        </span>
        <Button size="sm" variant="plain" magnetic={false} onClick={() => { onUndo(); onOpenChange(false); }}>Undo</Button>
        {onStop && <Button size="sm" variant="plain" tone="gray" magnetic={false} onClick={() => { onStop(); onOpenChange(false); }}>Stop Correcting</Button>}
      </div>
    </AnchoredPopover>
  );
}
