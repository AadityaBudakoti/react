import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { useIsoLayoutEffect } from "@aadi-ui/react";
import { cx } from "@aadi-ui/react";

export interface RichTextHandlers {
  /** Called with a #tag from the caption. */
  onTag?: (tag: string) => void;
  /** Called with an @handle from the caption. */
  onMention?: (handle: string) => void;
}

const TOKEN = /([#@][\p{L}\p{N}_]+(?:\.[\p{L}\p{N}_]+)*)/gu;

/** Turns #tags and @mentions into tappable spans. Plain text otherwise (no HTML). */
export function renderRich(text: string, h: RichTextHandlers = {}): ReactNode[] {
  return text.split(TOKEN).map((part, i) => {
    if (i % 2 === 0) return part;
    const isTag = part[0] === "#";
    const fn = isTag ? h.onTag : h.onMention;
    const v = part.slice(1);
    return fn ? (
      <button key={i} type="button" className="lks-rich__tok" onClick={(e) => { e.stopPropagation(); fn(v); }}>
        {part}
      </button>
    ) : (
      <span key={i} className="lks-rich__tok">{part}</span>
    );
  });
}

export interface ExpandableTextProps extends RichTextHandlers {
  /** Bold lead-in (the author's handle in a caption). */
  lead?: ReactNode;
  /** The text; #tags and @mentions become buttons. */
  text: string;
  /** Lines before "more". Default 2. */
  lines?: number;
  /** Text of the expand button. Default "more". */
  moreLabel?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Caption that clamps to N lines with an inline "more" that expands it in place. */
export function ExpandableText({ lead, text, lines = 2, moreLabel = "more", className, ...h }: ExpandableTextProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState(false);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const check = () => setOver(el.scrollHeight - el.clientHeight > 1);
    check();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(check) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [text, lines, open]);
  return (
    <div className={cx("lks-xtext", className)}>
      <p ref={ref} className="lks-xtext__p" style={open ? undefined : { WebkitLineClamp: lines }} data-open={open || undefined}>
        {lead && <strong className="lks-xtext__lead">{lead} </strong>}
        {renderRich(text, h)}
      </p>
      {over && !open && (
        <button type="button" className="lks-xtext__more" onClick={() => setOpen(true)} aria-label={`${moreLabel}, show full text`}>
          … {moreLabel}
        </button>
      )}
    </div>
  );
}
