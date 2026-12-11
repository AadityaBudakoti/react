/** Gallery demos: @aadi-ui/react-three. Each falls back to 2D without WebGL. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Button, WebGLGate } from "@aadi-ui/react";
import { ActionDiscs3D, CoverFlow3D, GameShelf3D, RecordDisc3D, BarChart3D, CartDrop3D, MatchBurst3D, GlassCard3D, GlassTabBar3D, GradientHero, GradientPlane, ModelViewer, Panel3D, ParticleText, ProductSpin3D, ProfileCard3D, ReactionBurst3D } from "@aadi-ui/react-three";
import { QuoteCard, money } from "@aadi-ui/commerce";
import { Icon } from "@aadi-ui/social";
import { ActionRow } from "@aadi-ui/dating";
import { ME } from "../../dating-model";
import { portrait } from "../../dating-art";
import { gradientPalettes, paletteToCssFallback } from "@aadi-ui/core";
import { GameDetail, PlayButton, usePlayer, useMediaState, type Track } from "@aadi-ui/media";
import { Dialog } from "@aadi-ui/react";
import { useDemoLibrary } from "../../media-model";
import { ACTIVITY, COVERS, FRIENDS, LAUNCH, NOW, achievementsFor, library } from "../../store-model";
import { makeDemoModelUrl } from "../../model";
import { boxFaces } from "../../shop-art";
import { productsFor } from "../../shop-model";
import { people } from "../../social-model";



const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 } as const;

export function GradientHeroDemo() {
  const [status, setStatus] = useState("starting");
  return (
    <GradientHero palette="dusk" onStatusChange={setStatus} scrim>
      <div style={{ display: "grid", placeItems: "center", gap: 12, minHeight: 380, color: "#fff", textAlign: "center", padding: 24 }}>
        <h2 style={{ margin: 0, fontSize: 48, letterSpacing: "-0.03em" }}>Everything, in motion.</h2>
        <p style={{ margin: 0, opacity: 0.85 }}>Renderer: {status}</p>
      </div>
    </GradientHero>
  );
}

export function ParticleTextDemo() {
  return <ParticleText text="Hello." />;
}

export function BarChart3DDemo() {
  const [data, setData] = useState([
    { label: "Jan", value: 42 as number | null }, { label: "Feb", value: 58 }, { label: "Mar", value: 51 }, { label: "Apr", value: 74 },
    { label: "May", value: 66 }, { label: "Jun", value: 88 }, { label: "Jul", value: null }, { label: "Aug", value: 95 },
  ]);
  return (
    <div>
      <BarChart3D title="Monthly sales, units" data={data} unit="units" tone="blue" />
      <div style={{ ...row, padding: 14 }}>
        <Button size="sm" variant="tinted" onClick={() => setData((d) => d.map((x) => ({ ...x, value: x.value === null ? null : Math.round(20 + Math.random() * 80) })))}>Shuffle data</Button>
      </div>
    </div>
  );
}

export function ModelViewerDemo() {
  const [url, setUrl] = useState<string | null>(null);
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
  return url ? <ModelViewer src={url} alt="A small white smart speaker with a blue ring on top" /> : <div style={{ height: 420 }} />;
}

export function Panel3DDemo() {
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(1);
  return (
    <div style={{ height: 380, background: "#0b0b10" }}>
      <WebGLGate fallback={<div style={{ height: "100%", display: "grid", placeItems: "center", color: "#fff", background: paletteToCssFallback(gradientPalettes.sea) }}>WebGL unavailable</div>}>
        <Canvas camera={{ position: [0, 0, 6], fov: 40 }} dpr={[1, 2]} aria-hidden="true">
          <GradientPlane palette="sea" size={[26, 10]} position={[0, 0, -2.5]} />
          <ambientLight intensity={1} />
          <Panel3D
            dark
            title={`Track ${track}, ${playing ? "Playing" : "Paused"}`}
            subtitle="Glass panel rendered in WebGL, with real layout, text and pointer events."
            actions={[
              { label: "Previous", onClick: () => setTrack((t) => Math.max(1, t - 1)) },
              { label: playing ? "Pause" : "Play", primary: true, onClick: () => setPlaying((p) => !p) },
              { label: "Next", onClick: () => setTrack((t) => t + 1) },
            ]}
          />
        </Canvas>
      </WebGLGate>
    </div>
  );
}

export function GlassTabBar3DDemo() {
  const [tab, setTab] = useState("home");
  const tabs = [
    { id: "home", label: "Home", icon: <Icon name="home" size={24} />, activeIcon: <Icon name="home" filled size={24} /> },
    { id: "search", label: "Search", icon: <Icon name="search" size={24} />, activeIcon: <Icon name="search" filled size={24} /> },
    { id: "calls", label: "Calls", icon: <Icon name="phone" size={24} />, activeIcon: <Icon name="phone" filled size={24} />, badge: 2 },
    { id: "me", label: "Profile", icon: <Icon name="user" size={24} /> },
  ];
  return <GlassTabBar3D items={tabs} value={tab} onValueChange={setTab} height={260} />;
}

export function ReactionBurst3DDemo() {
  const [burst, setBurst] = useState({ n: 0, e: "❤️", x: 0, y: 0 });
  const box = useRef<HTMLDivElement>(null);
  const fire = useCallback((e: string, x: number, y: number) => setBurst((b) => ({ n: b.n + 1, e, x, y })), []);
  return (
    <div
      ref={box}
      style={{ position: "relative", height: 340, display: "grid", placeItems: "end center", paddingBottom: 24, background: "linear-gradient(160deg,#1c1c2e,#2b1b3a)" }}
      onClick={(ev) => {
        if ((ev.target as HTMLElement).closest("button")) return;
        const r = ev.currentTarget.getBoundingClientRect();
        fire(burst.e, ev.clientX - r.left, ev.clientY - r.top);
      }}
    >
      <ReactionBurst3D trigger={burst.n} emoji={burst.e} x={burst.x} y={burst.y} />
      <div style={row} role="group" aria-label="Reactions">
        {[["❤️", "Love"], ["😂", "Haha"], ["🔥", "Fire"], ["👏", "Applause"]].map(([e, l]) => (
          <button key={l} type="button" aria-label={l} style={{ fontSize: 28, width: 52, height: 52, borderRadius: 26, border: 0, background: "rgb(255 255 255 / 0.15)" }} onClick={(ev) => {
            const b = ev.currentTarget.getBoundingClientRect();
            const r = box.current!.getBoundingClientRect();
            fire(e!, b.left + b.width / 2 - r.left, b.top - r.top);
          }}>
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProfileCard3DDemo() {
  const [flipped, setFlipped] = useState(false);
  return (
    <div style={{ display: "grid", placeItems: "center", padding: 30, background: "var(--lk-bg)" }}>
      <ProfileCard3D
        person={{ ...people.mira!, name: "Mira Holt", handle: "@mira.holt" }}
        stats={[{ label: "Posts", value: 1284 }, { label: "Followers", value: 128_440 }, { label: "Following", value: 312 }]}
        bio="Illustrator and weekend climber. Drawing one small city a day until I run out of cities."
        details={[{ label: "Joined", value: "March 2021" }, { label: "Based in", value: "Lisbon" }]}
        palette="dusk"
        flipped={flipped}
        onFlippedChange={setFlipped}
      />
    </div>
  );
}

export function ProductSpin3DDemo() {
  return <ProductSpin3D faces={boxFaces} label="Sonic headphones box" height={380} />;
}

export function GlassCard3DDemo() {
  const [at] = useState(() => Date.now() + 23 * 3600e3);
  return (
    <div style={{ display: "grid", placeItems: "center", padding: 30, background: paletteToCssFallback(gradientPalettes.aurora) }}>
      <div style={{ width: "min(400px, 100%)" }}>
        <GlassCard3D>
          <QuoteCard title="Your Nimbus 11, 128 GB" amount={money(18500, "INR")} range="₹16,000 – ₹21,000" factors={[{ label: "Battery health 84%", impact: "down", amount: "−₹900" }]} expiresAt={at} onAccept={() => undefined} />
        </GlassCard3D>
      </div>
    </div>
  );
}

export function CartDrop3DDemo() {
  const [count, setCount] = useState(2);
  const [drop, setDrop] = useState<{ id: number; image: string } | null>(null);
  const ps = productsFor("INR", ["sneaker", "headphones", "watch"]);
  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 16, padding: 24 }}>
      <CartDrop3D count={count} drop={drop} size={180} />
      <div style={row}>
        {ps.map((p) => (
          <Button key={p.id} size="sm" variant="tinted" onClick={() => { setCount((c) => c + 1); setDrop({ id: Date.now(), image: p.image }); }}>Add {p.brand}</Button>
        ))}
        <Button size="sm" variant="plain" onClick={() => setCount(0)}>Empty</Button>
      </div>
    </div>
  );
}

export function MatchBurst3DDemo() {
  const [n, setN] = useState(1);
  const them = portrait({ scene: "sunset", skin: "#c68c5c", hair: "long", hairColor: "#2a1a14", shirt: "#f2efe9", scale: 1.5 });
  return (
    <div style={{ display: "grid", justifyItems: "center", alignContent: "center", gap: 14, padding: 20 }}>
      <MatchBurst3D a={ME.photo} b={them} trigger={n} size={280} />
      <Button size="sm" variant="tinted" onClick={() => setN((x) => x + 1)}>Play again</Button>
    </div>
  );
}

export function ActionDiscs3DDemo() {
  const [last, setLast] = useState("");
  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 14, padding: 30 }}>
      <ActionDiscs3D discs={[{ id: "pass", glyph: "close", color: "#6e6e73" }, { id: "super", glyph: "star", color: "#0a84ff" }, { id: "like", glyph: "heart", color: "#ff2d55", filled: true }, { id: "boost", glyph: "bolt", color: "#a64fe0" }]}>
        <ActionRow label="Actions" actions={[{ kind: "pass", onPress: () => setLast("Pass") }, { kind: "super", onPress: () => setLast("Super like") }, { kind: "like", onPress: () => setLast("Like") }, { kind: "boost", onPress: () => {}, locked: true }]} />
      </ActionDiscs3D>
      <p style={{ margin: 0, color: "var(--lk-text-secondary)", fontSize: 14 }} aria-live="polite">{last || "Embossed 3D discs under real DOM buttons."}</p>
    </div>
  );
}

/* ================================================================== 7c: media showpieces */

export function CoverFlow3DDemo() {
  const [value, setValue] = useState(COVERS[3]!.id);
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div style={{ padding: "18px 0 10px" }}>
      <CoverFlow3D items={COVERS} value={value} onValueChange={setValue} onSelect={(c) => setPicked(c.title)} label="Albums" height={300} />
      <p style={{ textAlign: "center", margin: "8px 0 0", color: "var(--lk-text-secondary)", font: "400 13px/1.4 var(--lk-font)" }}>{picked ? `Opened “${picked}”` : "Drag, scroll sideways, or use ← →. Enter opens the centre cover."}</p>
    </div>
  );
}

export function RecordDisc3DDemo() {
  const lib = useDemoLibrary();
  if (!lib.ready) return <p style={{ padding: 24, color: "var(--lk-text-secondary)" }} role="status">Generating audio…</p>;
  return <RecordPlayer tracks={lib.tracks} />;
}

function RecordPlayer({ tracks }: { tracks: Track[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const p = usePlayer({ media: audio, tracks, from: "Demo album" });
  const playing = useMediaState(p.controller, (s) => !s.paused);
  const t = p.track ?? tracks[0]!;
  return (
    <div style={{ display: "grid", justifyItems: "center", alignContent: "center", gap: 14, padding: 20 }}>
      <audio ref={audio} />
      <RecordDisc3D playing={playing} art={t.artwork ?? ""} title={t.title} subtitle={t.artist} size={300} onScratch={(s) => p.controller.seekBy(s)} />
      <div style={{ ...row, justifyContent: "center" }}>
        <PlayButton media={p.controller} size="lg" />
        <span style={{ font: "500 14px/1.3 var(--lk-font)", color: "var(--lk-text-secondary)" }}>{t.title} · {t.artist}</span>
      </div>
    </div>
  );
}

export function GameShelf3DDemo() {
  const games = useMemo(() => library(12).slice(0, 7), []);
  const [open, setOpen] = useState<string | null>(null);
  const g = games.find((x) => x.id === open);
  return (
    <div style={{ padding: "10px 0", minBlockSize: "100%", display: "grid", alignContent: "center" }}>
      <GameShelf3D games={games.map((x) => ({ id: x.id, title: x.title, subtitle: x.developer, cover: x.cover ?? "", accent: x.accent }))} onSelect={(x) => setOpen(x.id)} label="Favourite games" height={300} />
      <Dialog open={!!g} onOpenChange={(o) => !o && setOpen(null)} title={g?.title ?? ""} hideTitle width={880}>
        {g && <GameDetail game={g} now={NOW} launchOptions={LAUNCH} achievements={achievementsFor(g)} friends={FRIENDS} activity={ACTIVITY} headingLevel={2} />}
      </Dialog>
    </div>
  );
}
