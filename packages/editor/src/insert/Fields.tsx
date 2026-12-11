import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { DropdownMenu } from "@aadi-ui/react";
import type { MenuEntry } from "@aadi-ui/react";
import "./insert.css";

export type FieldKind = "date" | "time" | "dateTime" | "pageNumber" | "pageCount" | "pageOfCount";

export interface FieldFormat {
  id: string;
  /** Intl options for date/time fields; for page fields, the numbering style. */
  options?: Intl.DateTimeFormatOptions;
  numbering?: "decimal" | "lowerRoman" | "upperRoman" | "lowerAlpha" | "upperAlpha";
}

export interface FieldValue {
  kind: FieldKind;
  format: FieldFormat;
  /** Dates/times only: update when the document is opened or printed. */
  autoUpdate: boolean;
}

const DATE_FORMATS: FieldFormat[] = [
  { id: "long", options: { dateStyle: "long" } },
  { id: "full", options: { dateStyle: "full" } },
  { id: "medium", options: { dateStyle: "medium" } },
  { id: "short", options: { dateStyle: "short" } },
  { id: "iso", options: { year: "numeric", month: "2-digit", day: "2-digit" } },
  { id: "monthYear", options: { month: "long", year: "numeric" } },
];
const TIME_FORMATS: FieldFormat[] = [
  { id: "short", options: { timeStyle: "short" } },
  { id: "medium", options: { timeStyle: "medium" } },
  { id: "h24", options: { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } },
];
const NUMBERING: Array<NonNullable<FieldFormat["numbering"]>> = ["decimal", "lowerRoman", "upperRoman", "lowerAlpha", "upperAlpha"];

function roman(n: number): string {
  if (n <= 0 || n >= 4000) return String(n);
  const t: Array<[number, string]> = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
  let out = "";
  for (const [v, s] of t) while (n >= v) (out += s), (n -= v);
  return out;
}
function alpha(n: number): string {
  let s = "";
  while (n > 0) {
    n--;
    s = String.fromCharCode(97 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
}

/** Formats a page number the way the field will show it. */
export function formatPageNumber(n: number, numbering: FieldFormat["numbering"] = "decimal"): string {
  switch (numbering) {
    case "lowerRoman":
      return roman(n);
    case "upperRoman":
      return roman(n).toUpperCase();
    case "lowerAlpha":
      return alpha(n);
    case "upperAlpha":
      return alpha(n).toUpperCase();
    default:
      return String(n);
  }
}

/** Renders a field's text. Useful for the app's own field nodes too. */
export function formatField(v: Pick<FieldValue, "kind" | "format">, ctx: { now?: Date; page?: number; pages?: number; locale?: string } = {}): string {
  const now = ctx.now ?? new Date();
  const page = ctx.page ?? 1;
  const pages = ctx.pages ?? 1;
  const num = (n: number) => formatPageNumber(n, v.format.numbering);
  switch (v.kind) {
    case "date":
    case "time":
    case "dateTime":
      try {
        return new Intl.DateTimeFormat(ctx.locale, v.format.options).format(now);
      } catch {
        return now.toLocaleString(ctx.locale);
      }
    case "pageNumber":
      return num(page);
    case "pageCount":
      return num(pages);
    case "pageOfCount":
      return `Page ${num(page)} of ${num(pages)}`;
  }
}

export interface InsertFieldMenuProps {
  /** Trigger (a toolbar button). */
  children: ReactNode;
  /** Called with the field to insert (page number, date…). */
  onInsert: (v: FieldValue) => void;
  /** Preview context so menu items show real values. */
  page?: number;
  /** Page count, for the previews. */
  pages?: number;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: Date;
  /** BCP 47 locale for numbers, dates and plurals (defaults to the browser's). */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** "Insert ▸ Date & Time / Page Number" menu showing live previews of each format. */
export function InsertFieldMenu({ children, onInsert, page = 3, pages = 12, now, locale, className }: InsertFieldMenuProps) {
  const [auto, setAuto] = useState(true);
  const items: MenuEntry[] = useMemo(() => {
    const d = now ?? new Date();
    const dateItems: MenuEntry[] = DATE_FORMATS.map((f) => ({ label: formatField({ kind: "date", format: f }, { now: d, locale }), onSelect: () => onInsert({ kind: "date", format: f, autoUpdate: auto }) }));
    const timeItems: MenuEntry[] = TIME_FORMATS.map((f) => ({ label: formatField({ kind: "time", format: f }, { now: d, locale }), onSelect: () => onInsert({ kind: "time", format: f, autoUpdate: auto }) }));
    const pageItems: MenuEntry[] = NUMBERING.map((n) => ({ label: `${formatPageNumber(page, n)}`, onSelect: () => onInsert({ kind: "pageNumber", format: { id: n, numbering: n }, autoUpdate: true }) }));
    return [
      { type: "submenu", label: "Date", items: [...dateItems, { type: "separator" }, { type: "checkbox", label: "Update Automatically", checked: auto, onCheckedChange: setAuto }] },
      { type: "submenu", label: "Time", items: [...timeItems, { type: "separator" }, { type: "checkbox", label: "Update Automatically", checked: auto, onCheckedChange: setAuto }] },
      { type: "separator" },
      { type: "submenu", label: "Page Number", items: pageItems },
      { label: `Page Count (${pages})`, onSelect: () => onInsert({ kind: "pageCount", format: { id: "decimal" }, autoUpdate: true }) },
      { label: `Page ${page} of ${pages}`, onSelect: () => onInsert({ kind: "pageOfCount", format: { id: "decimal" }, autoUpdate: true }) },
    ];
  }, [auto, now, locale, page, pages, onInsert]);
  return <DropdownMenu className={className} items={items}>{children}</DropdownMenu>;
}
