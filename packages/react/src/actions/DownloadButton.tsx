import type { CSSProperties, ReactNode } from "react";
import type { Tone } from "@aadi-ui/core";
import { cx } from "../utils";
import type { ButtonSize } from "../button/Button";
import { numberFormat } from "../shell/internal";
import { G, Glyph } from "./shared";
import "./actions.css";

export interface DownloadButtonProps {
  /** Text at rest. Default "Download". */
  children?: ReactNode;
  /** 0–1 while downloading, null when not started. NaN or a value above 1 is clamped. */
  progress?: number | null;
  /** Finished: shows a tick and `doneLabel`, and presses call `onOpen`. */
  done?: boolean;
  /** Start the download. */
  onStart?: () => void;
  /** Cancel a running download (shows a cross on hover and focus). */
  onCancel?: () => void;
  /** Open the finished file. */
  onOpen?: () => void;
  /** Default "Open". */
  doneLabel?: string;
  /** Small text after the label at rest ("4.2 MB"). */
  detail?: string;
  /** Locale of the percentage. */
  locale?: string;
  /** Colour family. Default "blue". */
  tone?: Tone;
  /** Default "md". */
  size?: ButtonSize;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Download button that fills up as it goes: start, cancel, then open, without changing width. */
export function DownloadButton({ children = "Download", progress = null, done = false, onStart, onCancel, onOpen, doneLabel = "Open", detail, locale, tone = "blue", size = "md", disabled, className, style }: DownloadButtonProps) {
  const running = !done && progress !== null && progress !== undefined;
  const p = running ? Math.min(1, Math.max(0, Number.isFinite(progress) ? (progress as number) : 0)) : done ? 1 : 0;
  const pct = numberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(p);
  const face = running ? "run" : done ? "done" : "rest";
  const name = typeof children === "string" ? children : "Download";
  return (
    <button
      type="button"
      disabled={disabled}
      data-tone={done ? "green" : tone}
      data-size={size}
      data-face={face}
      className={cx("lk-dl lk-focusable", className)}
      style={{ "--_p": p, ...style } as CSSProperties}
      aria-label={running ? `${name}, ${pct}${onCancel ? ", press to cancel" : ""}` : undefined}
      onClick={() => (running ? onCancel?.() : done ? onOpen?.() : onStart?.())}
    >
      <span className="lk-dl__fill" aria-hidden="true" />
      <span className="lk-dl__face" data-on={face === "rest" || undefined} aria-hidden={face !== "rest" || undefined}>
        <Glyph d={G.down} />
        {children}
        {detail && <span className="lk-dl__detail">{detail}</span>}
      </span>
      <span className="lk-dl__face" data-on={face === "run" || undefined} aria-hidden="true">
        <span className="lk-dl__pct">{pct}</span>
        {onCancel && <Glyph d={G.cross} size={16} />}
      </span>
      <span className="lk-dl__face" data-on={face === "done" || undefined} aria-hidden={face !== "done" || undefined}>
        <Glyph d={G.check} sw={2.4} />
        {doneLabel}
      </span>
    </button>
  );
}
