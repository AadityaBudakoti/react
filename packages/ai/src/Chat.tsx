import { useEffect, useId, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { cx, useControllableState, useIsoLayoutEffect } from "@aadi-ui/react";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon, CopyIcon, EditIcon, FileIcon, PlusIcon, RefreshIcon, StopIcon, ThumbDownIcon, ThumbUpIcon, WarningIcon } from "@aadi-ui/icons";
import { useAi } from "./labels";
import { sizeText } from "./safety";
import { AiText, useCopyText, type AiSource } from "./Text";
import "./ai.css";

export interface AiConversationProps {
  children: ReactNode;
  /** A reply is arriving. Used to tell screen readers when it starts and when it's ready. */
  busy?: boolean;
  /** Change this when the person sends something (the message's id): the view goes to the bottom, wherever it was. */
  sentKey?: string | number;
  /** Shown while there are no messages. */
  empty?: ReactNode;
  /** Name for screen readers. */
  label?: string;
  className?: string;
}
/** The scrolling part of a chat. Follows new text only while you're at the bottom; scroll up a little and it leaves you alone. */
export function AiConversation({ children, busy, sentKey, empty, label, className }: AiConversationProps) {
  const { s } = useAi(), box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), stick = useRef(true), last = useRef({ top: 0, h: 0 }), [away, setAway] = useState(false), [say, setSay] = useState(""), was = useRef(false);
  const down = () => { const el = box.current; if (!el) return; stick.current = true; el.scrollTop = el.scrollHeight; last.current = { top: el.scrollTop, h: el.scrollHeight }; setAway(false); };
  const onScroll = () => {
    const el = box.current!, gap = el.scrollHeight - el.scrollTop - el.clientHeight, l = last.current;
    // Up, and not because the content got shorter: someone is reading.
    if (el.scrollTop < l.top - 1 && el.scrollHeight >= l.h && gap > 2) stick.current = false; else if (gap < 24) stick.current = true;
    last.current = { top: el.scrollTop, h: el.scrollHeight }; setAway(!stick.current && gap > 80);
  };
  useIsoLayoutEffect(() => { const el = inner.current; if (!el) return; const ro = new ResizeObserver(() => { if (stick.current) down(); else onScroll(); }); ro.observe(el); if (box.current) ro.observe(box.current); return () => ro.disconnect(); }, []);
  useIsoLayoutEffect(() => { if (sentKey !== undefined) down(); }, [sentKey]);
  useEffect(() => { if (busy) setSay(s("replyStarted")); else if (was.current) setSay(s("replyReady")); was.current = !!busy; }, [busy]); // eslint-disable-line react-hooks/exhaustive-deps
  const none = !children || (Array.isArray(children) && children.flat().filter(Boolean).length === 0);
  return (
    <div className={cx("lkai-conv", className)}>
      <div ref={box} className="lkai-conv__scroll" role="group" aria-label={label ?? s("conversation")} tabIndex={0} onScroll={onScroll}><div ref={inner} className="lkai-conv__in">{none ? empty : children}</div></div>
      {away && <button type="button" className="lkai-conv__jump" onClick={() => { down(); box.current?.focus({ preventScroll: true }); }}><ArrowDownIcon size={16} />{s("jump")}</button>}
      <p className="lk-sr-only" role="status">{say}</p>
    </div>
  );
}

export interface AiMessageProps {
  from: "user" | "assistant";
  /** The text. Yours is shown exactly as typed; the AI's is formatted. */
  text?: string;
  /** "streaming" while it arrives, "stopped" by the person, "cut" when it ran out of room, "error" when it failed. */
  status?: "done" | "streaming" | "stopped" | "cut" | "error";
  /** What went wrong, in plain words. */
  error?: string;
  /** Name for the AI. Default "Assistant". */
  name?: string;
  /** Files sent with it. */
  files?: { name: string; size?: number }[];
  sources?: AiSource[];
  /** Ask again. Also shown after an error. */
  onRetry?: () => void;
  /** Carry on after "cut". */
  onContinue?: () => void;
  /** Change a message you sent. Everything after it is replaced. */
  onEdit?: (text: string) => void;
  feedback?: "good" | "bad" | null;
  /** Shows the thumbs. Pressing the chosen one again takes it back. */
  onFeedback?: (value: "good" | "bad" | null) => void;
  /** Several replies to the same question. `at` starts at 0. */
  versions?: { at: number; total: number; onChange: (at: number) => void };
  /** Thinking, tool calls and approvals, shown above the text. */
  children?: ReactNode;
  /** Shown under the text. */
  after?: ReactNode;
  className?: string;
}
/** One message. A reply that was stopped, cut short or failed always says so: it never passes for a finished one. */
export function AiMessage({ from, text = "", status = "done", error, name, files, sources, onRetry, onContinue, onEdit, feedback, onFeedback, versions, children, after, className }: AiMessageProps) {
  const { s } = useAi(), { state, copy } = useCopyText(), [edit, setEdit] = useState<string | null>(null), area = useRef<HTMLTextAreaElement>(null), pen = useRef<HTMLButtonElement>(null), id = useId(), live = status === "streaming", me = from === "user";
  const editing = edit !== null;
  useEffect(() => { const el = area.current; if (editing && el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, [editing]);
  const close = () => { setEdit(null); requestAnimationFrame(() => pen.current?.focus()); };
  const btn = (label: string, icon: ReactNode, on: () => void, pressed?: boolean) => <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={on}>{icon}</button>;
  return (
    <article className={cx("lkai-msg", className)} data-from={from} data-status={status} aria-labelledby={id} aria-busy={live || undefined}>
      <h3 id={id} className="lk-sr-only">{me ? s("you") : name ?? s("assistant")}</h3>
      {children && <div className="lkai-msg__steps">{children}</div>}
      {files && files.length > 0 && <ul className="lkai-files">{files.map((f, i) => <li key={i}><FileIcon size={17} /><span><bdi>{f.name}</bdi></span>{f.size !== undefined && <small>{sizeText(f.size)}</small>}</li>)}</ul>}
      {editing ? <form className="lkai-msg__edit" onSubmit={(e) => { e.preventDefault(); if (edit.trim()) { if (edit !== text) onEdit?.(edit); close(); } }}><textarea ref={area} aria-label={s("edit")} value={edit} rows={Math.min(8, edit.split("\n").length + 1)} onChange={(e) => setEdit(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape" && !e.nativeEvent.isComposing) close(); }} /><small>{s("editNote")}</small><div><button type="button" className="lkai-btn" onClick={close}>{s("cancel")}</button><button type="submit" className="lkai-btn" data-look="filled" disabled={!edit.trim()}>{s("save")}</button></div></form>
        : text && (me ? <p className="lkai-msg__mine" dir="auto">{text}</p> : <AiText text={text} streaming={live} sources={sources} />)}
      {live && !text && !children && <p className="lkai-dots" aria-hidden="true"><i /><i /><i /></p>}
      {after}
      {status === "stopped" && <p className="lkai-msg__end">{s("stopped")}</p>}
      {status === "cut" && <p className="lkai-msg__end">{s("cut")}{onContinue && <button type="button" className="lkai-btn" onClick={onContinue}>{s("goOn")}</button>}</p>}
      {status === "error" && <p className="lkai-msg__end" data-bad="" role="alert"><WarningIcon size={17} />{error ?? s("failed")}{onRetry && <button type="button" className="lkai-btn" onClick={onRetry}>{s("retry")}</button>}</p>}
      {!live && !editing && <div className="lkai-msg__do">
        {versions && versions.total > 1 && <span className="lkai-msg__ver"><button type="button" aria-label={s("earlier")} disabled={versions.at <= 0} onClick={() => versions.onChange(versions.at - 1)}><ChevronLeftIcon size={16} /></button><span role="status" aria-label={s("version", { n: versions.at + 1, total: versions.total })}>{versions.at + 1}/{versions.total}</span><button type="button" aria-label={s("later")} disabled={versions.at >= versions.total - 1} onClick={() => versions.onChange(versions.at + 1)}><ChevronRightIcon size={16} /></button></span>}
        {text && btn(s(state === "ok" ? "copied" : state === "bad" ? "copyFailed" : "copy"), state === "ok" ? <CheckIcon size={17} weight="bold" /> : <CopyIcon size={17} />, () => copy(text))}
        {me && onEdit && <button ref={pen} type="button" aria-label={s("edit")} title={s("edit")} onClick={() => setEdit(text)}><EditIcon size={17} /></button>}
        {!me && status !== "error" && onRetry && btn(s("retry"), <RefreshIcon size={17} />, onRetry)}
        {!me && onFeedback && status !== "error" && <>{btn(s("good"), <ThumbUpIcon size={17} variant={feedback === "good" ? "filled" : "outline"} />, () => onFeedback(feedback === "good" ? null : "good"), feedback === "good")}{btn(s("bad"), <ThumbDownIcon size={17} variant={feedback === "bad" ? "filled" : "outline"} />, () => onFeedback(feedback === "bad" ? null : "bad"), feedback === "bad")}</>}
        <span className="lk-sr-only" role="status">{state === "ok" ? s("copied") : state === "bad" ? s("copyFailed") : ""}</span>
      </div>}
    </article>
  );
}

export interface AiComposerProps {
  /** Sends it. Throw (or reject) if it didn't go: the text and files stay. */
  onSend: (message: { text: string; files: File[] }) => void | Promise<void>;
  /** A reply is arriving. The send button becomes Stop; you can go on typing. */
  busy?: boolean;
  onStop?: () => void;
  value?: string;
  defaultValue?: string;
  onValueChange?: (text: string) => void;
  placeholder?: string;
  /** Most characters. Going over is allowed while typing, not when sending. */
  maxLength?: number;
  /** Turns on files. Same format as an input's `accept` ("image/*,.pdf"). */
  accept?: string;
  /** Default 5. */
  maxFiles?: number;
  /** Bytes per file. Default 10 MB. */
  maxSize?: number;
  /** Extra buttons beside Add files, such as a model picker. */
  tools?: ReactNode;
  /** A line underneath ("AI can be wrong. Check what matters."). */
  note?: ReactNode;
  disabled?: boolean;
  className?: string;
}
const fits = (f: File, accept: string) => accept.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean).some((a) => (a.startsWith(".") ? f.name.toLowerCase().endsWith(a) : a.endsWith("/*") ? f.type.toLowerCase().startsWith(a.slice(0, -1)) : f.type.toLowerCase() === a));
/** Where you type. Enter sends (a new line on touch keyboards, and never while an Indic or East Asian keyboard is choosing a word). */
export function AiComposer({ onSend, busy, onStop, value, defaultValue = "", onValueChange, placeholder, maxLength, accept, maxFiles = 5, maxSize = 10485760, tools, note, disabled, className }: AiComposerProps) {
  const { s } = useAi(), id = useId(), area = useRef<HTMLTextAreaElement>(null), pick = useRef<HTMLInputElement>(null), lock = useRef(false), drag = useRef(0);
  const [text, setText] = useControllableState(value, defaultValue, onValueChange, "AiComposer"), [files, setFiles] = useState<File[]>([]), [err, setErr] = useState(""), [over, setOver] = useState(false), [sending, setSending] = useState(false);
  const latest = useRef(text); latest.current = text;
  const long = maxLength !== undefined ? [...text].length - maxLength : -Infinity, can = !disabled && !sending && (text.trim() || files.length) && long <= 0;
  useIsoLayoutEffect(() => { const el = area.current; if (!el) return; el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 220)}px`; }, [text]);
  const add = (list: File[]) => {
    if (!accept || !list.length) return;
    let msg = ""; const ok = [...files];
    for (const f of list) { if (!f.size) msg = s("emptyFile", { name: f.name }); else if (!fits(f, accept)) msg = s("wrongType", { name: f.name }); else if (f.size > maxSize) msg = s("tooBig", { name: f.name, size: sizeText(maxSize) }); else if (ok.some((x) => x.name === f.name && x.size === f.size && x.lastModified === f.lastModified)) continue; else if (ok.length >= maxFiles) { msg = s("tooMany", { n: maxFiles }); break; } else ok.push(f); }
    setFiles(ok); setErr(msg);
  };
  const go = async () => {
    if (lock.current || disabled) return;
    if (busy) { if (text.trim()) setErr(s("waitOrStop")); return; }
    if (!can) return;
    lock.current = true; setSending(true); setErr("");
    const sent = { text: text.trim(), files }, was = text;
    // The box empties at once so it feels sent, and fills again if it wasn't.
    setText(""); setFiles([]);
    try { await onSend(sent); } catch { setErr(s("sendFailed")); setText(latest.current ? `${was}\n${latest.current}` : was); setFiles((now) => [...sent.files, ...now].slice(0, maxFiles)); }
    lock.current = false; setSending(false); area.current?.focus({ preventScroll: true });
  };
  const key = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return; if (matchMedia("(pointer: coarse)").matches && !e.metaKey && !e.ctrlKey) return; e.preventDefault(); void go(); };
  const dragging = (e: DragEvent, d: number) => { if (!accept || ![...e.dataTransfer.types].includes("Files")) return; e.preventDefault(); drag.current = Math.max(0, drag.current + d); setOver(drag.current > 0); };
  return (
    <form className={cx("lkai-composer", className)} data-over={over || undefined} onSubmit={(e: FormEvent) => { e.preventDefault(); void go(); }} onDragEnter={(e) => dragging(e, 1)} onDragOver={(e) => dragging(e, 0)} onDragLeave={(e) => dragging(e, -1)} onDrop={(e) => { if (!accept) return; e.preventDefault(); drag.current = 0; setOver(false); add([...e.dataTransfer.files]); }}>
      <div className="lkai-composer__box">
        {files.length > 0 && <ul className="lkai-files">{files.map((f, i) => <li key={`${f.name}${f.size}${f.lastModified}`}><FileIcon size={17} /><span><bdi>{f.name}</bdi></span><small>{sizeText(f.size)}</small><button type="button" aria-label={s("removeFile", { name: f.name })} onClick={() => { setFiles(files.filter((_, k) => k !== i)); setErr(""); area.current?.focus(); }}><CloseIcon size={14} /></button></li>)}</ul>}
        <textarea ref={area} id={id} rows={1} dir="auto" aria-label={placeholder ?? s("message")} aria-describedby={`${id}-e`} aria-invalid={long > 0 || undefined} placeholder={placeholder ?? s("message")} value={text} disabled={disabled} onChange={(e) => { setText(e.target.value); setErr(""); }} onKeyDown={key} onPaste={(e: ClipboardEvent) => { const f = [...e.clipboardData.files]; if (accept && f.length && !e.clipboardData.getData("text/plain")) { e.preventDefault(); add(f); } }} />
        <div className="lkai-composer__row">
          {accept && <><button type="button" className="lkai-round" aria-label={s("attach")} title={s("attach")} disabled={disabled} onClick={() => pick.current?.click()}><PlusIcon size={20} /></button><input ref={pick} type="file" accept={accept} multiple hidden tabIndex={-1} aria-hidden="true" onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} /></>}
          {tools}<span className="lkai-composer__gap" />
          {maxLength !== undefined && long > -Math.max(20, maxLength * 0.1) && <small data-over={long > 0 || undefined}>{long > 0 ? s("over", { n: long }) : s("left", { n: -long })}</small>}
          {/* The keys matter: without them Stop becomes the submit button mid-press, and sends the draft. */}
          {busy && onStop ? <button key="stop" type="button" className="lkai-round" data-look="filled" aria-label={s("stop")} title={s("stop")} onClick={onStop}><StopIcon size={18} variant="filled" /></button> : <button key="send" type="submit" className="lkai-round" data-look="filled" aria-label={s("send")} title={s("send")} disabled={!can || busy}><ArrowUpIcon size={20} weight="bold" /></button>}
        </div>
        {over && <p className="lkai-composer__drop">{s("dropHere")}</p>}
      </div>
      <p id={`${id}-e`} role="alert" className="lkai-error">{err}</p>
      {note && <p className="lkai-note">{note}</p>}
    </form>
  );
}

export interface AiStartersProps {
  /** Things to ask. */
  items: { text: string; /** What's sent, if it's longer than what's shown. */ prompt?: string; icon?: ReactNode }[];
  onPick: (prompt: string) => void;
  /** Greeting above them. */
  title?: ReactNode;
  className?: string;
}
/** A few things to ask, for an empty conversation or after a reply. */
export function AiStarters({ items, onPick, title, className }: AiStartersProps) {
  if (!items.length && !title) return null;
  return <div className={cx("lkai-starters", className)}>{title && <h2>{title}</h2>}<ul>{items.map((x, i) => <li key={i}><button type="button" onClick={() => onPick(x.prompt ?? x.text)}>{x.icon}<span>{x.text}</span></button></li>)}</ul></div>;
}
