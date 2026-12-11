// Batch 2.1: server-render every new form component with no DOM, as Next.js would.
// Packed:      node ssr_21.mjs (inside the consumer app, like ssr.mjs)
// From source: npx esbuild ssr_21.mjs --bundle --platform=node --format=esm --loader:.css=empty \
//                --alias:@aadi-ui/react=../../packages/react/src/index.ts --alias:@aadi-ui/core=../../packages/core/src \
//                --external:react --external:react-dom --external:motion --external:radix-ui --outfile=../../.ssr21.mjs && node ../../.ssr21.mjs
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as L from "@aadi-ui/react";

const noop = () => {};
const opts = [
  { value: "a", label: "Alpha", group: "G1", description: "first" },
  { value: "b", label: "Beta", group: "G1", disabled: true },
  { value: "c", label: "Gamma", group: "G2", aside: "₹9" },
];
const file = typeof File === "undefined" ? null : new File(["x"], "a.pdf", { type: "application/pdf" });
const field = (label, el, extra = {}) => h(L.Field, { label, hint: "hint", ...extra }, el);

const cases = {
  Field: field("Name", h(L.TextInput, { defaultValue: "x" }), { error: "Bad", maxLength: 10, required: true }),
  FieldRenderProp: h(L.Field, { label: "Native", optional: true }, (p) => h("input", p)),
  TextInput: h(L.TextInput, { "aria-label": "t", leadingIcon: "@", clearable: true, defaultValue: "abc", loading: true, size: "lg" }),
  Password: h(L.TextInput, { "aria-label": "p", type: "password", defaultValue: "secret" }),
  Textarea: field("Notes", h(L.Textarea, { defaultValue: "a\nb", minRows: 2, maxRows: 5, resize: "vertical" }), { maxLength: 100 }),
  InputGroup: field("Amount", h(L.InputGroup, { prefix: "₹", suffix: h(L.CopyButton, { value: "x" }) }, h(L.TextInput, { defaultValue: "10" }))),
  Select: field("Pick", h(L.Select, { options: opts, defaultValue: "c", name: "s" })),
  SelectOpen: h(L.Select, { "aria-label": "s", options: opts, defaultOpen: true }),
  NativeSelect: field("Native", h(L.NativeSelect, { options: opts, placeholder: "Choose", required: true })),
  Combobox: field("City", h(L.Combobox, { options: opts, defaultValue: "a", name: "c", onCreate: () => "z" })),
  ComboboxOpen: h(L.Combobox, { "aria-label": "c", options: [], defaultOpen: true, loading: true }),
  MultiSelect: field("Many", h(L.MultiSelect, { options: opts, defaultValue: ["a", "c"], max: 2, name: "m" })),
  TagInput: field("Tags", h(L.TagInput, { defaultValue: ["x", "y"], name: "t", max: 3 })),
  RadioGroup: h(L.RadioGroup, { label: "R", options: opts.map((o) => ({ ...o, icon: "i" })), defaultValue: "a", variant: "cards", error: "e", hint: "h" }),
  RadioList: h(L.RadioGroup, { label: "R", options: opts, orientation: "horizontal" }),
  CheckboxGroup: h(L.CheckboxGroup, { label: "C", options: opts, defaultValue: ["a"], selectAll: true, min: 1, max: 3, name: "cg" }),
  Calendar: h(L.Calendar, { defaultValue: "2026-12-08", locale: "en-IN", min: "2026-12-01", max: "2027-03-01", isDateUnavailable: (d) => d.endsWith("13") }),
  CalendarRange: h(L.Calendar, { selectionMode: "range", defaultRangeValue: { start: "2026-12-03", end: "2026-12-09" }, numberOfMonths: 2, locale: "de-DE" }),
  DatePicker: field("Date", h(L.DatePicker, { defaultValue: "2026-12-25", locale: "en-IN", name: "d" })),
  DatePickerOpen: h(L.DatePicker, { "aria-label": "d", defaultOpen: true, locale: "en-US" }),
  DateRangePicker: field("Stay", h(L.DateRangePicker, { defaultValue: { start: "2026-12-01", end: "2026-12-05" }, startName: "a", endName: "b", locale: "en-IN" })),
  TimePicker: field("Time", h(L.TimePicker, { defaultValue: "16:30", locale: "en-IN", min: "09:00", max: "18:00", name: "t" })),
  OTPInput: field("Code", h(L.OTPInput, { defaultValue: "12", name: "otp", invalid: true })),
  ResendCode: h(L.ResendCode, { onResend: noop }),
  PhoneInput: field("Phone", h(L.PhoneInput, { defaultValue: "+919876543210", name: "p", locale: "en-IN" })),
  PhoneOther: h(L.PhoneInput, { "aria-label": "p", defaultCountry: "ZZ" }),
  FileUpload: field("Files", h(L.FileUpload, { accept: ".pdf,image/*", maxSize: 5e6, maxFiles: 3, name: "f", defaultValue: file ? [{ id: "1", file, status: "error", progress: 0.4, error: "x" }] : [] })),
  PasswordStrength: h(L.PasswordStrength, { password: "Abc123!x" }),
  SearchInput: h(L.SearchInput, { "aria-label": "Search", defaultValue: "q" }),
  ErrorSummary: h(L.ErrorSummary, { errors: [{ id: "a", message: "Fix a" }, { id: "b", message: "Fix b" }] }),
};

const errors = [];
const origError = console.error;
console.error = (...a) => errors.push(a.map(String).join(" "));
let fail = 0;
for (const [name, el] of Object.entries(cases)) {
  const before = errors.length;
  try {
    const html = renderToString(el);
    if (errors.length > before) throw new Error(errors.slice(before).join(" | "));
    console.log("PASS", name.padEnd(18), html.length, "bytes");
  } catch (e) {
    fail++;
    console.log("FAIL", name, String(e).slice(0, 300));
  }
}
console.error = origError;
console.log(fail ? `${fail} failed` : `all ${Object.keys(cases).length} server-rendered`);
process.exit(fail ? 1 : 0);
