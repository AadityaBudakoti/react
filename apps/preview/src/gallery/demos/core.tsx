/** Gallery demos: @aadi-ui/react (batches 1–2) and the foundations from @aadi-ui/core. */
import { useMemo, useState } from "react";
import {
  Reveal,
  Stagger,
  AnimatedNumber,
  BarChart,
  BottomSheet,
  DonutChart,
  Treemap,
  Button,
  Checkbox,
  CommandPalette,
  ContextMenu,
  Dialog,
  DropdownMenu,
  Kbd,
  MenuBar,
  NumberField,
  Popover,
  RangeSlider,
  SegmentedControl,
  Slider,
  Sparkline,
  StatCard,
  Switch,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  TiltCard,
  ToggleButton,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
  ToolbarToggleGroup,
  Tooltip,
  TooltipProvider,
  isApplePlatform,
  useToast,
  type CommandItem,
} from "@aadi-ui/react";
import { gradientPalettes, paletteToCssFallback, tones } from "@aadi-ui/core";
import type { DemoProps } from "../types";


const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 } as const;
const col = { display: "grid", gap: 12 } as const;
const muted = { margin: 0, color: "var(--lk-text-secondary)", fontSize: 14 } as const;

const I = {
  plus: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>,
  arrow: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" /></svg>,
  share: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8" /></svg>,
  heart: (on: boolean) => <svg viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.5 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.5 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" /></svg>,
  bookmark: (on: boolean) => <svg viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M6 3.5h12v17l-6-4.2-6 4.2z" /></svg>,
  bell: (on: boolean) => <svg viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 21h4" /></svg>,
  quiet: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z" /></svg>,
  loud: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" /></svg>,
  doc: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /></svg>,
  gear: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>,
  moon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /></svg>,
  bold: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" /></svg>,
  italic: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M10 5h8M6 19h8M14 5l-4 14" /></svg>,
  underline: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14" /></svg>,
  alignL: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 6h16M4 10h10M4 14h16M4 18h10" /></svg>,
  alignC: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 6h16M7 10h10M4 14h16M7 18h10" /></svg>,
  alignR: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 6h16M10 10h10M4 14h16M10 18h10" /></svg>,
  undo: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 14 4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></svg>,
};

/* ================================================================ foundations */
export function ColoursDemo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(118px, 1fr))", gap: 10, width: "100%" }}>
      {tones.map((t) => (
        <div key={t} style={{ display: "grid", gap: 6 }}>
          <Button tone={t} size="sm" magnetic={false}>{t[0]!.toUpperCase() + t.slice(1)}</Button>
          <Button tone={t} size="sm" variant="tinted" magnetic={false}>Tinted</Button>
        </div>
      ))}
    </div>
  );
}

export function GlassDemo() {
  return (
    <div style={{ ...row, justifyContent: "center", gap: 20 }}>
      <div className="lk-glass" style={{ width: 220, padding: 20, borderRadius: "var(--lk-radius-lg)", color: "var(--lk-text)" }}>
        <strong style={{ fontSize: 17 }}>Liquid glass</strong>
        <p style={{ ...muted, marginTop: 6 }}>Frosted fill, lit rim and an inner glow. Solid with Reduce Transparency.</p>
      </div>
      <div style={col}>
        <Button variant="glass" size="lg" leadingIcon={I.plus}>Add to bag</Button>
        <ToggleButton variant="glass" tone="pink" size="lg" iconOnly aria-label="Like">{(on) => I.heart(on)}</ToggleButton>
      </div>
    </div>
  );
}

export function MotionDemo() {
  const [n, setN] = useState(0);
  const tiles = ["Spring", "Stagger", "Reveal", "Morph", "Glide", "Settle"];
  return (
    <div style={{ ...col, width: "100%" }}>
      <div key={n} style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        <Stagger step={70}>
          {tiles.map((t, i) => (
            <Reveal key={t} appear scale y={18}>
              <div style={{ display: "grid", placeItems: "center", height: 84, borderRadius: 18, background: `hsl(${210 + i * 22} 80% 62%)`, color: "#fff", font: "600 16px var(--lk-font)" }}>{t}</div>
            </Reveal>
          ))}
        </Stagger>
      </div>
      <div style={row}>
        <Button size="sm" variant="tinted" onClick={() => setN((x) => x + 1)}>Replay</Button>
        <span style={muted}>Turn on Reduce Motion in settings: everything simply appears.</span>
      </div>
    </div>
  );
}

/* ================================================================ buttons */
export function ButtonDemo() {
  const [saving, setSaving] = useState(false);
  return (
    <div style={col}>
      <div style={row}>
        <Button trailingIcon={I.arrow}>Continue</Button>
        <Button variant="tinted">Tinted</Button>
        <Button variant="plain">Plain</Button>
        <Button variant="destructive" leadingIcon={I.trash}>Delete</Button>
      </div>
      <div style={row}>
        <Button size="sm">Small</Button>
        <Button size="lg">Large</Button>
        <Button iconOnly aria-label="Share" variant="tinted">{I.share}</Button>
        <Button loading={saving} loadingLabel="Saving" onClick={() => { setSaving(true); setTimeout(() => setSaving(false), 1800); }}>Save changes</Button>
        <Button disabled>Disabled</Button>
      </div>
    </div>
  );
}

export function ToggleButtonDemo() {
  return (
    <div style={row}>
      <ToggleButton variant="tinted" tone="pink" iconOnly aria-label="Like">{(on) => I.heart(on)}</ToggleButton>
      <ToggleButton variant="tinted" tone="orange" iconOnly aria-label="Bookmark">{(on) => I.bookmark(on)}</ToggleButton>
      <ToggleButton variant="tinted" tone="indigo" iconOnly aria-label="Notifications" defaultPressed>{(on) => I.bell(on)}</ToggleButton>
      <ToggleButton variant="tinted" tone="green" defaultPressed>{(on) => (on ? "Following" : "Follow")}</ToggleButton>
    </div>
  );
}

/* ================================================================ forms */
export function SwitchDemo() {
  const [wifi, setWifi] = useState(true);
  return (
    <div style={{ ...col, width: 280 }}>
      <Switch checked={wifi} onCheckedChange={setWifi}>Wi-Fi</Switch>
      <Switch defaultChecked tone="green">Bluetooth</Switch>
      <Switch tone="orange">Low Power Mode</Switch>
      <Switch disabled>Airplane Mode</Switch>
    </div>
  );
}

export function CheckboxDemo() {
  const [items, setItems] = useState({ photos: true, docs: false, music: false });
  const all = Object.values(items).every(Boolean);
  const some = Object.values(items).some(Boolean);
  return (
    <div style={{ ...col, width: 300 }}>
      <Checkbox checked={all} indeterminate={some && !all} onCheckedChange={(c) => setItems({ photos: c, docs: c, music: c })}>Back up everything</Checkbox>
      <div style={{ ...col, paddingInlineStart: 30 }}>
        <Checkbox checked={items.photos} onCheckedChange={(c) => setItems((s) => ({ ...s, photos: c }))} description="12.4 GB">Photos</Checkbox>
        <Checkbox checked={items.docs} onCheckedChange={(c) => setItems((s) => ({ ...s, docs: c }))} description="3.1 GB">Documents</Checkbox>
        <Checkbox checked={items.music} onCheckedChange={(c) => setItems((s) => ({ ...s, music: c }))} description="28 GB" tone="pink">Music</Checkbox>
      </div>
    </div>
  );
}

export function SliderDemo() {
  const [volume, setVolume] = useState(60);
  return (
    <div style={{ ...col, width: "min(420px, 100%)" }}>
      <Slider aria-label="Volume" value={volume} onValueChange={setVolume} formatValue={(v) => `${v} percent`} startAdornment={I.quiet} endAdornment={I.loud} />
      <Slider aria-label="Opacity" defaultValue={0.3} min={0} max={1} step={0.1} tone="purple" formatValue={(v) => `${Math.round(v * 100)} percent`} />
      <p style={muted}>Volume {volume}. Try ← → , Page Up/Down, Home/End.</p>
    </div>
  );
}

export function RangeSliderDemo() {
  const [range, setRange] = useState<[number, number]>([1200, 4800]);
  return (
    <div style={{ width: "min(420px, 100%)" }}>
      <RangeSlider label="Price" min={0} max={10000} step={100} value={range} onValueChange={setRange} format={(n) => `₹${n.toLocaleString("en-IN")}`} />
    </div>
  );
}

export function NumberFieldDemo() {
  const [margins, setMargins] = useState({ top: 2.5, left: 2 });
  const [copies, setCopies] = useState(1);
  return (
    <div style={row}>
      <NumberField label="Top" value={margins.top} onValueChange={(v) => setMargins((m) => ({ ...m, top: v }))} unit="cm" step={0.1} min={0} max={10} width={3} />
      <NumberField label="Left" value={margins.left} onValueChange={(v) => setMargins((m) => ({ ...m, left: v }))} unit="cm" step={0.1} min={0} max={10} width={3} />
      <NumberField label="Copies" value={copies} onValueChange={setCopies} min={1} max={99} width={2} />
    </div>
  );
}

export function SegmentedControlDemo() {
  const [view, setView] = useState("week");
  const [align, setAlign] = useState("left");
  return (
    <div style={col}>
      <SegmentedControl aria-label="Calendar view" value={view} onValueChange={setView} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "year", label: "Year" }]} />
      <SegmentedControl size="sm" iconOnly aria-label="Alignment" value={align} onValueChange={setAlign} options={[{ value: "left", label: "Left", icon: I.alignL }, { value: "center", label: "Centre", icon: I.alignC }, { value: "right", label: "Right", icon: I.alignR }]} />
    </div>
  );
}

/* ================================================================ navigation */
export function TabsDemo() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Next week"];
  return (
    <div style={{ width: "min(360px, 100%)" }}>
      <Tabs defaultValue="Mon">
        <TabList aria-label="Days of the week">
          {days.map((d) => <Tab key={d} value={d}>{d}</Tab>)}
        </TabList>
        {days.map((d) => (
          <TabPanel key={d} value={d}>
            <p style={{ ...muted, padding: "14px 4px" }}>Schedule for {d}.</p>
          </TabPanel>
        ))}
      </Tabs>
    </div>
  );
}

/* ================================================================ overlays */
export function DialogDemo() {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [details, setDetails] = useState(false);
  const { toast } = useToast();
  return (
    <div style={row}>
      <Button variant="tinted" onClick={() => setOpen(true)}>Open dialog</Button>
      <Button variant="destructive" onClick={() => setConfirm(true)}>Delete…</Button>
      <Button variant="plain" onClick={() => setDetails(true)}>Details</Button>
      {/* Rendered only while shown: the dialog mounts already open. */}
      {details && (
        <Dialog
          open
          onOpenChange={(o) => !o && setDetails(false)}
          title="Storage details"
          description="Photos 41 GB, apps 23 GB, system 18 GB."
          footer={<Button onClick={() => setDetails(false)}>Done</Button>}
        />
      )}
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Turn on cloud backup?"
        description="Your photos and files will upload when you’re on Wi-Fi and charging."
        footer={
          <>
            <Button variant="plain" onClick={() => setOpen(false)}>Not now</Button>
            <Button onClick={() => setOpen(false)}>Turn on</Button>
          </>
        }
      />
      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        dismissible={false}
        title="Delete 24 items?"
        description="This can’t be undone. Focus starts on Cancel, the safe choice."
        footer={
          <>
            <Button variant="plain" autoFocus onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { setConfirm(false); toast({ kind: "success", title: "24 items deleted" }); }}>Delete</Button>
          </>
        }
      />
    </div>
  );
}

export function BottomSheetDemo({ thumb }: DemoProps) {
  const [open, setOpen] = useState(!!thumb);
  return (
    <div style={{ display: "grid", placeItems: "center", height: "100%" }}>
      <Button variant="tinted" onClick={() => setOpen(true)}>Share…</Button>
      <BottomSheet open={open} onOpenChange={setOpen} title="Share" contained detents={[0.5, 0.92]}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, padding: "8px 4px 24px" }}>
          {["Messages", "Mail", "Notes", "Copy link", "Reminders", "Nearby", "Files", "More"].map((s, i) => (
            <button key={s} type="button" className="lk-focusable" onClick={() => setOpen(false)} style={{ display: "grid", justifyItems: "center", gap: 6, border: 0, background: "none", color: "var(--lk-text)", font: "12px var(--lk-font)" }}>
              <span aria-hidden="true" style={{ width: 54, height: 54, borderRadius: 14, background: `hsl(${i * 45} 70% 60%)` }} />
              {s}
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}

export function CommandPaletteDemo() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState("");
  const mod = isApplePlatform() ? "⌘" : "Ctrl";
  const items: CommandItem[] = [
    { id: "new-doc", label: "New document", group: "Create", shortcut: [mod, "N"], icon: I.doc, onSelect: () => setLast("New document") },
    { id: "new-folder", label: "New folder", group: "Create", keywords: ["directory"], icon: I.plus, onSelect: () => setLast("New folder") },
    { id: "share", label: "Share…", group: "Create", icon: I.share, onSelect: () => setLast("Share") },
    { id: "theme", label: "Toggle dark mode", group: "Settings", keywords: ["appearance", "night"], icon: I.moon, onSelect: () => setLast("Toggle dark mode") },
    { id: "prefs", label: "Open settings", group: "Settings", shortcut: [mod, ","], icon: I.gear, onSelect: () => setLast("Open settings") },
    { id: "sync", label: "Sync now (offline)", group: "Settings", disabled: true, onSelect: () => {} },
  ];
  return (
    <div style={col}>
      <Button variant="tinted" onClick={() => setOpen(true)}>Open command palette</Button>
      <p style={muted} aria-live="polite">{last ? `Last command: ${last}` : "Type to filter. ↑ ↓ to move, Enter to run, Esc to clear then close."}</p>
      <CommandPalette items={items} open={open} onOpenChange={setOpen} placeholder="Search commands" hotkey={false} />
    </div>
  );
}

export function PopoverDemo() {
  return (
    <div style={row}>
      <Popover
        label="Share options"
        content={
          <div style={{ ...col, padding: 14, width: 240 }}>
            <strong>Share “Q3 Report”</strong>
            <Switch defaultChecked>Anyone with the link</Switch>
            <Button size="sm" leadingIcon={I.share}>Copy link</Button>
          </div>
        }
      >
        <Button variant="tinted">Open popover</Button>
      </Popover>
    </div>
  );
}

export function TooltipDemo() {
  return (
    <TooltipProvider>
      <div style={row}>
        <Tooltip label="Bold" shortcut="Mod+B"><Button variant="tinted" tone="gray" iconOnly aria-label="Bold">{I.bold}</Button></Tooltip>
        <Tooltip label="Italic" shortcut="Mod+I"><Button variant="tinted" tone="gray" iconOnly aria-label="Italic">{I.italic}</Button></Tooltip>
        <Tooltip label="Share this document with your team" side="bottom"><Button variant="tinted">Hover or focus me</Button></Tooltip>
      </div>
    </TooltipProvider>
  );
}

/* ================================================================ menus */
export function DropdownMenuDemo() {
  const [sort, setSort] = useState("date");
  const [hidden, setHidden] = useState(false);
  const { toast } = useToast();
  return (
    <DropdownMenu
      items={[
        { label: "New Folder", shortcut: "Mod+Shift+N", onSelect: () => toast({ title: "New folder" }) },
        { label: "Get Info", shortcut: "Mod+I", onSelect: () => toast({ title: "Get info" }) },
        { type: "separator" },
        { type: "radio", value: sort, onValueChange: setSort, options: [{ value: "name", label: "Sort by Name" }, { value: "date", label: "Sort by Date" }, { value: "size", label: "Sort by Size" }] },
        { type: "separator" },
        { type: "checkbox", label: "Show Hidden Files", checked: hidden, onCheckedChange: setHidden },
        { type: "submenu", label: "Share", items: [{ label: "Mail", onSelect: () => toast({ title: "Mail" }) }, { label: "Messages", onSelect: () => toast({ title: "Messages" }) }] },
        { type: "separator" },
        { label: "Move to Trash", destructive: true, shortcut: "Mod+Backspace", onSelect: () => toast({ title: "Moved to Trash" }) },
      ]}
    >
      <Button variant="tinted" trailingIcon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m7 10 5 5 5-5" /></svg>}>Options</Button>
    </DropdownMenu>
  );
}

export function ContextMenuDemo() {
  const { toast } = useToast();
  return (
    <ContextMenu
      items={[
        { label: "Cut", shortcut: "Mod+X", onSelect: () => toast({ title: "Cut" }) },
        { label: "Copy", shortcut: "Mod+C", onSelect: () => toast({ title: "Copied" }) },
        { label: "Paste", shortcut: "Mod+V", onSelect: () => toast({ title: "Pasted" }) },
        { type: "separator" },
        { type: "submenu", label: "Format", items: [{ label: "Bold", shortcut: "Mod+B", onSelect: () => {} }, { label: "Italic", shortcut: "Mod+I", onSelect: () => {} }] },
        { type: "separator" },
        { label: "Delete", destructive: true, onSelect: () => toast({ title: "Deleted" }) },
      ]}
    >
      <div tabIndex={0} className="lk-focusable" style={{ display: "grid", placeItems: "center", width: "min(420px, 100%)", height: 160, borderRadius: 18, border: "1.5px dashed var(--lk-field-border)", color: "var(--lk-text-secondary)", fontSize: 15 }}>
        Right-click (or long-press, or Shift+F10) here
      </div>
    </ContextMenu>
  );
}

export function MenuBarDemo() {
  const { toast } = useToast();
  const say = (t: string) => () => toast({ title: t });
  return (
    <div style={{ width: "100%" }}>
      <MenuBar
        aria-label="Application"
        menus={[
          { label: "File", items: [{ label: "New", shortcut: "Mod+N", onSelect: say("New") }, { label: "Open…", shortcut: "Mod+O", onSelect: say("Open") }, { type: "separator" }, { label: "Save", shortcut: "Mod+S", onSelect: say("Saved") }] },
          { label: "Edit", items: [{ label: "Undo", shortcut: "Mod+Z", onSelect: say("Undo") }, { label: "Redo", shortcut: "Mod+Shift+Z", onSelect: say("Redo") }, { type: "separator" }, { label: "Find…", shortcut: "Mod+F", onSelect: say("Find") }] },
          { label: "View", items: [{ type: "checkbox", label: "Show Ruler", checked: true, onCheckedChange: () => {} }, { label: "Zoom In", shortcut: "Mod+=", onSelect: say("Zoom in") }] },
          { label: "Help", items: [{ label: "Keyboard Shortcuts", shortcut: "Mod+/", onSelect: say("Shortcuts") }] },
        ]}
      />
      <p style={{ ...muted, marginTop: 14 }}>Open one menu, then hover across: the others follow. ← → move between menus.</p>
    </div>
  );
}

export function ToolbarDemo() {
  const [marks, setMarks] = useState<string[]>(["bold"]);
  const [align, setAlign] = useState("left");
  const { toast } = useToast();
  return (
    <TooltipProvider>
      <Toolbar aria-label="Formatting">
        <ToolbarGroup label="History">
          <ToolbarButton icon={I.undo} label="Undo" shortcut="Mod+Z" />
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarToggleGroup aria-label="Text style" type="multiple" value={marks} onValueChange={(v) => setMarks(v as string[])} items={[{ value: "bold", label: "Bold", icon: I.bold, shortcut: "Mod+B" }, { value: "italic", label: "Italic", icon: I.italic, shortcut: "Mod+I" }, { value: "underline", label: "Underline", icon: I.underline, shortcut: "Mod+U" }]} />
        <ToolbarSeparator />
        <ToolbarToggleGroup aria-label="Alignment" type="single" value={align} onValueChange={(v) => setAlign(v as string)} items={[{ value: "left", label: "Align left", icon: I.alignL }, { value: "center", label: "Centre", icon: I.alignC }, { value: "right", label: "Align right", icon: I.alignR }]} />
        <ToolbarSeparator />
        <ToolbarGroup label="Share">
          <ToolbarButton icon={I.share} label="Share" onClick={() => toast({ title: "Share" })} />
        </ToolbarGroup>
      </Toolbar>
    </TooltipProvider>
  );
}

export function KbdDemo() {
  return (
    <div style={{ ...col, fontSize: 15 }}>
      <div style={row}><span style={{ width: 150 }}>Command palette</span><Kbd combo="Mod+K" /></div>
      <div style={row}><span style={{ width: 150 }}>Redo</span><Kbd combo="Mod+Shift+Z" /></div>
      <div style={row}><span style={{ width: 150 }}>Delete</span><Kbd combo="Mod+Backspace" /></div>
      <p style={muted}>Mod shows ⌘ on Apple devices and Ctrl elsewhere; screen readers hear the key names.</p>
    </div>
  );
}

/* ================================================================ data */
export function StatCardDemo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, width: "100%" }}>
      <StatCard label="Revenue" value={4821390} locale="en-IN" format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }} delta={12.4} trend={[120, 132, 128, 150, 170, 165, 188, 210]} />
      <StatCard label="Errors per hour" value={37} delta={-18} positiveIsGood={false} deltaLabel="lower is better" trend={[80, 72, 75, 60, null, null, 44, 37]} />
      <StatCard label="Active users" value={1284000} format={{ notation: "compact", maximumFractionDigits: 1 }} delta={-3.2} trend={[1400, 1350, 1310, 1290, 1284]} />
    </div>
  );
}

export function SparklineDemo() {
  const cell = { display: "grid", gap: 6, width: 150 } as const;
  return (
    <div style={{ ...row, gap: 20 }}>
      <div style={cell}><span style={muted}>Normal</span><Sparkline data={[3, 5, 4, 8, 7, 10, 12]} /></div>
      <div style={cell}><span style={muted}>With gaps</span><Sparkline data={[3, 5, null, null, 7, 10, 9]} tone="purple" /></div>
      <div style={cell}><span style={muted}>Negative</span><Sparkline data={[2, -1, -4, -2, 1, 3]} tone="orange" /></div>
      <div style={cell}><span style={muted}>Flat</span><Sparkline data={[5, 5, 5, 5]} tone="gray" /></div>
    </div>
  );
}

export function BarChartDemo() {
  const base = [
    { label: "Jan", value: 42 as number | null }, { label: "Feb", value: 58 }, { label: "Mar", value: 51 }, { label: "Apr", value: 74 },
    { label: "May", value: 66 }, { label: "Jun", value: 88 }, { label: "Jul", value: null }, { label: "Aug", value: 95 },
  ];
  const [data, setData] = useState(base);
  return (
    <div style={{ ...col, width: "100%" }}>
      <BarChart title="Monthly sales" data={data} unit="units" tone="blue" />
      <div style={row}>
        <Button size="sm" variant="tinted" onClick={() => setData((d) => d.map((x) => ({ ...x, value: x.value === null ? null : Math.round(20 + Math.random() * 80) })))}>Shuffle</Button>
        <Button size="sm" variant="plain" onClick={() => setData(base)}>Reset</Button>
      </div>
    </div>
  );
}

export function GroupedBarChartDemo() {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  const make = () =>
    months.map((m, i) => ({
      id: m,
      label: m,
      values: [2400 + ((i * 431) % 900), 2000 + ((i * 277) % 600), i === 3 ? null : 900 + ((i * 191) % 700)],
    }));
  const [data, setData] = useState(make);
  const [next, setNext] = useState(0);
  const extra = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return (
    <div style={{ ...col, width: "100%" }}>
      <BarChart
        title="Requests by client"
        series={[
          { label: "Web", tone: "indigo" },
          { label: "Mobile", tone: "teal" },
          { label: "API", tone: "orange" },
        ]}
        data={data}
        unit="requests"
        formatValue={(v) => `${v.toLocaleString()} req`}
        height={280}
      />
      <div style={row}>
        <Button
          size="sm"
          variant="tinted"
          disabled={next >= extra.length}
          onClick={() => {
            const m = extra[next]!;
            setNext((n) => n + 1);
            setData((d) => [...d.slice(1), { id: m, label: m, values: [2000 + Math.round(Math.random() * 1400), 1500 + Math.round(Math.random() * 1000), 600 + Math.round(Math.random() * 900)] }]);
          }}
        >
          Add next month
        </Button>
        <Button size="sm" variant="plain" onClick={() => { setData(make()); setNext(0); }}>Reset</Button>
      </div>
    </div>
  );
}

export function DonutChartDemo() {
  const base = [
    { id: "compute", label: "Compute", value: 5240, tone: "indigo" as const },
    { id: "storage", label: "Storage", value: 3120, tone: "teal" as const },
    { id: "network", label: "Network", value: 1980, tone: "yellow" as const },
    { id: "support", label: "Support", value: 1950, tone: "pink" as const },
  ];
  const [data, setData] = useState(base);
  const money = (v: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v);
  return (
    <div style={{ ...col, width: "100%", justifyItems: "start" }}>
      <DonutChart title="Monthly spend by category" centerLabel="Total spend" data={data} formatValue={money} />
      <div style={row}>
        <Button size="sm" variant="tinted" onClick={() => setData((d) => d.map((x) => ({ ...x, value: Math.round(500 + Math.random() * 5000) })))}>Shuffle</Button>
        <Button size="sm" variant="tinted" onClick={() => setData((d) => d.map((x, i) => ({ ...x, value: i === 0 ? 9000 : i === 1 ? 40 : x.value })))}>Tiny share</Button>
        <Button size="sm" variant="tinted" onClick={() => setData((d) => d.map((x, i) => ({ ...x, value: i === 0 ? 4000 : 0 })))}>One part</Button>
        <Button size="sm" variant="tinted" onClick={() => setData((d) => d.map((x) => ({ ...x, value: 0 })))}>Empty</Button>
        <Button size="sm" variant="plain" onClick={() => setData(base)}>Reset</Button>
      </div>
    </div>
  );
}

function demoBytes(b: number) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = Math.max(0, b);
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${i === 0 ? Math.round(v) : v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2)} ${units[i]}`;
}

/* ---- Treemap: a made-up disk ---- */
type TmNode = { id?: string; label: string; value?: number; category?: string; children?: TmNode[] };
const TM_CATS = [
  { id: "video", label: "Videos", tone: "purple" as const },
  { id: "image", label: "Pictures", tone: "pink" as const },
  { id: "audio", label: "Music", tone: "red" as const },
  { id: "code", label: "Code and build output", tone: "blue" as const },
  { id: "app", label: "Apps and games", tone: "green" as const },
  { id: "archive", label: "Archives and installers", tone: "orange" as const },
  { id: "doc", label: "Documents", tone: "teal" as const },
  { id: "system", label: "System", tone: "indigo" as const },
];
function tmRand(seed: number) {
  let x = seed;
  return () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
function tmFiles(rnd: () => number, n: number, cat: string, ext: string, base: number, prefix: string): TmNode[] {
  return Array.from({ length: n }, (_, i) => ({ label: `${prefix}-${String(i + 1).padStart(2, "0")}.${ext}`, value: Math.round(base * (0.15 + rnd() ** 2 * 3)), category: cat }));
}
function tmDisk(grow: number): TmNode {
  const r = tmRand(7);
  const MB = 1024 ** 2;
  const GB = 1024 ** 3;
  const project = (name: string, code: number, build: number, kind: string): TmNode => ({
    label: name,
    children: [
      { label: kind, children: tmFiles(r, 30, "code", "bin", build / 30, "chunk") },
      { label: "src", children: tmFiles(r, 24, "code", "ts", code / 24, "module") },
      { label: "assets", children: tmFiles(r, 8, "image", "png", code / 6, "sprite") },
    ],
  });
  return {
    label: "Local Disk (C:)",
    children: [
      {
        label: "Users",
        children: [
          {
            label: "you",
            children: [
              { label: "Videos", children: [{ label: "Holiday 2026", children: tmFiles(r, 14, "video", "mp4", 1.1 * GB, "clip") }, ...tmFiles(r, 9, "video", "mkv", 2.2 * GB * grow, "recording")] },
              { label: "Pictures", children: [{ label: "Camera Roll", children: tmFiles(r, 60, "image", "jpg", 6 * MB, "IMG") }, { label: "Screenshots", children: tmFiles(r, 40, "image", "png", 1.4 * MB, "Screenshot") }] },
              { label: "Music", children: tmFiles(r, 36, "audio", "flac", 38 * MB, "track") },
              { label: "Projects", children: [project("game-prototype", 220 * MB, 6.8 * GB, "target"), project("weather-dashboard", 90 * MB, 1.3 * GB, "node_modules"), project("ml-notebooks", 140 * MB, 3.6 * GB, ".venv"), project("notes-web", 40 * MB, 640 * MB, "node_modules")] },
              { label: "Downloads", children: [...tmFiles(r, 12, "archive", "zip", 420 * MB, "archive"), ...tmFiles(r, 10, "archive", "exe", 160 * MB, "setup"), ...tmFiles(r, 20, "doc", "pdf", 9 * MB, "report")] },
              { label: "Documents", children: tmFiles(r, 50, "doc", "docx", 3 * MB, "notes") },
              { label: "AppData", children: [{ label: "Local", children: [{ label: "Temp", children: tmFiles(r, 40, "system", "tmp", 24 * MB, "~tmp") }, { label: "Browser cache", children: tmFiles(r, 30, "system", "dat", 45 * MB, "cache") }] }, { label: "Roaming", children: tmFiles(r, 20, "app", "dat", 30 * MB, "profile") }] },
            ],
          },
        ],
      },
      { label: "Windows", children: [{ label: "System32", children: tmFiles(r, 40, "system", "dll", 160 * MB, "lib") }, { label: "WinSxS", children: tmFiles(r, 30, "system", "cab", 260 * MB, "pkg") }, { label: "pagefile.sys", value: 12 * GB, category: "system" }] },
      { label: "Program Files", children: [{ label: "Office", children: tmFiles(r, 20, "app", "dll", 110 * MB, "office") }, { label: "Photo Editor", children: tmFiles(r, 14, "app", "dll", 120 * MB, "editor") }, { label: "Browser", children: tmFiles(r, 12, "app", "dll", 40 * MB, "browser") }] },
      { label: "Games", children: [{ label: "Space Racer", children: tmFiles(r, 18, "app", "pak", 1.4 * GB, "data") }, { label: "Puzzle Garden", children: tmFiles(r, 10, "app", "pak", 380 * MB, "level") }] },
      { label: "hiberfil.sys", value: 6.4 * GB, category: "system" },
    ],
  };
}

export function TreemapDemo() {
  const { toast } = useToast();
  const [grow, setGrow] = useState(1);
  const [empty, setEmpty] = useState(false);
  const [depth, setDepth] = useState<"1" | "2">("2");
  const [path, setPath] = useState<string[]>([]);
  const data = useMemo(() => (empty ? { label: "Empty drive", children: [] } : tmDisk(grow)), [grow, empty]);
  return (
    <div style={{ ...col, width: "100%" }}>
      <Treemap
        title="Space used on Local Disk (C:)"
        data={data}
        categories={TM_CATS}
        formatValue={demoBytes}
        depth={depth === "2" ? 2 : 1}
        height={340}
        path={path}
        onPathChange={setPath}
        renderDetail={(node) => (
          <Button size="sm" variant="tinted" onClick={() => toast({ title: `Would show “${node.label}” in File Explorer` })}>
            Show in folder
          </Button>
        )}
      />
      <div style={row}>
        <SegmentedControl size="sm" aria-label="Levels shown" value={depth} onValueChange={(v) => setDepth(v as "1" | "2")} options={[{ value: "1", label: "1 level" }, { value: "2", label: "2 levels" }]} />
        <Button size="sm" variant="tinted" onClick={() => setPath(["Users", "you", "Projects"])}>Jump to Projects</Button>
        <Button size="sm" variant="tinted" onClick={() => setGrow((g) => (g === 1 ? 3.5 : 1))}>{grow === 1 ? "Recordings grow" : "Recordings shrink"}</Button>
        <Button size="sm" variant="tinted" onClick={() => setEmpty((e) => !e)}>{empty ? "Fill" : "Empty"}</Button>
      </div>
    </div>
  );
}

export function AnimatedNumberDemo() {
  const [bytes, setBytes] = useState(812 * 1024 ** 2);
  const [count, setCount] = useState(1284);
  return (
    <div style={col}>
      <p style={{ margin: 0, fontSize: 40, fontWeight: 750, letterSpacing: "-0.03em" }}>
        <AnimatedNumber value={bytes} format={demoBytes} animateOnMount />
      </p>
      <p style={{ margin: 0, fontSize: 17, color: "var(--lk-text-secondary)" }}>
        <AnimatedNumber value={count} /> files
      </p>
      <div style={row}>
        <Button size="sm" variant="tinted" onClick={() => { setBytes((b) => b + 1.7 * 1024 ** 3); setCount((c) => c + 8421); }}>Add 1.7 GB</Button>
        <Button size="sm" variant="tinted" onClick={() => { setBytes(0); setCount(0); }}>Clear</Button>
      </div>
    </div>
  );
}

/* ================================================================ cards */
export function TiltCardDemo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 22, width: "100%" }}>
      {["Glass", "Depth", "Restraint"].map((t) => (
        <TiltCard key={t}>
          <div style={{ padding: 22, minHeight: 190, display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-start" }}>
            <p style={{ ...muted, fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>{t}</p>
            <h3 style={{ margin: "0 0 auto", fontSize: 19, lineHeight: 1.25 }}>A lit rim and an inner glow make it read as thick glass.</h3>
            <Button size="sm">Details</Button>
          </div>
        </TiltCard>
      ))}
    </div>
  );
}

/* ================================================================ feedback */
export function ToastDemo() {
  const { toast } = useToast();
  return (
    <div style={row}>
      <Button variant="tinted" tone="green" onClick={() => toast({ kind: "success", title: "Saved", description: "Your changes are live." })}>Success</Button>
      <Button variant="tinted" tone="red" onClick={() => toast({ kind: "error", title: "Couldn’t connect", description: "Check your connection and try again." })}>Error</Button>
      <Button variant="tinted" tone="gray" onClick={() => toast({ title: "Message archived", action: { label: "Undo", onClick: () => toast({ kind: "success", title: "Restored" }) } })}>With Undo</Button>
      <Button
        variant="tinted"
        tone="indigo"
        onClick={() => {
          toast({ id: "upload", title: "Uploading photo…", duration: Infinity });
          setTimeout(() => toast({ id: "upload", kind: "success", title: "Photo uploaded" }), 2200);
        }}
      >
        Updates in place
      </Button>
    </div>
  );
}
