/** Gallery demos for batch 2.4. Each demo is an exported function; its entry goes in ../meta/effects.ts. */
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
  AnimatedList,
  AuroraBackground,
  BeamsBackground,
  BentoCard,
  BentoGrid,
  BorderBeam,
  Button,
  DotPattern,
  ExpandableCard,
  FloatingDock,
  GradientText,
  GridPattern,
  Marquee,
  Meteors,
  NoiseOverlay,
  NumberTicker,
  Parallax,
  PressEffect,
  RotatingText,
  ScrollProgress,
  ScrollScale,
  SegmentedControl,
  ShimmerText,
  Spotlight,
  SpotlightCard,
  StickyScrollReveal,
  TextReveal,
  Timeline,
  Typewriter,
  usePageVisible,
  useInViewport,
  type DockItem,
} from "@aadi-ui/react";
import type { DemoProps } from "../types";
export type { DemoProps };

const col = { display: "grid", gap: 14 } as const;
const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 } as const;
const muted = { margin: 0, color: "var(--lk-text-secondary)", fontSize: 14 } as const;
const h = (size: number): CSSProperties => ({ margin: 0, fontSize: size, fontWeight: 700, letterSpacing: "-0.025em", lineHeight: 1.1, color: "var(--lk-text)" });
/** A section an effect sits behind: positioned, clipped, rounded. */
const host = (extra?: CSSProperties): CSSProperties => ({ position: "relative", isolation: "isolate", overflow: "hidden", borderRadius: 24, width: "100%", minHeight: 300, display: "grid", placeItems: "center", textAlign: "center", padding: 32, boxSizing: "border-box", background: "var(--lk-surface)", boxShadow: "0 0 0 0.5px var(--lk-glass-stroke-outer)", ...extra });
const above: CSSProperties = { position: "relative", zIndex: 1, display: "grid", gap: 10, justifyItems: "center" };
/** A scroll box so scroll effects work inside the preview. Focusable so keyboard users can scroll it. */
const scroller = (height: number): CSSProperties => ({ position: "relative", height, overflowY: "auto", width: "100%", borderRadius: 20, background: "var(--lk-surface)", boxShadow: "0 0 0 0.5px var(--lk-glass-stroke-outer)", outlineOffset: 2 });

/** Generated artwork: a soft gradient with a few shapes (no photos). */
function Art({ hue = 220, shape = 0, label }: { hue?: number; shape?: number; label?: string }) {
  const a = `hsl(${hue} 85% 62%)`;
  const b = `hsl(${(hue + 50) % 360} 80% 58%)`;
  const c = `hsl(${(hue + 320) % 360} 90% 72%)`;
  const gid = "art" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ display: "block", width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${gid})`} />
      {shape % 3 === 0 && <circle cx="290" cy="90" r="70" fill={c} opacity="0.7" />}
      {shape % 3 === 1 && <rect x="70" y="60" width="160" height="160" rx="36" fill={c} opacity="0.65" transform="rotate(-12 150 140)" />}
      {shape % 3 === 2 && <path d="M0 200 C 100 140 200 250 400 170 V260 H0z" fill={c} opacity="0.7" />}
      <circle cx="90" cy="200" r="40" fill="#fff" opacity="0.18" />
    </svg>
  );
}

const Ico = {
  home: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" /></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>,
  mail: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="m4 7 8 6 8-6" /></svg>,
  photo: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="m4 17 5-4 4 3 3-2 4 3" /></svg>,
  music: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 18V6l11-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></svg>,
  cal: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  gear: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></svg>,
  bolt: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>,
  lock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></svg>,
  globe: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c3 3.2 3 13.8 0 17M12 3.5c-3 3.2-3 13.8 0 17" /></svg>,
  chart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></svg>,
  bell: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 21h4" /></svg>,
};

/* ================================================================ text */
export function TextRevealDemo() {
  const [n, setN] = useState(0);
  const [by, setBy] = useState<"word" | "letter">("word");
  return (
    <div style={{ ...col, maxWidth: 620, width: "100%" }}>
      <div key={`${n}${by}`} style={col}>
        <TextReveal as="h2" by={by} style={h(34)}>
          Interfaces that feel calm, quick and considered.
        </TextReveal>
        <TextReveal by="word" delay={350} style={{ ...muted, fontSize: 17, lineHeight: 1.5 }}>
          Each word rises into place once, the first time it scrolls into view. Screen readers hear the whole sentence, read once.
        </TextReveal>
      </div>
      <div style={row}>
        <SegmentedControl size="sm" aria-label="Split by" value={by} onValueChange={(v) => setBy(v as "word" | "letter")} options={[{ value: "word", label: "Words" }, { value: "letter", label: "Letters" }]} />
        <Button size="sm" variant="tinted" onClick={() => setN((x) => x + 1)}>Replay</Button>
      </div>
    </div>
  );
}

export function TypewriterDemo() {
  return (
    <div style={{ ...col, justifyItems: "center", textAlign: "center" }}>
      <p style={h(34)}>
        Build a <Typewriter words={["portfolio", "storefront", "booking app", "dashboard"]} label="portfolio, storefront, booking app or dashboard" style={{ color: "var(--lk-blue)" }} />
      </p>
      <p style={muted}>Pauses when scrolled away or when the tab is hidden.</p>
    </div>
  );
}

export function RotatingTextDemo() {
  const [paused, setPaused] = useState(false);
  return (
    <div style={{ ...col, justifyItems: "center", textAlign: "center" }}>
      <p style={h(34)}>
        Motion that feels <RotatingText words={["calm", "quick", "natural", "considered"]} paused={paused} style={{ color: "var(--lk-purple)" }} />.
      </p>
      <p style={muted}>The space for the word eases to each new width. Hover to hold it.</p>
      <Button size="sm" variant="tinted" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>{paused ? "Resume" : "Pause"}</Button>
    </div>
  );
}

export function ShimmerTextDemo() {
  return (
    <div style={{ ...col, justifyItems: "center", textAlign: "center", gap: 22 }}>
      <GradientText as="h2" style={h(44)}>Liquid and luminous</GradientText>
      <GradientText as="p" shimmer colors={["var(--lk-teal)", "var(--lk-blue)", "var(--lk-indigo)"]} style={h(28)}>
        With a slow sheen
      </GradientText>
      <div style={{ ...row, justifyContent: "center", padding: "10px 16px", borderRadius: 14, background: "var(--lk-fill)" }}>
        <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, background: "var(--lk-blue)" }} />
        <ShimmerText style={{ fontSize: 15, fontWeight: 500 }}>Thinking about your request…</ShimmerText>
      </div>
    </div>
  );
}

export function NumberTickerDemo() {
  const [v, setV] = useState(12844);
  const card: CSSProperties = { display: "grid", gap: 4, padding: "18px 20px", borderRadius: 20, background: "var(--lk-surface)", boxShadow: "0 0 0 0.5px var(--lk-glass-stroke-outer)", minWidth: 170 };
  const big: CSSProperties = { fontSize: 34, fontWeight: 700, letterSpacing: "-0.02em" };
  return (
    <div style={{ ...col, width: "100%" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 , containerType: "inline-size" }}>
        <div style={card}><span style={muted}>Members</span><NumberTicker value={v} style={big} /></div>
        <div style={card}><span style={muted}>Revenue</span><NumberTicker value={4825000} format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }} locale="en-IN" style={big} /></div>
        <div style={card}><span style={muted}>Uptime</span><NumberTicker value={0.9995} format={{ style: "percent", minimumFractionDigits: 2 }} style={big} /></div>
        <div style={card}><span style={muted}>Downloads</span><NumberTicker value={1280000} format={{ notation: "compact" }} suffix="+" style={big} /></div>
      </div>
      <div style={row}>
        <Button size="sm" variant="tinted" onClick={() => setV((x) => x + Math.round(Math.random() * 900 + 100))}>Add members</Button>
        <span style={muted}>Later changes count on from the current number.</span>
      </div>
    </div>
  );
}

/* ================================================================ backgrounds */
function HeroCopy({ title, sub }: { title: string; sub: string }) {
  return (
    <div style={above}>
      <h2 style={h(36)}>{title}</h2>
      <p style={{ ...muted, fontSize: 16, maxWidth: 440, color: "var(--lk-text)" }}>{sub}</p>
      <Button size="sm">Get started</Button>
    </div>
  );
}

export function AuroraDemo({ thumb }: DemoProps) {
  const [i, setI] = useState<"subtle" | "medium" | "strong">("subtle");
  return (
    <div style={{ ...col, width: "100%" }}>
      <section style={host({ minHeight: 340 })} aria-label="Aurora example">
        <AuroraBackground intensity={i} />
        <NoiseOverlay />
        <HeroCopy title="Quiet colour, always moving" sub="Soft blobs drift on a 40-second loop. A scrim keeps this text at full contrast." />
      </section>
      {!thumb && <SegmentedControl size="sm" aria-label="Intensity" value={i} onValueChange={(v) => setI(v as typeof i)} options={[{ value: "subtle", label: "Subtle" }, { value: "medium", label: "Medium" }, { value: "strong", label: "Strong" }]} />}
    </div>
  );
}

export function PatternDemo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14, width: "100%" , containerType: "inline-size" }}>
      <section style={host()} aria-label="Grid pattern example">
        <GridPattern highlights={6} />
        <div style={above}><h2 style={h(26)}>Grid, with drifting cells</h2><p style={muted}>Faded to a soft spotlight.</p></div>
      </section>
      <section style={host()} aria-label="Dot pattern example">
        <DotPattern fade="bottom" intensity="medium" />
        <div style={above}><h2 style={h(26)}>Dots</h2><p style={muted}>Static: no cost after the first paint.</p></div>
      </section>
    </div>
  );
}

export function SpotlightDemo() {
  return (
    <section style={host({ minHeight: 340, background: "var(--lk-bg)" })} aria-label="Spotlight example">
      <GridPattern fade="radial" />
      <Spotlight intensity="medium" />
      <HeroCopy title="Light follows you" sub="Move the pointer across this section. On touch screens the light rests at the top." />
    </section>
  );
}

export function BeamsDemo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14, width: "100%" , containerType: "inline-size" }}>
      <section style={host()} aria-label="Beams example">
        <BeamsBackground />
        <div style={above}><h2 style={h(26)}>Beams</h2><p style={muted}>A pulse glides along a line now and then.</p></div>
      </section>
      <section style={host({ background: "#0b0d14" })} data-lk-theme="dark" aria-label="Meteors example">
        <Meteors count={8} />
        <div style={above}><h2 style={h(26)}>Meteors</h2><p style={muted}>Few, slow, with long gaps.</p></div>
      </section>
    </div>
  );
}

export function NoiseDemo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14, width: "100%" , containerType: "inline-size" }}>
      {[false, true].map((on) => (
        <section key={String(on)} style={host({ background: "linear-gradient(135deg, var(--lk-indigo), var(--lk-pink))", minHeight: 240 })} aria-label={on ? "With grain" : "Without grain"}>
          {on && <NoiseOverlay intensity="strong" />}
          <div style={above}><h2 style={{ ...h(24), color: "#fff" }}>{on ? "With grain" : "Without"}</h2></div>
        </section>
      ))}
    </div>
  );
}

/* ================================================================ cards */
export function SpotlightCardDemo() {
  const items = [
    { t: "Private by default", d: "Nothing leaves the device unless you share it.", i: Ico.lock },
    { t: "Fast everywhere", d: "Feels instant on mid-range phones.", i: Ico.bolt },
    { t: "Works offline", d: "Changes sync when you're back online.", i: Ico.globe },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, width: "100%" , containerType: "inline-size" }}>
      {items.map((x, n) => (
        <SpotlightCard key={x.t} as="article" intensity={n === 1 ? "medium" : "subtle"} style={{ padding: 22, display: "grid", gap: 8 }}>
          <span aria-hidden="true" style={{ width: 36, height: 36, borderRadius: 10, display: "grid", placeItems: "center", background: "var(--lk-blue-tint)", color: "var(--lk-blue-on-tint)" }}><span style={{ width: 20, height: 20, display: "grid" }}>{x.i}</span></span>
          <h2 style={{ margin: 0, fontSize: 17 }}>{x.t}</h2>
          <p style={muted}>{x.d}</p>
          <a href="#learn" onClick={(e) => e.preventDefault()} style={{ color: "var(--lk-blue)", fontSize: 14, fontWeight: 500 }}>Learn more<span className="lk-sr-only"> about {x.t.toLowerCase()}</span></a>
        </SpotlightCard>
      ))}
    </div>
  );
}

export function BorderBeamDemo() {
  const card: CSSProperties = { position: "relative", borderRadius: 22, padding: 24, background: "var(--lk-surface)", boxShadow: "0 0 0 0.5px var(--lk-glass-stroke-outer)", display: "grid", gap: 8, minWidth: 230 };
  return (
    <div style={{ ...row, justifyContent: "center", gap: 18 }}>
      <div style={card}>
        <BorderBeam />
        <span style={{ ...muted, fontWeight: 600 }}>Pro</span>
        <strong style={{ fontSize: 30, letterSpacing: "-0.02em" }}>₹499<span style={{ fontSize: 15, color: "var(--lk-text-secondary)", fontWeight: 500 }}> / month</span></strong>
        <p style={muted}>A light chases around the edge.</p>
      </div>
      <div style={card}>
        <BorderBeam variant="glow" duration={9000} color="var(--lk-teal)" colorTo="var(--lk-pink)" />
        <span style={{ ...muted, fontWeight: 600 }}>Team</span>
        <strong style={{ fontSize: 30, letterSpacing: "-0.02em" }}>₹1,999<span style={{ fontSize: 15, color: "var(--lk-text-secondary)", fontWeight: 500 }}> / month</span></strong>
        <p style={muted}>Two soft glows, opposite.</p>
      </div>
    </div>
  );
}

export function BentoDemo() {
  return (
    <BentoGrid aria-label="Features" as="ul" rowHeight={170}>
      <BentoCard headingLevel={2} as="li" colSpan={2} rowSpan={2} icon={Ico.chart} title="Live dashboards" description="Numbers that update as it happens." background={<Art hue={215} shape={0} />} detail="Hover or focus a card to see more. On touch screens the detail is always shown." />
      <BentoCard headingLevel={2} as="li" icon={Ico.lock} title="Private by default" description="End-to-end encrypted." detail="Keys never leave the device." />
      <BentoCard headingLevel={2} as="li" icon={Ico.bell} title="Quiet alerts" description="Only what matters." background={<Art hue={330} shape={2} />} />
      <BentoCard headingLevel={2} as="li" icon={Ico.globe} title="Every language" description="RTL included." detail="Arabic, Hebrew and Urdu layouts mirror automatically." />
      <BentoCard headingLevel={2} as="li" colSpan={2} icon={Ico.bolt} title="Read the guide" description="The whole card is one link." href="#guide" background={<Art hue={160} shape={1} />} />
    </BentoGrid>
  );
}

const trips = [
  { title: "Valley of Flowers", sub: "Trek · 6 days", hue: 140, shape: 2, text: "Meadows in full bloom from July to September, a gentle climb from Ghangaria, and evenings by the river." },
  { title: "Rishikesh mornings", sub: "City · 3 days", hue: 200, shape: 0, text: "Sunrise on the ghats, cafés over the river and an easy rafting stretch for first-timers." },
  { title: "Auli in winter", sub: "Snow · 4 days", hue: 260, shape: 1, text: "Beginner slopes, the long ropeway and clear views of Nanda Devi on cold mornings." },
];
export function ExpandableCardDemo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, width: "100%", maxWidth: 760 , containerType: "inline-size" }}>
      {trips.map((t) => (
        <ExpandableCard key={t.title} title={t.title} subtitle={t.sub} media={<Art hue={t.hue} shape={t.shape} />} preview="Tap for the full plan">
          <p>{t.text}</p>
          <p style={{ color: "var(--lk-text-secondary)" }}>Best months, what to pack and where to stay are in the full guide.</p>
          <div style={row}>
            <Button>Plan this trip</Button>
            <Button variant="tinted">Save</Button>
          </div>
        </ExpandableCard>
      ))}
    </div>
  );
}

const logos = ["Northwind", "Lumen", "Kestrel", "Orbit", "Halcyon", "Meridian", "Tandem", "Juniper"];
const quotes = [
  { q: "The calmest dashboard we've shipped.", who: "Riya, product lead" },
  { q: "Our users noticed the polish on day one.", who: "Arjun, founder" },
  { q: "Fast on the cheapest phone we tested.", who: "Meera, engineer" },
  { q: "Screen reader users finally get it.", who: "Sam, accessibility" },
];
export function MarqueeDemo() {
  const chip: CSSProperties = { padding: "10px 18px", borderRadius: 999, background: "var(--lk-fill)", fontWeight: 600, fontSize: 15, color: "var(--lk-text)", whiteSpace: "nowrap" };
  const qc: CSSProperties = { width: 240, padding: 16, borderRadius: 18, background: "var(--lk-surface)", boxShadow: "0 0 0 0.5px var(--lk-glass-stroke-outer)", fontSize: 14 };
  return (
    <div style={{ ...col, width: "100%", gap: 22 }}>
      <Marquee aria-label="Teams using it">
        {logos.map((l) => (
          <li key={l} style={chip}>{l}</li>
        ))}
      </Marquee>
      <Marquee aria-label="What people say" reverse speed={28}>
        {quotes.map((x) => (
          <li key={x.who} style={qc}>
            <p style={{ margin: 0 }}>“{x.q}”</p>
            <a href="#story" onClick={(e) => e.preventDefault()} style={{ color: "var(--lk-blue)", fontSize: 13 }}>{x.who}</a>
          </li>
        ))}
      </Marquee>
    </div>
  );
}

const dockItems: DockItem[] = [
  { id: "home", label: "Home", icon: Ico.home, active: true },
  { id: "search", label: "Search", icon: Ico.search },
  { id: "mail", label: "Mail", icon: Ico.mail },
  { id: "photos", label: "Photos", icon: Ico.photo },
  { id: "music", label: "Music", icon: Ico.music },
  { id: "calendar", label: "Calendar", icon: Ico.cal },
  { id: "settings", label: "Settings", icon: Ico.gear },
];
export function FloatingDockDemo() {
  const [last, setLast] = useState("Home");
  const items = dockItems.map((d) => ({ ...d, active: d.label === last, onSelect: () => setLast(d.label) }));
  return (
    <div style={{ ...col, justifyItems: "center", width: "100%", minHeight: 220, alignContent: "end", paddingTop: 80 }}>
      <FloatingDock items={items} aria-label="Apps" />
      <p style={muted} aria-live="polite">Opened: {last}</p>
    </div>
  );
}

interface Note { id: number; from: string; text: string; hue: number }
const NOTES = [
  { from: "Riya", text: "Shared the new mockups" },
  { from: "Build", text: "Deploy finished in 42 s" },
  { from: "Arjun", text: "Can we move the call to 5?" },
  { from: "Calendar", text: "Design review in 10 minutes" },
  { from: "Meera", text: "Fixed the contrast issue" },
];
export function AnimatedListDemo({ thumb }: DemoProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInViewport(ref);
  const visible = usePageVisible();
  const n = useRef(3);
  const [items, setItems] = useState<Note[]>(() => [2, 1, 0].map((i) => ({ id: i, ...NOTES[i]!, hue: i * 70 })));
  const add = () => {
    const i = n.current++;
    setItems((xs) => [{ id: i, ...NOTES[i % NOTES.length]!, hue: (i * 70) % 360 }, ...xs].slice(0, 5));
  };
  // The demo's own timer pauses off-screen and in hidden tabs, like the library's effects.
  useEffect(() => {
    if (thumb || !inView || !visible) return;
    const t = setInterval(add, 2600);
    return () => clearInterval(t);
  }, [thumb, inView, visible]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} style={{ ...col, width: "100%", maxWidth: 380, minHeight: thumb ? undefined : 420, alignContent: "start" }}>
      <AnimatedList
        aria-label="Notifications"
        items={items}
        getKey={(x) => String(x.id)}
        announce={(x) => `${x.from}: ${x.text}`}
        renderItem={(x) => (
          <div style={{ display: "flex", gap: 12, alignItems: "center", padding: 12, borderRadius: 18, background: "var(--lk-surface)", boxShadow: "0 0 0 0.5px var(--lk-glass-stroke-outer), 0 4px 14px rgb(0 0 0 / 0.06)" }}>
            <span aria-hidden="true" style={{ width: 38, height: 38, borderRadius: 11, flex: "none", background: `hsl(${x.hue} 70% 55%)` }} />
            <span style={{ display: "grid", gap: 2, flex: 1, minWidth: 0 }}>
              <strong style={{ fontSize: 15 }}>{x.from}</strong>
              <span style={{ ...muted, fontSize: 14 }}>{x.text}</span>
            </span>
            <button type="button" aria-label={`Dismiss ${x.from}`} onClick={() => setItems((xs) => xs.filter((y) => y.id !== x.id))} style={{ all: "unset", cursor: "pointer", width: 28, height: 28, borderRadius: 14, display: "grid", placeItems: "center", color: "var(--lk-text-secondary)" }}>✕</button>
          </div>
        )}
      />
      {!thumb && (
        <div style={row}>
          <Button size="sm" variant="tinted" onClick={add}>Add one</Button>
          <Button size="sm" variant="plain" onClick={() => setItems((xs) => [...xs].reverse())}>Reverse</Button>
        </div>
      )}
    </div>
  );
}

/* ================================================================ scroll */
const lorem = [
  "Good motion is mostly invisible. It explains where things came from and where they went, then gets out of the way.",
  "Keep durations short, keep distances small, and let springs settle instead of bounce.",
  "Everything here stops when it is off-screen, and stands still when Reduce Motion is on.",
];
function Article({ n = 6 }: { n?: number }) {
  return (
    <div style={{ padding: "24px 28px", display: "grid", gap: 14, maxWidth: 620 }}>
      <h2 style={h(28)}>On calm interfaces</h2>
      {Array.from({ length: n }, (_, i) => (
        <p key={i} style={{ margin: 0, lineHeight: 1.6 }}>{lorem[i % lorem.length]}</p>
      ))}
    </div>
  );
}

export function ScrollProgressDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} style={scroller(340)} tabIndex={0} role="region" aria-label="Article (scrollable)">
      <ScrollProgress container={box} />
      <Article n={14} />
    </div>
  );
}

const sections = [
  { id: "plan", title: "Plan together", body: "Lists, dates and budgets everyone can edit at once, with changes appearing as they happen.", hue: 210, shape: 0 },
  { id: "book", title: "Book in one place", body: "Stays, trains and tickets in a single timeline, with reminders before each one.", hue: 150, shape: 1 },
  { id: "share", title: "Share the memories", body: "Photos from everyone collect into one album when the trip ends.", hue: 320, shape: 2 },
];
export function StickyScrollDemo({ thumb }: DemoProps) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} style={scroller(thumb ? 300 : 420)} tabIndex={0} role="region" aria-label="Features (scrollable)">
      <div style={{ padding: "0 24px" }}>
        <StickyScrollReveal headingLevel={2} container={box} items={sections.map((s) => ({ id: s.id, title: s.title, body: <p>{s.body}</p>, media: <Art hue={s.hue} shape={s.shape} label={`Illustration: ${s.title}`} /> }))} />
      </div>
    </div>
  );
}

export function ScrollScaleDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} style={scroller(420)} tabIndex={0} role="region" aria-label="Product page (scrollable)">
      <div style={{ padding: "40px 28px 0", textAlign: "center", display: "grid", gap: 10, justifyItems: "center" }}>
        <h2 style={h(30)}>Scroll to bring it up</h2>
        <p style={muted}>The screen rises, straightens and grows as it reaches the middle.</p>
      </div>
      <div style={{ height: 120 }} />
      <div style={{ padding: "0 28px" }}>
        <ScrollScale container={box}>
          <div style={{ borderRadius: 26, padding: 10, background: "#1d1d1f", boxShadow: "0 30px 60px -20px rgb(0 0 0 / 0.4)" }}>
            <div style={{ borderRadius: 18, overflow: "hidden", aspectRatio: "16 / 10" }}>
              <Art hue={230} shape={0} label="A dashboard on a laptop screen" />
            </div>
          </div>
        </ScrollScale>
      </div>
      <div style={{ position: "relative", height: 260, margin: "40px 28px", borderRadius: 20, overflow: "hidden" }}>
        <Parallax container={box} offset={90} style={{ position: "absolute", inset: "-60px 0" }}>
          <Art hue={30} shape={2} />
        </Parallax>
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "rgb(0 0 0 / 0.35)" }}>
          <strong style={{ color: "#fff", fontSize: 24 }}>Parallax layer</strong>
        </div>
      </div>
      <div style={{ height: 120 }} />
    </div>
  );
}

export function TimelineDemo({ thumb }: DemoProps) {
  const box = useRef<HTMLDivElement>(null);
  const items = [
    { id: "a", date: "January 2026", dateTime: "2026-01", title: "First sketch", body: "Three screens on paper and a list of what it should never do." },
    { id: "b", date: "March 2026", dateTime: "2026-03", title: "Private beta", body: "Forty people, one feedback channel, weekly builds." },
    { id: "c", date: "June 2026", dateTime: "2026-06", title: "Accessibility pass", body: "Screen reader labels, Reduce Motion and contrast checked on every screen." },
    { id: "d", date: "September 2026", dateTime: "2026-09", title: "Public launch", body: "Available in English, Hindi and Arabic." },
    { id: "e", date: "December 2026", dateTime: "2026-12", title: "Version 2", body: "Offline mode and shared lists." },
  ];
  return (
    <div ref={box} style={scroller(thumb ? 300 : 420)} tabIndex={0} role="region" aria-label="Product history (scrollable)">
      <div style={{ padding: "28px 28px 200px" }}>
        <h2 style={{ ...h(26), marginBottom: 24 }}>How we got here</h2>
        <Timeline container={box} items={items} aria-label="Milestones" />
      </div>
    </div>
  );
}

/* ================================================================ interaction */
export function PressEffectDemo() {
  const tile = (bg: string): CSSProperties => ({ border: 0, padding: 0, textDecoration: "none", boxSizing: "border-box", cursor: "pointer", width: 120, height: 120, borderRadius: 26, background: bg, color: "#fff", display: "grid", placeItems: "center", font: "600 15px var(--lk-font)", boxShadow: "0 8px 20px -8px rgb(0 0 0 / 0.35)" });
  const [count, setCount] = useState(0);
  return (
    <div style={{ ...col, justifyItems: "center" }}>
      <div style={{ ...row, justifyContent: "center", gap: 16 }}>
        <PressEffect>
          <button type="button" style={tile("linear-gradient(135deg, #0a84ff, #5e5ce6)")} onClick={() => setCount((c) => c + 1)}>Press me</button>
        </PressEffect>
        <PressEffect scale={0.94}>
          <a href="#tile" onClick={(e) => e.preventDefault()} style={tile("linear-gradient(135deg, #ff375f, #ff9f0a)")}>A link</a>
        </PressEffect>
        <PressEffect scale={1}>
          <button type="button" style={tile("linear-gradient(135deg, #30b0c7, #34c759)")}>Dim only</button>
        </PressEffect>
      </div>
      <p style={muted} aria-live="polite">Pressed {count} {count === 1 ? "time" : "times"}. Try holding, the keyboard, or starting a press and dragging away.</p>
    </div>
  );
}
