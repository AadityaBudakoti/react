import { DropdownMenu, NumberField, cx } from "@aadi-ui/react";
import { Icons } from "../icons";

export interface FontSizeFieldProps {
  /** Points. null = the selection has several sizes. */
  value: number | null;
  /** Called with the new value. */
  onValueChange: (pt: number) => void;
  /** Sizes in the menu, in points. */
  presets?: number[];
  /** Smallest size in points. Default 1. */
  min?: number;
  /** Largest size in points. Default 1638. */
  max?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** Point size: type any value (0.5 steps) or pick a common size. */
export function FontSizeField({ value, onValueChange, presets = [8, 9, 10, 11, 12, 14, 16, 18, 24, 36, 48, 64, 72, 96], min = 1, max = 1638, className }: FontSizeFieldProps) {
  return (
    <span className={cx("lk-fontsize", className)}>
      <NumberField
        aria-label="Font size"
        value={value ?? Number.NaN}
        onValueChange={onValueChange}
        min={min}
        max={max}
        step={0.5}
        unit="pt"
        width={3}
      />
      <DropdownMenu
        align="end"
        items={[{ type: "radio", value: value === null ? "" : String(value), onValueChange: (v) => onValueChange(Number(v)), options: presets.map((p) => ({ value: String(p), label: `${p} pt` })) }]}
      >
        <button type="button" className="lk-fontsize__menu lk-focusable" aria-label="Common font sizes">
          <Icons.chevronDown />
        </button>
      </DropdownMenu>
    </span>
  );
}
