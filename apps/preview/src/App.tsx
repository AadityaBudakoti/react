import { useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  BarChart,
  Button,
  Checkbox,
  CommandPalette,
  Dialog,
  LibProvider,
  Slider,
  Sparkline,
  StatCard,
  Switch,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  TiltCard,
  ToastProvider,
  ToggleButton,
  WebGLGate,
  isApplePlatform,
  useToast,
  type CommandItem,
  type ReducedMotionSetting,
} from "@aadi-ui/react";
import { BarChart3D, GradientHero, GradientPlane, ModelViewer, Panel3D, ParticleText } from "@aadi-ui/react-three";
import { gradientPalettes, paletteToCssFallback, tones, type Tone } from "@aadi-ui/core";
import { makeDemoModelUrl } from "./model";
import { EditorDemo } from "./EditorDemo";
import { ReviewDemo } from "./ReviewDemo";
import { CollabDemo } from "./CollabDemo";
import { SocialDemo } from "./SocialDemo";
import { CallsDemo } from "./CallsDemo";
import { ShopDemo } from "./ShopDemo";
import { DatingDemo } from "./DatingDemo";
import { Section, Checks } from "./pv-ui";
import "./editor-demo.css";

export type Theme = "system" | "light" | "dark";

// ?only=chart,model renders just those sections (handy for testing one piece).
const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
const only = params.get("only")?.split(",");
const show = (id: string) => !only || only.includes(id);

// ---------------------------------------------------------------- icons
const I = {
  plus: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>,
  arrow: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" /></svg>,
  heart: (on: boolean) => (
    <svg viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.5 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.5 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" /></svg>
  ),
  bookmark: (on: boolean) => (
    <svg viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M6 3.5h12v17l-6-4.2-6 4.2z" /></svg>
  ),
  bell: (on: boolean) => (
    <svg viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 21h4" /></svg>
  ),
  quiet: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z" /></svg>,
  loud: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" /></svg>,
  doc: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /></svg>,
  gear: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>,
  moon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /></svg>,
  share: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8" /></svg>,
};

// ---------------------------------------------------------------- layout helpers
function Control<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <label className="pv-control">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

// ---------------------------------------------------------------- app
export function App() {
  const [theme, setTheme] = useState<Theme>("system");
  const [motion, setMotion] = useState<ReducedMotionSetting>("user");
  const [transparency, setTransparency] = useState<"normal" | "reduce">("normal");
  const [webgl, setWebgl] = useState<"auto" | "off">("auto");
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  const [pageView, setPageView] = useState<"dating" | "shop" | "calls" | "social" | "collab" | "review" | "editor" | "components">(
    only || params.get("view") === "components" ? "components" : params.get("view") === "editor" ? "editor" : params.get("view") === "review" ? "review" : params.get("view") === "collab" ? "collab" : params.get("view") === "social" ? "social" : params.get("view") === "calls" ? "calls" : params.get("view") === "shop" ? "shop" : "dating",
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-lk-theme");
    else root.setAttribute("data-lk-theme", theme);
    if (transparency === "reduce") root.setAttribute("data-lk-transparency", "reduce");
    else root.removeAttribute("data-lk-transparency");
    root.dir = dir;
  }, [theme, transparency, dir]);

  return (
    <LibProvider reducedMotion={motion} webgl={webgl}>
      <ToastProvider>
        <div className="pv-bar lk-glass" role="region" aria-label="Preview settings">
          <strong className="pv-bar__title">Batch 6 · Preview</strong>
          <div className="pv-bar__controls">
            <Control label="Page" value={pageView} onChange={setPageView} options={[["dating", "Dating (6a–6c)"], ["shop", "Commerce (5a–5c)"], ["calls", "Calls & 3D showpieces (4c)"], ["social", "Social: feed, stories, messaging (4ab)"], ["collab", "Collaboration, Files & Mobile (3c)"], ["review", "Review, Insert & Layout (3b)"], ["editor", "Editor kit (3a)"], ["components", "All components"]]} />
            <Control label="Theme" value={theme} onChange={setTheme} options={[["system", "System"], ["light", "Light"], ["dark", "Dark"]]} />
            <Control label="Motion" value={motion} onChange={setMotion} options={[["user", "System"], ["always", "Reduced"], ["never", "Full"]]} />
            <Control label="Transparency" value={transparency} onChange={setTransparency} options={[["normal", "Normal"], ["reduce", "Reduced"]]} />
            <Control label="WebGL" value={webgl} onChange={setWebgl} options={[["auto", "On"], ["off", "Off (fallback)"]]} />
            <Control label="Direction" value={dir} onChange={setDir} options={[["ltr", "LTR"], ["rtl", "RTL"]]} />
          </div>
        </div>
        {pageView === "dating" ? (
          <main className="pv-main pv-main--wide">
            <h1 className="lk-sr-only">Dating preview</h1>
            <DatingDemo />
          </main>
        ) : pageView === "shop" ? (
          <main className="pv-main pv-main--wide">
            <h1 className="lk-sr-only">Commerce preview</h1>
            <ShopDemo />
          </main>
        ) : pageView === "calls" ? (
          <main className="pv-main pv-main--wide">
            <h1 className="lk-sr-only">Calls and 3D showpieces preview</h1>
            <CallsDemo />
          </main>
        ) : pageView === "social" ? (
          <main className="pv-main pv-main--wide">
            <h1 className="lk-sr-only">Social components preview</h1>
            <SocialDemo />
          </main>
        ) : pageView === "collab" ? (
          <main className="pv-main pv-main--wide">
            <h1 className="lk-sr-only">Collaboration, files and mobile preview</h1>
            <CollabDemo />
          </main>
        ) : pageView === "review" ? (
          <main className="pv-main pv-main--wide">
            <h1 className="lk-sr-only">Review, insert and layout preview</h1>
            <ReviewDemo />
            <ReviewNotes />
          </main>
        ) : pageView === "editor" ? (
          <main className="pv-main pv-main--wide">
            <h1 className="lk-sr-only">Editor kit preview</h1>
            <EditorDemo />
          </main>
        ) : (
        <main className="pv-main">
          {show("hero") && <Hero />}
          {show("buttons") && <ButtonsSection />}
          {show("tabs") && <TabsSection />}
          {show("controls") && <ControlsSection />}
          {show("overlays") && <OverlaysSection />}
          {show("stats") && <StatsSection />}
          {show("particles") && <ParticleSection />}
          {show("chart") && <ChartSection />}
          {show("model") && <ModelSection />}
          {show("panel") && <PanelSection theme={theme} />}
          {show("tilt") && <TiltSection />}
          <footer className="pv-footer">Working names, unreleased. Nothing here is committed yet.</footer>
        </main>
        )}
      </ToastProvider>
    </LibProvider>
  );
}

// ---------------------------------------------------------------- showcase pages (used by the gallery)
export type ShowcaseView = "dating" | "shop" | "calls" | "social" | "collab" | "review" | "editor" | "components";

/** One full demo page, without the old settings bar. Theme and motion come from the gallery. */
export function ShowcasePage({ view, theme }: { view: ShowcaseView; theme: Theme }) {
  if (view === "dating") return <DatingDemo />;
  if (view === "shop") return <ShopDemo />;
  if (view === "calls") return <CallsDemo />;
  if (view === "social") return <SocialDemo />;
  if (view === "collab") return <CollabDemo />;
  if (view === "review") return <><ReviewDemo /><ReviewNotes /></>;
  if (view === "editor") return <EditorDemo />;
  return (
    <>
      <Hero />
      <ButtonsSection />
      <TabsSection />
      <ControlsSection />
      <OverlaysSection />
      <StatsSection />
      <ParticleSection />
      <ChartSection />
      <ModelSection />
      <PanelSection theme={theme} />
      <TiltSection />
    </>
  );
}

// ---------------------------------------------------------------- sections
function Hero() {
  const [status, setStatus] = useState("starting");
  return (
    <GradientHero palette="aurora" className="pv-hero" onStatusChange={setStatus}>
      <div className="pv-hero__inner">
        <p className="pv-eyebrow">Batches 1–2</p>
        <h1>Everything, in motion.</h1>
        <p className="pv-lede">Ten colours, toggles, magnetic buttons, form controls, overlays, data and four new 3D pieces.</p>
        <div className="pv-row pv-row--center">
          <Button size="lg" trailingIcon={I.arrow}>Get started</Button>
          <Button size="lg" variant="glass">Learn more</Button>
        </div>
        <p className="pv-status" aria-live="polite">Renderer: <b>{status}</b></p>
      </div>
    </GradientHero>
  );
}

function ButtonsSection() {
  const [saving, setSaving] = useState(false);
  return (
    <Section id="buttons" title="Button" badge="Updated" note="Ten system colours, toggle buttons, richer glass, and magnetic hover on standalone buttons.">
      <div className="pv-stage">
        <p className="pv-muted">Every colour, filled and tinted. Each text/background pair passes WCAG AA (4.5:1) in light and dark. Yellow and orange use dark text: white on them only passes once they turn brown.</p>
        <div className="pv-tones">
          {tones.map((t: Tone) => (
            <div key={t} className="pv-tone">
              <Button tone={t} size="sm" magnetic={false}>{t[0]!.toUpperCase() + t.slice(1)}</Button>
              <Button tone={t} size="sm" variant="tinted" magnetic={false}>Tinted</Button>
            </div>
          ))}
        </div>
      </div>
      <div className="pv-stage">
        <p className="pv-muted">Toggles: outline when off, filled with a spring pop when on. Each keeps one label (“Like”) and announces its on/off state.</p>
        <div className="pv-row">
          <ToggleButton variant="tinted" tone="pink" iconOnly aria-label="Like">{(on) => I.heart(on)}</ToggleButton>
          <ToggleButton variant="tinted" tone="orange" iconOnly aria-label="Bookmark">{(on) => I.bookmark(on)}</ToggleButton>
          <ToggleButton variant="tinted" tone="indigo" iconOnly aria-label="Notifications">{(on) => I.bell(on)}</ToggleButton>
          <ToggleButton variant="tinted" tone="green" defaultPressed>{(on) => (on ? "Following" : "Follow")}</ToggleButton>
          <span className="pv-muted">Hover with a mouse: standalone buttons lean toward the cursor (max 6px).</span>
        </div>
      </div>
      <div className="pv-stage pv-stage--photo" style={{ background: paletteToCssFallback(gradientPalettes.dusk) }}>
        <p className="pv-muted pv-muted--light">Glass: frosted, with a lit rim and inner glow. For use over photos, video, maps and gradients.</p>
        <div className="pv-row">
          <Button variant="glass" size="lg">Glass</Button>
          <Button variant="glass" size="lg" leadingIcon={I.plus}>Add to bag</Button>
          <ToggleButton variant="glass" tone="pink" size="lg" iconOnly aria-label="Like">{(on) => I.heart(on)}</ToggleButton>
          <Button variant="glass" size="lg" iconOnly aria-label="Share">{I.share}</Button>
          <Button size="lg">Continue</Button>
        </div>
      </div>
      <div className="pv-stage">
        <div className="pv-row">
          <Button loading={saving} loadingLabel="Saving" onClick={() => { setSaving(true); window.setTimeout(() => setSaving(false), 1800); }}>Save changes</Button>
          <Button variant="destructive" leadingIcon={I.trash}>Delete</Button>
          <Button variant="plain">Plain (never magnetic)</Button>
          <Button disabled>Disabled</Button>
        </div>
      </div>
      <Checks
        items={[
          "Colours generated by a script that checks contrast, not tuned by eye",
          "Dark mode gets its own tuned set, not the light colours reused",
          "Toggle state via aria-pressed; the label stays constant",
          "Pop animation only when turning on, never under reduced motion",
          "Magnetic pull measured from the resting position (no drift or jitter)",
          "Magnetic off for block and plain buttons, touch screens, reduced motion, disabled and loading",
          "Magnetic settles back on scroll, resize and window switch",
          "Glass hover gets more opaque, never more see-through",
          "Glass rim and glow drop out cleanly in High Contrast mode",
        ]}
      />
    </Section>
  );
}

function TabsSection() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Next week"];
  return (
    <Section id="tabs" title="Tabs" badge="Updated" note="Overflow is now obvious: edge fades plus arrow buttons on devices with a mouse.">
      <div className="pv-stage">
        <div style={{ maxWidth: 360 }}>
          <Tabs defaultValue="Mon">
            <TabList aria-label="Days of the week">
              {days.map((d) => <Tab key={d} value={d}>{d}</Tab>)}
            </TabList>
            {days.map((d) => <TabPanel key={d} value={d}><p className="pv-panel">Schedule for {d}.</p></TabPanel>)}
          </Tabs>
        </div>
      </div>
      <Checks
        items={[
          "Arrows appear only on the side that has hidden tabs",
          "Arrows only with a mouse/trackpad; touch users swipe",
          "Arrows are out of the tab order: keyboard users already use ← →",
          "Arrows mirror in right-to-left layouts",
          "Tab rows used as filters (no panels) no longer point at missing ids",
        ]}
      />
    </Section>
  );
}

function ControlsSection() {
  const [wifi, setWifi] = useState(true);
  const [items, setItems] = useState({ photos: true, docs: false, music: false });
  const all = Object.values(items).every(Boolean);
  const some = Object.values(items).some(Boolean);
  const [volume, setVolume] = useState(60);
  const [committed, setCommitted] = useState(60);
  const [submitted, setSubmitted] = useState<string>("");

  return (
    <Section id="controls" title="Switch, Checkbox, Slider" badge="New" note="Form controls with spring physics, built on native inputs where possible.">
      <div className="pv-stage pv-grid-2">
        <div className="pv-list">
          <Switch checked={wifi} onCheckedChange={setWifi}>Wi-Fi</Switch>
          <Switch defaultChecked tone="blue">Bluetooth</Switch>
          <Switch tone="orange">Low Power Mode</Switch>
          <Switch disabled>Airplane Mode (disabled)</Switch>
          <Switch aria-label="Sound" tone="indigo" />
        </div>
        <div className="pv-list">
          <Checkbox checked={all} indeterminate={some && !all} onCheckedChange={(c) => setItems({ photos: c, docs: c, music: c })}>
            Back up everything
          </Checkbox>
          <div className="pv-indent">
            <Checkbox checked={items.photos} onCheckedChange={(c) => setItems((s) => ({ ...s, photos: c }))} description="12.4 GB">Photos</Checkbox>
            <Checkbox checked={items.docs} onCheckedChange={(c) => setItems((s) => ({ ...s, docs: c }))} description="3.1 GB">Documents</Checkbox>
            <Checkbox checked={items.music} onCheckedChange={(c) => setItems((s) => ({ ...s, music: c }))} description="28 GB" tone="pink">Music</Checkbox>
          </div>
          <Checkbox disabled>Disabled</Checkbox>
        </div>
      </div>
      <div className="pv-stage">
        <Slider
          aria-label="Volume"
          value={volume}
          onValueChange={setVolume}
          onValueCommit={setCommitted}
          formatValue={(v) => `${v} percent`}
          startAdornment={I.quiet}
          endAdornment={I.loud}
        />
        <p className="pv-muted">Value {volume} · committed on release: {committed}. Try arrow keys, Page Up/Down, Home/End.</p>
        <Slider aria-label="Opacity" defaultValue={0.3} min={0} max={1} step={0.1} tone="purple" formatValue={(v) => `${Math.round(v * 100)} percent`} />
        <Slider aria-label="Disabled example" defaultValue={40} disabled />
      </div>
      <form
        className="pv-stage"
        onSubmit={(e) => {
          e.preventDefault();
          const data = Array.from(new FormData(e.currentTarget).entries()).map(([k, v]) => `${k}=${v}`).join("&");
          setSubmitted(data || "(nothing)");
        }}
        onReset={() => setSubmitted("")}
      >
        <p className="pv-muted">Inside a real form: submit sends the values; Reset restores defaults (React inputs usually ignore this).</p>
        <div className="pv-row">
          <Switch name="newsletter" defaultChecked>Newsletter</Switch>
          <Checkbox name="terms" value="accepted" required>I accept the terms</Checkbox>
          <div style={{ flex: "1 1 200px" }}><Slider name="budget" aria-label="Budget" defaultValue={50} /></div>
        </div>
        <div className="pv-row">
          <Button type="submit" variant="tinted">Submit</Button>
          <Button type="reset" variant="plain">Reset</Button>
          <code className="pv-code" aria-live="polite">{submitted}</code>
        </div>
      </form>
      <Checks
        items={[
          "Switch: role=switch with aria-checked; the label is clickable",
          "Switch thumb moves by layout animation, so RTL just works",
          "Switch thumb stretches while pressed, like iOS",
          "Switch submits with forms (hidden input when on) and restores on form reset",
          "Off-track matches Apple (below 3:1); users with “Increase contrast” get a track that passes",
          "Checkbox: real <input>, so required, autofill, label clicks and forms work",
          "Indeterminate (“some selected”) state with its own dash animation",
          "Unchecked box has a 3:1 border so it can be found",
          "Slider: native range, so keyboard, touch, RTL and screen readers behave natively",
          "Slider speaks “60 percent”, not just “60”",
          "Float steps snap cleanly (0.3, never 0.30000000000000004)",
          "onValueCommit fires once on release: save there, not on every move",
          "Vertical swipes on a slider still scroll the page on phones",
        ]}
      />
    </Section>
  );
}

function OverlaysSection() {
  const [dialog, setDialog] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [palette, setPalette] = useState(false);
  const [last, setLast] = useState("");
  const { toast } = useToast();
  const uploadN = useRef(0);
  const mod = isApplePlatform() ? "⌘" : "Ctrl";

  const commands: CommandItem[] = [
    { id: "new-doc", label: "New document", group: "Create", shortcut: [mod, "N"], icon: I.doc, onSelect: () => setLast("New document") },
    { id: "new-folder", label: "New folder", group: "Create", keywords: ["directory"], icon: I.plus, onSelect: () => setLast("New folder") },
    { id: "share", label: "Share…", group: "Create", icon: I.share, onSelect: () => setLast("Share") },
    { id: "theme", label: "Toggle dark mode", group: "Settings", keywords: ["appearance", "night"], icon: I.moon, onSelect: () => setLast("Toggle dark mode") },
    { id: "prefs", label: "Open settings", group: "Settings", shortcut: [mod, ","], icon: I.gear, keywords: ["preferences"], onSelect: () => setLast("Open settings") },
    { id: "sync", label: "Sync now (offline)", group: "Settings", disabled: true, onSelect: () => {} },
    { id: "delete", label: "Delete everything", group: "Danger", icon: I.trash, onSelect: () => setConfirm(true) },
  ];

  return (
    <Section id="overlays" title="Dialog, Sheet, Toast, Command Palette" badge="New" note="Built on the native <dialog>: focus is trapped, the page is inert, Esc works.">
      <div className="pv-stage">
        <div className="pv-row">
          <Button variant="tinted" onClick={() => setDialog(true)}>Open dialog</Button>
          <Button variant="destructive" onClick={() => setConfirm(true)}>Delete…</Button>
          <Button variant="tinted" onClick={() => setSheet(true)}>Open sheet</Button>
          <Button variant="tinted" onClick={() => setPalette(true)}>Command palette <kbd className="pv-kbd">{mod} K</kbd></Button>
        </div>
        <div className="pv-row">
          <Button variant="tinted" tone="green" onClick={() => toast({ kind: "success", title: "Saved", description: "Your changes are live." })}>Success toast</Button>
          <Button variant="tinted" tone="red" onClick={() => toast({ kind: "error", title: "Couldn’t connect", description: "Check your connection and try again." })}>Error toast</Button>
          <Button variant="tinted" tone="gray" onClick={() => toast({ title: "Message archived", action: { label: "Undo", onClick: () => toast({ kind: "success", title: "Restored" }) } })}>
            Toast with Undo
          </Button>
          <Button
            variant="tinted"
            tone="indigo"
            onClick={() => {
              const id = `upload-${++uploadN.current}`;
              toast({ id, title: "Uploading photo…", duration: Infinity });
              window.setTimeout(() => toast({ id, kind: "success", title: "Photo uploaded" }), 2200);
            }}
          >
            Upload (updates in place)
          </Button>
        </div>
        {last && <p className="pv-muted" aria-live="polite">Last command: {last}</p>}
      </div>

      <Dialog
        open={dialog}
        onOpenChange={setDialog}
        title="Turn on cloud backup?"
        description="Your photos and files will upload when you’re on Wi-Fi and charging."
        footer={
          <>
            <Button variant="plain" onClick={() => setDialog(false)}>Not now</Button>
            <Button onClick={() => setDialog(false)}>Turn on</Button>
          </>
        }
      >
        <p className="pv-panel">Esc, the backdrop, or a button closes it. Selecting this text and releasing the mouse outside does <b>not</b>.</p>
      </Dialog>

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

      <Dialog
        open={sheet}
        onOpenChange={setSheet}
        variant="sheet"
        title="Share"
        description="Drag the handle down, press Esc, or tap outside to close."
        footer={<Button block onClick={() => setSheet(false)}>Done</Button>}
      >
        <div className="pv-share">
          {["Messages", "Mail", "Notes", "Copy link", "Reminders", "Nearby"].map((s) => (
            <button key={s} type="button" className="pv-share__item lk-focusable" onClick={() => { setSheet(false); toast({ title: `Shared via ${s}` }); }}>
              <span aria-hidden="true" />
              {s}
            </button>
          ))}
        </div>
      </Dialog>

      <CommandPalette items={commands} open={palette} onOpenChange={setPalette} placeholder="Search commands" />

      <Checks
        items={[
          "Dialog: native top layer; the page behind is inert to mouse, keyboard and screen readers",
          "Focus moves in on open and returns to the trigger on close",
          "Destructive confirms start focus on Cancel; required decisions ignore Esc/backdrop",
          "Drag-selecting from inside to outside does not close",
          "Page scroll locked without the layout jumping sideways",
          "Nested dialogs share one scroll lock; unmounting mid-open unlocks",
          "Sheet: drag only from the handle, so scrolling content inside still works",
          "Sheet clears the iPhone home indicator (safe area)",
          "Toast: announced via persistent live regions (errors interrupt, others wait)",
          "Toast timers pause on hover, focus and when the tab is hidden",
          "Toasts with an action never auto-dismiss (time to press Undo)",
          "Same id updates a toast in place instead of stacking duplicates",
          "Swipe a toast sideways to dismiss; F8 jumps to notifications",
          "Palette: ⌘K on Mac, Ctrl+K elsewhere (and stops Ctrl+K opening the browser search)",
          "Palette: full combobox pattern; screen readers hear the active option and result count",
          "Palette: typing Chinese/Japanese/Korean — Enter confirms the IME, not the command",
          "Palette: first Esc clears the search, second closes",
          "Palette: a still mouse never steals the keyboard selection while the list scrolls",
          "Palette: disabled commands skipped by arrows; matches highlighted",
        ]}
      />
    </Section>
  );
}

function StatsSection() {
  return (
    <Section id="stats" title="Stat Card, Sparkline" badge="New" note="Numbers count up when they scroll into view. Formatting follows the locale.">
      <div className="pv-stats">
        <StatCard label="Revenue (en-IN, rupees)" value={4821390} locale="en-IN" format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }} delta={12.4} trend={[120, 132, 128, 150, 170, 165, 188, 210]} trendLabels={["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"]} />
        <StatCard label="Errors per hour" value={37} delta={-18} positiveIsGood={false} deltaLabel="lower is better" trend={[80, 72, 75, 60, null, null, 44, 37]} />
        <StatCard label="Conversion" value={0.0384} format={{ style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 2 }} delta={0} trend={[3.8, 3.8, 3.8, 3.8]} />
        <StatCard label="Active users (compact)" value={1284000} format={{ notation: "compact", maximumFractionDigits: 1 }} delta={-3.2} trend={[1400, 1350, 1310, 1290, 1284]} />
        <StatCard label="Data not loaded" value={null} />
      </div>
      <div className="pv-stage">
        <div className="pv-sparks">
          <div><p className="pv-muted">Normal</p><Sparkline data={[3, 5, 4, 8, 7, 10, 12]} /></div>
          <div><p className="pv-muted">With gaps</p><Sparkline data={[3, 5, null, null, 7, 10, 9]} tone="purple" /></div>
          <div><p className="pv-muted">Flat</p><Sparkline data={[5, 5, 5, 5]} tone="gray" /></div>
          <div><p className="pv-muted">Negative</p><Sparkline data={[2, -1, -4, -2, 1, 3]} tone="orange" /></div>
          <div><p className="pv-muted">One point</p><Sparkline data={[4]} tone="teal" /></div>
          <div><p className="pv-muted">Empty</p><Sparkline data={[]} /></div>
        </div>
      </div>
      <Checks
        items={[
          "Missing values show “—”, never a fake 0",
          "Locale-aware: ₹48,21,390 in India, $4,821,390 in the US; currency, percent and compact",
          "Counting never shows more decimals than the final value",
          "Equal-width digits, so the number doesn’t wobble while counting",
          "Screen readers hear the final value once, not every frame",
          "Delta colour respects meaning: fewer errors is green",
          "Sparkline: gaps for missing data, flat lines centred, single point and empty handled",
          "Sparkline describes itself: “Trend: 120 to 210, up 75%”",
          "Stroke stays 2px at any width",
        ]}
      />
    </Section>
  );
}

function ParticleSection() {
  return (
    <Section id="particles" title="Particle Text" badge="New · 3D" note="Letters assembled from particles. Move the mouse through them.">
      <div className="pv-stage pv-stage--flush">
        <ParticleText text="Hello." />
      </div>
      <Checks
        items={[
          "Screen readers get the real text",
          "Waits for web fonts before sampling the letter shapes",
          "Long text shrinks to fit; resizing re-samples (debounced)",
          "Particle budget lower on phones/tablets",
          "Renders only while settling or when the pointer moves; stops when still or off-screen",
          "Reduced motion: letters start formed, no scatter, no repel",
          "Follows the theme colour live",
          "No WebGL: plain styled text",
        ]}
      />
    </Section>
  );
}

function ChartSection() {
  const base = [
    { label: "Jan", value: 42 as number | null }, { label: "Feb", value: 58 }, { label: "Mar", value: 51 }, { label: "Apr", value: 74 },
    { label: "May", value: 66 }, { label: "Jun", value: 88 }, { label: "Jul", value: null }, { label: "Aug", value: 95 },
  ];
  const [data, setData] = useState(base);
  return (
    <Section id="chart" title="Bar Chart, 2D and 3D" badge="Rebuilt" note="2D in the style of Apple's charts: hover, tap or use ← → to read values. 3D: rounded pillars on a studio floor.">
      <div className="pv-stage">
        <BarChart title="Monthly sales" data={data} unit="units" tone="blue" />
      </div>
      <div className="pv-stage pv-stage--flush">
        <BarChart3D title="Monthly sales, units" data={data} unit="units" tone="blue" />
      </div>
      <div className="pv-row">
        <Button variant="tinted" onClick={() => setData((d) => d.map((x) => ({ ...x, value: x.value === null ? null : Math.round(20 + Math.random() * 80) })))}>Shuffle data</Button>
        <Button variant="plain" onClick={() => setData(base.map((x) => ({ ...x, value: x.value === null ? null : x.value - 60 })))}>Include negatives</Button>
        <Button variant="plain" onClick={() => setData(base)}>Reset</Button>
      </div>
      <Checks
        items={[
          "The data is always in a hidden table for screen readers",
          "No WebGL: a plain 2D bar chart with the same data",
          "Missing months render as ghost bars labelled “No data”",
          "Negative values grow downward; all-zero data doesn't divide by zero",
          "Crowded charts thin out their labels",
          "Data changes spring to new heights",
          "Same spring numbers as the DOM components",
          "Renders on demand only: an idle chart costs no GPU work",
          "Colours follow the theme",
        ]}
      />
    </Section>
  );
}

function ModelSection() {
  const [url, setUrl] = useState<string | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  useEffect(() => {
    let made: string | null = null;
    void makeDemoModelUrl().then((u) => {
      made = u;
      setUrl(u);
    });
    return () => {
      if (made) URL.revokeObjectURL(made);
    };
  }, []);
  useEffect(
    () => () => {
      if (fileUrl?.startsWith("blob:") && fileUrl !== "blob:missing-model") URL.revokeObjectURL(fileUrl);
    },
    [fileUrl],
  );

  const src = fileUrl ?? url;
  return (
    <Section id="model" title="Model Viewer" badge="New · 3D" note="Drag to orbit, scroll or pinch to zoom. Or load your own .glb file.">
      <div className="pv-stage pv-stage--flush">
        {src ? <ModelViewer key={src} src={src} alt="A small white smart speaker with a blue ring on top" /> : <div style={{ height: 420 }} />}
      </div>
      <div className="pv-row">
        <label className="pv-file">
          <input
            type="file"
            accept=".glb,.gltf,model/gltf-binary"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setFileUrl(URL.createObjectURL(f));
            }}
          />
          <span>Load your own .glb…</span>
        </label>
        <Button variant="plain" onClick={() => setFileUrl("blob:missing-model")}>Simulate a broken file</Button>
        {fileUrl && <Button variant="plain" onClick={() => setFileUrl(null)}>Back to demo model</Button>}
      </div>
      <Checks
        items={[
          "Studio lighting generated in code: no HDR download, works offline",
          "Loading bar while the file downloads; friendly message if it fails",
          "Keyboard buttons: rotate left/right, reset view",
          "Turntable pauses while you drag, resumes 3s after",
          "Phones: tap to pick up the model, so one-finger swipes still scroll the page",
          "Model is framed automatically whatever its size",
          "Stops rendering entirely when off-screen or the tab is hidden",
          "No WebGL: poster image (or the description) instead",
          "Lighting textures freed on unmount",
        ]}
      />
    </Section>
  );
}

function Floating({ children }: { children: ReactNode }) {
  const ref = useRef<import("three").Group>(null);
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.5) * 0.12 + s.pointer.x * 0.15;
    ref.current.rotation.x = -s.pointer.y * 0.1;
  });
  return <group ref={ref}>{children}</group>;
}

function PanelSection({ theme }: { theme: Theme }) {
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(1);
  const osDark = typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = theme === "dark" || (theme === "system" && osDark);
  return (
    <Section id="panel" title="In-canvas Panel" badge="New · 3D" note="A glass UI panel inside a 3D scene, for games, configurators and XR. Built on pmndrs/uikit.">
      <div className="pv-stage pv-stage--canvas">
        <WebGLGate fallback={<div className="pv-fallback" style={{ background: paletteToCssFallback(gradientPalettes.sea) }}><span>WebGL unavailable — the DOM controls below still work</span></div>}>
          <Canvas camera={{ position: [0, 0, 6], fov: 40 }} dpr={[1, 2]} aria-hidden="true">
            <GradientPlane palette="sea" size={[26, 10]} position={[0, 0, -2.5]} />
            <ambientLight intensity={1} />
            <directionalLight position={[2, 3, 4]} intensity={1.5} />
            <Floating>
              <Panel3D
                dark={dark}
                title={`Track ${track}, ${playing ? "Playing" : "Paused"}`}
                subtitle="Glass panel rendered in WebGL, with real layout, text and pointer events."
                actions={[
                  { label: "Previous", onClick: () => setTrack((t) => Math.max(1, t - 1)) },
                  { label: playing ? "Pause" : "Play", primary: true, onClick: () => setPlaying((p) => !p) },
                  { label: "Next", onClick: () => setTrack((t) => t + 1) },
                ]}
              />
            </Floating>
          </Canvas>
        </WebGLGate>
      </div>
      <div className="pv-row" role="group" aria-label="Player controls (DOM mirror of the 3D panel)">
        <span className="pv-muted">Same actions as normal buttons, for keyboard and screen readers:</span>
        <Button size="sm" variant="tinted" onClick={() => setTrack((t) => Math.max(1, t - 1))}>Previous</Button>
        <Button size="sm" onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</Button>
        <Button size="sm" variant="tinted" onClick={() => setTrack((t) => t + 1)}>Next</Button>
      </div>
      <Checks
        items={[
          "Real flexbox layout and crisp text in WebGL (uikit)",
          "Uses uikit’s glass panel material",
          "Hover and press states on the 3D buttons",
          "Honest limit: WebGL content is invisible to screen readers and keyboards, so every 3D action is mirrored as a DOM button",
          "Fonts bundled, not downloaded",
        ]}
      />
    </Section>
  );
}

function TiltSection() {
  return (
    <Section id="tilt" title="Tilt Card" note="Unchanged from batch 1, now with the richer glass.">
      <div className="pv-stage pv-stage--photo pv-tilt-stage" style={{ background: paletteToCssFallback(gradientPalettes.sea) }}>
        {["Glass", "Depth", "Restraint"].map((t) => (
          <TiltCard key={t} className="pv-tile">
            <p className="pv-eyebrow pv-eyebrow--dark">{t}</p>
            <h3>A lit rim and an inner glow make it read as thick glass.</h3>
            <Button size="sm">Details</Button>
          </TiltCard>
        ))}
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------- batch 3b notes
function ReviewNotes() {
  return (
    <>
      <Section id="rv-try" title="Try this" note="Everything above changes a real (in-memory) document. The kit is engine-agnostic: in an app these callbacks would call Tiptap, Lexical, ProseMirror or your own engine.">
        <ul className="pv-try">
          <li><b>Find:</b> press ⌘F / Ctrl+F (or the Find button). Search “the”, turn on Aa / W / .*, type <code>(</code> in regex mode for the error. Open Replace and Replace All — with Track on, replacements become tracked changes.</li>
          <li><b>Spelling:</b> click a red-squiggled word (“recieve”, “definately”, “teh”), or Tab to it and press Enter.</li>
          <li><b>Comments:</b> click a highlight; reply (⌘Enter sends), resolve, edit or delete your own. Cards slide so the active one sits beside its text. Click a paragraph, then Comment to start a thread.</li>
          <li><b>Track changes:</b> step through with ‹ ›, Accept / Reject, or switch markup (Simple, None, Original). The Changes panel lists every change.</li>
          <li><b>Version history:</b> select an older version to view it read-only, Restore it (undoable), or name one with F2.</li>
          <li><b>Accessibility:</b> the checker finds the image without a description, the skipped heading level, the table without a header and the vague link. Fix them from the panel.</li>
          <li><b>Insert:</b> click a paragraph first (the caret marks it), then Table, Shape, Chart, Equation (KaTeX, ⌘Enter inserts), Symbol, Link, Footnote or Field.</li>
          <li><b>Objects:</b> click the image for resize handles (corners keep the ratio; Shift frees it), text wrap, description and crop. Click the table for its toolbar and drag the column dividers. Delete removes a selected object.</li>
          <li><b>Layout:</b> drag the ruler’s indent markers and tab stops (click the ruler to add a tab, drag it down to remove). Page Setup changes paper, orientation and margins. Columns applies to page 3. Double-click a header or footer. Invisibles shows breaks.</li>
          <li><b>Navigate:</b> page thumbnails and the outline follow your scroll; the status bar page number does too. Print shows a live preview and checks page ranges like “1-2, 3”.</li>
        </ul>
      </Section>
      <Section id="rv-edges" title="What’s handled" note="Per group. Each component has the same three-engine, server-rendering and accessibility checks as batches 1–3a.">
        <Checks
          items={[
            "Find: Unicode-aware whole words (café, Devanagari); empty-match regexes (a*, ^) can’t loop; invalid regex shows a message instead of throwing; IME composition never triggers Enter",
            "Find: result count announced politely; Enter/Shift+Enter cycle; Esc closes and returns focus",
            "Spelling: keyboard-opened popover takes focus, mouse-opened doesn’t; arrows move through suggestions; keeps the word’s capitalisation",
            "Comments: cards never overlap (active pinned, others pushed both ways, none above the top); relative times tick and are SSR-stable with a fixed `now`; delete asks first; empty replies can’t be posted",
            "Track changes: insert, delete, replace and format; markup modes are pure CSS on an ancestor; Accept/Reject move to the next change",
            "Versions: grouped Today / Yesterday / date; restore confirms and keeps the current version; current can’t be renamed or restored",
            "Links: adds https://, recognises emails and phone numbers, keeps #anchors, refuses javascript:, data:, file: and spaces; IDN domains work",
            "Table picker grows from 5×5 to 10×10; arrows + Enter; RTL-aware. Column resize keeps the table width, has a minimum, works by keyboard, double-click evens out",
            "Image: corners keep the ratio after clamping (never distorted); min size and max = text width; size badge while dragging. Alt text warns on file names and long text; decorative option",
            "Crop: can’t leave the image or get smaller than 24px; aspect lock; arrows move, Alt+arrows resize; Enter / Esc",
            "Symbols: search by name or code point (U+2014); recents; 2D grid keyboard",
            "Equations: KaTeX loads only when first used, with safe settings (no \\href, bounded macro expansion); readable errors; still usable if it fails to load",
            "Fields: date/time formats previewed live in the menu; page numbers in roman and letters",
            "Ruler: margins shaded, labels count from the margin; indents can’t cross or squeeze the text below ½″; snapping (Alt for free); tab stops sorted and de-duplicated",
            "Page setup: orientation swap rotates the margins; margins that leave < 1″ of text are refused with a message",
            "Outline: skipped heading levels still nest; full treeview keyboard (← → collapse/expand, Home/End)",
            "Thumbnails: virtualised (only nearby pages render), follow the current page",
            "Print: ranges like “8-”, “-3”, “4-2”, en dashes; out-of-range and garbage explained; sheet count includes copies and two-sided",
          ]}
        />
      </Section>
    </>
  );
}
