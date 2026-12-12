/** Demo only: illustrated portraits and scenes (no real people). Deterministic per seed. */
import { photoOr } from "@photos";

type Scene = "sunset" | "beach" | "city" | "forest" | "studio" | "cafe" | "snow" | "dusk";
type Hair = "short" | "long" | "bun" | "curly" | "buzz" | "wavy";

export interface PortraitOpts {
  scene: Scene;
  skin: string;
  hair: Hair;
  hairColor: string;
  shirt: string;
  /** Horizontal offset −1…1 and scale for variety. */
  x?: number;
  scale?: number;
  /** Second person (couple photos). */
  with?: Omit<PortraitOpts, "scene" | "with">;
}

const SKY: Record<Scene, [string, string, string]> = {
  sunset: ["#ff9a6b", "#ffcf8a", "#7a3f6b"],
  beach: ["#7cc4f2", "#d9f1ff", "#e9d3a4"],
  city: ["#2b3a67", "#6b7fb8", "#1d2440"],
  forest: ["#a7d7b5", "#e8f5e0", "#3e6b4a"],
  studio: ["#e9e4dc", "#f7f4ef", "#cfc6b8"],
  cafe: ["#6b4a3a", "#c49a74", "#3a2a22"],
  snow: ["#b9d4ef", "#f4f8fc", "#ffffff"],
  dusk: ["#3b2b5a", "#c56a86", "#211a33"],
};

function sceneBack(s: Scene, w: number, h: number) {
  const [a, b, g] = SKY[s];
  let extra = "";
  if (s === "sunset" || s === "dusk") extra = `<circle cx="${w * 0.72}" cy="${h * 0.42}" r="${w * 0.12}" fill="#ffe2a8" opacity=".9"/><path d="M0 ${h * 0.62} Q ${w * 0.3} ${h * 0.52} ${w * 0.55} ${h * 0.6} T ${w} ${h * 0.56} V ${h} H 0z" fill="${g}" opacity=".85"/>`;
  if (s === "beach") extra = `<rect y="${h * 0.55}" width="${w}" height="${h * 0.12}" fill="#3a9bd6"/><rect y="${h * 0.66}" width="${w}" height="${h}" fill="${g}"/><path d="M0 ${h * 0.66} q ${w * 0.25} -10 ${w * 0.5} 0 t ${w * 0.5} 0" fill="#fff" opacity=".6"/>`;
  if (s === "city") extra = Array.from({ length: 9 }, (_, i) => `<rect x="${(i * w) / 9}" y="${h * (0.35 + ((i * 37) % 5) * 0.05)}" width="${w / 9 - 6}" height="${h}" fill="${g}"/>`).join("") + Array.from({ length: 30 }, (_, i) => `<rect x="${((i * 53) % 97) / 97 * w}" y="${h * 0.45 + ((i * 29) % 40) * 6}" width="5" height="7" fill="#ffd98a" opacity=".8"/>`).join("");
  if (s === "forest") extra = Array.from({ length: 7 }, (_, i) => `<path d="M${(i * w) / 6 - 30} ${h * 0.75} l ${w * 0.09} ${-h * (0.32 + (i % 3) * 0.06)} l ${w * 0.09} ${h * (0.32 + (i % 3) * 0.06)}z" fill="${g}" opacity="${0.6 + (i % 2) * 0.3}"/>`).join("");
  if (s === "cafe") extra = `<rect x="${w * 0.08}" y="${h * 0.12}" width="${w * 0.3}" height="${h * 0.34}" rx="8" fill="#f3d9b1" opacity=".35"/><rect x="${w * 0.62}" y="${h * 0.12}" width="${w * 0.3}" height="${h * 0.34}" rx="8" fill="#f3d9b1" opacity=".35"/><circle cx="${w * 0.2}" cy="${h * 0.08}" r="14" fill="#ffe7a8"/><circle cx="${w * 0.8}" cy="${h * 0.08}" r="14" fill="#ffe7a8"/>`;
  if (s === "snow") extra = `<path d="M0 ${h * 0.6} L ${w * 0.3} ${h * 0.3} L ${w * 0.55} ${h * 0.58} L ${w * 0.78} ${h * 0.36} L ${w} ${h * 0.55} V ${h} H 0z" fill="#dfe9f3"/><path d="M${w * 0.3} ${h * 0.3} l -30 40 h 60z M${w * 0.78} ${h * 0.36} l -24 30 h 48z" fill="#fff"/>`;
  if (s === "studio") extra = `<ellipse cx="${w / 2}" cy="${h * 0.35}" rx="${w * 0.45}" ry="${h * 0.3}" fill="#fff" opacity=".55"/>`;
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#sky)"/>${extra}`;
}

function person(o: Omit<PortraitOpts, "scene" | "with">, cx: number, base: number, k: number) {
  const hr = 62 * k; // head radius
  const hy = base - 250 * k;
  const back =
    o.hair === "long" || o.hair === "wavy"
      ? `<path d="M${cx - hr * 1.15} ${hy - hr * 0.2} Q ${cx - hr * 1.3} ${hy + hr * 2.4} ${cx - hr * 0.6} ${hy + hr * 2.6} L ${cx + hr * 0.6} ${hy + hr * 2.6} Q ${cx + hr * 1.3} ${hy + hr * 2.4} ${cx + hr * 1.15} ${hy - hr * 0.2} Z" fill="${o.hairColor}"/>`
      : "";
  const top =
    o.hair === "short"
      ? `<path d="M${cx - hr * 1.02} ${hy - hr * 0.05} Q ${cx - hr * 1.1} ${hy - hr * 1.25} ${cx} ${hy - hr * 1.12} Q ${cx + hr * 1.15} ${hy - hr * 1.2} ${cx + hr * 1.02} ${hy - hr * 0.1} Q ${cx + hr * 0.4} ${hy - hr * 0.75} ${cx - hr * 1.02} ${hy - hr * 0.05}z" fill="${o.hairColor}"/>`
      : o.hair === "buzz"
        ? `<path d="M${cx - hr} ${hy - hr * 0.15} A ${hr} ${hr} 0 0 1 ${cx + hr} ${hy - hr * 0.15} Q ${cx} ${hy - hr * 0.6} ${cx - hr} ${hy - hr * 0.15}z" fill="${o.hairColor}" opacity=".85"/>`
        : o.hair === "bun"
          ? `<circle cx="${cx}" cy="${hy - hr * 1.25}" r="${hr * 0.45}" fill="${o.hairColor}"/><path d="M${cx - hr * 1.03} ${hy} A ${hr * 1.03} ${hr * 1.05} 0 0 1 ${cx + hr * 1.03} ${hy} Q ${cx} ${hy - hr * 0.7} ${cx - hr * 1.03} ${hy}z" fill="${o.hairColor}"/>`
          : o.hair === "curly"
            ? Array.from({ length: 11 }, (_, i) => {
                const a = Math.PI * (0.95 + (i / 10) * 1.1);
                return `<circle cx="${cx + Math.cos(a) * hr * 1.0}" cy="${hy + Math.sin(a) * hr * 1.0}" r="${hr * 0.42}" fill="${o.hairColor}"/>`;
              }).join("")
            : `<path d="M${cx - hr * 1.08} ${hy + hr * 0.2} Q ${cx - hr * 1.2} ${hy - hr * 1.3} ${cx + hr * 0.1} ${hy - hr * 1.12} Q ${cx + hr * 1.25} ${hy - hr * 1.0} ${cx + hr * 1.08} ${hy + hr * 0.25} Q ${cx + hr * 0.6} ${hy - hr * 0.6} ${cx - hr * 0.2} ${hy - hr * 0.55} Q ${cx - hr * 0.8} ${hy - hr * 0.4} ${cx - hr * 1.08} ${hy + hr * 0.2}z" fill="${o.hairColor}"/>`;
  return `<g>${back}<path d="M${cx - hr * 2.2} ${base + 40} Q ${cx - hr * 2.1} ${hy + hr * 2.2} ${cx} ${hy + hr * 2} Q ${cx + hr * 2.1} ${hy + hr * 2.2} ${cx + hr * 2.2} ${base + 40}z" fill="${o.shirt}"/><rect x="${cx - hr * 0.35}" y="${hy + hr * 0.7}" width="${hr * 0.7}" height="${hr * 1.1}" rx="${hr * 0.3}" fill="${o.skin}"/><path d="M${cx - hr * 0.35} ${hy + hr * 1.45} Q ${cx} ${hy + hr * 1.75} ${cx + hr * 0.35} ${hy + hr * 1.45}" fill="none" stroke="rgba(0,0,0,.08)" stroke-width="${hr * 0.12}"/><ellipse cx="${cx}" cy="${hy}" rx="${hr * 0.9}" ry="${hr * 1.05}" fill="${o.skin}"/><ellipse cx="${cx - hr * 0.88}" cy="${hy + hr * 0.1}" rx="${hr * 0.14}" ry="${hr * 0.22}" fill="${o.skin}"/><ellipse cx="${cx + hr * 0.88}" cy="${hy + hr * 0.1}" rx="${hr * 0.14}" ry="${hr * 0.22}" fill="${o.skin}"/><ellipse cx="${cx - hr * 0.5}" cy="${hy + hr * 0.38}" rx="${hr * 0.18}" ry="${hr * 0.1}" fill="#ff8a8a" opacity=".22"/><ellipse cx="${cx + hr * 0.5}" cy="${hy + hr * 0.38}" rx="${hr * 0.18}" ry="${hr * 0.1}" fill="#ff8a8a" opacity=".22"/>${top}</g>`;
}

const url = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

/** A 4:5 illustrated "photo" of one or two people in a scene. */
export function portrait(o: PortraitOpts): string {
  const W = 600;
  const H = 750;
  const k = o.scale ?? 1;
  const cx = W / 2 + (o.x ?? 0) * 90;
  const people = o.with ? person(o.with, cx + 130 * k, H, k * 0.92) + person(o, cx - 120 * k, H, k) : person(o, cx, H, k);
  return url(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${sceneBack(o.scene, W, H)}${people}</svg>`);
}

/**
 * Things-not-people photos: a dog, a coffee, a plate, mountains, a guitar, a plant.
 * Stock photos in the gallery build (src/photos/dating-*.webp; "guitar" is a ukulele),
 * this generated art in the single-file preview and as the fallback.
 */
export function thing(kind: "dog" | "coffee" | "plate" | "mountains" | "guitar" | "plant"): string {
  return photoOr(`dating-${kind}`, thingArt(kind));
}

function thingArt(kind: "dog" | "coffee" | "plate" | "mountains" | "guitar" | "plant"): string {
  const W = 600;
  const H = 750;
  const bg: Record<string, [string, string]> = { dog: ["#cfe8d5", "#f3faf4"], coffee: ["#e8d6c4", "#f8efe6"], plate: ["#f3d7c6", "#fff3ea"], mountains: ["#9cc3e8", "#eaf4fc"], guitar: ["#2c2a3a", "#55506e"], plant: ["#dfe8cf", "#f6f9ef"] };
  const [a, b] = bg[kind]!;
  const body: Record<string, string> = {
    dog: `<ellipse cx="300" cy="560" rx="190" ry="120" fill="#c98c4a"/><circle cx="300" cy="360" r="130" fill="#d9a066"/><ellipse cx="190" cy="330" rx="50" ry="95" fill="#8a5a2e" transform="rotate(20 190 330)"/><ellipse cx="410" cy="330" rx="50" ry="95" fill="#8a5a2e" transform="rotate(-20 410 330)"/><ellipse cx="300" cy="420" rx="62" ry="46" fill="#f1d3ad"/><circle cx="300" cy="398" r="18" fill="#2b1d12"/><circle cx="252" cy="342" r="12" fill="#2b1d12"/><circle cx="348" cy="342" r="12" fill="#2b1d12"/><path d="M285 448 q15 18 30 0" stroke="#2b1d12" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    coffee: `<ellipse cx="300" cy="520" rx="210" ry="60" fill="#fff" opacity=".9"/><path d="M180 330 h240 l-20 190 q-100 40 -200 0z" fill="#fff"/><path d="M420 370 q70 0 60 60 q-10 50 -70 40" fill="none" stroke="#fff" stroke-width="26"/><ellipse cx="300" cy="330" rx="120" ry="28" fill="#6b3f22"/><path d="M270 330 q30 -16 60 0 q-30 16 -60 0" fill="#e9c79f"/><path d="M260 280 q-20 -40 10 -80 M300 270 q-20 -50 10 -100 M340 280 q-20 -40 10 -80" stroke="#fff" stroke-width="8" fill="none" opacity=".6" stroke-linecap="round"/>`,
    plate: `<circle cx="300" cy="400" r="230" fill="#fff"/><circle cx="300" cy="400" r="180" fill="#f7efe6"/><circle cx="250" cy="370" r="70" fill="#e0a33a"/><circle cx="350" cy="420" r="60" fill="#4f8a3a"/><circle cx="320" cy="330" r="40" fill="#c4452f"/><circle cx="240" cy="460" r="36" fill="#f2d16b"/>`,
    mountains: `<path d="M0 520 L170 240 L300 430 L420 200 L600 480 V750 H0z" fill="#5b7fa6"/><path d="M170 240 l-40 70 h80z M420 200 l-50 80 h100z" fill="#fff"/><path d="M0 600 Q 150 520 300 600 T 600 590 V750 H0z" fill="#3f6b4a"/>`,
    guitar: `<g transform="rotate(-28 300 400)"><rect x="285" y="60" width="30" height="330" rx="6" fill="#4a2e1a"/><ellipse cx="300" cy="470" rx="140" ry="160" fill="#d48b3a"/><ellipse cx="300" cy="380" rx="105" ry="110" fill="#d48b3a"/><circle cx="300" cy="440" r="42" fill="#2a1a10"/><rect x="250" y="530" width="100" height="18" rx="4" fill="#2a1a10"/></g>`,
    plant: `<path d="M220 520 h160 l-20 160 h-120z" fill="#c46a3a"/><path d="M300 520 q-120 -120 -60 -280 q40 120 60 280 q20 -180 120 -260 q20 160 -120 260" fill="#3f8a4a"/>`,
  };
  return url(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>${body[kind]}</svg>`);
}

/** A short, gentle voice-like WAV (hummed chord with syllable bumps) as a blob URL. */
export function voiceClip(seconds: number, seed = 1): string {
  const rate = 22050;
  const n = Math.floor(seconds * rate);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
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
  const f0 = 170 + (seed % 5) * 20;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const syl = Math.max(0, Math.sin(t * Math.PI * (3.1 + (seed % 3) * 0.4))) ** 2;
    const env = Math.min(1, t * 4) * Math.min(1, (seconds - t) * 3);
    const pitch = f0 * (1 + 0.06 * Math.sin(t * 1.7 + seed));
    const s = 0.5 * Math.sin(2 * Math.PI * pitch * t) + 0.25 * Math.sin(2 * Math.PI * pitch * 2 * t) + 0.12 * Math.sin(2 * Math.PI * pitch * 3 * t);
    v.setInt16(44 + i * 2, Math.round(s * syl * env * 0.35 * 32767), true);
  }
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}
