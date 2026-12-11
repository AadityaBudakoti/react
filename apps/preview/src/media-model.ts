/**
 * Preview content for @aadi-ui/media (batch 7a). Everything is generated in the browser, offline:
 * - audio: soft chord progressions rendered with the Web Audio API (OfflineAudioContext) into WAV blobs;
 * - artwork: canvas gradients exported as PNG data URLs (so the colour sampler can read them);
 * - video: a 20 s clip made with ffmpeg at build time (scripts/make-media.mjs), inlined in the single-file build.
 * Track, artist and album names are invented.
 */
import { useEffect, useState } from "react";
import type { Track } from "@aadi-ui/media";
import clipWebm from "./media-assets/clip.webm?url";
import clipMp4 from "./media-assets/clip.mp4?url";

export const VIDEO_SOURCES = [
  { src: clipWebm, type: 'video/webm; codecs="vp8, vorbis"' },
  { src: clipMp4, type: 'video/mp4; codecs="avc1.42E01E, mp4a.40.2"' },
];

/* ------------------------------------------------------------------ artwork */
const PALETTES: [string, string, string][] = [
  ["#ff9e6d", "#c2305a", "#2b0d24"],
  ["#8fe3cf", "#2a7fa8", "#0b1f33"],
  ["#ffd36e", "#e2683c", "#3b1020"],
  ["#c6a7ff", "#5b3fd1", "#120c2e"],
  ["#a8f0a0", "#2f8f6a", "#0d2a22"],
  ["#ffc2d8", "#d14a8b", "#2e0c22"],
];
const artCache = new Map<string, string>();
/** A generated cover: a gradient with soft circles and a horizon line. */
export function coverArt(seed: number, size = 600): string | undefined {
  if (typeof document === "undefined") return undefined;
  const key = `${seed}:${size}`;
  const hit = artCache.get(key);
  if (hit) return hit;
  const [a, b, c] = PALETTES[seed % PALETTES.length]!;
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d");
  if (!g) return undefined;
  const lin = g.createLinearGradient(0, 0, size * 0.4, size);
  lin.addColorStop(0, a);
  lin.addColorStop(0.55, b);
  lin.addColorStop(1, c);
  g.fillStyle = lin;
  g.fillRect(0, 0, size, size);
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 5; i++) {
    const x = rnd() * size, y = rnd() * size * 0.8, rad = size * (0.08 + rnd() * 0.25);
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(255,255,255,0.45)");
    rg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = rg;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.lineWidth = size / 160;
  for (let k = 0; k < 3; k++) {
    g.beginPath();
    const base = size * (0.62 + k * 0.08);
    for (let x = 0; x <= size; x += size / 60) g.lineTo(x, base + Math.sin(x / size * Math.PI * (2 + k) + seed) * size * 0.03);
    g.stroke();
  }
  const url = cv.toDataURL("image/png");
  artCache.set(key, url);
  return url;
}

/* ------------------------------------------------------------------ audio */
const NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12);
interface Recipe {
  seconds: number;
  /** Chords as MIDI note lists, one per bar. */
  chords: number[][];
  bpm: number;
  bright: number;
}
const RECIPES: Recipe[] = [
  { seconds: 42, bpm: 72, bright: 0.5, chords: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]] },
  { seconds: 36, bpm: 84, bright: 0.7, chords: [[50, 57, 62, 65], [55, 58, 62, 67], [48, 55, 60, 64], [53, 57, 60, 64]] },
  { seconds: 45, bpm: 66, bright: 0.4, chords: [[52, 59, 64, 67], [48, 55, 60, 64], [55, 59, 62, 66], [50, 57, 62, 66]] },
  { seconds: 33, bpm: 90, bright: 0.8, chords: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]] },
  { seconds: 40, bpm: 76, bright: 0.6, chords: [[49, 56, 61, 64], [54, 57, 61, 66], [47, 54, 59, 63], [52, 56, 59, 64]] },
];

function wavFromChannel(data: Float32Array, rate: number): Blob {
  const n = data.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  w(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i]!)) * 32767, true);
  return new Blob([buf], { type: "audio/wav" });
}

/** Renders one recipe with the Web Audio API (pads + a soft arpeggio + bass), mono 22.05 kHz. */
async function render(r: Recipe): Promise<Blob> {
  const rate = 22050;
  const len = Math.floor(r.seconds * rate);
  const Ctx = typeof OfflineAudioContext !== "undefined" ? OfflineAudioContext : null;
  if (!Ctx) return wavFromChannel(new Float32Array(len), rate);
  const ctx = new Ctx(1, len, rate);
  const master = ctx.createGain();
  master.gain.value = 0.22;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1200 + r.bright * 2200;
  lp.connect(master);
  master.connect(ctx.destination);
  const bar = (60 / r.bpm) * 4;
  const bars = Math.ceil(r.seconds / bar);
  for (let b = 0; b < bars; b++) {
    const chord = r.chords[b % r.chords.length]!;
    const t0 = b * bar;
    // pad
    for (const n of chord) {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = NOTE(n);
      o.detune.value = (n % 3) * 4 - 4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + bar * 0.3);
      g.gain.linearRampToValueAtTime(0.0, t0 + bar * 1.05);
      o.connect(g).connect(lp);
      o.start(t0);
      o.stop(t0 + bar * 1.1);
    }
    // bass
    const bo = ctx.createOscillator();
    bo.type = "sine";
    bo.frequency.value = NOTE(chord[0]! - 12);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0, t0);
    bg.gain.linearRampToValueAtTime(0.5, t0 + 0.05);
    bg.gain.exponentialRampToValueAtTime(0.01, t0 + bar);
    bo.connect(bg).connect(master);
    bo.start(t0);
    bo.stop(t0 + bar);
    // arpeggio (eighths)
    const step = bar / 8;
    for (let k = 0; k < 8; k++) {
      const n = chord[[0, 1, 2, 3, 2, 1, 3, 2][k]!]! + 12;
      const t = t0 + k * step;
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = NOTE(n);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12 * r.bright, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + step * 1.8);
      o.connect(g).connect(lp);
      o.start(t);
      o.stop(t + step * 2);
    }
  }
  // fade out
  master.gain.setValueAtTime(0.22, Math.max(0, r.seconds - 2.5));
  master.gain.linearRampToValueAtTime(0, r.seconds);
  const out = await ctx.startRendering();
  return wavFromChannel(out.getChannelData(0), rate);
}

let audioUrls: Promise<string[]> | null = null;
/** Renders all demo tracks once per page (about 200 KB per 10 s, kept as blob URLs). */
export function demoAudio(): Promise<string[]> {
  if (!audioUrls) audioUrls = Promise.all(RECIPES.map(async (r) => URL.createObjectURL(await render(r))));
  return audioUrls;
}

/* ------------------------------------------------------------------ catalogue */
export const ALBUM = { title: "Low Tide Lanterns", artist: "Mira Vale", year: 2026, genre: "Ambient" };

const LRC_1 = `[ti:Harbour Lights at Four]
[ar:Mira Vale]
[00:00.50]
[00:03.00]Harbour lights at four in the morning
[00:07.20]Boats asleep with their ropes undone
[00:11.40]I keep a lantern for the ones returning
[00:15.60]Counting waves until the sun
[00:20.00]
[00:22.40]Hold the line, hold the line
[00:26.60]Salt and silver, yours and mine
[00:30.80]Hold the line, the tide will turn
[00:35.00]Leave a light for me to learn
[00:39.00] `;

const LRC_2 = `[00:01.00]Paper moons over Fenwick Street
[00:05.50]Every window a different song
[00:10.00]We were humming the same four chords
[00:14.50]Never knowing the words were wrong
[00:19.00]
[00:21.00]Oh, slow down, slow down
[00:25.50]Let the evening find its feet
[00:30.00]Paper moons over Fenwick Street`;

const UNSYNCED = `This song has words, but no time stamps yet.

So they show as plain text,
and nothing scrolls on its own.`;

export function makeTracks(): Track[] {
  const base: Omit<Track, "artwork">[] = [
    { id: "t1", title: "Harbour Lights at Four", artist: ALBUM.artist, album: ALBUM.title, duration: RECIPES[0]!.seconds, lyrics: LRC_1 },
    { id: "t2", title: "Paper Moons", artist: ALBUM.artist, album: ALBUM.title, duration: RECIPES[1]!.seconds, lyrics: LRC_2, explicit: true },
    { id: "t3", title: "A Very Long Song Title That Keeps Going Past the Edge of the Screen (Extended Night Version)", artist: `${ALBUM.artist} & The Quiet Hours Ensemble`, album: ALBUM.title, duration: RECIPES[2]!.seconds, lyrics: UNSYNCED },
    { id: "t4", title: "Tidewater", artist: ALBUM.artist, album: ALBUM.title, duration: RECIPES[3]!.seconds },
    { id: "t5", title: "Lanterns, Slowly", artist: ALBUM.artist, album: ALBUM.title, duration: RECIPES[4]!.seconds },
  ];
  return base.map((t, i) => ({ ...t, artwork: coverArt(i === 0 ? 0 : i) }));
}

/** Extra tracks for "Play next" / "Add to queue" from elsewhere in the library. */
export function makeSingles(): Track[] {
  return [
    { id: "s1", title: "Northbound", artist: "Odile Park", album: "Signals", duration: 36, artwork: coverArt(1, 300) },
    { id: "s2", title: "Glass Orchard", artist: "Teo Marsh", album: "Glass Orchard", duration: 33, artwork: coverArt(4, 300) },
  ];
}

export const ALBUM_ART = () => coverArt(0);

/**
 * Tracks with generated audio. `src` is filled in once rendering finishes (a few hundred ms);
 * singles reuse the album's audio.
 */
export function useDemoLibrary() {
  const [urls, setUrls] = useState<string[] | null>(null);
  const [tracks] = useState(makeTracks);
  const [singles] = useState(makeSingles);
  useEffect(() => {
    let live = true;
    void demoAudio().then((u) => live && setUrls(u));
    return () => {
      live = false;
    };
  }, []);
  const withSrc = urls ? tracks.map((t, i) => ({ ...t, src: urls[i] })) : tracks;
  const singlesSrc = urls ? singles.map((t, i) => ({ ...t, src: urls[(i + 3) % urls.length] })) : singles;
  return { tracks: withSrc, singles: singlesSrc, ready: !!urls };
}

/* ------------------------------------------------------------------ video captions */
const EN: [number, number, string][] = [
  [0.5, 4, "The tide comes in slowly here."],
  [4.5, 8.5, "Every evening, the same soft colours."],
  [9, 13, "Watch the light drift across the water."],
  [13.5, 18, "And then, just like that, it’s night."],
];
const ES: [number, number, string][] = [
  [0.5, 4, "Aquí la marea sube despacio."],
  [4.5, 8.5, "Cada tarde, los mismos colores suaves."],
  [9, 13, "Mira la luz moverse sobre el agua."],
  [13.5, 18, "Y de pronto, ya es de noche."],
];
/** Adds English and Spanish caption tracks to a video (no files: cues built in script). */
export function addDemoCaptions(v: HTMLVideoElement) {
  if (typeof VTTCue === "undefined" || (v as HTMLVideoElement & { __lkmCaptions?: boolean }).__lkmCaptions) return;
  (v as HTMLVideoElement & { __lkmCaptions?: boolean }).__lkmCaptions = true;
  for (const [label, lang, cues] of [["English", "en", EN], ["Español", "es", ES]] as const) {
    const t = v.addTextTrack("captions", label, lang);
    t.mode = "hidden";
    for (const [a, b, text] of cues) t.addCue(new VTTCue(a, b, text));
    t.mode = "disabled";
  }
}

/** Approximate frame of the demo clip at time t (for the scrubber's thumbnail slot). */
export function clipThumbStyle(t: number) {
  const x = 240 + 150 * Math.sin(t * 0.6) - 30;
  const y = 135 + 70 * Math.cos(t * 0.9) - 30;
  return { x: x / 480, y: y / 270 };
}
