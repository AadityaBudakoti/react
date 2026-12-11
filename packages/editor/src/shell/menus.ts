import type { MenuEntry } from "@aadi-ui/react";

export interface EditorMenuState {
  inspector?: boolean;
  ruler?: boolean;
  wordCount?: boolean;
  invisibles?: boolean;
  view?: "page" | "text";
  canUndo?: boolean;
  canRedo?: boolean;
  hasSelection?: boolean;
  recent?: string[];
}

/**
 * The standard document-app menu bar (File, Edit, Insert, Format, View, Help) with
 * platform shortcuts. Every item calls onCommand with a stable id; wire the ids you
 * support and the rest can be removed or disabled.
 */
export function editorMenus(onCommand: (id: string) => void, s: EditorMenuState = {}): Array<{ label: string; items: MenuEntry[] }> {
  const c = (label: string, id: string, shortcut?: string, extra: { disabled?: boolean; destructive?: boolean } = {}): MenuEntry => ({
    label,
    shortcut,
    onSelect: () => onCommand(id),
    ...extra,
  });
  const sep: MenuEntry = { type: "separator" };
  const sel = !!s.hasSelection;
  return [
    {
      label: "File",
      items: [
        c("New", "file.new", "Mod+N"),
        c("Open…", "file.open", "Mod+O"),
        { type: "submenu", label: "Open Recent", disabled: !s.recent?.length, items: (s.recent ?? []).map((r) => c(r, `file.recent:${r}`)) },
        sep,
        c("Close", "file.close", "Mod+W"),
        c("Save", "file.save", "Mod+S"),
        c("Duplicate", "file.duplicate", "Mod+Shift+S"),
        c("Rename…", "file.rename"),
        { type: "submenu", label: "Export To", items: [c("PDF…", "export.pdf"), c("Word…", "export.docx"), c("OpenDocument…", "export.odt"), c("EPUB…", "export.epub"), c("Markdown…", "export.md"), c("Plain Text…", "export.txt")] },
        sep,
        c("Page Setup…", "file.pageSetup", "Mod+Shift+P"),
        c("Print…", "file.print", "Mod+P"),
      ],
    },
    {
      label: "Edit",
      items: [
        c("Undo", "edit.undo", "Mod+Z", { disabled: s.canUndo === false }),
        c("Redo", "edit.redo", "Mod+Shift+Z", { disabled: s.canRedo === false }),
        sep,
        c("Cut", "edit.cut", "Mod+X", { disabled: !sel }),
        c("Copy", "edit.copy", "Mod+C", { disabled: !sel }),
        c("Paste", "edit.paste", "Mod+V"),
        c("Paste and Match Style", "edit.pastePlain", "Mod+Alt+Shift+V"),
        c("Delete", "edit.delete", undefined, { disabled: !sel }),
        c("Select All", "edit.selectAll", "Mod+A"),
        sep,
        { type: "submenu", label: "Find", items: [c("Find…", "find.open", "Mod+F"), c("Find and Replace…", "find.replace", "Mod+Alt+F"), c("Find Next", "find.next", "Mod+G"), c("Find Previous", "find.prev", "Mod+Shift+G"), c("Use Selection for Find", "find.useSelection", "Mod+E", { disabled: !sel })] },
        { type: "submenu", label: "Spelling and Grammar", items: [c("Check Document Now", "spell.check", "Mod+;"), { type: "checkbox", label: "Check Spelling While Typing", checked: true, onCheckedChange: () => onCommand("spell.toggle") }] },
        sep,
        c("Emoji & Symbols", "edit.emoji", "Ctrl+Mod+Space"),
      ],
    },
    {
      label: "Insert",
      items: [
        c("Page Break", "insert.pageBreak", "Mod+Enter"),
        { type: "submenu", label: "Break", items: [c("Section Break", "insert.sectionBreak"), c("Column Break", "insert.columnBreak"), c("Line Break", "insert.lineBreak", "Shift+Enter")] },
        sep,
        c("Table", "insert.table"),
        c("Chart", "insert.chart"),
        c("Text Box", "insert.text"),
        c("Shape", "insert.shape"),
        c("Image…", "insert.media"),
        sep,
        c("Link…", "insert.link", "Mod+K"),
        c("Comment", "insert.comment", "Mod+Alt+K"),
        c("Footnote", "insert.footnote"),
        c("Equation…", "insert.equation", "Mod+Alt+E"),
        c("Table of Contents", "insert.toc"),
        sep,
        c("Page Number", "insert.pageNumber"),
        c("Date & Time", "insert.dateTime"),
      ],
    },
    {
      label: "Format",
      items: [
        {
          type: "submenu",
          label: "Font",
          items: [
            c("Bold", "format.bold", "Mod+B"),
            c("Italic", "format.italic", "Mod+I"),
            c("Underline", "format.underline", "Mod+U"),
            c("Strikethrough", "format.strike", "Mod+Shift+X"),
            sep,
            c("Bigger", "format.bigger", "Mod+Shift+."),
            c("Smaller", "format.smaller", "Mod+Shift+,"),
            sep,
            { type: "submenu", label: "Baseline", items: [c("Superscript", "format.superscript", "Mod+."), c("Subscript", "format.subscript", "Mod+,"), c("Use Default", "format.baselineDefault")] },
            { type: "submenu", label: "Capitalisation", items: [c("UPPERCASE", "format.upper"), c("lowercase", "format.lower"), c("Title Case", "format.title"), c("Sentence case", "format.sentence")] },
          ],
        },
        {
          type: "submenu",
          label: "Text",
          items: [
            c("Align Left", "format.alignLeft", "Mod+Shift+L"),
            c("Centre", "format.alignCenter", "Mod+Shift+E"),
            c("Align Right", "format.alignRight", "Mod+Shift+R"),
            c("Justify", "format.alignJustify", "Mod+Shift+J"),
            sep,
            c("Increase Indent", "format.indent", "Mod+]"),
            c("Decrease Indent", "format.outdent", "Mod+["),
          ],
        },
        { type: "submenu", label: "Lists", items: [c("Bulleted List", "format.listBullet", "Mod+Shift+8"), c("Numbered List", "format.listNumber", "Mod+Shift+7"), c("Checklist", "format.checklist", "Mod+Shift+9")] },
        sep,
        c("Copy Style", "format.copyStyle", "Mod+Alt+C", { disabled: !sel }),
        c("Paste Style", "format.pasteStyle", "Mod+Alt+V", { disabled: !sel }),
        c("Clear Formatting", "format.clear", "Mod+\\", { disabled: !sel }),
      ],
    },
    {
      label: "View",
      items: [
        { type: "radio", value: s.view ?? "page", onValueChange: (v) => onCommand(`view.${v}`), options: [{ value: "page", label: "Page View" }, { value: "text", label: "Text View" }] },
        sep,
        { type: "checkbox", label: "Show Inspector", checked: !!s.inspector, onCheckedChange: () => onCommand("view.toggleInspector"), shortcut: "Mod+Alt+I" },
        { type: "checkbox", label: "Show Ruler", checked: !!s.ruler, onCheckedChange: () => onCommand("view.toggleRuler"), shortcut: "Mod+R" },
        { type: "checkbox", label: "Show Word Count", checked: !!s.wordCount, onCheckedChange: () => onCommand("view.toggleWordCount") },
        { type: "checkbox", label: "Show Invisibles", checked: !!s.invisibles, onCheckedChange: () => onCommand("view.toggleInvisibles"), shortcut: "Mod+Shift+I" },
        sep,
        { type: "submenu", label: "Zoom", items: [c("Zoom In", "zoom.in", "Mod+="), c("Zoom Out", "zoom.out", "Mod+-"), c("Actual Size", "zoom.actual", "Mod+0"), c("Fit Width", "zoom.fit")] },
      ],
    },
    {
      label: "Help",
      items: [c("Keyboard Shortcuts", "help.shortcuts", "Mod+/"), c("What’s New", "help.whatsNew")],
    },
  ];
}

/** Shortcut reference data matching the menus above. */
export const defaultShortcutGroups = [
  { title: "Text", items: [{ label: "Bold", combo: "Mod+B" }, { label: "Italic", combo: "Mod+I" }, { label: "Underline", combo: "Mod+U" }, { label: "Strikethrough", combo: "Mod+Shift+X" }, { label: "Bigger", combo: "Mod+Shift+." }, { label: "Smaller", combo: "Mod+Shift+," }, { label: "Superscript", combo: "Mod+." }, { label: "Subscript", combo: "Mod+," }] },
  { title: "Paragraph", items: [{ label: "Align left", combo: "Mod+Shift+L" }, { label: "Centre", combo: "Mod+Shift+E" }, { label: "Align right", combo: "Mod+Shift+R" }, { label: "Justify", combo: "Mod+Shift+J" }, { label: "Bulleted list", combo: "Mod+Shift+8" }, { label: "Numbered list", combo: "Mod+Shift+7" }, { label: "Increase indent", combo: "Mod+]" }, { label: "Decrease indent", combo: "Mod+[" }] },
  { title: "Document", items: [{ label: "Save", combo: "Mod+S" }, { label: "Print", combo: "Mod+P" }, { label: "Find", combo: "Mod+F" }, { label: "Find and replace", combo: "Mod+Alt+F" }, { label: "Undo", combo: "Mod+Z" }, { label: "Redo", combo: "Mod+Shift+Z" }] },
  { title: "Insert", items: [{ label: "Link", combo: "Mod+K" }, { label: "Comment", combo: "Mod+Alt+K" }, { label: "Page break", combo: "Mod+Enter" }, { label: "Line break", combo: "Shift+Enter" }] },
  { title: "View", items: [{ label: "Zoom in", combo: "Mod+=" }, { label: "Zoom out", combo: "Mod+-" }, { label: "Actual size", combo: "Mod+0" }, { label: "Show inspector", combo: "Mod+Alt+I" }, { label: "Keyboard shortcuts", combo: "Mod+/" }] },
];
