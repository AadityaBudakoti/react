import type { ReactElement } from "react";
import { DropdownMenu, Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator, ToolbarSpacer, type MenuEntry } from "@aadi-ui/react";
import { Icons } from "../icons";

export type EditorCommand =
  | "view.menu" | "zoom.menu" | "page.add" | "insert.table" | "insert.chart" | "insert.text" | "insert.shape" | "insert.media"
  | "insert.comment" | "collaborate" | "panel.format" | "panel.document" | "format.painter" | "edit.undo" | "edit.redo";

export interface EditorToolbarProps {
  /** Called with the command id of the button pressed ("bold", "undo"…). */
  onCommand: (cmd: string) => void;
  /** Which right-side panel is open. */
  panel?: "format" | "document" | null;
  /** Format painter is armed (button shown pressed). */
  formatPainter?: boolean;
  /** Undo is available. Default true. */
  canUndo?: boolean;
  /** Redo is available. Default true. */
  canRedo?: boolean;
  /** Menus for the buttons that open one (Insert, Shape, Media, View, Zoom). */
  menus?: Partial<Record<"view" | "zoom" | "insert" | "shape" | "media" | "chart", MenuEntry[]>>;
  /** "labels" (icon over text) or "compact" (icons only). Default "labels". */
  variant?: "labels" | "compact";
  /** Extra class on the root element. */
  className?: string;
}

/**
 * The Pages toolbar: view and zoom on the left, insert tools in the middle,
 * collaboration and the Format / Document panel toggles on the right.
 */
export function EditorToolbar({ onCommand, panel = "format", formatPainter, canUndo = true, canRedo = true, menus = {}, variant = "labels", className }: EditorToolbarProps) {
  const withMenu = (key: keyof NonNullable<EditorToolbarProps["menus"]>, btn: ReactElement) =>
    menus[key] ? <DropdownMenu items={menus[key]!}>{btn}</DropdownMenu> : btn;

  return (
    <Toolbar className={className} aria-label="Document toolbar" variant={variant}>
      <ToolbarGroup label="View">
        {withMenu("view", <ToolbarButton icon={<Icons.view />} label="View" hasMenu={!!menus.view} onClick={() => !menus.view && onCommand("view.menu")} />)}
        {withMenu("zoom", <ToolbarButton icon={<Icons.zoom />} label="Zoom" hasMenu={!!menus.zoom} onClick={() => !menus.zoom && onCommand("zoom.menu")} />)}
        <ToolbarButton icon={<Icons.addPage />} label="Add Page" onClick={() => onCommand("page.add")} />
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup label="Edit">
        <ToolbarButton icon={<Icons.undo />} label="Undo" shortcut="Mod+Z" disabled={!canUndo} onClick={() => onCommand("edit.undo")} />
        <ToolbarButton icon={<Icons.redo />} label="Redo" shortcut="Mod+Shift+Z" disabled={!canRedo} onClick={() => onCommand("edit.redo")} />
        <ToolbarButton icon={<Icons.painter />} label="Format Painter" pressed={!!formatPainter} onClick={() => onCommand("format.painter")} />
      </ToolbarGroup>
      <ToolbarSpacer />
      <ToolbarGroup label="Insert">
        <ToolbarButton icon={<Icons.table />} label="Table" onClick={() => onCommand("insert.table")} />
        {withMenu("chart", <ToolbarButton icon={<Icons.chart />} label="Chart" hasMenu={!!menus.chart} onClick={() => !menus.chart && onCommand("insert.chart")} />)}
        <ToolbarButton icon={<Icons.text />} label="Text" onClick={() => onCommand("insert.text")} />
        {withMenu("shape", <ToolbarButton icon={<Icons.shape />} label="Shape" hasMenu={!!menus.shape} onClick={() => !menus.shape && onCommand("insert.shape")} />)}
        {withMenu("media", <ToolbarButton icon={<Icons.media />} label="Media" hasMenu={!!menus.media} onClick={() => !menus.media && onCommand("insert.media")} />)}
        <ToolbarButton icon={<Icons.comment />} label="Comment" shortcut="Mod+Alt+K" onClick={() => onCommand("insert.comment")} />
      </ToolbarGroup>
      <ToolbarSpacer />
      <ToolbarGroup label="Share">
        <ToolbarButton icon={<Icons.collaborate />} label="Collaborate" onClick={() => onCommand("collaborate")} />
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup label="Panels">
        <ToolbarButton icon={<Icons.brush />} label="Format" pressed={panel === "format"} onClick={() => onCommand("panel.format")} />
        <ToolbarButton icon={<Icons.sidebar />} label="Document" pressed={panel === "document"} onClick={() => onCommand("panel.document")} />
      </ToolbarGroup>
    </Toolbar>
  );
}
