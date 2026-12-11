/**
 * Generated artwork for previews, placeholders and tests: posters, backdrops, stills, square art
 * and title art drawn as small SVG strings (gradients, shapes and type), returned as data URLs.
 * Pure string building: the same seed gives the same bytes on the server and in the browser, and
 * nothing is downloaded. A poster is about 2–4 KB.
 */
import { hashString } from "./shared";

/** Shapes the generator can draw. */
export type ArtShape = "poster" | "backdrop" | "still" | "square";

/** Three colours: light, mid and dark. */
export type ArtPalette = [string, string, string];

/** Calm, cinematic palettes (light, mid, dark). */
export const ART_PALETTES: ArtPalette[] = [
  ["#ffb38a", "#b23a5a", "#1b0b1f"],
  ["#9fe8ff", "#2b6f9e", "#08162a"],
  ["#ffe08a", "#d0663a", "#2a0f12"],
  ["#c9b5ff", "#5a43c9", "#110b2c"],
  ["#a8f0c6", "#2a8a6e", "#0a221c"],
  ["#ffc1dc", "#c2457e", "#260a1d"],
  ["#f6f0d8", "#7a8a6a", "#151a12"],
  ["#ffd6a6", "#8a4a2a", "#1a0e08"],
  ["#b8d8ff", "#4a5a9a", "#0c1024"],
  ["#ff9f8f", "#6a2a4a", "#120814"],
];

/** Options for `generatedArt`. */
export interface GeneratedArtOptions {
  /** Seed: the same seed always draws the same picture. */
  seed: string | number;
  /** Aspect: poster 2:3, backdrop and still 16:9, square 1:1. */
  shape: ArtShape;
  /** Title set in the art (posters and stills; backdrops never carry text). Omit for none. */
  title?: string;
  /** Small line above the title on posters ("A FILM BY …"). */
  tagline?: string;
  /** Colours; default picked from `ART_PALETTES` by seed. */
  palette?: ArtPalette;
  /** Scene 0–7; default picked by seed. */
  scene?: number;
}

const SIZE: Record<ArtShape, [number, number]> = { poster: [400, 600], backdrop: [1600, 900], still: [640, 360], square: [500, 500] };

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
const f1 = (n: number) => Math.round(n * 10) / 10;
const seedOf = (s: string | number) => (typeof s === "number" ? Math.abs(Math.floor(s)) + 1 : hashString(s));

/** Wraps words into at most `max` lines of about `chars` characters. */
function wrap(text: string, chars: number, max: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= chars) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > max) {
    const keep = lines.slice(0, max);
    keep[max - 1] = `${keep[max - 1]!.replace(/[.,;:]?$/, "")}…`;
    return keep;
  }
  return lines;
}

/** The picture itself (no text): one of eight scenes. */
function scene(n: number, w: number, h: number, [a, b, c]: ArtPalette, r: () => number, id: string): string {
  const s: string[] = [];
  s.push(`<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="0.62" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><radialGradient id="${id}g"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient></defs>`);
  s.push(`<rect width="${w}" height="${h}" fill="url(#${id}s)"/>`);
  const m = Math.min(w, h);
  switch (n % 8) {
    case 0: {
      // horizon: sun and three ridges
      const cx = w * (0.3 + r() * 0.4), cy = h * (0.42 + r() * 0.1), rad = m * (0.16 + r() * 0.08);
      s.push(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(rad * 2.4)}" fill="url(#${id}g)" opacity="0.55"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(rad)}" fill="${a}"/>`);
      for (let k = 0; k < 3; k++) {
        const base = h * (0.58 + k * 0.12);
        let d = `M0 ${h} L0 ${f1(base)}`;
        for (let x = 0; x <= w; x += w / 8) d += ` L${f1(x)} ${f1(base - r() * h * 0.14)}`;
        d += ` L${w} ${h} Z`;
        s.push(`<path d="${d}" fill="${c}" opacity="${0.55 + k * 0.2}"/>`);
      }
      break;
    }
    case 1: {
      // rings
      const cx = w * (0.55 + r() * 0.3), cy = h * (0.3 + r() * 0.3);
      for (let k = 1; k <= 9; k++) s.push(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(k * m * 0.075)}" fill="none" stroke="${a}" stroke-opacity="${f1(0.9 - k * 0.09)}" stroke-width="${f1(m * 0.012)}"/>`);
      s.push(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(m * 0.05)}" fill="${a}"/>`);
      break;
    }
    case 2: {
      // city at night
      s.push(`<circle cx="${f1(w * 0.75)}" cy="${f1(h * 0.22)}" r="${f1(m * 0.08)}" fill="${a}" opacity="0.9"/>`);
      let x = 0;
      while (x < w) {
        const bw = w * (0.06 + r() * 0.08), bh = h * (0.25 + r() * 0.4);
        s.push(`<rect x="${f1(x)}" y="${f1(h - bh)}" width="${f1(bw)}" height="${f1(bh)}" fill="${c}"/>`);
        for (let k = 0; k < 6; k++) if (r() > 0.45) s.push(`<rect x="${f1(x + bw * (0.15 + r() * 0.6))}" y="${f1(h - bh + bh * (0.08 + r() * 0.7))}" width="${f1(m * 0.012)}" height="${f1(m * 0.018)}" fill="${a}" opacity="0.85"/>`);
        x += bw + w * 0.008;
      }
      break;
    }
    case 3: {
      // waves
      for (let k = 0; k < 6; k++) {
        const base = h * (0.35 + k * 0.11), amp = h * (0.02 + r() * 0.03), ph = r() * 6;
        let d = `M0 ${h} L0 ${f1(base)}`;
        for (let x = 0; x <= w; x += w / 24) d += ` L${f1(x)} ${f1(base + Math.sin(x / w * Math.PI * 3 + ph) * amp)}`;
        d += ` L${w} ${h} Z`;
        s.push(`<path d="${d}" fill="${k % 2 ? b : c}" opacity="${f1(0.35 + k * 0.1)}"/>`);
      }
      s.push(`<circle cx="${f1(w * (0.2 + r() * 0.6))}" cy="${f1(h * 0.22)}" r="${f1(m * 0.07)}" fill="${a}"/>`);
      break;
    }
    case 4: {
      // planet with a ring, stars
      for (let k = 0; k < 40; k++) s.push(`<circle cx="${f1(r() * w)}" cy="${f1(r() * h)}" r="${f1(m * 0.003 + r() * m * 0.004)}" fill="#fff" opacity="${f1(0.3 + r() * 0.6)}"/>`);
      const cx = w * (0.35 + r() * 0.3), cy = h * (0.45 + r() * 0.1), rad = m * 0.2;
      s.push(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(rad)}" fill="${b}"/><circle cx="${f1(cx - rad * 0.3)}" cy="${f1(cy - rad * 0.3)}" r="${f1(rad * 0.85)}" fill="url(#${id}g)" opacity="0.6"/>`);
      s.push(`<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rad * 1.9)}" ry="${f1(rad * 0.42)}" fill="none" stroke="${a}" stroke-width="${f1(m * 0.014)}" transform="rotate(-14 ${f1(cx)} ${f1(cy)})"/>`);
      break;
    }
    case 5: {
      // striped sun over a perspective grid
      const cx = w / 2, cy = h * 0.5, rad = m * 0.24;
      s.push(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(rad)}" fill="${a}"/>`);
      for (let k = 0; k < 5; k++) s.push(`<rect x="${f1(cx - rad)}" y="${f1(cy + rad * (0.1 + k * 0.18))}" width="${f1(rad * 2)}" height="${f1(rad * (0.03 + k * 0.02))}" fill="${b}"/>`);
      s.push(`<rect y="${f1(h * 0.62)}" width="${w}" height="${f1(h * 0.38)}" fill="${c}"/>`);
      for (let k = -8; k <= 8; k++) s.push(`<line x1="${f1(cx + k * w * 0.02)}" y1="${f1(h * 0.62)}" x2="${f1(cx + k * w * 0.16)}" y2="${h}" stroke="${a}" stroke-opacity="0.5" stroke-width="${f1(m * 0.004)}"/>`);
      for (let k = 1; k <= 6; k++) s.push(`<line x1="0" x2="${w}" y1="${f1(h * 0.62 + (h * 0.38) * (k / 6) ** 1.8)}" y2="${f1(h * 0.62 + (h * 0.38) * (k / 6) ** 1.8)}" stroke="${a}" stroke-opacity="0.45" stroke-width="${f1(m * 0.004)}"/>`);
      break;
    }
    case 6: {
      // a figure against a glow
      const cx = w * (0.4 + r() * 0.2), top = h * 0.3, rad = m * 0.1;
      s.push(`<circle cx="${f1(cx)}" cy="${f1(h * 0.45)}" r="${f1(m * 0.42)}" fill="url(#${id}g)" opacity="0.7"/>`);
      s.push(`<circle cx="${f1(cx)}" cy="${f1(top + rad)}" r="${f1(rad)}" fill="${c}"/>`);
      s.push(`<path d="M${f1(cx - m * 0.3)} ${h} C${f1(cx - m * 0.28)} ${f1(top + rad * 3)} ${f1(cx + m * 0.28)} ${f1(top + rad * 3)} ${f1(cx + m * 0.3)} ${h} Z" fill="${c}"/>`);
      break;
    }
    default: {
      // forest
      s.push(`<circle cx="${f1(w * (0.2 + r() * 0.6))}" cy="${f1(h * 0.25)}" r="${f1(m * 0.09)}" fill="${a}" opacity="0.9"/>`);
      for (let k = 0; k < 3; k++) {
        const base = h * (0.7 + k * 0.12);
        for (let x = -w * 0.05; x < w * 1.05; x += w * (0.05 + r() * 0.05)) {
          const th = h * (0.22 + r() * 0.18), tw = th * 0.42;
          s.push(`<path d="M${f1(x)} ${f1(base - th)} L${f1(x + tw / 2)} ${f1(base)} L${f1(x - tw / 2)} ${f1(base)} Z" fill="${c}" opacity="${f1(0.5 + k * 0.25)}"/>`);
        }
      }
    }
  }
  // film grain-ish soft vignette
  s.push(`<rect width="${w}" height="${h}" fill="url(#${id}v)"/><defs><radialGradient id="${id}v" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/></radialGradient></defs>`);
  return s.join("");
}

/** The SVG source for generated art (see `generatedArt` for a data URL). */
export function generatedArtSvg({ seed, shape, title, tagline, palette, scene: sc }: GeneratedArtOptions): string {
  const sd = seedOf(seed);
  const r = rng(sd);
  const [w, h] = SIZE[shape];
  const pal = palette ?? ART_PALETTES[sd % ART_PALETTES.length]!;
  const id = `a${sd.toString(36)}`;
  let body = scene(sc ?? (sd >>> 3) % 8, w, h, pal, r, id);
  const showText = !!title && shape !== "backdrop";
  if (showText) {
    const poster = shape === "poster";
    const size = poster ? 54 : shape === "square" ? 48 : 40;
    const chars = poster ? 11 : shape === "square" ? 13 : 20;
    const lines = wrap(title!.toUpperCase(), chars, 3);
    const lh = size * 1.02;
    const bottom = h - (poster ? 46 : 26);
    const y0 = bottom - (lines.length - 1) * lh;
    const pad = poster ? 28 : 26;
    const maxW = w - pad * 2;
    body += `<rect y="${f1(h * 0.45)}" width="${w}" height="${f1(h * 0.55)}" fill="url(#${id}b)"/><defs><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.72"/></linearGradient></defs>`;
    const family = sd % 3 === 0 ? "Georgia, 'Times New Roman', serif" : "'Helvetica Neue', Arial, sans-serif";
    const weight = sd % 3 === 0 ? 700 : 800;
    lines.forEach((ln, i) => {
      const est = ln.length * size * (sd % 3 === 0 ? 0.62 : 0.66);
      const fit = est > maxW ? ` textLength="${f1(maxW)}" lengthAdjust="spacingAndGlyphs"` : "";
      body += `<text x="${pad}" y="${f1(y0 + i * lh)}" font-family="${family}" font-weight="${weight}" font-size="${size}" letter-spacing="1" fill="#fff"${fit}>${esc(ln)}</text>`;
    });
    if (poster && tagline) body += `<text x="${pad}" y="${f1(y0 - lh * 0.9)}" font-family="'Helvetica Neue', Arial, sans-serif" font-weight="600" font-size="13" letter-spacing="3" fill="#fff" opacity="0.85">${esc(tagline.toUpperCase())}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">${body}</svg>`;
}

/** Generated art as a `data:` URL (deterministic per seed; works offline and in SSR). */
export function generatedArt(o: GeneratedArtOptions): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(generatedArtSvg(o))}`;
}

/** Options for `titleArt`. */
export interface TitleArtOptions {
  /** The title to set. */
  title: string;
  /** Seed: picks the type style and colours. */
  seed?: string | number;
  /** Colours; default by seed. */
  palette?: ArtPalette;
}

/**
 * Logo-like title art (transparent background): the title in one of four display styles with a
 * gradient fill, as a data URL. Use it as a hero/title page `logo`; the text title still names things.
 */
export function titleArt({ title, seed = title, palette }: TitleArtOptions): string {
  const sd = seedOf(seed);
  const pal = palette ?? ART_PALETTES[sd % ART_PALETTES.length]!;
  const style = sd % 4;
  const w = 900;
  const text = style === 1 ? title : title.toUpperCase();
  const lines = wrap(text, style === 2 ? 14 : 16, 2);
  const size = lines.length > 1 ? 108 : 132;
  const h = Math.round(size * 1.08 * lines.length + 40);
  const id = `t${sd.toString(36)}`;
  const family = style === 1 ? "Georgia, 'Times New Roman', serif" : "'Helvetica Neue', Arial, sans-serif";
  const weight = style === 3 ? 300 : 800;
  const italic = style === 1 ? ` font-style="italic"` : "";
  const spacing = style === 3 ? 18 : style === 2 ? 2 : 0;
  let body = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${pal[0]}"/></linearGradient><filter id="${id}s" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#000" flood-opacity="0.55"/></filter></defs><g filter="url(#${id}s)">`;
  lines.forEach((ln, i) => {
    const est = ln.length * size * (style === 3 ? 0.78 : style === 1 ? 0.55 : 0.68) + ln.length * spacing;
    const fit = est > w - 20 ? ` textLength="${w - 20}" lengthAdjust="spacingAndGlyphs"` : "";
    body += `<text x="10" y="${Math.round(size * 0.92 + i * size * 1.08)}" font-family="${family}" font-weight="${weight}"${italic} font-size="${size}" letter-spacing="${spacing}" fill="url(#${id})"${fit}>${esc(ln)}</text>`;
  });
  if (style === 2) body += `<rect x="12" y="${h - 22}" width="${Math.min(w - 24, 420)}" height="8" rx="4" fill="${pal[0]}"/>`;
  body += "</g>";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
