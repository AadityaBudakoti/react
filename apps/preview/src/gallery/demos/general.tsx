/** Gallery demos for layout, boards, charts, scheduling and product pieces (batch 8d). */
import { useCallback, useRef, useState } from "react";
import { ActivityRings, Button, CalendarHeatmap, CookieBanner, EventCalendar, Gantt, Gauge, Heatmap, HoverCard, KanbanBoard, OnboardingChecklist, PricingTable, QRCode, RadarChart, ResizablePanel, ResizablePanels, ScatterChart, ScrollArea, SegmentedControl, SignaturePad, Slider, SortableList, TextInput, Tour, useToast, type CalendarEvent, type ChecklistTask, type GanttTask, type SignatureHandle } from "@aadi-ui/react";
import { AutoRickshawIcon, BusIcon, PlantIcon, WalkIcon } from "@aadi-ui/icons";
import type { DemoProps } from "../types";
import "./batch8.css";

const NOW = new Date(2026, 11, 29, 11, 20).getTime();
const TODAY = "2026-12-29";
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function ResizableDemo({ thumb }: DemoProps) {
  const mail = ["Lab timetable", "Room 204 booking", "Library fine", "Hostel notice"];
  return (
    <div className="b8-wide" style={{ height: thumb ? 320 : 380 }}>
      <ResizablePanels>
        <ResizablePanel label="Mailboxes" defaultSize={22} minSize={14} maxSize={36} collapsible><div className="b8-pane"><h3>Mailboxes</h3><ul><li>Inbox</li><li>Drafts</li><li>Sent</li></ul></div></ResizablePanel>
        <ResizablePanel label="Messages" defaultSize={32} minSize={20}><div className="b8-pane"><h3>Inbox</h3><ul>{mail.map((m) => <li key={m}>{m}</li>)}</ul></div></ResizablePanel>
        <ResizablePanel label="Reader" minSize={26}>
          <ResizablePanels direction="vertical">
            <ResizablePanel label="Message" defaultSize={64} minSize={25}><div className="b8-pane"><h3>Lab timetable</h3>The Data Structures lab moves to Thursday at 2 pm from next week. Bring your notebook for the linked list exercise.</div></ResizablePanel>
            <ResizablePanel label="Reply" minSize={15} collapsible><div className="b8-pane"><h3>Reply</h3>Write a reply…</div></ResizablePanel>
          </ResizablePanels>
        </ResizablePanel>
      </ResizablePanels>
    </div>
  );
}

export function ScrollAreaDemo() {
  const stops = ["Clock Tower", "Gandhi Park", "Survey Chowk", "Dilaram Bazaar", "Rajpur Road", "Jakhan", "Kuthal Gate", "Malsi", "Shaheen Bagh", "Kolhukhet", "Bhatta Falls", "Library Chowk"];
  return (
    <div className="b8-row" style={{ alignItems: "flex-start", gap: 28 }}>
      <ScrollArea label="Stops" style={{ height: 240, width: 220 }}><ul className="b8-stops">{stops.map((s) => <li key={s}>{s}</li>)}</ul></ScrollArea>
      <ScrollArea orientation="horizontal" label="Days" style={{ width: 300, paddingBottom: 8 }}><div style={{ display: "flex", gap: 8, width: "max-content" }}>{Array.from({ length: 14 }, (_, i) => <Button key={i} variant={i === 2 ? "filled" : "tinted"} tone={i === 2 ? "blue" : "gray"} magnetic={false}>{29 + i > 31 ? i - 2 : 29 + i}</Button>)}</div></ScrollArea>
    </div>
  );
}

export function HoverCardDemo({ thumb }: DemoProps) {
  const card = <div className="b8-hc"><b>Rispana River Walk</b><p>4.2 km, flat and shaded. Best before 8 in the morning, when the birds are out.</p><small>Next walk: Sunday, 7:00</small></div>;
  if (thumb) return <div className="lk-popover lk-glass" style={{ padding: 14, maxWidth: 300 }}>{card}</div>;
  return <p style={{ fontSize: 17 }}>Meet at the bridge for the <HoverCard content={card}><a href="#/c/hover-card" className="b8-link">Rispana River Walk</a></HoverCard> this Sunday.</p>;
}

interface Issue { id: string; title: string; ward: string; days: number }
export function KanbanDemo({ thumb }: DemoProps) {
  const [v, setV] = useState<Record<string, Issue[]>>({
    new: [{ id: "a", title: "Streetlight out near the school gate", ward: "Ward 12", days: 1 }, { id: "b", title: "Water pipe leaking on Canal Road", ward: "Ward 31", days: 2 }, { id: "c", title: "Overflowing bin at the bus stop", ward: "Ward 7", days: 2 }],
    doing: [{ id: "d", title: "Pothole at Survey Chowk", ward: "Ward 18", days: 5 }, { id: "e", title: "Broken footpath tiles", ward: "Ward 12", days: 6 }],
    check: [{ id: "f", title: "Drain cleaned, needs a photo", ward: "Ward 40", days: 8 }],
    done: [],
  });
  const { toast } = useToast();
  return (
    <KanbanBoard
      aria-label="Ward issues"
      columns={[{ id: "new", title: "New", tone: "blue" }, { id: "doing", title: "In progress", tone: "orange", limit: 2 }, { id: "check", title: "Checking", tone: "purple" }, { id: "done", title: "Fixed", tone: "green" }]}
      value={v}
      onValueChange={setV}
      getId={(c) => c.id}
      getLabel={(c) => c.title}
      renderCard={(c) => <div className="b8-kan"><span>{c.title}</span><small>{c.ward} · {c.days} {c.days === 1 ? "day" : "days"}</small></div>}
      onAdd={thumb ? undefined : () => toast({ title: "Open your own form here" })}
      className="b8-wide"
    />
  );
}

export function SortableDemo() {
  const [items, setItems] = useState([{ id: "1", t: "Boil the tea" }, { id: "2", t: "Pack lunch" }, { id: "3", t: "Charge the camera" }, { id: "4", t: "Print the tickets" }]);
  return <SortableList aria-label="Morning list" items={items} onItemsChange={setItems} getId={useCallback((i: { id: string }) => i.id, [])} getLabel={useCallback((i: { t: string }) => i.t, [])} renderItem={(i, n) => <span style={{ display: "flex", justifyContent: "space-between" }}>{i.t}<span className="b8-muted">{n + 1}</span></span>} style={{ width: 320 }} />;
}

/* ------------------------------------------------------------------ charts */
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function HeatmapDemo({ thumb }: DemoProps) {
  const hours = ["6", "8", "10", "12", "14", "16", "18", "20"];
  const values = DAYS.map((_, d) => hours.map((_, h) => (d === 6 && h === 0 ? null : Math.round(20 + 130 * Math.exp(-((h - (d > 4 ? 4 : 1.2)) ** 2) / 3) + (d < 5 ? 120 : 30) * Math.exp(-((h - 6) ** 2) / 2) + rnd(d * 9 + h) * 26))));
  return <Heatmap title="Riders on route 5, by hour" rows={DAYS} columns={hours} values={values} showValues={!thumb} style={{ width: "100%", maxWidth: 620, marginInline: "auto" }} />;
}
const YEAR = (() => { const o: Record<string, number> = {}; for (let i = 0; i < 380; i++) { const d = new Date(2026, 11, 29 - i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; const r = rnd(i); o[k] = r < 0.34 ? 0 : Math.round(r * 9 * (0.5 + rnd(Math.floor(i / 21)))); } return o; })();
export function CalendarHeatmapDemo() {
  return <CalendarHeatmap title="Problems solved" unit="problems" values={YEAR} end={TODAY} className="b8-wide" />;
}
export function GaugeDemo({ thumb }: DemoProps) {
  const [aqi, setAqi] = useState(142);
  return (
    <div className="b8-col">
      <div className="b8-row" style={{ gap: 32 }}>
        <Gauge title="Air quality" value={aqi} max={400} zones={[{ to: 50, tone: "green", label: "Good" }, { to: 100, tone: "teal", label: "Fair" }, { to: 200, tone: "yellow", label: "Moderate" }, { to: 300, tone: "orange", label: "Poor" }, { to: 400, tone: "red", label: "Very poor" }]} />
        <Gauge title="Storage used" value={68} caption="of 100 GB" target={80} formatValue={(v) => `${v}`} />
      </div>
      {!thumb && <div style={{ width: 240 }}><Slider aria-label="Air quality" min={0} max={400} value={aqi} onValueChange={setAqi} /></div>}
    </div>
  );
}
export function RadarDemo() {
  return <RadarChart title="Two wards compared" axes={["Roads", "Water", "Lighting", "Parks", "Waste", "Safety"]} max={10} series={[{ name: "Ward 12", values: [6, 8, 5, 7, 4, 8] }, { name: "Ward 31", values: [8, 5, 7, 3, 7, 6] }]} />;
}
export function ScatterDemo() {
  const names = ["Rajpur", "Clement Town", "Prem Nagar", "Dalanwala", "Raipur", "Karanpur", "Patel Nagar", "Vasant Vihar", "Nehru Colony", "Ballupur", "Jakhan", "Majra"];
  return <ScatterChart title="Population and complaints by area" xLabel="People (thousand)" yLabel="Complaints" points={names.map((label, i) => ({ id: label, label, x: Math.round(8 + rnd(i) * 40), y: Math.round(20 + rnd(i) * 130 + rnd(i + 40) * 60), size: 1 + rnd(i + 80) * 9, tone: i % 3 === 0 ? "orange" : "blue" }))} />;
}
export function RingsDemo() {
  return <ActivityRings title="Today" rings={[{ label: "Move", value: 512, goal: 420, unit: "kcal" }, { label: "Study", value: 74, goal: 90, unit: "min" }, { label: "Stand", value: 7, goal: 12, unit: "hr" }]} />;
}

/* ------------------------------------------------------------------ scheduling */
const EVENTS: CalendarEvent[] = [
  { id: "1", title: "DS lab", start: "2026-12-29T14:00", end: "2026-12-29T16:00", tone: "blue", location: "Room 204" },
  { id: "2", title: "Project review", start: "2026-12-29T10:00", end: "2026-12-29T11:30", tone: "purple", location: "Block C" },
  { id: "3", title: "Call with Mira", start: "2026-12-29T10:30", end: "2026-12-29T11:15", tone: "green" },
  { id: "4", title: "Winter break", start: "2026-12-31", end: "2027-01-03", allDay: true, tone: "orange" },
  { id: "5", title: "Gym", start: "2026-12-28T07:30", end: "2026-12-28T08:30", tone: "red" },
  { id: "6", title: "Gym", start: "2026-12-30T07:30", end: "2026-12-30T08:30", tone: "red" },
  { id: "7", title: "Ward meeting", start: "2026-12-30T17:00", end: "2026-12-30T18:30", tone: "teal", location: "Nagar Nigam" },
  { id: "8", title: "Dentist", start: "2026-12-15T12:00", tone: "pink" },
  { id: "9", title: "Submit report", start: "2026-12-18", allDay: true, tone: "red" },
  { id: "10", title: "River walk", start: "2026-12-20T07:00", end: "2026-12-20T09:00", tone: "green" },
  { id: "11", title: "Mock test", start: "2026-12-08T09:00", end: "2026-12-08T12:00", tone: "blue" },
  { id: "12", title: "Library books due", start: "2026-12-29", allDay: true, tone: "yellow" },
  { id: "13", title: "Dinner with family", start: "2026-12-29T20:00", end: "2026-12-29T21:00", tone: "orange" },
];
export function CalendarDemo({ thumb }: DemoProps) {
  const [events, setEvents] = useState(EVENTS);
  const { toast } = useToast();
  return <EventCalendar events={events} defaultDate={TODAY} now={NOW} defaultView={thumb ? "month" : "week"} onEventSelect={(e) => toast({ title: e.title, description: e.location })} onSlotSelect={(start, allDay) => setEvents((l) => [...l, { id: `n${l.length}`, title: "New event", start, allDay, tone: "green" }])} />;
}
export function GanttDemo({ thumb }: DemoProps) {
  const [zoom, setZoom] = useState<"day" | "week" | "month">("week");
  const [tasks, setTasks] = useState<GanttTask[]>([
    { id: "survey", label: "Ward survey", start: "2026-12-07", end: "2026-12-18", progress: 1, tone: "green", group: "Research" },
    { id: "talks", label: "Resident interviews", start: "2026-12-14", end: "2026-12-27", progress: 0.7, tone: "green", group: "Research", dependsOn: [] },
    { id: "design", label: "App design", start: "2026-12-21", end: "2027-01-08", progress: 0.4, group: "Build", dependsOn: ["survey"] },
    { id: "build", label: "First version", start: "2027-01-06", end: "2027-01-26", progress: 0, group: "Build", dependsOn: ["design"] },
    { id: "pilot", label: "Pilot in Ward 12", start: "2027-01-27", end: "2027-02-09", tone: "purple", group: "Launch", dependsOn: ["build"] },
    { id: "demo", label: "Demo to the city", start: "2027-02-12", tone: "red", group: "Launch", dependsOn: ["pilot"] },
  ]);
  return (
    <div className="b8-wide b8-col" style={{ justifyItems: "stretch" }}>
      {!thumb && <div><SegmentedControl aria-label="Zoom" value={zoom} onValueChange={setZoom} options={[{ value: "day", label: "Days" }, { value: "week", label: "Weeks" }, { value: "month", label: "Months" }]} /></div>}
      <Gantt aria-label="City app plan" tasks={tasks} zoom={zoom} now={NOW} onTaskChange={(id, d) => setTasks((l) => l.map((t) => (t.id === id ? { ...t, ...d } : t)))} />
    </div>
  );
}

/* ------------------------------------------------------------------ product */
export function TourDemo({ thumb }: DemoProps) {
  const [open, setOpen] = useState(false);
  const a = useRef<HTMLDivElement>(null), b = useRef<HTMLDivElement>(null), c = useRef<HTMLDivElement>(null);
  return (
    <div className="b8-col">
      <div className="b8-tour">
        <div ref={a}><BusIcon size={22} /><b>Bus</b><span>4 min</span></div>
        <div ref={b}><AutoRickshawIcon size={22} /><b>Auto</b><span>₹60</span></div>
        <div ref={c}><WalkIcon size={22} /><b>Walk</b><span>22 min</span></div>
      </div>
      <Button size="lg" onClick={() => setOpen(true)}>Start the tour</Button>
      {!thumb && <Tour open={open} onOpenChange={setOpen} steps={[{ title: "Three ways to get there", content: "This short tour shows what each card tells you." }, { target: a, title: "Live arrivals", content: "The time until the next bus at your stop, updated as it moves." }, { target: b, title: "Fair fares", content: "What the ride should cost, so you know before you ask." }, { target: c, title: "Or just walk", content: "Shown when it’s about as quick." }]} />}
    </div>
  );
}
export function ChecklistDemo() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<ChecklistTask[]>([
    { id: "1", title: "Create your account", done: true },
    { id: "2", title: "Pick your ward", description: "You’ll see notices and issues for this area first.", action: "Choose ward" },
    { id: "3", title: "Report something", description: "A photo and a pin on the map are enough.", action: "Start a report" },
    { id: "4", title: "Turn on updates", description: "Hear when your report changes.", action: "Allow notifications" },
  ]);
  return <OnboardingChecklist tasks={tasks.map((t) => ({ ...t, onAction: () => toast({ title: t.action! }) }))} onDoneChange={(id, done) => setTasks((l) => l.map((t) => (t.id === id ? { ...t, done } : t)))} />;
}
export function PricingDemo() {
  const { toast } = useToast();
  return <PricingTable locale="en-IN" note="Prices include 18% GST." onSelect={(id, p) => toast({ title: `${id}, ${p}` })} plans={[
    { id: "free", name: "Free", description: "For trying it out", monthly: 0, features: ["3 projects", "Community help", { text: "Custom domain", included: false }], current: true },
    { id: "studio", name: "Studio", description: "For one person with clients", monthly: 799, yearly: 639, badge: "Best for freelancers", features: ["Unlimited projects", "Custom domain", "Email help within a day"] },
    { id: "team", name: "Team", description: "For groups that build together", monthly: 2499, yearly: 1999, features: ["Everything in Studio", "10 members", "Shared libraries"] },
  ]} />;
}
export function CookieDemo({ thumb }: DemoProps) {
  const [open, setOpen] = useState(true);
  const [got, setGot] = useState<string[]>([]);
  return (
    <div className="b8-col" style={{ width: "100%" }}>
      <CookieBanner position="static" open={open} onDecide={(a) => { setGot(a); setOpen(false); }} categories={[{ id: "needed", label: "Needed", description: "Keeps you signed in and your bag saved.", required: true }, { id: "stats", label: "Statistics", description: "Counts visits, so we know which pages help." }, { id: "ads", label: "Ads", description: "Lets partners show ads based on your visit." }]}>We use a few cookies to run this site, and more only if you agree.</CookieBanner>
      {!open && !thumb && <><p className="b8-muted">Allowed: {got.join(", ")}</p><Button size="sm" variant="tinted" onClick={() => setOpen(true)}>Show it again</Button></>}
    </div>
  );
}
export function QRDemo({ thumb }: DemoProps) {
  const [v, setV] = useState("https://aadityabudakoti.github.io/react/");
  return (
    <div className="b8-col">
      <div className="b8-row" style={{ gap: 20 }}>
        <QRCode value={v} label="QR code for the link below" size={170} />
        <QRCode value={v} label="Same code with a logo" size={170} dots="dot" color="#0b3d91" logo={<span className="b8-qrlogo"><PlantIcon size={20} weight="bold" /></span>} />
        <QRCode value={v} label="Same code with square dots" size={170} dots="square" />
      </div>
      {!thumb && <div style={{ width: 340 }}><TextInput aria-label="Link or text" value={v} onValueChange={setV} /></div>}
    </div>
  );
}
export function SignatureDemo({ thumb }: DemoProps) {
  const pad = useRef<SignatureHandle>(null);
  const [png, setPng] = useState("");
  const [empty, setEmpty] = useState(true);
  return (
    <div className="b8-col" style={{ width: 380, maxWidth: "100%", justifyItems: "stretch" }}>
      <SignaturePad ref={pad} onValueChange={(s) => setEmpty(s.empty)} />
      {!thumb && <Button disabled={empty} onClick={() => setPng(pad.current!.toPNG())}>Use this signature</Button>}
      {png && <img src={png} alt="Your signature" style={{ maxHeight: 80, maxWidth: "100%", justifySelf: "center", background: "#fff", borderRadius: 10, padding: 8 }} />}
    </div>
  );
}

