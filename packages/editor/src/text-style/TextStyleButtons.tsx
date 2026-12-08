import type { ReactNode } from "react";
import { Tooltip, cx } from "@lib/react";
import { Icons } from "../icons";
import "./text-style.css";

export type Tri = boolean | "mixed";

export interface ToggleSpec {
  key: string;
  label: string;
  icon: ReactNode;
  shortcut?: string;
}

export interface ToggleRowProps {
  "aria-label": string;
  items: ToggleSpec[];
  /** Per key: on, off, or "mixed" (part of the selection has it). */
  value: Record<string, Tri>;
  onToggle: (key: string, next: boolean) => void;
  disabled?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A joined row of toggle buttons. Supports the "mixed" state real editors need
 * (half the selection is bold): announced as partially pressed, shown with a dash bar,
 * and clicking it turns the style ON for everything, like Pages and Word.
 */
export function ToggleRow({ items, value, onToggle, disabled, className, ...rest }: ToggleRowProps) {
  return (
    <div className={cx("lk-togglerow", className)} role="group" aria-label={rest["aria-label"]}>
      {items.map((it) => {
        const v = value[it.key] ?? false;
        return (
          <Tooltip key={it.key} label={it.label} shortcut={it.shortcut}>
            <button
              type="button"
              className={cx("lk-togglerow__btn", "lk-focusable")}
              aria-label={it.label}
              aria-pressed={v === "mixed" ? "mixed" : v}
              data-state={v === "mixed" ? "mixed" : v ? "on" : "off"}
              disabled={disabled}
              onClick={() => onToggle(it.key, v !== true)}
            >
              {it.icon}
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}

const TEXT_STYLES: ToggleSpec[] = [
  { key: "bold", label: "Bold", icon: <Icons.bold />, shortcut: "Mod+B" },
  { key: "italic", label: "Italic", icon: <Icons.italic />, shortcut: "Mod+I" },
  { key: "underline", label: "Underline", icon: <Icons.underline />, shortcut: "Mod+U" },
  { key: "strike", label: "Strikethrough", icon: <Icons.strike />, shortcut: "Mod+Shift+X" },
];

export interface TextStyleButtonsProps {
  value: Partial<Record<"bold" | "italic" | "underline" | "strike", Tri>>;
  onToggle: (key: "bold" | "italic" | "underline" | "strike", next: boolean) => void;
  disabled?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** B / I / U / S. */
export function TextStyleButtons({ value, onToggle, disabled, className }: TextStyleButtonsProps) {
  return <ToggleRow className={className} aria-label="Text style" items={TEXT_STYLES} value={value} onToggle={(k, n) => onToggle(k as never, n)} disabled={disabled} />;
}
