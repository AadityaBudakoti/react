import { useEffect, useId, useState } from "react";
import { Button, Checkbox, Dialog, SegmentedControl } from "@aadi-ui/react";
import "./files.css";

export type ExportFormat = "pdf" | "docx" | "odt" | "md" | "html" | "txt";
export interface ExportOptions {
  format: ExportFormat;
  fileName: string;
  /** PDF */
  quality?: "good" | "better" | "best";
  includeComments?: boolean;
  /** Word / ODT */
  trackedChanges?: "keep" | "accept";
  /** Markdown / HTML */
  embedImages?: boolean;
  /** PDF/HTML: tag headings, alt text etc. for accessibility. */
  accessible?: boolean;
}

export interface ExportDialogProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Default file name. */
  documentName: string;
  /** Called with the format and options. */
  onExport: (o: ExportOptions) => void;
  /** Formats offered; default all. */
  formats?: ExportFormat[];
  /** The document has tracked changes / comments (shows those options). */
  hasChanges?: boolean;
  /** Offer Include comments. */
  hasComments?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const FMT: Record<ExportFormat, { label: string; ext: string; note: string }> = {
  pdf: { label: "PDF", ext: "pdf", note: "Looks the same everywhere. Best for sharing and printing." },
  docx: { label: "Word", ext: "docx", note: "Opens in Microsoft Word, Pages and Google Docs." },
  odt: { label: "ODT", ext: "odt", note: "OpenDocument, for LibreOffice." },
  md: { label: "Markdown", ext: "md", note: "Plain text with headings, lists and links. Layout is not kept." },
  html: { label: "Web Page", ext: "html", note: "A single web page." },
  txt: { label: "Plain Text", ext: "txt", note: "Text only. All formatting and images are removed." },
};

const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i;
export function checkFileName(name: string): string | null {
  const n = name.trim();
  if (!n) return "Enter a file name";
  if (/[\\/:*?"<>|]/.test(n)) return "File names can’t contain / \\ : * ? \" < > |";
  if (/^\.|\.$/.test(n)) return "File names can’t start or end with a dot";
  if (RESERVED.test(n)) return "That name is reserved by Windows";
  if (n.length > 200) return "Use a shorter name";
  return null;
}

/** Export sheet: pick a format, see what it keeps, set its options and the file name. */
export function ExportDialog({ open, onOpenChange, documentName, onExport, formats = ["pdf", "docx", "odt", "md", "html", "txt"], hasChanges, hasComments, className }: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>(formats[0] ?? "pdf");
  const [name, setName] = useState(documentName);
  const [quality, setQuality] = useState<"good" | "better" | "best">("better");
  const [comments, setComments] = useState(false);
  const [tracked, setTracked] = useState<"keep" | "accept">("keep");
  const [images, setImages] = useState(true);
  const [accessible, setAccessible] = useState(true);
  const errId = useId();
  useEffect(() => {
    if (open) setName(documentName.replace(/\s*:\s*/g, " - ").replace(/[\\/*?"<>|]/g, "-"));
  }, [open, documentName]);
  const err = checkFileName(name);
  const f = FMT[format];

  return (
    <Dialog className={className}
      open={open}
      onOpenChange={onOpenChange}
      title="Export"
      width={520}
      footer={
        <>
          <Button variant="tinted" tone="gray" magnetic={false} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            magnetic={false}
            disabled={!!err}
            onClick={() => {
              onExport({ format, fileName: `${name.trim()}.${f.ext}`, quality, includeComments: comments, trackedChanges: tracked, embedImages: images, accessible });
              onOpenChange(false);
            }}
          >
            Export…
          </Button>
        </>
      }
    >
      <div className="lk-export">
        <div className="lk-export__formats" role="radiogroup" aria-label="Format">
          {formats.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={k === format}
              tabIndex={k === format ? 0 : -1}
              className="lk-export__fmt lk-focusable"
              onClick={() => setFormat(k)}
              onKeyDown={(e) => {
                const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                const n = (formats.indexOf(format) + d + formats.length) % formats.length;
                setFormat(formats[n]!);
                (e.currentTarget.parentElement?.children[n] as HTMLElement | undefined)?.focus();
              }}
            >
              <span className="lk-export__doc" data-fmt={k} aria-hidden="true">{FMT[k].ext.toUpperCase()}</span>
              <span>{FMT[k].label}</span>
            </button>
          ))}
        </div>
        <p className="lk-export__note">{f.note}</p>
        <div className="lk-export__opts">
          {format === "pdf" && (
            <>
              <div className="lk-pagesetup__row">
                <span>Image quality</span>
                <SegmentedControl size="sm" aria-label="Image quality" value={quality} onValueChange={setQuality} options={[{ value: "good", label: "Good" }, { value: "better", label: "Better" }, { value: "best", label: "Best" }]} />
              </div>
              {hasComments && <Checkbox checked={comments} onCheckedChange={setComments}>Include comments</Checkbox>}
              <Checkbox checked={accessible} onCheckedChange={setAccessible} description="Adds tags for headings, lists and image descriptions. Slightly larger file.">Accessible PDF</Checkbox>
            </>
          )}
          {(format === "docx" || format === "odt") && hasChanges && (
            <div className="lk-pagesetup__row">
              <span>Tracked changes</span>
              <SegmentedControl size="sm" aria-label="Tracked changes" value={tracked} onValueChange={setTracked} options={[{ value: "keep", label: "Keep" }, { value: "accept", label: "Accept All" }]} />
            </div>
          )}
          {(format === "md" || format === "html") && (
            <Checkbox checked={images} onCheckedChange={setImages} description={images ? "One self-contained file." : "Images are saved next to the file."}>Embed images</Checkbox>
          )}
        </div>
        <label className="lk-pagesetup__row">
          <span>Save as</span>
          <span className="lk-export__name" data-invalid={!!err || undefined}>
            <input
              className="lk-find__input"
              value={name}
              spellCheck={false}
              aria-invalid={!!err || undefined}
              aria-describedby={err ? errId : undefined}
              onChange={(e) => setName(e.target.value)}
            />
            <span className="lk-export__ext">.{f.ext}</span>
          </span>
        </label>
        {err && <p id={errId} className="lk-pagesetup__err" role="alert">{err}</p>}
      </div>
    </Dialog>
  );
}
