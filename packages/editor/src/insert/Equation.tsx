import { useDeferredValue, useEffect, useId, useRef, useState } from "react";
import { Button, SegmentedControl, Tooltip, cx } from "@aadi-ui/react";
import "./insert.css";

type Katex = typeof import("katex");
let katexPromise: Promise<Katex> | null = null;
/** Loads KaTeX on first use (it's ~270 KB; nobody should pay for it until they type math). */
export function loadKatex(): Promise<Katex> {
  if (!katexPromise) {
    katexPromise = import("katex").then((m) => ((m as unknown as { default?: Katex }).default ?? m) as Katex);
    katexPromise.catch(() => {
      katexPromise = null; // allow a retry after a network error
    });
  }
  return katexPromise;
}

export type MathResult = { ok: true; html: string } | { ok: false; error: string };

/** Safe KaTeX render: no \href/\includegraphics, bounded macro expansion. */
export function renderMath(k: Katex, src: string, display: boolean): MathResult {
  try {
    const html = k.renderToString(src, {
      displayMode: display,
      throwOnError: true,
      trust: false,
      strict: "ignore",
      maxExpand: 1000,
      maxSize: 30,
      output: "htmlAndMathml",
    });
    return { ok: true, html };
  } catch (e) {
    const msg = e instanceof Error ? e.message.replace(/^KaTeX parse error: /, "") : "Can’t read this equation";
    return { ok: false, error: msg };
  }
}

interface Template {
  label: string;
  /** "|" marks where the caret goes; "[]" a placeholder to select. */
  tex: string;
  preview: string;
}

const TEMPLATES: Template[] = [
  { label: "Fraction", tex: "\\frac{[]}{}", preview: "\\frac{a}{b}" },
  { label: "Superscript", tex: "^{[]}", preview: "x^{2}" },
  { label: "Subscript", tex: "_{[]}", preview: "x_{i}" },
  { label: "Square root", tex: "\\sqrt{[]}", preview: "\\sqrt{x}" },
  { label: "Sum", tex: "\\sum_{i=1}^{[]}", preview: "\\sum_{i}^{n}" },
  { label: "Integral", tex: "\\int_{[]}^{}", preview: "\\int_{a}^{b}" },
  { label: "Limit", tex: "\\lim_{x \\to [] }", preview: "\\lim_{x\\to 0}" },
  { label: "Matrix", tex: "\\begin{pmatrix} [] & \\\\  &  \\end{pmatrix}", preview: "\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}" },
  { label: "Parentheses", tex: "\\left( [] \\right)", preview: "\\left(x\\right)" },
  { label: "Pi", tex: "\\pi", preview: "\\pi" },
  { label: "Theta", tex: "\\theta", preview: "\\theta" },
  { label: "Plus or minus", tex: "\\pm", preview: "\\pm" },
  { label: "Times", tex: "\\times", preview: "\\times" },
  { label: "Less or equal", tex: "\\le", preview: "\\le" },
  { label: "Infinity", tex: "\\infty", preview: "\\infty" },
  { label: "Arrow", tex: "\\to", preview: "\\to" },
];

export interface EquationEditorProps {
  /** LaTeX source. */
  value: string;
  /** Called with the new value. */
  onValueChange: (v: string) => void;
  /** Display (own line) instead of inline. */
  display?: boolean;
  /** Called with the new display state. */
  onDisplayChange?: (v: boolean) => void;
  /** Called with the TeX and display flag. */
  onInsert: (v: { tex: string; display: boolean }) => void;
  /** Called when the user cancels. */
  onCancel: () => void;
  /** "Insert" for new, "Update" when editing an existing equation. */
  submitLabel?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * LaTeX equation editor with a live preview, template buttons and readable errors.
 * KaTeX loads lazily; until then (or if it fails) the editor still works.
 * Apps must include KaTeX's CSS: import "katex/dist/katex.min.css".
 */
export function EquationEditor({ value, onValueChange, display = true, onDisplayChange, onInsert, onCancel, submitLabel = "Insert", className }: EquationEditorProps) {
  const [k, setK] = useState<Katex | null>(null);
  const [loadError, setLoadError] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const deferred = useDeferredValue(value);
  const errId = useId();

  useEffect(() => {
    let live = true;
    loadKatex().then(
      (m) => live && setK(() => m),
      () => live && setLoadError(true),
    );
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    taRef.current?.focus();
  }, []);

  const result: MathResult | null = k && deferred.trim() ? renderMath(k, deferred, display) : null;
  const invalid = result && !result.ok;

  const insertTemplate = (t: Template) => {
    const ta = taRef.current;
    const start = ta?.selectionStart ?? value.length;
    const end = ta?.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const ph = t.tex.indexOf("[]");
    const text = t.tex.replace("[]", selected);
    const next = value.slice(0, start) + text + value.slice(end);
    onValueChange(next);
    requestAnimationFrame(() => {
      if (!ta) return;
      ta.focus();
      const caret = ph >= 0 ? start + ph + selected.length : start + text.length;
      ta.setSelectionRange(caret, caret);
    });
  };

  return (
    <div className={cx("lk-eq", className)}>
      <div className="lk-eq__tpl" role="toolbar" aria-label="Insert template">
        {TEMPLATES.map((t) => (
          <Tooltip key={t.label} label={t.label}>
            <button
              type="button"
              className="lk-eq__tplbtn lk-focusable"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertTemplate(t)}
            >
              {k ? (
                <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: (renderMath(k, t.preview, false) as { html?: string }).html ?? t.preview }} />
              ) : (
                <span aria-hidden="true" className="lk-eq__tplraw">{t.preview.replace(/\\/g, "")}</span>
              )}
              <span className="lk-sr-only">{t.label}</span>
            </button>
          </Tooltip>
        ))}
      </div>
      <textarea
        ref={taRef}
        className="lk-eq__src lk-focusable"
        value={value}
        rows={3}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-label="Equation (LaTeX)"
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errId : undefined}
        placeholder="e.g. E = mc^2 or \frac{-b \pm \sqrt{b^2-4ac}}{2a}"
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            if (value.trim() && !invalid) onInsert({ tex: value.trim(), display });
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onCancel();
          }
        }}
      />
      <div className="lk-eq__preview" data-display={display || undefined} aria-label="Preview" role="img" aria-roledescription="equation preview">
        {!value.trim() ? (
          <span className="lk-eq__hint">Preview appears here</span>
        ) : loadError ? (
          <code className="lk-eq__fallback">{value}</code>
        ) : !result ? (
          <span className="lk-eq__hint">Loading…</span>
        ) : result.ok ? (
          <span className="lk-eq__math" dangerouslySetInnerHTML={{ __html: result.html }} />
        ) : (
          <span className="lk-eq__hint">—</span>
        )}
      </div>
      {invalid && (
        <p id={errId} className="lk-eq__err" role="status">
          {(result as { error: string }).error}
        </p>
      )}
      {loadError && <p className="lk-eq__err">Couldn’t load the equation renderer. You can still insert the LaTeX.</p>}
      <div className="lk-eq__foot">
        {onDisplayChange && (
          <SegmentedControl
            size="sm"
            aria-label="Layout"
            value={display ? "block" : "inline"}
            onValueChange={(v) => onDisplayChange(v === "block")}
            options={[{ value: "inline", label: "Inline" }, { value: "block", label: "Display" }]}
          />
        )}
        <span style={{ flex: 1 }} />
        <Button size="sm" variant="plain" magnetic={false} onClick={onCancel}>Cancel</Button>
        <Button size="sm" magnetic={false} disabled={!value.trim() || !!invalid} onClick={() => onInsert({ tex: value.trim(), display })}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
