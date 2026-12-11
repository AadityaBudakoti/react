import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button, Checkbox, Dialog, DropdownMenu, cx } from "@aadi-ui/react";
import type { MenuEntry } from "@aadi-ui/react";
import "./insert.css";

type Dir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
const DIRS: Dir[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const DIR_LABEL: Record<Dir, string> = {
  n: "top", s: "bottom", e: "right", w: "left", ne: "top-right corner", nw: "top-left corner", se: "bottom-right corner", sw: "bottom-left corner",
};

export interface ImageFrameProps {
  /** Image width in px. */
  width: number;
  /** Image height in px. */
  height: number;
  /** Live size while dragging. */
  onResize: (size: { width: number; height: number }) => void;
  /** Once, at the end of a drag — commit to undo history here. */
  onResizeEnd?: (size: { width: number; height: number }) => void;
  /** Corners keep the aspect ratio (Shift inverts). Default true. */
  lockAspect?: boolean;
  /** Smallest size a handle can make it, in px. */
  minSize?: number;
  /** Usually the text column width. */
  maxWidth?: number;
  /** Shows the frame and resize handles. */
  selected: boolean;
  /** The <img> (or any media) — it should fill the frame. */
  children: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Selection frame with eight resize handles, like Pages. Corners scale
 * proportionally; edges stretch. A size badge shows while dragging.
 */
export function ImageFrame({
  width,
  height,
  onResize,
  onResizeEnd,
  lockAspect = true,
  minSize = 24,
  maxWidth = Infinity,
  selected,
  children,
  className,
}: ImageFrameProps) {
  const [dragging, setDragging] = useState(false);
  const size = useRef({ width, height });
  size.current = { width, height };

  const start = (dir: Dir) => (e: React.PointerEvent<HTMLSpanElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const sx = e.clientX;
    const sy = e.clientY;
    const base = { ...size.current };
    const ratio = base.width / Math.max(1, base.height);
    const rtl = getComputedStyle(el).direction === "rtl";
    let last = base;
    setDragging(true);
    const onMove = (ev: PointerEvent) => {
      let dx = (ev.clientX - sx) * (rtl ? -1 : 1);
      const dy = ev.clientY - sy;
      // Handles on the start side grow when dragged outward.
      if (dir.includes("w")) dx = -dx;
      let w = base.width;
      let h = base.height;
      if (dir.includes("e") || dir.includes("w")) w = base.width + dx;
      if (dir.includes("s")) h = base.height + dy;
      if (dir.includes("n")) h = base.height - dy;
      const corner = dir.length === 2;
      const keep = corner && (lockAspect !== ev.shiftKey);
      if (keep) {
        // Follow whichever axis moved further, proportionally.
        if (Math.abs(w - base.width) / base.width >= Math.abs(h - base.height) / base.height) h = w / ratio;
        else w = h * ratio;
      }
      w = Math.min(maxWidth, Math.max(minSize, w));
      h = Math.max(minSize, h);
      if (keep) {
        // Re-apply ratio after clamping so the image is never distorted.
        if (w / h > ratio) w = h * ratio;
        else h = w / ratio;
      }
      last = { width: Math.round(w), height: Math.round(h) };
      onResize(last);
    };
    const onUp = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      setDragging(false);
      onResizeEnd?.(last);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  };

  return (
    <span className={cx("lk-imgframe", className)} data-selected={selected || undefined} style={{ width, height }}>
      {children}
      {selected && (
        <>
          <span className="lk-imgframe__outline" aria-hidden="true" />
          {DIRS.map((d) => (
            <span key={d} className="lk-imgframe__handle" data-dir={d} aria-hidden="true" onPointerDown={start(d)} title={`Resize from ${DIR_LABEL[d]}`} />
          ))}
          {dragging && (
            <span className="lk-imgframe__badge" aria-hidden="true">
              {width} × {height}
            </span>
          )}
        </>
      )}
    </span>
  );
}

export type WrapMode = "inline" | "square" | "topBottom" | "behind" | "front";
const WRAP: Record<WrapMode, { label: string; d: string }> = {
  inline: { label: "In Line with Text", d: "M3 5h14M3 15h14M3 10h3M14 10h3M7.5 7.5h5v5h-5z" },
  square: { label: "Around", d: "M3 4h14M3 16h14M3 8h4M3 12h4M13 8h4M13 12h4M8 7h4v6H8z" },
  topBottom: { label: "Above and Below", d: "M3 4h14M3 16h14M7 6.5h6v7H7z" },
  behind: { label: "Behind Text", d: "M3 5h14M3 9h14M3 13h14M3 17h14M6.5 7h7v8h-7z" },
  front: { label: "In Front of Text", d: "M3 5h14M3 17h14M5.5 7h9v8h-9z" },
};

export interface WrapPickerProps {
  /** Current text wrap (inline, square, top and bottom…). */
  value: WrapMode;
  /** Called with the new value. */
  onValueChange: (v: WrapMode) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Text-wrap menu for images and shapes. */
export function WrapPicker({ value, onValueChange, className }: WrapPickerProps) {
  const items: MenuEntry[] = [
    { type: "label", label: "Text Wrap" },
    { type: "radio", value, onValueChange: (v) => onValueChange(v as WrapMode), options: (Object.keys(WRAP) as WrapMode[]).map((k) => ({ value: k, label: WRAP[k].label })) },
  ];
  return (
    <DropdownMenu className={className} items={items}>
      <button type="button" className="lk-popup lk-focusable lk-wrap" aria-label={`Text wrap: ${WRAP[value].label}`}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
          <path d={WRAP[value].d} />
        </svg>
        <span>{WRAP[value].label}</span>
        <svg viewBox="0 0 10 10" className="lk-wrap__chev" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </DropdownMenu>
  );
}

export interface AltTextDialogProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Current description ("" = none). */
  value: string;
  /** Starts with Decorative ticked (no alt text). */
  decorative?: boolean;
  /** Called with the alt text and the decorative flag. */
  onSave: (v: { alt: string; decorative: boolean }) => void;
  /** Image preview src. */
  src?: string;
  /** Soft limit; screen readers read long alt text without pauses. Default 150. */
  recommendedMax?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** Edit an image's description for screen readers, or mark it decorative. */
export function AltTextDialog({ open, onOpenChange, value, decorative = false, onSave, src, recommendedMax = 150, className }: AltTextDialogProps) {
  const [text, setText] = useState(value);
  const [deco, setDeco] = useState(decorative);
  const countId = useId();
  useEffect(() => {
    if (open) {
      setText(value);
      setDeco(decorative);
    }
  }, [open, value, decorative]);
  const len = [...text].length;
  const over = len > recommendedMax;
  const looksLikeFile = /\.(png|jpe?g|gif|webp|heic|svg)$/i.test(text.trim()) || /^(img|image|photo|dsc)[_-]?\d+/i.test(text.trim());
  return (
    <Dialog className={className}
      open={open}
      onOpenChange={onOpenChange}
      title="Image Description"
      description="Describe what the image shows and why it’s here. People using screen readers hear this instead of seeing the image."
      width={440}
      footer={
        <>
          <Button variant="tinted" tone="gray" magnetic={false} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            magnetic={false}
            onClick={() => {
              onSave({ alt: deco ? "" : text.trim(), decorative: deco });
              onOpenChange(false);
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="lk-alt">
        {src && <img className="lk-alt__img" src={src} alt="" />}
        <textarea
          className="lk-alt__input lk-focusable"
          value={deco ? "" : text}
          disabled={deco}
          rows={4}
          placeholder={deco ? "Decorative images are skipped by screen readers" : "e.g. Bar chart: sales doubled from March to June"}
          aria-label="Description"
          aria-describedby={countId}
          onChange={(e) => setText(e.target.value)}
        />
        <p id={countId} className="lk-alt__meta" data-warn={(!deco && (over || looksLikeFile)) || undefined}>
          {deco
            ? "This image will be hidden from screen readers."
            : looksLikeFile
              ? "This looks like a file name. Describe the picture instead."
              : over
                ? `${len} characters — try to keep it under ${recommendedMax}.`
                : `${len} / ${recommendedMax}`}
        </p>
        <Checkbox checked={deco} onCheckedChange={setDeco}>
          Decorative (adds no information)
        </Checkbox>
      </div>
    </Dialog>
  );
}

export interface CropRect {
  /** Fractions of the image, 0–1. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropOverlayProps {
  /** Crop rectangle in image px (controlled). */
  crop: CropRect;
  /** Called with the new crop rectangle while it is dragged or nudged. */
  onCropChange?: (c: CropRect) => void;
  /**
   * Old name for `onCropChange`; still works.
   * @deprecated Use `onCropChange`.
   */
  onChange?: (c: CropRect) => void;
  /** Called by Done (Enter). */
  onDone: () => void;
  /** Called when the user cancels. */
  onCancel: () => void;
  /** Lock to a ratio (width / height of the *image pixels*), e.g. 1 for square. */
  aspect?: number | null;
  /** Rendered image size in px (for minimum size and aspect maths). */
  imageWidth: number;
  /** Rendered image height in px. */
  imageHeight: number;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Crop mode over an image: drag the box to move it, the corners to resize; arrows
 * move it (Shift = faster, Alt+arrows resize). Enter applies, Esc cancels.
 */
export function CropOverlay({ crop, onCropChange, onChange: onChangeDeprecated, onDone, onCancel, aspect = null, imageWidth, imageHeight, className }: CropOverlayProps) {
  const onChange = onCropChange ?? onChangeDeprecated ?? (() => {});
  const boxRef = useRef<HTMLDivElement>(null);
  const latest = useRef(crop);
  latest.current = crop;
  const minW = 24 / Math.max(1, imageWidth);
  const minH = 24 / Math.max(1, imageHeight);

  useEffect(() => {
    boxRef.current?.focus({ preventScroll: true });
  }, []);

  const fit = (c: CropRect): CropRect => {
    let { x, y, width, height } = c;
    width = Math.min(1, Math.max(minW, width));
    height = Math.min(1, Math.max(minH, height));
    x = Math.min(1 - width, Math.max(0, x));
    y = Math.min(1 - height, Math.max(0, y));
    return { x, y, width, height };
  };

  const drag = (mode: "move" | Dir) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const sx = e.clientX;
    const sy = e.clientY;
    const b = { ...latest.current };
    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - sx) / imageWidth;
      const dy = (ev.clientY - sy) / imageHeight;
      if (mode === "move") {
        onChange(fit({ ...b, x: b.x + dx, y: b.y + dy }));
        return;
      }
      let { x, y, width, height } = b;
      if (mode.includes("e")) width = Math.min(1 - x, Math.max(minW, b.width + dx));
      if (mode.includes("s")) height = Math.min(1 - y, Math.max(minH, b.height + dy));
      if (mode.includes("w")) {
        const nx = Math.min(b.x + b.width - minW, Math.max(0, b.x + dx));
        width = b.width + (b.x - nx);
        x = nx;
      }
      if (mode.includes("n")) {
        const ny = Math.min(b.y + b.height - minH, Math.max(0, b.y + dy));
        height = b.height + (b.y - ny);
        y = ny;
      }
      if (aspect) {
        // Convert aspect (px) to fraction space and shrink the larger side to match.
        const fr = (aspect * imageHeight) / imageWidth;
        if (width / height > fr) {
          const nw = height * fr;
          if (mode.includes("w")) x += width - nw;
          width = nw;
        } else {
          const nh = width / fr;
          if (mode.includes("n")) y += height - nh;
          height = nh;
        }
      }
      onChange(fit({ x, y, width, height }));
    };
    const onUp = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onDone();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onCancel();
      return;
    }
    const step = (e.shiftKey ? 10 : 1) / imageWidth;
    const stepY = (e.shiftKey ? 10 : 1) / imageHeight;
    const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -stepY], ArrowDown: [0, stepY] }[e.key];
    if (!k) return;
    e.preventDefault();
    const c = latest.current;
    if (e.altKey && !aspect) onChange(fit({ ...c, width: c.width + k[0]!, height: c.height + k[1]! }));
    else onChange(fit({ ...c, x: c.x + k[0]!, y: c.y + k[1]! }));
  };

  const pct = (n: number) => `${n * 100}%`;
  const px = Math.round(crop.width * imageWidth);
  const py = Math.round(crop.height * imageHeight);
  return (
    <div className={cx("lk-crop", className)}>
      <div className="lk-crop__shade" aria-hidden="true" style={{ clipPath: `polygon(0 0,100% 0,100% 100%,0 100%,0 0,${pct(crop.x)} ${pct(crop.y)},${pct(crop.x)} ${pct(crop.y + crop.height)},${pct(crop.x + crop.width)} ${pct(crop.y + crop.height)},${pct(crop.x + crop.width)} ${pct(crop.y)},${pct(crop.x)} ${pct(crop.y)})` }} />
      <div
        ref={boxRef}
        className="lk-crop__box"
        role="application"
        aria-roledescription="crop area"
        aria-label={`Crop: ${px} by ${py} pixels. Arrow keys move, Option or Alt with arrows resizes, Enter applies, Escape cancels.`}
        tabIndex={0}
        style={{ left: pct(crop.x), top: pct(crop.y), width: pct(crop.width), height: pct(crop.height) }}
        onPointerDown={drag("move")}
        onKeyDown={onKeyDown}
      >
        <span className="lk-crop__grid" aria-hidden="true" />
        {(["nw", "ne", "se", "sw", "n", "e", "s", "w"] as Dir[]).map((d) => (
          <span key={d} className="lk-crop__handle" data-dir={d} aria-hidden="true" onPointerDown={drag(d)} />
        ))}
      </div>
      <div className="lk-crop__bar lk-glass">
        <span className="lk-crop__size">{px} × {py}</span>
        <Button size="sm" variant="plain" magnetic={false} onClick={onCancel}>Cancel</Button>
        <Button size="sm" magnetic={false} onClick={onDone}>Done</Button>
      </div>
    </div>
  );
}
