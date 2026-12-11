import { useEffect, useId, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { DropdownMenu, Tooltip, cx } from "@aadi-ui/react";
import type { MenuEntry } from "@aadi-ui/react";
import "./extras.css";

export interface CodeBlockProps {
  /** The code text (for line numbers and Copy). */
  code: string;
  /** Language id for highlighting. */
  language: string;
  /** Shows the language menu and is called with the language picked. */
  onLanguageChange?: (lang: string) => void;
  /** Languages in the menu. */
  languages?: Array<{ value: string; label: string }>;
  /** Show line numbers. Default true. */
  lineNumbers?: boolean;
  /** Shows the line numbers toggle and is called with its state. */
  onLineNumbersChange?: (v: boolean) => void;
  /** Wrap long lines. Default false. */
  wrap?: boolean;
  /** Shows the wrap toggle and is called with its state. */
  onWrapChange?: (v: boolean) => void;
  /** Highlighted or editable content. Defaults to the plain code. */
  children?: ReactNode;
  /** Lines to highlight, 1-based. */
  highlight?: number[];
  /** Extra class on the root element. */
  className?: string;
}

export const defaultLanguages = [
  { value: "plaintext", label: "Plain Text" },
  { value: "bash", label: "Shell" },
  { value: "c", label: "C" },
  { value: "cpp", label: "C++" },
  { value: "css", label: "CSS" },
  { value: "go", label: "Go" },
  { value: "html", label: "HTML" },
  { value: "java", label: "Java" },
  { value: "javascript", label: "JavaScript" },
  { value: "json", label: "JSON" },
  { value: "kotlin", label: "Kotlin" },
  { value: "markdown", label: "Markdown" },
  { value: "python", label: "Python" },
  { value: "rust", label: "Rust" },
  { value: "sql", label: "SQL" },
  { value: "swift", label: "Swift" },
  { value: "typescript", label: "TypeScript" },
  { value: "yaml", label: "YAML" },
];

/**
 * Chrome around a code block: language picker, Copy (with a fallback when the
 * clipboard is blocked), line numbers and soft-wrap toggles. Bring your own
 * highlighter; this component doesn't parse code.
 */
export function CodeBlock({ code, language, onLanguageChange, languages = defaultLanguages, lineNumbers = true, onLineNumbersChange, wrap = false, onWrapChange, children, highlight = [], className }: CodeBlockProps) {
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  const labelId = useId();
  useEffect(() => {
    if (copied === "idle") return;
    const t = window.setTimeout(() => setCopied("idle"), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);
  const lines = useMemo(() => code.replace(/\n$/, "").split("\n"), [code]);
  const lang = languages.find((l) => l.value === language)?.label ?? language;
  const hl = new Set(highlight);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  };

  const menu: MenuEntry[] = [
    ...(onLanguageChange ? [{ type: "radio" as const, value: language, onValueChange: onLanguageChange, options: languages }] : []),
  ];
  const opts: MenuEntry[] = [
    ...(onLineNumbersChange ? [{ type: "checkbox" as const, label: "Line Numbers", checked: lineNumbers, onCheckedChange: onLineNumbersChange }] : []),
    ...(onWrapChange ? [{ type: "checkbox" as const, label: "Wrap Long Lines", checked: wrap, onCheckedChange: onWrapChange }] : []),
  ];

  return (
    <figure className={cx("lk-code", className)} aria-labelledby={labelId} data-wrap={wrap || undefined}>
      <figcaption className="lk-code__bar">
        {onLanguageChange ? (
          <DropdownMenu items={menu}>
            <button type="button" id={labelId} className="lk-code__lang lk-focusable" aria-label={`Language: ${lang}`}>
              {lang}
              <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
            </button>
          </DropdownMenu>
        ) : (
          <span id={labelId} className="lk-code__lang">{lang}</span>
        )}
        <span style={{ flex: 1 }} />
        {opts.length > 0 && (
          <DropdownMenu items={opts} align="end">
            <button type="button" className="lk-code__btn lk-focusable" aria-label="Code block options">
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="10" r="1.4" /><circle cx="10" cy="10" r="1.4" /><circle cx="15" cy="10" r="1.4" /></svg>
            </button>
          </DropdownMenu>
        )}
        <Tooltip label={copied === "fail" ? "Couldn’t copy — select the code and press ⌘C / Ctrl+C" : "Copy code"}>
          <button type="button" className="lk-code__btn lk-code__copy lk-focusable" data-state={copied} onClick={copy} aria-label="Copy code">
            {copied === "ok" ? (
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m5 10.5 3.2 3.2L15 7" /></svg>
            ) : (
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><rect x="6.5" y="6.5" width="9" height="10" rx="2" /><path d="M4.5 13V5.5a2 2 0 0 1 2-2H12" /></svg>
            )}
            <span aria-live="polite" className="lk-code__copied">{copied === "ok" ? "Copied" : copied === "fail" ? "Copy failed" : ""}</span>
          </button>
        </Tooltip>
      </figcaption>
      <div className="lk-code__body">
        {lineNumbers && (
          <div className="lk-code__gutter" aria-hidden="true">
            {lines.map((_, i) => (
              <span key={i} data-hl={hl.has(i + 1) || undefined}>{i + 1}</span>
            ))}
          </div>
        )}
        <pre className="lk-code__pre" tabIndex={0} aria-label={`${lang} code`}>
          {highlight.length > 0 && (
            <span className="lk-code__hls" aria-hidden="true">
              {lines.map((_, i) => <span key={i} data-hl={hl.has(i + 1) || undefined} />)}
            </span>
          )}
          <code>{children ?? code}</code>
        </pre>
      </div>
    </figure>
  );
}
