import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx, useReducedMotion } from "@aadi-ui/react";
import "./files.css";

export interface RejectedFile {
  file: File;
  reason: string;
}

export interface ImportDropzoneProps {
  /** Extensions or MIME types, e.g. [".docx", ".odt", ".md", "text/plain"]. */
  accept: string[];
  /** Bytes. */
  maxSize?: number;
  /** Accept more than one file. */
  multiple?: boolean;
  /** Called with the files accepted (dropped or picked). */
  onFiles: (files: File[]) => void;
  /** Called with files refused (type or size) and why. */
  onReject?: (rejected: RejectedFile[]) => void;
  /** The area that accepts drops (your document window). */
  children: ReactNode;
  /** Label for the overlay. */
  label?: string;
  /** Disables the control: not focusable or clickable, shown dimmed. */
  disabled?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const u = ["KB", "MB", "GB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < u.length - 1) (v /= 1024), i++;
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${u[i]}`;
}

/** Checks files against accept/maxSize, returning accepted and rejected (with reasons). */
export function validateFiles(files: File[], accept: string[], maxSize = Infinity): { ok: File[]; rejected: RejectedFile[] } {
  const ok: File[] = [];
  const rejected: RejectedFile[] = [];
  const names = accept.map((a) => a.toLowerCase());
  for (const f of files) {
    const ext = `.${f.name.split(".").pop()?.toLowerCase() ?? ""}`;
    const mime = (f.type || "").toLowerCase();
    const allowed = !names.length || names.some((a) => (a.startsWith(".") ? a === ext : a.endsWith("/*") ? mime.startsWith(a.slice(0, -1)) : a === mime));
    if (!allowed) rejected.push({ file: f, reason: `${ext === "." ? "This file type" : ext.toUpperCase().slice(1) + " files"} can’t be imported` });
    else if (f.size === 0) rejected.push({ file: f, reason: "The file is empty" });
    else if (f.size > maxSize) rejected.push({ file: f, reason: `Larger than ${formatBytes(maxSize)}` });
    else ok.push(f);
  }
  return { ok, rejected };
}

/**
 * Wraps an area so files can be dropped on it. The overlay appears only while
 * files (not text or images from the page) are dragged over, and never flickers
 * when the pointer crosses child elements.
 */
export function ImportDropzone({ accept, maxSize, multiple = true, onFiles, onReject, children, label = "Drop to import", disabled, className }: ImportDropzoneProps) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const reduced = useReducedMotion();
  const isFiles = (e: React.DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");

  useEffect(() => {
    // A drop outside, or Esc during the drag, must not leave the overlay stuck.
    const reset = () => {
      depth.current = 0;
      setOver(false);
    };
    window.addEventListener("dragend", reset);
    window.addEventListener("drop", reset);
    return () => {
      window.removeEventListener("dragend", reset);
      window.removeEventListener("drop", reset);
    };
  }, []);

  return (
    <div
      className={cx("lk-drop", className)}
      onDragEnter={(e) => {
        if (disabled || !isFiles(e)) return;
        e.preventDefault();
        depth.current++;
        setOver(true);
      }}
      onDragOver={(e) => {
        if (disabled || !isFiles(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(e) => {
        if (disabled || !isFiles(e)) return;
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setOver(false);
      }}
      onDrop={(e) => {
        if (disabled || !isFiles(e)) return;
        e.preventDefault();
        depth.current = 0;
        setOver(false);
        let files = Array.from(e.dataTransfer.files);
        const extra = !multiple && files.length > 1 ? files.slice(1) : [];
        if (!multiple) files = files.slice(0, 1);
        const { ok, rejected } = validateFiles(files, accept, maxSize);
        const all = [...rejected, ...extra.map((file) => ({ file, reason: "Only one file at a time" }))];
        if (ok.length) onFiles(ok);
        if (all.length) onReject?.(all);
      }}
    >
      {children}
      <AnimatePresence>
        {over && (
          <motion.div
            className="lk-drop__overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.15 }}
            aria-hidden="true"
          >
            <motion.div className="lk-drop__card lk-glass" initial={reduced ? false : { scale: 0.94 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 30 }}>
              <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 26V8M13 15l7-7 7 7M8 26v6h24v-6" /></svg>
              <span className="lk-drop__label">{label}</span>
              <span className="lk-drop__hint">{accept.join(", ")}{maxSize ? ` · up to ${formatBytes(maxSize)}` : ""}</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export type ImportStage = "uploading" | "converting" | "done" | "error" | "password";
export interface ImportJob {
  id: string;
  name: string;
  size: number;
  stage: ImportStage;
  /** 0–1 for uploading/converting; undefined = indeterminate. */
  progress?: number;
  error?: string;
  /** Things that didn't survive conversion. */
  warnings?: string[];
}

export interface ImportProgressProps {
  /** Imports with their progress and state. */
  jobs: ImportJob[];
  /** Called when the user cancels. */
  onCancel?: (id: string) => void;
  /** Called when the user presses Try again; show the button only when you pass it. */
  onRetry?: (id: string) => void;
  /** Called with the id of a finished import to open. */
  onOpen?: (id: string) => void;
  /** Called with the password for a protected file. */
  onPassword?: (id: string, password: string) => void;
  /** Called when the user dismisses it. */
  onDismiss?: (id: string) => void;
  /** Extra class on the root element. */
  className?: string;
}

const STAGE: Record<ImportStage, string> = { uploading: "Uploading", converting: "Converting", done: "Imported", error: "Couldn’t import", password: "Password required" };

/** Import queue: progress, conversion report, password prompt and errors per file. */
export function ImportProgress({ jobs, onCancel, onRetry, onOpen, onPassword, onDismiss, className }: ImportProgressProps) {
  return (
    <ul className={cx("lk-imports", className)} aria-label="Imports">
      {jobs.map((j) => (
        <ImportRow key={j.id} job={j} onCancel={onCancel} onRetry={onRetry} onOpen={onOpen} onPassword={onPassword} onDismiss={onDismiss} />
      ))}
    </ul>
  );
}

function ImportRow({ job: j, onCancel, onRetry, onOpen, onPassword, onDismiss }: { job: ImportJob } & Omit<ImportProgressProps, "jobs" | "className">) {
  const [pw, setPw] = useState("");
  const [open, setOpen] = useState(false);
  const active = j.stage === "uploading" || j.stage === "converting";
  const pct = j.progress === undefined ? undefined : Math.round(Math.max(0, Math.min(1, j.progress)) * 100);
  return (
    <li className="lk-import" data-stage={j.stage}>
      <div className="lk-import__row">
        <span className="lk-import__icon" aria-hidden="true">{(j.name.split(".").pop() ?? "").slice(0, 4).toUpperCase()}</span>
        <span className="lk-presence__who">
          <span className="lk-presence__name" title={j.name}>{j.name}</span>
          <span className="lk-presence__meta" aria-live="polite">
            {STAGE[j.stage]}
            {active && pct !== undefined && ` · ${pct}%`}
            {j.stage === "error" && j.error && ` · ${j.error}`}
            {j.stage === "done" && j.warnings?.length ? ` · ${j.warnings.length} ${j.warnings.length === 1 ? "change" : "changes"}` : ""}
            {!active && j.stage !== "error" && ` · ${formatBytes(j.size)}`}
          </span>
        </span>
        {active && onCancel && <Button size="sm" variant="plain" magnetic={false} onClick={() => onCancel(j.id)}>Cancel</Button>}
        {j.stage === "error" && onRetry && <Button size="sm" variant="tinted" magnetic={false} onClick={() => onRetry(j.id)}>Retry</Button>}
        {j.stage === "done" && onOpen && <Button size="sm" magnetic={false} onClick={() => onOpen(j.id)}>Open</Button>}
        {!active && onDismiss && (
          <button type="button" className="lk-iconbtn lk-focusable" aria-label={`Dismiss ${j.name}`} onClick={() => onDismiss(j.id)}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="m6 6 8 8M14 6l-8 8" /></svg>
          </button>
        )}
      </div>
      {active && (
        <div className="lk-import__bar" role="progressbar" aria-label={`${STAGE[j.stage]} ${j.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} data-indeterminate={pct === undefined || undefined}>
          <span style={pct !== undefined ? { width: `${pct}%` } : undefined} />
        </div>
      )}
      {j.stage === "password" && onPassword && (
        <form className="lk-import__pw" onSubmit={(e) => { e.preventDefault(); if (pw) onPassword(j.id, pw); setPw(""); }}>
          <input className="lk-find__input lk-linkpop__input" type="password" autoComplete="off" value={pw} placeholder="Document password" aria-label={`Password for ${j.name}`} onChange={(e) => setPw(e.target.value)} />
          <Button size="sm" type="submit" magnetic={false} disabled={!pw}>Unlock</Button>
        </form>
      )}
      {j.stage === "done" && !!j.warnings?.length && (
        <div className="lk-import__report">
          <button type="button" className="lk-cthread__more lk-focusable" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Hide" : "Show"} what changed
          </button>
          {open && (
            <ul>
              {j.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}
