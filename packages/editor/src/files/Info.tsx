import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, Dialog, Switch, cx, useReducedMotion } from "@aadi-ui/react";
import { fullTime } from "../review/time";
import "./files.css";

export interface DocStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  paragraphs: number;
  pages: number;
  /** Count for the selection, if any. */
  selection?: { words: number; characters: number; charactersNoSpaces: number; paragraphs: number } | null;
}

/** Words → reading time at ~230 wpm, rounded sensibly. */
export function readingTime(words: number, wpm = 230): string {
  if (words <= 0) return "—";
  const m = words / wpm;
  if (m < 1) return "Under a minute";
  const r = Math.round(m);
  return `${r} min`;
}

export interface DocumentInfoProps {
  /** Document name. */
  title: string;
  /** Who created it. */
  author?: string;
  /** Created time (ms). */
  created?: number;
  /** Last modified time (ms). */
  modified?: number;
  /** Document language (BCP 47). */
  language?: string;
  /** Words, characters, pages, reading time. */
  stats: DocStats;
  /** Tags on the document. */
  tags?: string[];
  /** Makes tags editable; called with the new list. */
  onTagsChange?: (tags: string[]) => void;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Document panel: properties, counts and tags. */
export function DocumentInfo({ title, author, created, modified, language, stats, tags = [], onTagsChange, locale, className }: DocumentInfoProps) {
  const [tag, setTag] = useState("");
  const tagsId = useId();
  const n = (v: number) => v.toLocaleString(locale);
  const rows: Array<[string, string]> = [
    ["Author", author ?? "—"],
    ["Created", created ? fullTime(created, locale) : "—"],
    ["Modified", modified ? fullTime(modified, locale) : "—"],
    ["Language", language ?? "—"],
  ];
  return (
    <div className={cx("lk-docinfo", className)}>
      <h2 className="lk-versions__title lk-docinfo__title">{title}</h2>
      <dl className="lk-docinfo__dl">
        {rows.map(([k, v]) => (
          <div key={k} className="lk-docinfo__row"><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <div className="lk-docinfo__stats">
        {([["Words", stats.words], ["Pages", stats.pages], ["Characters", stats.characters], ["Paragraphs", stats.paragraphs]] as const).map(([k, v]) => (
          <div key={k} className="lk-docinfo__stat">
            <span className="lk-docinfo__num">{n(v)}</span>
            <span className="lk-docinfo__lbl">{k}</span>
          </div>
        ))}
      </div>
      <p className="lk-docinfo__read">Reading time: {readingTime(stats.words)}</p>
      {onTagsChange && (
        <div className="lk-docinfo__tags">
          <span className="lk-docinfo__lbl" id={tagsId}>Tags</span>
          <div className="lk-share__chips" role="group" aria-labelledby={tagsId}>
            {tags.map((t) => (
              <span key={t} className="lk-chip">
                {t}
                <button type="button" className="lk-chip__x" aria-label={`Remove tag ${t}`} onClick={() => onTagsChange(tags.filter((x) => x !== t))}>
                  <svg viewBox="0 0 10 10" aria-hidden="true"><path d="m3 3 4 4M7 3 3 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                </button>
              </span>
            ))}
            <input
              className="lk-share__input"
              value={tag}
              placeholder={tags.length ? "" : "Add a tag"}
              aria-label="Add a tag"
              maxLength={40}
              onChange={(e) => setTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                const v = tag.trim();
                if ((e.key === "Enter" || e.key === ",") && v) {
                  e.preventDefault();
                  if (!tags.some((t) => t.toLowerCase() === v.toLowerCase())) onTagsChange([...tags, v]);
                  setTag("");
                } else if (e.key === "Backspace" && !tag && tags.length) onTagsChange(tags.slice(0, -1));
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export interface WordCountDialogProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Words, characters (with and without spaces), paragraphs, pages. */
  stats: DocStats;
  /** Show the count in the status bar while typing. */
  showInStatusBar?: boolean;
  /** Shows the Show in status bar switch and is called with its state. */
  onShowInStatusBarChange?: (v: boolean) => void;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Word count, split into selection and whole document when there's a selection. */
export function WordCountDialog({ open, onOpenChange, stats, showInStatusBar, onShowInStatusBarChange, locale, className }: WordCountDialogProps) {
  const n = (v: number) => v.toLocaleString(locale);
  const sel = stats.selection;
  const rows: Array<[string, number, number | undefined]> = [
    ["Words", stats.words, sel?.words],
    ["Characters", stats.characters, sel?.characters],
    ["Characters (no spaces)", stats.charactersNoSpaces, sel?.charactersNoSpaces],
    ["Paragraphs", stats.paragraphs, sel?.paragraphs],
    ["Pages", stats.pages, undefined],
  ];
  return (
    <Dialog className={className} open={open} onOpenChange={onOpenChange} title="Word Count" width={400} footer={<Button magnetic={false} onClick={() => onOpenChange(false)}>Done</Button>}>
      <table className="lk-wc">
        <thead>
          <tr>
            <td />
            {sel && <th scope="col">Selection</th>}
            <th scope="col">Document</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, doc, s]) => (
            <tr key={k}>
              <th scope="row">{k}</th>
              {sel && <td>{s === undefined ? "—" : n(s)}</td>}
              <td>{n(doc)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="lk-docinfo__read">Reading time: {readingTime(sel?.words || stats.words)}{sel ? " (selection)" : ""}</p>
      {onShowInStatusBarChange && (
        <Switch checked={!!showInStatusBar} onCheckedChange={onShowInStatusBarChange}>Show word count while typing</Switch>
      )}
    </Dialog>
  );
}

export interface RecoveryBannerProps {
  /** When the recovered copy was saved. */
  savedAt: number;
  /** Called by Restore. */
  onRestore: () => void;
  /** Shows Compare and is called by it. */
  onCompare?: () => void;
  /** Called by Discard. */
  onDiscard: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** "We recovered unsaved changes" — shown after a crash or a closed tab. Discard asks first. */
export function RecoveryBanner({ savedAt, onRestore, onCompare, onDiscard, className }: RecoveryBannerProps) {
  const [confirm, setConfirm] = useState(false);
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={cx("lk-recovery lk-glass", className)}
      role="alert"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 460, damping: 36 }}
    >
      <span className="lk-recovery__icon" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 10a6.5 6.5 0 1 0 2-4.7M3.5 3.5v3h3M10 6.5V10l2.5 2" /></svg>
      </span>
      <span className="lk-recovery__text">
        <b>Unsaved changes were recovered.</b>
        <span>They were saved automatically at {new Date(savedAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })} {new Date(savedAt).toDateString() === new Date().toDateString() ? "today" : new Date(savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}.</span>
      </span>
      <AnimatePresence mode="wait" initial={false}>
        {confirm ? (
          <motion.span key="c" className="lk-recovery__btns" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <span className="lk-recovery__ask">Discard for good?</span>
            <Button size="sm" variant="plain" magnetic={false} autoFocus onClick={() => setConfirm(false)}>Keep</Button>
            <Button size="sm" variant="destructive" magnetic={false} onClick={onDiscard}>Discard</Button>
          </motion.span>
        ) : (
          <motion.span key="a" className="lk-recovery__btns" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Button size="sm" variant="plain" tone="red" magnetic={false} onClick={() => setConfirm(true)}>Discard…</Button>
            {onCompare && <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={onCompare}>Compare</Button>}
            <Button size="sm" magnetic={false} onClick={onRestore}>Restore</Button>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export interface UnsavedChangesDialogProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Name in the question. */
  documentName: string;
  /** Called by Save. */
  onSave: () => void;
  /** Called by Don't Save. */
  onDontSave: () => void;
  /** Saving in progress (keeps the dialog open). */
  saving?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Close with unsaved changes, in Apple's order: Don't Save on the left, Cancel and
 * Save on the right; Save is the default (Enter) and Esc cancels.
 */
export function UnsavedChangesDialog({ open, onOpenChange, documentName, onSave, onDontSave, saving, className }: UnsavedChangesDialogProps) {
  return (
    <Dialog className={className}
      open={open}
      onOpenChange={(o) => !saving && onOpenChange(o)}
      title={`Save changes to “${documentName}” before closing?`}
      description="Your changes will be lost if you don’t save them."
      width={420}
      footer={
        <>
          <Button variant="plain" tone="red" magnetic={false} disabled={saving} onClick={onDontSave}>Don’t Save</Button>
          <span style={{ flex: 1 }} />
          <Button variant="tinted" tone="gray" magnetic={false} disabled={saving} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button magnetic={false} data-autofocus loading={saving} loadingLabel="Saving" onClick={onSave}>Save</Button>
        </>
      }
    />
  );
}
