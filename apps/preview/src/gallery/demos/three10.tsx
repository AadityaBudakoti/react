/** Gallery demos: batch 10, the 3D set. */
import { useState } from "react";
import { CoinFlip3D, Dice3D, Globe3D, PinMap3D, type GlobeArc, type GlobePlace } from "@aadi-ui/react-three";
import { ImageRing, SegmentedControl, useToast, type RingImage } from "@aadi-ui/react";
import { photoAltOf, photoOr } from "@photos";
import type { DemoProps } from "../types";
import { COUNTS, WARDS } from "./civic-data";

const col = { display: "grid", justifyItems: "center", alignContent: "center", gap: 18, width: "100%", boxSizing: "border-box", paddingInline: 16 } as const;

const PLACES: GlobePlace[] = [
  { id: "ddn", name: "Dehradun", detail: "Home base", lng: 78.03, lat: 30.32 }, { id: "blr", name: "Bengaluru", detail: "Design team", lng: 77.59, lat: 12.97 },
  { id: "sin", name: "Singapore", detail: "Hosting", lng: 103.82, lat: 1.35 }, { id: "nbo", name: "Nairobi", detail: "Field partner", lng: 36.82, lat: -1.29 },
  { id: "ber", name: "Berlin", detail: "Research", lng: 13.4, lat: 52.52 }, { id: "nyc", name: "New York", detail: "Clients", lng: -74, lat: 40.71 },
  { id: "tyo", name: "Tokyo", detail: "Clients", lng: 139.69, lat: 35.69 }, { id: "syd", name: "Sydney", detail: "Support, overnight", lng: 151.21, lat: -33.87 },
];
const ROUTES: GlobeArc[] = [["ddn", "blr"], ["ddn", "ber"], ["ddn", "sin"], ["blr", "nbo"], ["ber", "nyc"], ["sin", "syd"], ["sin", "tyo"], ["nyc", "tyo"]].map(([from, to]) => ({ from: from!, to: to! }));
export function GlobeDemo() {
  return <div style={col}><Globe3D label="Where our teams work" places={PLACES} arcs={ROUTES} size={480} /></div>;
}

const PINS = [["office", "Town office", 6], ["water", "Water works", 13], ["nursery", "Town nursery", 17]].map(([id, name, w]) => {
  const r = WARDS[w as number]!.shape.coordinates[0] as number[][];
  return { id: id as string, name: name as string, lng: r.reduce((a, p) => a + p[0]!, 0) / r.length, lat: r.reduce((a, p) => a + p[1]!, 0) / r.length };
});
const AREAS = WARDS.map((w) => ({ id: w.id, name: `Ward ${w.number}, ${(w.name as { en: string }).en}`, shape: w.shape }));
export function PinMapDemo({ thumb }: DemoProps) {
  const [tone, setTone] = useState<"blue" | "green" | "orange" | "purple">("blue");
  const { toast } = useToast();
  return (
    <div style={col}>
      <PinMap3D label="Open complaints by ward" areas={AREAS} pins={PINS} values={COUNTS} formatValue={(n) => (n === 1 ? "1 open complaint" : `${n} open complaints`)} defaultValue="w8" tone={tone} onPinSelect={(p) => toast({ title: `Opens ${p.name}` })} />
      {!thumb && <SegmentedControl aria-label="Colour" value={tone} onValueChange={setTone} options={[{ value: "blue", label: "Blue" }, { value: "green", label: "Green" }, { value: "orange", label: "Orange" }, { value: "purple", label: "Purple" }]} />}
    </div>
  );
}

const hills = (a: string, b: string, c: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice"><rect width="300" height="400" fill="${a}"/><circle cx="210" cy="110" r="34" fill="#fff" opacity=".85"/><path d="M0 250Q80 150 160 230T300 190V400H0Z" fill="${b}"/><path d="M0 320Q90 240 190 310T300 280V400H0Z" fill="${c}"/></svg>`)}`;
const SHOTS: [string, string, string, string, string][] = [
  ["grid-golden-peak", "Last light on the peak", "#f5a36b", "#a8566a", "#4b2a4a"], ["grid-tea-garden", "Tea garden, second flush", "#a6d8c2", "#4f9a78", "#1f5a43"], ["grid-river", "The river after rain", "#8fc6e8", "#4d86ad", "#1d4a66"], ["grid-misty", "Six in the morning", "#c4d3dc", "#7f98a8", "#3c5566"],
  ["grid-boats", "Boats waiting for the tide", "#bfe3ee", "#5aa3b8", "#1f5f73"], ["grid-rooftops", "Rooftops in the old town", "#f0d2a8", "#b9805a", "#6d4030"], ["grid-palms", "Palms on the coast road", "#a8dcd0", "#3f9c8a", "#1b594f"], ["grid-river-dusk", "Dusk from the bridge", "#d9a7c7", "#8a5f93", "#3f2d57"], ["grid-peaks", "First snow", "#dfe8f2", "#93a9c2", "#46607c"],
];
const RING: RingImage[] = SHOTS.map(([id, caption, a, b, c]) => ({ id, caption, src: photoOr(id, hills(a, b, c)), alt: photoAltOf(id) ?? caption }));
export function ImageRingDemo({ thumb }: DemoProps) {
  const [n, setN] = useState("9");
  const { toast } = useToast();
  return (
    <div style={{ ...col, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <ImageRing key={n} label="Places we’ve been" images={RING.slice(0, +n)} onSelect={(i) => toast({ title: `Opens “${String(i.caption)}”` })} />
      {!thumb && <SegmentedControl aria-label="Number of pictures" value={n} onValueChange={setN} options={[{ value: "9", label: "9 pictures" }, { value: "4", label: "4" }, { value: "1", label: "1" }]} />}
    </div>
  );
}

export function DiceDemo({ thumb }: DemoProps) {
  const [n, setN] = useState(2), [log, setLog] = useState<number[]>([]);
  return (
    <div style={col}>
      <Dice3D count={n} color={n === 1 ? "red" : "white"} onRoll={(_, t) => setLog((l) => [t, ...l].slice(0, 6))} />
      {!thumb && <><SegmentedControl aria-label="How many dice" value={String(n)} onValueChange={(v) => { setN(+v); setLog([]); }} options={["1", "2", "3", "5"].map((v) => ({ value: v, label: v }))} />
        <p style={{ margin: 0, minHeight: 22, font: "14px/1.5 var(--lk-font)", color: "var(--lk-text-secondary)" }}>{log.length > 0 && `Last totals: ${log.join(", ")}`}</p></>}
    </div>
  );
}

export function CoinDemo({ thumb }: DemoProps) {
  const [w, setW] = useState("plain");
  return (
    <div style={col}>
      {w === "plain" && <CoinFlip3D />}
      {w === "own" && <CoinFlip3D metal="silver" heads={{ label: "Bat", mark: "बल्ला" }} tails={{ label: "Bowl", mark: "गेंद" }} labels={{ flip: "Toss", hint: "Press for the toss", result: (s) => `${s} first` }} />}
      {w === "server" && <CoinFlip3D metal="copper" flip={() => new Promise((_, no) => setTimeout(no, 900))} />}
      {!thumb && <SegmentedControl aria-label="Example" value={w} onValueChange={setW} options={[{ value: "plain", label: "Heads or tails" }, { value: "own", label: "Your own faces" }, { value: "server", label: "Server doesn’t answer" }]} />}
    </div>
  );
}
