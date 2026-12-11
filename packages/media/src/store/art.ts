/**
 * Generated store artwork (batch 7c): app icons, screenshots and achievement badges as small SVG
 * strings returned as data URLs. Pure string building, deterministic per seed (same bytes on the
 * server and in the browser), offline. Motifs are abstract geometry on purpose: nothing here
 * should look like a real company's mark.
 */
import { hashString } from "../browse/shared";

/** Two colours for a gradient (top-left → bottom-right) and an ink for the motif. */
export type IconPalette = [string, string, string];

/** Bright, friendly icon palettes (gradient start, gradient end, motif ink). */
export const ICON_PALETTES: IconPalette[] = [
  ["#5ac8fa", "#0a5ad6", "#ffffff"],
  ["#ffb340", "#f2542d", "#ffffff"],
  ["#7cf0b8", "#139e7a", "#ffffff"],
  ["#c3a6ff", "#6236d8", "#ffffff"],
  ["#ff8fb1", "#d6246b", "#ffffff"],
  ["#2f3542", "#0b0d12", "#f5d76e"],
  ["#fff3c4", "#ffc93c", "#3d2a00"],
  ["#e7f0ff", "#b7cdf5", "#1d3a78"],
  ["#8ee3f0", "#1b7f9e", "#ffffff"],
  ["#ffd1b8", "#e2725b", "#ffffff"],
  ["#2b2d6e", "#121331", "#7ee0ff"],
  ["#d8f7c8", "#6cc24a", "#16320c"],
];

function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const seedOf = (s: string | number) => (typeof s === "number" ? Math.abs(Math.floor(s)) + 1 : hashString(s));
const f1 = (n: number) => Math.round(n * 10) / 10;
const url = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Number of icon motifs `appIconArt` can draw. */
export const ICON_MOTIFS = 12;

function motif(i: number, ink: string, r: () => number): string {
  const s = `fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"`;
  switch (i % ICON_MOTIFS) {
    case 0: // stacked rounded bars (notes, lists)
      return `<g fill="${ink}"><rect x="64" y="70" width="128" height="22" rx="11"/><rect x="64" y="117" width="96" height="22" rx="11" opacity=".8"/><rect x="64" y="164" width="112" height="22" rx="11" opacity=".6"/></g>`;
    case 1: // three waves
      return `<g ${s} stroke-width="16"><path d="M52 100q19-24 38 0t38 0 38 0 38 0"/><path d="M52 140q19-24 38 0t38 0 38 0 38 0" opacity=".75"/><path d="M52 180q19-24 38 0t38 0 38 0 38 0" opacity=".5"/></g>`;
    case 2: // peaks
      return `<path d="M40 190 100 96l34 50 24-34 58 78z" fill="${ink}"/><circle cx="178" cy="74" r="16" fill="${ink}" opacity=".85"/>`;
    case 3: { // hexagon in a hexagon
      const hex = (r: number) => Array.from({ length: 6 }, (_, k) => { const t = (Math.PI / 3) * k + Math.PI / 6; return `${f1(128 + Math.cos(t) * r)},${f1(128 + Math.sin(t) * r)}`; }).join(" ");
      return `<polygon points="${hex(76)}" fill="none" stroke="${ink}" stroke-width="14" stroke-linejoin="round"/><polygon points="${hex(34)}" fill="${ink}" opacity=".8"/>`;
    }
    case 4: // dot grid with one accent
      return `<g fill="${ink}">${Array.from({ length: 16 }, (_, k) => `<circle cx="${80 + (k % 4) * 32}" cy="${80 + Math.floor(k / 4) * 32}" r="${k === Math.floor(r() * 16) ? 13 : 8}" opacity="${k % 3 ? 0.65 : 1}"/>`).join("")}</g>`;
    case 5: // a ring of dots, one bigger
      return `<g fill="${ink}">${Array.from({ length: 8 }, (_, k) => { const t = (Math.PI / 4) * k - Math.PI / 2; return `<circle cx="${f1(128 + Math.cos(t) * 66)}" cy="${f1(128 + Math.sin(t) * 66)}" r="${k === 0 ? 20 : 12}" opacity="${k === 0 ? 1 : 0.4 + k * 0.07}"/>`; }).join("")}</g>`;
    case 6: // leaf of two arcs
      return `<path d="M70 186C70 110 116 70 186 70c0 76-40 116-116 116z" fill="${ink}"/><path d="M78 178 170 86" fill="none" stroke="#000" stroke-linecap="round" stroke-width="8" opacity=".18"/>`;
    case 7: // chevrons
      return `<g ${s} stroke-width="18"><path d="M70 92l36 36-36 36"/><path d="M118 92l36 36-36 36" opacity=".7"/><path d="M166 92l20 20" opacity=".45"/><path d="M166 164l20-20" opacity=".45"/></g>`;
    case 8: // sun rays (offset, not centred)
      return `<circle cx="112" cy="140" r="38" fill="${ink}"/><g ${s} stroke-width="12">${Array.from({ length: 7 }, (_, k) => {
        const a = (-150 + k * 25) * (Math.PI / 180);
        return `<path d="M${f1(112 + Math.cos(a) * 58)} ${f1(140 + Math.sin(a) * 58)}L${f1(112 + Math.cos(a) * 82)} ${f1(140 + Math.sin(a) * 82)}"/>`;
      }).join("")}</g>`;
    case 9: // bars chart
      return `<g fill="${ink}"><rect x="58" y="138" width="28" height="60" rx="8" opacity=".6"/><rect x="100" y="98" width="28" height="100" rx="8" opacity=".8"/><rect x="142" y="62" width="28" height="136" rx="8"/><rect x="184" y="118" width="16" height="80" rx="8" opacity=".5"/></g>`;
    case 10: // orbit (ellipse + planet), tilted
      return `<g ${s} stroke-width="12"><ellipse cx="128" cy="128" rx="84" ry="34" transform="rotate(-24 128 128)"/></g><circle cx="128" cy="128" r="30" fill="${ink}"/><circle cx="196" cy="98" r="10" fill="${ink}" opacity=".8"/>`;
    default: // shape toys: a triangle, a circle and a bar
      return `<g fill="${ink}"><path d="M64 176 104 104 144 176z" opacity=".75"/><circle cx="168" cy="98" r="30"/><rect x="128" y="160" width="76" height="24" rx="12" opacity=".55"/></g>`;
  }
}

/** Options for `appIconArt`. */
export interface AppIconArtOptions {
  /** Seed: the same seed always draws the same icon. */
  seed: string | number;
  /** Motif 0–11; default picked by seed. */
  motif?: number;
  /** Colours; default picked from `ICON_PALETTES` by seed. */
  palette?: IconPalette;
}

/** A square app icon (gradient and an abstract motif) as an SVG string, 256 × 256. Round the corners in CSS. */
export function appIconArtSvg({ seed, motif: m, palette }: AppIconArtOptions): string {
  const n = seedOf(seed);
  const r = rng(n);
  const [a, b, ink] = palette ?? ICON_PALETTES[n % ICON_PALETTES.length]!;
  const mi = m ?? Math.floor(r() * ICON_MOTIFS);
  const rot = Math.round(r() * 3) * 90;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><radialGradient id="h" cx=".3" cy=".2" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="256" height="256" fill="url(#g)"/><rect width="256" height="256" fill="url(#h)"/><g transform="rotate(${mi === 8 || mi === 6 || mi === 2 ? 0 : rot} 128 128)">${motif(mi, ink, r)}</g></svg>`;
}

/** `appIconArtSvg` as a data URL, for `<img src>`. */
export function appIconArt(o: AppIconArtOptions): string {
  return url(appIconArtSvg(o));
}

/** Options for `screenshotArt`. */
export interface ScreenshotArtOptions {
  /** Seed: the same seed always draws the same screenshot. */
  seed: string | number;
  /** "phone" (9:19.5, portrait) or "tablet" (4:3, landscape). */
  kind?: "phone" | "tablet";
  /** Marketing caption across the top ("Plan your week in seconds"). */
  caption?: string;
  /** Colours; default picked from `ICON_PALETTES` by seed. */
  palette?: IconPalette;
  /** Layout 0–3 (list, cards, chart, canvas); default picked by seed. */
  layout?: number;
}

function wrapWords(text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    if ((line + " " + w).trim().length > max && line) {
      out.push(line);
      line = w;
    } else line = (line + " " + w).trim();
  }
  if (line) out.push(line);
  return out.slice(0, 2);
}

/**
 * A store screenshot: a caption band over a mock screen (rows, cards, a chart or a canvas) in the
 * app's colours. Phone shots are 300 × 650, tablet shots 640 × 480. About 2–3 KB.
 */
export function screenshotArtSvg({ seed, kind = "phone", caption, palette, layout }: ScreenshotArtOptions): string {
  const n = seedOf(seed);
  const r = rng(n);
  const [a, b, ink] = palette ?? ICON_PALETTES[n % ICON_PALETTES.length]!;
  const phone = kind === "phone";
  const W = phone ? 300 : 640;
  const H = phone ? 650 : 480;
  const lay = layout ?? Math.floor(r() * 4);
  const lines = caption ? wrapWords(caption, phone ? 18 : 34) : [];
  const capH = caption ? (phone ? 150 : 110) : 30;
  const fs = phone ? 24 : 26;
  const text = lines.map((l, i) => `<text x="${W / 2}" y="${(phone ? 70 : 52) + i * (fs + 6)}" text-anchor="middle" font-family="-apple-system,system-ui,sans-serif" font-size="${fs}" font-weight="700" fill="${ink}">${esc(l)}</text>`).join("");
  const sx = phone ? 22 : 40;
  const sw = W - sx * 2;
  const sy = capH;
  const sh = H - capH + 40;
  const card = (x: number, y: number, w: number, h: number, o = 1, fill = "#fff") => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="10" fill="${fill}" opacity="${o}"/>`;
  let body = "";
  const ix = sx + 16;
  const iw = sw - 32;
  if (lay === 0) {
    for (let k = 0; k < (phone ? 7 : 5); k++) {
      const y = sy + 56 + k * (phone ? 58 : 62);
      body += `<circle cx="${ix + 16}" cy="${y + 18}" r="14" fill="${k % 2 ? a : b}" opacity=".85"/>` + card(ix + 40, y + 8, iw * (0.45 + r() * 0.35), 10, 0.9, "#1c1c1e") + card(ix + 40, y + 24, iw * (0.3 + r() * 0.3), 8, 0.35, "#1c1c1e");
    }
  } else if (lay === 1) {
    const cols = phone ? 2 : 3;
    const cw = (iw - (cols - 1) * 12) / cols;
    for (let k = 0; k < (phone ? 6 : 6); k++) {
      const x = ix + (k % cols) * (cw + 12);
      const y = sy + 56 + Math.floor(k / cols) * (cw * 0.9 + 14);
      body += card(x, y, cw, cw * 0.9, 1, k % 3 === 0 ? a : k % 3 === 1 ? b : "#e9e9ee");
    }
  } else if (lay === 2) {
    const ch = phone ? 220 : 180;
    const pts = Array.from({ length: 9 }, (_, k) => `${f1(ix + (k / 8) * iw)},${f1(sy + 70 + ch - (0.2 + r() * 0.7) * ch)}`).join(" ");
    body += card(ix, sy + 52, iw, ch + 40, 1, "#f2f2f7") + `<polyline points="${pts}" fill="none" stroke="${b}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
    for (let k = 0; k < 3; k++) body += card(ix, sy + ch + 110 + k * 46, iw, 34, 1, "#f2f2f7");
  } else {
    body += card(ix, sy + 52, iw, sh - 140, 1, "#f7f7fa");
    for (let k = 0; k < 5; k++) body += `<circle cx="${f1(ix + 30 + r() * (iw - 60))}" cy="${f1(sy + 90 + r() * (sh - 220))}" r="${f1(14 + r() * 40)}" fill="${k % 2 ? a : b}" opacity=".7"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>${text}<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="${phone ? 30 : 18}" fill="#fff"/><rect x="${sx}" y="${sy}" width="${sw}" height="40" rx="${phone ? 30 : 18}" fill="#fff"/>${card(ix, sy + 18, iw * 0.4, 14, 0.9, "#1c1c1e")}${body}</svg>`;
}

/** `screenshotArtSvg` as a data URL. */
export function screenshotArt(o: ScreenshotArtOptions): string {
  return url(screenshotArtSvg(o));
}

/** Options for `badgeArt`. */
export interface BadgeArtOptions {
  /** Seed: the same seed always draws the same badge. */
  seed: string | number;
  /** Locked badges are drawn in greys. */
  locked?: boolean;
}

/** A generic achievement badge (a hexagon or round medal with a simple glyph), 128 × 128. */
export function badgeArt({ seed, locked }: BadgeArtOptions): string {
  const n = seedOf(seed);
  const r = rng(n);
  const [a, b] = locked ? ["#8e8e93", "#48484a"] : ICON_PALETTES[n % ICON_PALETTES.length]!;
  const hex = r() > 0.4;
  const shape = hex ? `<path d="M64 8l48 28v56l-48 28-48-28V36z" fill="url(#g)"/>` : `<circle cx="64" cy="64" r="54" fill="url(#g)"/>`;
  const g = Math.floor(r() * 4);
  const glyph = [
    `<path d="M64 36l8 17 19 3-14 13 3 19-16-9-16 9 3-19-14-13 19-3z" fill="#fff"/>`,
    `<path d="M44 66l14 14 28-30" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="M50 88V48l28 20z" fill="#fff"/><rect x="42" y="40" width="8" height="52" rx="4" fill="#fff"/>`,
    `<circle cx="64" cy="64" r="20" fill="none" stroke="#fff" stroke-width="9"/><circle cx="64" cy="64" r="6" fill="#fff"/>`,
  ][g];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${shape}${locked ? `<rect x="50" y="56" width="28" height="22" rx="4" fill="#fff"/><path d="M55 56v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#fff" stroke-width="5"/>` : glyph}</svg>`;
  return url(svg);
}

/**
 * A QR-like decorative grid for a seed (finder squares in three corners, random modules).
 * It is not a real QR code and cannot be scanned: label it as a demo wherever it is shown.
 */
export function demoQrSvg(seed: string | number, modules = 25): string {
  const r = rng(seedOf(seed));
  const N = modules;
  const finder = (x: number, y: number) => x < 8 && y < 8 ? true : x >= N - 8 && y < 8 ? true : x < 8 && y >= N - 8;
  let cells = "";
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (finder(x, y)) continue;
      if (r() > 0.52) cells += `M${x} ${y}h1v1h-1z`;
    }
  const sq = (x: number, y: number) => `<path d="M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5z" fill-rule="evenodd"/><path d="M${x + 2} ${y + 2}h3v3h-3z"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${N + 4} ${N + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${N + 4}" height="${N + 4}" fill="#fff"/><g fill="#111">${sq(0, 0)}${sq(N - 7, 0)}${sq(0, N - 7)}<path d="${cells}"/></g></svg>`;
}
