import { useEffect, useId, useRef, useState } from "react";
import { AnchoredPopover, Button, Tooltip, cx } from "@aadi-ui/react";
import type { Rect } from "../floating/FloatingToolbar";
import "./insert.css";

export type LinkCheck = { ok: true; href: string; kind: "web" | "email" | "phone" | "anchor" } | { ok: false; error: string };

const SCHEMES = /^(https?:|mailto:|tel:)/i;
const BLOCKED = /^\s*(javascript|data|vbscript|file):/i;

/**
 * Turns what people type into a safe href: adds https://, recognises emails and phone
 * numbers, keeps #anchors, and refuses script / data URLs.
 */
export function normalizeLink(input: string): LinkCheck {
  const s = input.trim();
  if (!s) return { ok: false, error: "Enter a web address" };
  if (BLOCKED.test(s)) return { ok: false, error: "This kind of link isn’t allowed" };
  if (s.startsWith("#")) return s.length > 1 ? { ok: true, href: s, kind: "anchor" } : { ok: false, error: "Enter a heading or bookmark name" };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return { ok: true, href: `mailto:${s}`, kind: "email" };
  if (/^mailto:/i.test(s)) return { ok: true, href: s, kind: "email" };
  if (/^\+?[\d\s().-]{7,}$/.test(s) && (s.match(/\d/g)?.length ?? 0) >= 7) return { ok: true, href: `tel:${s.replace(/[^\d+]/g, "")}`, kind: "phone" };
  if (/^tel:/i.test(s)) return { ok: true, href: s, kind: "phone" };
  if (/\s/.test(s)) return { ok: false, error: "Web addresses can’t contain spaces" };
  const withScheme = SCHEMES.test(s) ? s : /^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[^:]+:\d/.test(s) ? null : `https://${s.replace(/^\/\//, "")}`;
  if (!withScheme) return { ok: false, error: "Use a web, email or phone link" };
  try {
    const u = new URL(withScheme);
    if (!/^https?:$/.test(u.protocol)) return { ok: true, href: u.href, kind: "web" };
    const host = u.hostname;
    if (!host.includes(".") && host !== "localhost") return { ok: false, error: "That doesn’t look like a web address" };
    return { ok: true, href: u.href, kind: "web" };
  } catch {
    return { ok: false, error: "That doesn’t look like a web address" };
  }
}

export interface LinkPopoverProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Viewport rectangle of the link or selection to anchor to. */
  rect: Rect | null;
  /** Existing href when editing a link; empty for a new one. */
  href?: string;
  /** Display text. Shown only when the selection is empty or is the link itself. */
  text?: string;
  /** Show the Text field (off when the selection is not plain text). Default true. */
  showText?: boolean;
  /** Called with the URL and text (the URL gets https:// if it has no scheme). */
  onSave: (v: { href: string; text: string }) => void;
  /** Editing a link: shows Remove link and is called by it. */
  onRemove?: () => void;
  /** Called on Esc / after saving, to return focus to the document. */
  onDone?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Insert/edit link popover. Validates as you type (quietly) and on save (loudly),
 * and shows exactly what will be linked.
 */
export function LinkPopover({ open, onOpenChange, rect, href = "", text = "", showText = true, onSave, onRemove, onDone, className }: LinkPopoverProps) {
  const [url, setUrl] = useState(href);
  const [label, setLabel] = useState(text);
  const [tried, setTried] = useState(false);
  const urlRef = useRef<HTMLInputElement>(null);
  const errId = useId();
  useEffect(() => {
    if (!open) return;
    setUrl(href);
    setLabel(text);
    setTried(false);
    const id = requestAnimationFrame(() => {
      urlRef.current?.focus();
      urlRef.current?.select();
    });
    return () => cancelAnimationFrame(id);
  }, [open, href, text]);

  const check = normalizeLink(url);
  const showErr = tried && !check.ok;
  const close = () => {
    onOpenChange(false);
    onDone?.();
  };
  const save = () => {
    setTried(true);
    if (!check.ok) {
      urlRef.current?.focus();
      return;
    }
    onSave({ href: check.href, text: label.trim() || url.trim() });
    close();
  };

  return (
    <AnchoredPopover rect={rect} open={open} onOpenChange={onOpenChange} side="bottom" align="start" label={href ? "Edit link" : "Add link"} className={cx("lk-linkpop", className)}>
      <form
        className="lk-linkpop__form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            close();
          }
        }}
      >
        {showText && (
          <label className="lk-linkpop__field">
            <span>Text</span>
            <input className="lk-find__input lk-linkpop__input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Text to display" />
          </label>
        )}
        <label className="lk-linkpop__field" data-invalid={showErr || undefined}>
          <span>Link</span>
          <input
            ref={urlRef}
            className="lk-find__input lk-linkpop__input"
            value={url}
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            placeholder="apple.com, name@mail.com, #heading"
            aria-invalid={showErr || undefined}
            aria-describedby={showErr ? errId : undefined}
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        {showErr && !check.ok ? (
          <p id={errId} className="lk-linkpop__err" role="alert">{check.error}</p>
        ) : check.ok && url.trim() ? (
          <p className="lk-linkpop__preview" title={check.href}>
            {check.kind === "email" ? "Email " : check.kind === "phone" ? "Call " : check.kind === "anchor" ? "Go to " : "Opens "}
            <span>{check.href.replace(/^(mailto:|tel:)/, "")}</span>
          </p>
        ) : null}
        <div className="lk-linkpop__btns">
          {href && onRemove && (
            <Button
              type="button"
              size="sm"
              variant="plain"
              tone="red"
              magnetic={false}
              onClick={() => {
                onRemove();
                close();
              }}
            >
              Remove Link
            </Button>
          )}
          <span style={{ flex: 1 }} />
          {href && check.ok && check.kind === "web" && (
            <Tooltip label="Open in new tab">
              <a className="lk-iconbtn lk-focusable" href={check.href} target="_blank" rel="noopener noreferrer" aria-label="Open link in new tab">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4h5v5M16 4l-7 7M14 11.5V16H4V6h4.5" /></svg>
              </a>
            </Tooltip>
          )}
          <Button type="submit" size="sm" magnetic={false} disabled={!url.trim()}>
            {href ? "Update" : "Add Link"}
          </Button>
        </div>
      </form>
    </AnchoredPopover>
  );
}
