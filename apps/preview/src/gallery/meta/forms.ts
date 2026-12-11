/** Gallery metadata for demos/forms.tsx (batch 2.1). */
import type { FileDefaults, Meta } from "../types";
export const defaults: FileDefaults = { area: "core", pkg: "@aadi-ui/react", batch: "2.1", fw: ["react"] };
export const meta: Meta[] = [
  {
    id: "form-example", fn: "FormExampleDemo", title: "Form example", summary: "“Book an appointment”: every form piece working together, with validation on submit and on leaving a field after that.",
    cat: "forms", components: ["react/Field", "react/ErrorSummary", "react/PhoneInput", "react/DatePicker", "react/TimePicker", "react/RadioGroup", "react/CheckboxGroup", "react/FileUpload"], stage: "wide", height: 1180, isNew: true, featured: true,
    tags: ["form", "validation", "booking", "appointment", "sign up"],
    notes: ["Errors appear only after the first submit, then update as you leave each field", "Submit stays enabled: a disabled button can’t say what’s missing", "Everything submits through FormData: hidden inputs carry E.164 phone, YYYY-MM-DD date and HH:MM time", "Clear form resets every control, including the custom ones", "India by default (₹, +91, DD/MM/YYYY, 12-hour); switch to US or German formats without losing input", "Typing a date that is a Sunday or in the past is explained, not silently dropped"],
    a11y: ["The error summary takes focus and lists links that focus each field (a fieldset focuses its first or chosen option)", "Every error is linked with aria-errormessage and aria-invalid", "One h3 names the form (aria-labelledby)"],
  },
  {
    id: "field", fn: "FieldDemo", title: "Field", summary: "Label, required or optional marker, hint, error and character counter around any control.",
    cat: "forms", components: ["react/Field"], isNew: true, tags: ["label", "hint", "error", "counter", "useField"],
    notes: ["Library inputs pick up id, label and messages from context; native ones use the render prop", "Counter lets you go over the limit (so a paste is never cut) and turns red", "Long labels wrap; a label action (“Forgot password?”) sits at the end of the row", "Errors fade in, without movement under Reduce Motion"],
    a11y: ["aria-describedby links error, hint and limit in that order", "aria-invalid and aria-errormessage only while there is an error", "The counter is read quietly only near the limit (“5 characters left”)"],
  },
  {
    id: "text-input", fn: "TextInputDemo", title: "Text input", summary: "iOS-calm text field with icons, clear, password reveal, loading, sizes and invalid, read-only and disabled looks.",
    cat: "forms", components: ["react/TextInput"], isNew: true, tags: ["input", "password", "email", "autofill"],
    notes: ["Autofill tints the whole box instead of a yellow block inside it", "Password goes back to hidden on submit, so password managers offer to save it", "16 px text and 44 px height on touch screens (no iOS zoom)", "Long values scroll inside; clicking an icon focuses the input", "Read-only is selectable and tinted; disabled is dimmed with a not-allowed cursor"],
    a11y: ["Clear and reveal buttons have names; reveal keeps the caret in the field", "Loading sets aria-busy"],
  },
  {
    id: "textarea", fn: "TextareaDemo", title: "Textarea", summary: "Multi-line text that grows between a minimum and maximum number of rows, with a counter.",
    cat: "forms", components: ["react/Textarea"], isNew: true, tags: ["multiline", "autosize", "counter"],
    notes: ["Grows with the content, then scrolls", "Optional resize handle; once dragged, auto-grow stops fighting the person", "Restores on form reset"],
  },
  {
    id: "input-group", fn: "InputGroupDemo", title: "Input with add-ons", summary: "Prefix and suffix text or buttons (₹, https://, kg, Copy) joined into one box with one focus ring.",
    cat: "forms", components: ["react/InputGroup", "react/CopyButton"], isNew: true, tags: ["addon", "prefix", "suffix", "currency", "copy"],
    notes: ["Text add-ons are read with the field (“Amount, ₹, /month”)", "Segment or inline style; borders mirror in RTL", "Copy falls back to selecting the text when the clipboard is blocked", "Commerce’s CouponInput and UpiField are ready-made versions for checkout"],
    a11y: ["Copy announces “Copied” in a status region"],
  },
  {
    id: "select", fn: "SelectDemo", title: "Select", summary: "Single-choice list in a glass popover (a bottom sheet on phones) with groups, descriptions, disabled options and type-ahead.",
    cat: "forms", components: ["react/Select"], isNew: true, featured: false, tags: ["dropdown", "listbox", "picker", "combobox"],
    notes: ["Submits through a hidden input and restores on form reset", "Type-ahead like a native select; repeating a letter cycles", "Disabled options are skipped by arrows and type-ahead but still listed", "Long lists scroll the active option into view; the popover flips when there’s no room below", "Small touch screens get a bottom sheet with 48 px rows"],
    a11y: ["WAI-ARIA select-only combobox: focus stays on the field, options via aria-activedescendant", "↓ ↑ Home End Page Up/Down, Enter or Space picks, Esc closes (without closing a surrounding dialog), Tab picks and moves on", "The field’s name includes its value (“State, Maharashtra”)"],
  },
  {
    id: "native-select", fn: "NativeSelectDemo", title: "Native select", summary: "The browser’s own select, styled to match: best for simple lists and the system picker on phones.",
    cat: "forms", components: ["react/NativeSelect"], isNew: true, tags: ["select", "optgroup"],
    notes: ["Placeholder option with required fails native validation", "Option groups from data", "Works without JavaScript"],
  },
  {
    id: "combobox", fn: "ComboboxDemo", title: "Combobox", summary: "Searchable choice with highlighted matches, “Create …”, async results with loading and no-results states.",
    cat: "forms", components: ["react/Combobox"], isNew: true, featured: true, tags: ["autocomplete", "typeahead", "search", "async", "creatable"],
    notes: ["Accent- and case-insensitive, every word must match; keywords find old names (Bangalore → Bengaluru)", "Enter while an IME is composing (Hindi, Japanese, Chinese input) confirms the text, never an option", "Leaving with half-typed text goes back to the chosen option (or keeps it with allowCustomValue)", "Async: only the latest answer is shown; a spinner and “Searching…” while waiting", "Clearing the text clears the value"],
    a11y: ["Combobox with list autocomplete; highlighted option via aria-activedescendant", "Result count, loading and “No results” are announced politely after typing settles", "Esc closes, then clears"],
  },
  {
    id: "multi-select", fn: "MultiSelectDemo", title: "Multi-select", summary: "Pick several with chips, search inside and an optional limit that explains itself.",
    cat: "forms", components: ["react/MultiSelect"], isNew: true, tags: ["chips", "tags", "multiple", "limit"],
    notes: ["At the limit the other options stay visible but unavailable, with the reason at the top of the list", "Backspace in the empty search removes the last chip", "Each value submits as its own name=value pair", "Dating’s InterestChips is the chip-grid version of a limited pick"],
    a11y: ["aria-multiselectable listbox; Enter toggles and the list stays open", "“Added Tamil. 3 selected.” / “Removed Hindi.” announced", "Chip remove buttons are named “Remove Hindi”"],
  },
  {
    id: "tag-input", fn: "TagInputDemo", title: "Tag input", summary: "Free-text chips such as email invites: Enter or comma adds, paste adds many, invalid ones explain why.",
    cat: "forms", components: ["react/TagInput"], isNew: true, tags: ["emails", "chips", "tokens"],
    notes: ["Paste “a@x.com, b@y.com; c@z.com” to add all three", "Duplicates (any case) and invalid entries are refused with a message", "Adds what’s typed on blur, so nothing is lost", "Mobile keyboards that never send a comma key still split on it"],
  },
  {
    id: "radio-group", fn: "RadioGroupDemo", title: "Radio group", summary: "One choice from a few: iOS-style list or cards with title, description, icon and price.",
    cat: "forms", components: ["react/RadioGroup"], isNew: true, tags: ["radio", "cards", "plan picker", "shipping"],
    notes: ["Native radios: arrows, one Tab stop, required and reset all work natively", "Cards wrap into as many columns as fit", "Disabled options stay readable with their reason"],
    a11y: ["fieldset + legend; description and price are read as the option’s description, not its name", "Focus ring wraps the whole card"],
  },
  {
    id: "checkbox-group", fn: "CheckboxGroupDemo", title: "Checkbox group", summary: "A labelled group of checkboxes with select-all and min/max picks.",
    cat: "forms", components: ["react/CheckboxGroup"], isNew: true, tags: ["checkbox", "select all", "multiple"],
    notes: ["Select all shows a mixed state and skips disabled options", "At the maximum, other boxes are unavailable and a note says why", "Each checked box submits name=value"],
    a11y: ["Unavailable boxes stay focusable with aria-disabled and a described reason"],
  },
  {
    id: "calendar", fn: "CalendarDemo", title: "Calendar", summary: "Month grid with today, min/max, unavailable days, month/year jump and locale-aware weeks.",
    cat: "forms", components: ["react/Calendar"], isNew: true, tags: ["date", "month", "grid"],
    notes: ["Dates are “YYYY-MM-DD” strings, so time zones never shift a day", "First day of the week from the locale (Sunday in India and the US, Monday in Germany)", "Month and weekday names from Intl, including हिन्दी numerals", "Fixed six-row height, so changing month never jumps the layout", "Months slide in the direction you move; no motion under Reduce Motion"],
    a11y: ["WAI-ARIA grid: arrows by day and week, Home/End week ends, Page Up/Down month, Shift+Page year", "Day buttons are named with the full date; today, chosen and unavailable are announced", "Arrow keys mirror in RTL"],
  },
  {
    id: "date-picker", fn: "DatePickerDemo", title: "Date picker", summary: "Type the date in your locale’s order or pick it from a calendar popover.",
    cat: "forms", components: ["react/DatePicker"], isNew: true, featured: true, tags: ["date", "datepicker", "birthday", "dd/mm/yyyy"],
    notes: ["Typing follows the locale (DD/MM in India, MM/DD in the US, DD.MM in Germany); ISO always works; “15082004” without separators too", "Two-digit years: 24 → 2024", "Out-of-range, unavailable and impossible dates (31/02) get specific messages", "Today and Clear under the calendar", "Submits YYYY-MM-DD through a hidden input"],
    a11y: ["The calendar button is named with the current date", "Focus goes into the grid and back to the field after picking", "Typing errors are linked to the field and announced"],
  },
  {
    id: "date-range-picker", fn: "DateRangePickerDemo", title: "Date range picker", summary: "Start and end dates with two months on wide screens, a live range preview and presets.",
    cat: "forms", components: ["react/DateRangePicker"], isNew: true, tags: ["range", "check-in", "check-out", "presets"],
    notes: ["Preview follows the pointer and the keyboard", "Choosing the end before the start swaps them", "One month and scrolling preset chips on narrow screens", "Esc throws away a half-picked range", "Nights/days count shown beside the range"],
    a11y: ["The field reads the full range (“Tuesday 15 December 2026 to Friday 18 December 2026, 4 days”)", "Instructions update politely: “Now choose the end date.”"],
  },
  {
    id: "time-picker", fn: "TimePickerDemo", title: "Time picker", summary: "Type a time (“930p”, “21:30”) or pick from a list at your step, 12 or 24-hour by locale.",
    cat: "forms", components: ["react/TimePicker"], isNew: true, tags: ["time", "clock", "slot"],
    notes: ["Value is always 24-hour “HH:MM”; display follows the locale", "Typed times don’t have to be on a step", "Min/max with a message; the list only shows allowed times", "Devanagari digits are understood"],
    a11y: ["Combobox with a listbox of times; the closest time is highlighted as you type"],
  },
  {
    id: "otp-input", fn: "OTPInputDemo", title: "Verification code", summary: "One-time code boxes with paste, SMS autofill, auto-advance, masking, an error shake and a resend countdown.",
    cat: "forms", components: ["react/OTPInput", "react/ResendCode"], isNew: true, tags: ["otp", "2fa", "pin", "one-time-code"],
    notes: ["autocomplete=\"one-time-code\" lets iOS and Android fill it from the SMS", "Paste the whole code into any box", "Backspace on an empty box goes back and deletes", "Digits only (with the number pad) or letters and digits", "Shakes on a wrong code; no shake under Reduce Motion", "Resend timer uses the clock, so a backgrounded tab stays right"],
    a11y: ["A labelled group; each box is “Character 2 of 6”", "The countdown is silent; “You can now resend code” is announced once"],
  },
  {
    id: "phone-input", fn: "PhoneInputDemo", title: "Phone input", summary: "Country picker (names and dial codes, no flags), grouping as you type and E.164 output.",
    cat: "forms", components: ["react/PhoneInput"], isNew: true, tags: ["phone", "mobile", "tel", "e164", "country code"],
    notes: ["India first; common countries plus “Other” for any code", "Pasting or autofilling “+1 415…” or “0044…” picks the country", "A leading 0 (trunk prefix) is dropped", "The caret stays put while spaces are inserted", "Country names come from Intl in the page’s language"],
    a11y: ["type=tel with a phone keypad; the number reads left to right even in RTL", "Country button is named “Country: India, +91”; the list is searchable"],
  },
  {
    id: "file-upload", fn: "FileUploadDemo", title: "File upload", summary: "Drop zone and button with type, size and count checks, progress, retry, remove and thumbnails.",
    cat: "forms", components: ["react/FileUpload"], isNew: true, tags: ["upload", "dropzone", "attachments", "drag and drop"],
    notes: ["Rejected files are listed with the reason (“14 MB. The limit is 5 MB.”)", "Uploads report progress; failures can be retried; removing cancels", "Accepted files submit with the form through the real file input", "Image thumbnails are made locally and released when removed", "Editor’s ImportDropzone is the document-import version"],
    a11y: ["The button is the way in; dropping is a shortcut", "Progress bars are named per file; added, uploaded and failed are announced", "After removing, focus moves to the next file or the button"],
  },
  {
    id: "password-strength", fn: "PasswordStrengthDemo", title: "Password strength", summary: "Strength meter with a checklist of rules that tick as you type.",
    cat: "forms", components: ["react/PasswordStrength"], isNew: true, tags: ["password", "meter", "rules"],
    notes: ["Long passphrases count as strong without symbols", "Common passwords are capped at weak", "Bring your own score (e.g. zxcvbn) or rules"],
    a11y: ["role=meter with a word value; each rule reads “met” or “not met”", "Strength changes are announced after you pause typing"],
  },
  {
    id: "search-input", fn: "SearchInputDemo", title: "Search input", summary: "Generic search box with a ⌘K / Ctrl+K hint and shortcut, clear button and Esc to clear.",
    cat: "forms", components: ["react/SearchInput"], isNew: true, tags: ["search", "filter", "shortcut", "cmd k"],
    notes: ["Shortcut hint matches the platform and hides on touch screens", "First Esc clears, second leaves the field", "Social’s SearchField is the iOS version with a Cancel button"],
    a11y: ["role=searchbox with aria-keyshortcuts"],
  },
  {
    id: "error-summary", fn: "ErrorSummaryDemo", title: "Error summary", summary: "The list of problems at the top of a form after a failed submit, linking to each field.",
    cat: "feedback", components: ["react/ErrorSummary"], isNew: true, tags: ["validation", "errors", "form"],
    notes: ["Takes focus again on every failed submit", "Links scroll the field’s label into view, not just the input", "Renders nothing when there are no errors"],
    a11y: ["Focused and announced as an alert; each link focuses its field"],
  },
];
