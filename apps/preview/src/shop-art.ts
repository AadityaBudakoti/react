/**
 * Demo only: original flat product illustrations as SVG data URLs (no brands). Soft
 * gradients and one shadow each, so they read like studio shots. In the gallery build
 * `productArt`/`catArt` are stock photos (see src/photos) and these are the fallback.
 */
import { photoAltOf, photoOr } from "@photos";

const url = (body: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${body}</svg>`)}`;
const grad = (id: string, a: string, b: string, dir = "0 0 0 1") => {
  const [x1, y1, x2, y2] = dir.split(" ");
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
};
const shadow = (cx = 200, cy = 350, rx = 110) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="14" fill="#000" opacity=".12"/>`;

export const art = {
  milk: url(`<defs>${grad("a", "#ffffff", "#dfe7f2")}${grad("b", "#3b82f6", "#1d4ed8")}</defs>${shadow(200, 352, 80)}
    <path d="M140 120h120v225a10 10 0 0 1-10 10H150a10 10 0 0 1-10-10z" fill="url(#a)"/><path d="M140 120l30-50h60l30 50z" fill="#eef2f8"/><rect x="170" y="52" width="60" height="22" rx="4" fill="url(#b)"/>
    <path d="M140 210h120v70H140z" fill="url(#b)"/><path d="M175 245c8-18 42-18 50 0" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>`),
  bread: url(`<defs>${grad("a", "#f6c27a", "#c9832f")}${grad("b", "#fbe3bd", "#efc48a")}</defs>${shadow(200, 330, 140)}
    <path d="M70 230c0-70 60-100 130-100s130 30 130 100v60a20 20 0 0 1-20 20H90a20 20 0 0 1-20-20z" fill="url(#a)"/>
    <path d="M90 240c0-55 50-80 110-80s110 25 110 80v40H90z" fill="url(#b)" opacity=".55"/><path d="M140 170l20 30M195 160l15 35M250 168l12 32" stroke="#a96a24" stroke-width="8" stroke-linecap="round"/>`),
  bananas: url(`<defs>${grad("a", "#ffe066", "#f2b705")}</defs>${shadow(200, 330, 120)}
    <path d="M90 170c20 110 150 150 230 80-20 60-170 100-230-20z" fill="url(#a)"/><path d="M100 150c40 100 150 120 210 60-10 55-150 90-210-10z" fill="#ffd43b"/>
    <path d="M110 135c50 90 150 95 200 40 0 50-140 85-200-5z" fill="url(#a)"/><path d="M96 150l-14-28 16-6 14 26z" fill="#6b4f1d"/>`),
  eggs: url(`<defs>${grad("a", "#fff7ec", "#efd9bd")}${grad("b", "#c8d7e8", "#9fb3cc")}</defs>${shadow(200, 330, 140)}
    <path d="M70 250h260l-20 70H90z" fill="url(#b)"/>${[110, 170, 230, 290].map((x) => `<ellipse cx="${x}" cy="225" rx="30" ry="40" fill="url(#a)"/>`).join("")}`),
  curd: url(`<defs>${grad("a", "#ffffff", "#e7edf3")}${grad("b", "#22c55e", "#15803d")}</defs>${shadow(200, 335, 95)}
    <path d="M115 150h170l-18 180H133z" fill="url(#a)"/><rect x="105" y="130" width="190" height="30" rx="8" fill="url(#b)"/><path d="M128 220h144l-6 50H134z" fill="url(#b)" opacity=".9"/><circle cx="200" cy="245" r="12" fill="#fff"/>`),
  tomato: url(`<defs><radialGradient id="a" cx=".35" cy=".35"><stop offset="0" stop-color="#ff8a7a"/><stop offset="1" stop-color="#d62828"/></radialGradient></defs>${shadow(200, 335, 110)}
    <circle cx="200" cy="215" r="115" fill="url(#a)"/><path d="M200 108l-30-20 20 30-40 5 45 10-15 30 20-28 20 28-15-30 45-10-40-5 20-30z" fill="#2f9e44"/>`),
  chips: url(`<defs>${grad("a", "#a78bfa", "#6d28d9")}</defs>${shadow(200, 345, 100)}
    <path d="M120 70h160l-10 20 10 20v200l-10 20 10 20H120l10-20-10-20V110l10-20z" fill="url(#a)"/><circle cx="200" cy="200" r="50" fill="#fbbf24"/><path d="M175 200c10-15 40-15 50 0" stroke="#92400e" stroke-width="6" fill="none" stroke-linecap="round"/>`),
  juice: url(`<defs>${grad("a", "#ffb347", "#f97316")}${grad("b", "#fff", "#f1f5f9")}</defs>${shadow(200, 350, 70)}
    <rect x="150" y="90" width="100" height="260" rx="14" fill="url(#a)"/><rect x="168" y="60" width="64" height="40" rx="6" fill="url(#b)"/><circle cx="200" cy="215" r="34" fill="#fff" opacity=".9"/><circle cx="200" cy="215" r="20" fill="#fb923c"/>`),
  serum: url(`<defs>${grad("a", "#fde68a", "#f59e0b")}${grad("b", "#3f3f46", "#18181b")}</defs>${shadow(200, 350, 60)}
    <rect x="155" y="150" width="90" height="200" rx="20" fill="url(#a)" opacity=".92"/><rect x="170" y="100" width="60" height="55" rx="8" fill="url(#b)"/><rect x="186" y="50" width="28" height="55" rx="12" fill="#27272a"/><rect x="170" y="220" width="60" height="60" rx="6" fill="#fff" opacity=".85"/>`),
  lipstick: url(`<defs>${grad("a", "#e11d48", "#9f1239")}${grad("b", "#e7c27a", "#a67c2e", "0 0 1 0")}</defs>${shadow(200, 350, 55)}
    <rect x="165" y="210" width="70" height="140" rx="8" fill="url(#b)"/><rect x="172" y="160" width="56" height="60" fill="#d4af37"/><path d="M178 160V95l44-25v90z" fill="url(#a)"/>`),
  sneaker: url(`<defs>${grad("a", "#f8fafc", "#cbd5e1")}${grad("b", "#0ea5e9", "#0369a1")}</defs>${shadow(200, 320, 150)}
    <path d="M55 270c0-40 20-60 60-70l60-60c20-10 40 0 50 20l20 40c30 10 70 15 100 30 20 10 20 40 0 50H75c-15 0-20-5-20-10z" fill="url(#a)"/>
    <path d="M55 285h300v18a12 12 0 0 1-12 12H67a12 12 0 0 1-12-12z" fill="#334155"/><path d="M150 220c30-10 70 0 95 25" stroke="url(#b)" stroke-width="16" fill="none" stroke-linecap="round"/>`),
  tee: url(`<defs>${grad("a", "#94a3b8", "#475569")}</defs>${shadow(200, 352, 110)}
    <path d="M140 70l-80 40 30 70 30-15v170h160V165l30 15 30-70-80-40c-10 25-30 35-60 35s-50-10-60-35z" fill="url(#a)"/>`),
  dress: url(`<defs>${grad("a", "#f472b6", "#be185d")}</defs>${shadow(200, 355, 120)}
    <path d="M165 60h70l-5 50 20 40-15 15 70 180H95l70-180-15-15 20-40z" fill="url(#a)"/><path d="M150 165h100" stroke="#fff" stroke-width="6" opacity=".6"/>`),
  headphones: url(`<defs>${grad("a", "#52525b", "#18181b")}${grad("b", "#e4e4e7", "#a1a1aa")}</defs>${shadow(200, 345, 120)}
    <path d="M95 230v-30a105 105 0 0 1 210 0v30" stroke="url(#b)" stroke-width="22" fill="none" stroke-linecap="round"/>
    <rect x="70" y="210" width="70" height="120" rx="30" fill="url(#a)"/><rect x="260" y="210" width="70" height="120" rx="30" fill="url(#a)"/>`),
  phone: url(`<defs>${grad("a", "#334155", "#0f172a")}<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#818cf8"/><stop offset=".5" stop-color="#ec4899"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>${shadow(200, 360, 80)}
    <rect x="125" y="40" width="150" height="310" rx="28" fill="url(#a)"/><rect x="135" y="50" width="130" height="290" rx="20" fill="url(#b)"/><rect x="180" y="58" width="40" height="11" rx="5.5" fill="#0f172a"/>`),
  watch: url(`<defs>${grad("a", "#f1f5f9", "#94a3b8")}</defs>${shadow(200, 350, 70)}
    <rect x="160" y="40" width="80" height="320" rx="20" fill="#f97316"/><rect x="130" y="120" width="140" height="160" rx="38" fill="url(#a)"/><rect x="142" y="132" width="116" height="136" rx="30" fill="#0b0b0f"/>
    <circle cx="200" cy="200" r="38" stroke="#22c55e" stroke-width="9" fill="none" stroke-dasharray="180 60"/><rect x="270" y="170" width="10" height="26" rx="4" fill="#cbd5e1"/>`),
  backpack: url(`<defs>${grad("a", "#22c55e", "#15803d")}</defs>${shadow(200, 355, 110)}
    <path d="M160 80a40 40 0 0 1 80 0" stroke="#14532d" stroke-width="14" fill="none"/><rect x="110" y="80" width="180" height="270" rx="50" fill="url(#a)"/><rect x="140" y="230" width="120" height="90" rx="22" fill="#166534"/><rect x="185" y="248" width="30" height="8" rx="4" fill="#bbf7d0"/>`),
  soap: url(`<defs>${grad("a", "#a5f3fc", "#06b6d4")}</defs>${shadow(200, 330, 120)}<rect x="90" y="170" width="220" height="140" rx="60" fill="url(#a)"/><ellipse cx="200" cy="215" rx="70" ry="22" fill="#fff" opacity=".45"/>`),
  apple: url(`<defs><radialGradient id="a" cx=".35" cy=".35"><stop offset="0" stop-color="#ff8787"/><stop offset="1" stop-color="#c92a2a"/></radialGradient></defs>${shadow(200, 340, 100)}
    <path d="M200 140c-40-30-120-10-115 75 5 80 60 130 115 105 55 25 110-25 115-105 5-85-75-105-115-75z" fill="url(#a)"/><path d="M200 140c0-30 10-50 30-60" stroke="#6b4f1d" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M215 105c25-20 55-15 60 0-25 20-50 15-60 0z" fill="#2f9e44"/>`),
};

export type ArtKey = keyof typeof art;

/** A product's picture: its stock photo in the gallery build, else the illustration. */
export const productArt = (k: ArtKey): string => photoOr(`shop-${k}`, art[k]);
/** What the product photo shows, for `imageAlt` (undefined when it is the illustration). */
export const productAlt = (k: ArtKey): string | undefined => photoAltOf(`shop-${k}`);

/** Category tiles. */
export const catArt = {
  dairy: photoOr("cat-dairy", art.milk),
  fruit: photoOr("cat-fruit", art.bananas),
  veg: photoOr("cat-veg", art.tomato),
  snacks: photoOr("cat-snacks", art.chips),
  drinks: photoOr("cat-drinks", art.juice),
  bakery: photoOr("cat-bakery", art.bread),
  care: photoOr("cat-care", art.soap),
  beauty: photoOr("cat-beauty", art.serum),
};

/** Four sides (plus top) of a headphones box, for ProductSpin3D. Sized so textures are crisp. */
const box = (w: number, h: number, body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b2b30"/><stop offset="1" stop-color="#0d0d10"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>${body}</svg>`)}`;
const T = (x: number, y: number, size: number, text: string, extra = "") => `<text x="${x}" y="${y}" fill="#f5f5f7" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="${size}" ${extra}>${text}</text>`;
export const boxFaces = {
  front: box(300, 405, `<image href="${art.headphones}" x="20" y="70" width="260" height="260"/>${T(24, 46, 22, "SONIC", 'font-weight="700" letter-spacing="6"')}${T(24, 372, 17, "Wireless Noise-Cancelling", 'font-weight="600"')}${T(24, 392, 12, "Up to 40 hours · Adaptive ANC", 'opacity=".7"')}`),
  back: box(300, 405, `${T(24, 46, 18, "What’s in the box", 'font-weight="700"')}${["Headphones", "Carry case", "USB-C cable", "3.5 mm audio cable", "Quick start guide"].map((t, i) => T(24, 84 + i * 26, 14, "• " + t)).join("")}${T(24, 250, 18, "Specs", 'font-weight="700"')}${["40 mm drivers", "Bluetooth 5.3, multipoint", "Fast charge: 10 min = 5 h", "Weight 250 g"].map((t, i) => T(24, 284 + i * 24, 13, t, 'opacity=".85"')).join("")}`),
  left: box(135, 405, `<g transform="rotate(-90 67 202)">${T(-60, 212, 26, "SONIC", 'font-weight="700" letter-spacing="8"')}</g>`),
  right: box(135, 405, `<image href="${art.headphones}" x="18" y="40" width="100" height="100"/>${T(18, 380, 11, "Model SN-700", 'opacity=".7"')}`),
  top: box(300, 135, `${T(24, 76, 24, "SONIC", 'font-weight="700" letter-spacing="6"')}`),
};
