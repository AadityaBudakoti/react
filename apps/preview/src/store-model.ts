/**
 * Preview content for stores and games (batch 7c). Every app, game, studio, person and device is
 * invented; icons, screenshots, covers and badges are generated SVG (deterministic per id, made on
 * first use so a 500-game library costs nothing until a card is on screen). Codes are demo-only.
 */
import { face } from "@photos";
import {
  appIconArt,
  generatedArt,
  screenshotArt,
  type AccountDevice,
  type Achievement,
  type DownloadTask,
  type EditorialStory,
  type GameActivity,
  type GameDlc,
  type GameFriend,
  type LaunchOption,
  type LibraryCollection,
  type LibraryGame,
  type SignInRequest,
  type StoreApp,
  type StoreReview,
} from "@aadi-ui/media";

const GB = 1_000_000_000;
const MB = 1_000_000;
const DAY = 86_400_000;

/** A fixed clock for stable previews and tests (11 Dec 2026, 16:00 IST). */
export const NOW = Date.UTC(2026, 11, 11, 10, 30);

function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
/** Defines a memoised getter (art is built the first time something reads it). */
function lazy<T extends object, K extends string>(o: T, key: K, make: () => string): T & Record<K, string> {
  let v: string | undefined;
  Object.defineProperty(o, key, { enumerable: true, configurable: true, get: () => (v ??= make()), set: (x: string) => void (v = x) });
  return o as T & Record<K, string>;
}

/* ================================================================== store apps */

export const CATEGORIES = ["Productivity", "Finance", "Health & Fitness", "Food & Drink", "Education", "Music", "Graphics & Design", "Travel", "Weather", "Games"];

const DEV = { moth: "Moth & Lantern", quiet: "Quiet Engine Studio", fern: "Little Fern Labs", tide: "Tidewater Apps", saffron: "Saffron Works", north: "Northpaw Games", bright: "Brightwell Co." };

type RawApp = Omit<StoreApp, "icon" | "screenshots"> & { shots?: string[]; tablet?: string[]; motif?: number };

const RAW_APPS: RawApp[] = [
  { id: "lumen-notes", name: "Lumen Notes", subtitle: "Plan your week in seconds", developer: DEV.moth, category: "Productivity", rank: 3, rating: 4.7, ratingCount: 128_440, ratingDist: [78, 12, 5, 2, 3], age: "4+", size: 182.4 * MB, inAppPurchases: true, languages: ["English", "Hindi", "Tamil", "Bengali", "Marathi", "Spanish", "German", "French", "Japanese", "Korean", "Portuguese", "Arabic", "Turkish"], compatibility: ["Phone", "Tablet", "Laptop"], label: "Editors’ Choice", motif: 0,
    shots: ["Plan your week in seconds", "Notes that link themselves", "Write anywhere, even offline", "Find anything instantly", "Share a page, not your account"], tablet: ["A calm canvas for big ideas", "Two notes side by side"],
    description: "Lumen Notes is a calm place for everything you need to remember. Write a note, drop in a checklist or sketch an idea, and it links itself to the day it belongs to.\nPlan your week on a single page, see what’s coming and move things around with a drag. Your notes sync between your devices and work fully offline.\nNo ads, no tracking, and your notes are yours: export them any time as plain text.",
    versions: [
      { version: "4.2.1", date: "2026-12-02", notes: "• Week view now remembers where you scrolled\n• Faster search in very large notebooks\n• Fixes a rare crash when pasting tables" },
      { version: "4.2", date: "2026-11-14", notes: "New: linked notes. Type [[ to link to another note; backlinks appear at the bottom." },
      { version: "4.1.3", date: "2026-10-20", notes: "Bug fixes and better RTL layout." },
    ],
    privacy: { linked: ["Contact info", "Identifiers"], notLinked: ["Usage data", "Diagnostics"] },
    purchases: [{ name: "Lumen Pro, monthly", price: 149 }, { name: "Lumen Pro, yearly", price: 1299 }, { name: "Theme pack", price: 49 }], copyright: "© 2026 Moth & Lantern" },
  { id: "tally", name: "Tally: Budget & Bills", subtitle: "Every rupee, gently sorted", developer: DEV.saffron, category: "Finance", rank: 1, rating: 4.6, ratingCount: 54_210, ratingDist: [70, 18, 6, 3, 3], age: "4+", size: 96.1 * MB, inAppPurchases: true, languages: ["English", "Hindi"], compatibility: ["Phone", "Tablet"], motif: 9, shots: ["See the month at a glance", "Bills that remind you", "Split with friends"], privacy: { tracking: ["Identifiers"], linked: ["Financial info", "Contact info"], notLinked: ["Diagnostics"] }, purchases: [{ name: "Tally Plus, yearly", price: 699 }], versions: [{ version: "2.8", date: "2026-12-05", notes: "Shared budgets for households." }], description: "Tally keeps your money calm: bills, budgets and shared expenses in one quiet list." },
  { id: "sundial", name: "Sundial Habits", subtitle: "Small streaks, big days", developer: DEV.fern, category: "Health & Fitness", rank: 4, rating: 4.8, ratingCount: 22_903, ratingDist: [84, 9, 3, 2, 2], age: "4+", size: 61.3 * MB, languages: ["English"], compatibility: ["Phone"], motif: 8, shots: ["Build habits that stick", "A streak for every day"], privacy: { notLinked: ["Usage data"] }, versions: [{ version: "1.9", date: "2026-11-30", notes: "Widgets for your home screen." }], description: "Pick a few habits and Sundial shows you, kindly, how the days add up." },
  { id: "cadence", name: "Cadence Run", subtitle: "Coach-led runs for every pace", developer: DEV.tide, category: "Health & Fitness", rank: 2, price: 299, rating: 4.5, ratingCount: 8_770, ratingDist: [66, 20, 8, 3, 3], age: "4+", size: 240 * MB, languages: ["English", "Hindi", "Spanish"], compatibility: ["Phone"], motif: 1, shots: ["Run with a coach in your ear", "Plans for 5K to marathon"], privacy: { linked: ["Health & fitness", "Location"] }, versions: [{ version: "3.0", date: "2026-12-01", notes: "Interval runs and audio cues." }], description: "Audio-guided runs with real coaching, from your first 5K to a marathon." },
  { id: "pantry", name: "Pocket Pantry", subtitle: "Cook what you already have", developer: DEV.bright, category: "Food & Drink", rank: 6, rating: 4.4, ratingCount: 3_120, ratingDist: [60, 22, 10, 4, 4], age: "4+", size: 88 * MB, inAppPurchases: true, languages: ["English", "Hindi", "Gujarati"], compatibility: ["Phone", "Tablet"], motif: 6, shots: ["Recipes from your shelf", "Shopping lists that share"], versions: [{ version: "5.1", date: "2026-11-02", notes: "Scan a bill to add groceries." }], description: "Tell Pocket Pantry what’s in the kitchen and it suggests what to cook tonight." },
  { id: "brightboard", name: "Brightboard", subtitle: "Maths you can touch", developer: DEV.bright, category: "Education", rank: 5, price: 149, rating: 4.9, ratingCount: 1_204, ratingDist: [90, 6, 2, 1, 1], age: "4+", size: 310 * MB, languages: ["English", "Hindi", "Kannada"], compatibility: ["Tablet", "Phone"], motif: 4, shots: ["Fractions you can slice"], tablet: ["Geometry you can rotate", "Number lines that bend"], versions: [{ version: "1.2", date: "2026-10-12", notes: "New: angles." }], description: "Hands-on maths for curious kids. No ads, no in-app purchases." },
  { id: "tiny-tabla", name: "Tiny Tabla", subtitle: "Rhythm practice, anywhere", developer: DEV.saffron, category: "Music", rank: 2, price: 99, rating: 4.3, ratingCount: 912, ratingDist: [55, 25, 10, 5, 5], age: "4+", size: 420 * MB, languages: ["English", "Hindi"], compatibility: ["Phone", "Tablet"], motif: 10, shots: ["Learn the bols", "Play along at any tempo"], description: "A pocket practice partner with real recorded strokes." },
  { id: "rangoli", name: "Rangoli Draw", subtitle: "Symmetry made simple", developer: DEV.moth, category: "Graphics & Design", rank: 7, rating: 4.6, ratingCount: 6_402, ratingDist: [72, 16, 6, 3, 3], age: "4+", size: 74 * MB, inAppPurchases: true, languages: ["English"], compatibility: ["Tablet", "Phone"], motif: 3, tablet: ["Mirror your strokes eight ways", "Export as a poster"], description: "Draw once, mirrored eight ways. Patterns, kolams and mandalas in minutes." },
  { id: "monsoon-weather", name: "Monsoon", subtitle: "Rain, by the minute", developer: DEV.tide, category: "Weather", rank: 1, rating: 4.7, ratingCount: 41_870, ratingDist: [76, 14, 5, 2, 3], age: "4+", size: 55 * MB, languages: ["English", "Hindi", "Malayalam"], compatibility: ["Phone", "Tablet", "TV"], motif: 1, shots: ["Know when the rain stops", "Alerts that matter"], description: "Minute-by-minute rain for your street, and alerts only when it matters." },
  { id: "metro-mate", name: "Metro Mate", subtitle: "Every line, one tap", developer: DEV.fern, category: "Travel", rank: 3, rating: 4.2, ratingCount: 19_330, ratingDist: [58, 20, 10, 5, 7], age: "4+", size: 40 * MB, languages: ["English", "Hindi"], compatibility: ["Phone"], motif: 7, shots: ["Plan a trip across the city"], description: "Routes, timings and last-train reminders for city metros." },
  { id: "quill", name: "Quill & Ink", subtitle: "A distraction-free writer", developer: DEV.moth, category: "Productivity", rank: 9, price: 499, rating: 4.8, ratingCount: 2_330, ratingDist: [86, 8, 3, 1, 2], age: "4+", size: 34 * MB, languages: ["English"], compatibility: ["Laptop", "Tablet"], motif: 5, tablet: ["Just you and the words"], description: "Full-screen writing with typewriter scrolling and gentle goals." },
  { id: "new-app", name: "Fieldkit", subtitle: "Just launched", developer: DEV.quiet, category: "Productivity", age: "4+", size: 12 * MB, languages: ["English"], compatibility: ["Phone"], motif: 11, description: "Edge case: a brand-new app with no ratings, no reviews, no screenshots and no privacy details yet." },
  // Games in the store
  { id: "ember-drift", name: "Ember Drift", subtitle: "Glide through a burning sky", kind: "game", developer: DEV.north, category: "Games", rank: 1, rating: 4.8, ratingCount: 210_300, ratingDist: [82, 10, 4, 2, 2], age: "9+", size: 2.4 * GB, inAppPurchases: true, languages: ["English", "Hindi", "Japanese", "Spanish"], compatibility: ["Phone", "Tablet", "Laptop", "TV", "Controller"], label: "Game of the Day", motif: 2, shots: ["Ride the thermals", "Race your friends' ghosts", "A world that burns and blooms"], tablet: ["Bigger skies on a bigger screen"], versions: [{ version: "2.0", date: "2026-12-08", notes: "New region: the Ash Coast. Controller support improved." }], privacy: { tracking: ["Identifiers", "Usage data"], linked: ["Game progress", "Purchases"], notLinked: ["Diagnostics"] }, purchases: [{ name: "Glider pack", price: 79 }, { name: "Season pass", price: 399 }], description: "Ember Drift is a calm, beautiful flying game. Ride the heat of a burning sky, then watch the land bloom again behind you." },
  { id: "tidal-chess", name: "Tidal Chess", subtitle: "Chess where the board floods", kind: "game", developer: DEV.quiet, category: "Games", rank: 4, price: 199, rating: 4.5, ratingCount: 4_008, ratingDist: [68, 18, 7, 3, 4], age: "4+", size: 640 * MB, languages: ["English"], compatibility: ["Phone", "Tablet", "Laptop"], motif: 4, shots: ["Every turn, the tide moves"], description: "Classic rules, until the tide comes in." },
  { id: "paper-orchard", name: "Paper Orchard", subtitle: "Grow a garden, fold by fold", kind: "game", developer: DEV.fern, category: "Games", rank: 7, rating: 4.6, ratingCount: 15_202, ratingDist: [74, 14, 6, 3, 3], age: "4+", size: 980 * MB, inAppPurchases: true, languages: ["English", "Hindi"], compatibility: ["Phone", "Tablet"], motif: 6, shots: ["Fold a tree, grow an orchard"], description: "A cosy puzzle garden made of paper." },
];

export function storeApps(): StoreApp[] {
  return RAW_APPS.map((r) => {
    const { shots, tablet, motif, ...rest } = r;
    const a: StoreApp = { ...rest };
    lazy(a as StoreApp & { icon: string }, "icon", () => appIconArt({ seed: r.id, motif }));
    const list = [...(shots ?? []).map((c, i) => ({ c, k: "phone" as const, i })), ...(tablet ?? []).map((c, i) => ({ c, k: "tablet" as const, i }))];
    if (list.length) {
      let made: StoreApp["screenshots"];
      Object.defineProperty(a, "screenshots", { enumerable: true, get: () => (made ??= list.map(({ c, k, i }) => ({ src: screenshotArt({ seed: `${r.id}-${k}-${i}`, kind: k, caption: c, layout: (i + (motif ?? 0)) % 4, palette: undefined }), kind: k, alt: c }))) });
    }
    return a;
  });
}
let _apps: StoreApp[] | null = null;
export const apps = () => (_apps ??= storeApps());
export const app = (id: string) => apps().find((a) => a.id === id)!;

const ADJ = ["Amber", "Brass", "Cinder", "Opal", "Gilded", "Hushed", "Jade", "Kite", "Lumen", "Moss", "Nimbus", "Paper", "Quartz", "Rust", "Saffron", "Tidal", "Umber", "Velvet", "Willow", "Zephyr", "Copper", "Lantern", "Glass", "Marble", "Pine", "Salt", "Indigo", "Clover", "Ember", "Frost"];
const NOUN = ["Harbor", "Orchard", "Signal", "Meridian", "Atlas", "Lighthouse", "Circuit", "Caravan", "Garden", "Canyon", "Archive", "Foundry", "Relay", "Voyage", "Workshop", "Parade", "Tundra", "Bazaar", "Observatory", "Ferry", "Comet", "Engine", "Labyrinth", "Pavilion", "Quarry", "Satellite", "Thicket", "Kitchen", "Ledger", "Studio"];
const APP_TAIL = ["Notes", "Planner", "Budget", "Scan", "Photos", "Radio", "Maps", "Journal", "Timer", "Lists", "Draw", "Learn"];

/** A long chart for one chart kind (curated apps first, then invented ones). */
export function chart(kind: "free" | "paid" | "grossing", n = 120): StoreApp[] {
  const r = rng(hash(kind));
  const base = apps().filter((a) => (kind === "paid" ? !!a.price : kind === "free" ? !a.price : true));
  const out: StoreApp[] = [...base];
  for (let i = 0; out.length < n; i++) {
    const id = `${kind}-${i}`;
    const name = `${ADJ[(i * 7 + hash(kind)) % ADJ.length]} ${APP_TAIL[(i * 5 + 3) % APP_TAIL.length]}`;
    const cat = CATEGORIES[Math.floor(r() * (CATEGORIES.length - 1))]!;
    const a: StoreApp = { id, name: out.some((x) => x.name === name) ? `${name} ${i}` : name, subtitle: undefined, developer: Object.values(DEV)[i % 7], category: cat, rating: 3.6 + r() * 1.3, ratingCount: Math.round(200 + r() * 40_000), price: kind === "paid" ? [49, 99, 149, 199, 299, 499, 899][i % 7] : undefined, inAppPurchases: kind !== "paid" && r() > 0.5, age: "4+", size: Math.round((10 + r() * 600) * MB) };
    lazy(a as StoreApp & { icon: string }, "icon", () => appIconArt({ seed: id }));
    out.push(a);
  }
  return out.slice(0, n);
}

export const TRENDING = ["habit tracker", "offline games", "budget", "drawing", "rain alerts", "chess"];

export function reviewsFor(id: string): StoreReview[] {
  if (id === "new-app") return [];
  return [
    { id: `${id}-r1`, rating: 5, title: "Finally, calm", author: "Ananya K.", date: "2026-12-03", body: "I’ve tried a dozen of these and this is the one that stuck. It’s quick to open, it never nags, and the week view is exactly how my head works. The offline mode saved me on a long train ride with no signal at all, and everything synced the moment I was back online. Small thing: I’d love a darker paper theme for night writing.", response: { date: "2026-12-05", body: "Thank you, Ananya! A darker paper theme is in the next update." } },
    { id: `${id}-r2`, rating: 4, title: "Great, one wish", author: "Rohan M.", date: "2026-11-28", body: "Lovely design. Wish I could pin notes to the top of a day." },
    { id: `${id}-r3`, rating: 2, title: "Sync was slow for me", author: "Grace L.", date: "2026-11-20", body: "Took a few minutes to show notes on my tablet. Otherwise fine." },
  ];
}

export const STORIES: EditorialStory[] = [
  {
    id: "story-quiet",
    kind: "feature",
    eyebrow: "Meet the developer",
    title: "The studio that builds in silence",
    subtitle: "How a team of four made the calmest notes app",
    accent: "#3a4a7a",
    get art() { return generatedArt({ seed: "story-quiet", shape: "backdrop", scene: 5 }); },
    get apps() { return [app("lumen-notes"), app("quill")]; },
    sections: [
      { text: "Moth & Lantern work from a converted print shop, four desks and one rule: no notifications until five. Their notes app, Lumen, grew out of that rule." },
      { heading: "Designing for quiet", text: "“Every feature has to earn its sound,” says the team’s designer. Lumen never badges, never pings, and opens to the page you left.\nThe week view started as a paper sketch pinned above a desk and barely changed on the way to the screen." },
      { heading: "What’s next", text: "Linked notes arrived this month. Next: a darker paper for late-night writing, chosen by the people who asked for it." },
    ],
  } as EditorialStory,
  { id: "story-aotd", kind: "app-of-day", title: "Tally: Budget & Bills", subtitle: "Every rupee, gently sorted", accent: "#6a2a4a", get art() { return generatedArt({ seed: "aotd-tally", shape: "backdrop", scene: 2 }); }, get apps() { return [app("tally")]; }, sections: [{ text: "Tally turns a month of bills into a short, friendly list. Set a budget once and it tells you, kindly, how you’re doing." }] } as EditorialStory,
  { id: "story-gotd", kind: "game-of-day", title: "Ember Drift", subtitle: "Glide through a burning sky", accent: "#8a3a1a", get art() { return generatedArt({ seed: "gotd-ember", shape: "backdrop", scene: 0 }); }, get apps() { return [app("ember-drift")]; }, sections: [{ text: "Ember Drift is the rare game that slows you down. Ride warm air over a world on fire, then watch it bloom again behind you." }] } as EditorialStory,
  { id: "story-coll", kind: "collection", eyebrow: "Collection", title: "Apps for a calmer week", subtitle: "Small tools that stay out of your way", accent: "#2a8a6e", get apps() { return [app("sundial"), app("lumen-notes"), app("tally"), app("monsoon-weather"), app("quill")]; }, sections: [{ text: "Four apps that do one thing well and then get out of your way." }] } as EditorialStory,
  { id: "story-tip", kind: "tip", title: "Share a note without sharing your account", subtitle: "Make a read-only link in two taps, and turn it off any time.", accent: "#ffb340", sections: [{ text: "Open a note, choose Share, then Copy read-only link. Anyone with the link can read it but not change it. Turn the link off from the same menu." }] },
];

/* ================================================================== library */

const GENRES = ["Adventure", "Puzzle", "Racing", "Strategy", "RPG", "Platformer", "Simulation", "Rhythm"];
export const PLATFORMS = ["Desktop", "Handheld", "Cloud", "VR"];
export const LIB_GENRES = GENRES;
const STUDIOS = [DEV.north, DEV.quiet, DEV.tide, DEV.fern, "Hollowpine Interactive", "Kestrel Forge", "Tin Robot Co."];

const CURATED: Partial<LibraryGame>[] = [
  { id: "g-ember", title: "Ember Drift", hours: 142.6, lastPlayed: NOW - 2 * 3600_000, install: "installed", size: 24.1 * GB, favourite: true, genres: ["Adventure"], platforms: ["Desktop", "Handheld"], developer: DEV.north, achievements: { unlocked: 31, total: 48 }, accent: "#8a3a1a" },
  { id: "g-tidal", title: "Tidal Chess", hours: 38.2, lastPlayed: NOW - 1 * DAY - 3600_000, install: "update", size: 1.2 * GB, genres: ["Strategy", "Puzzle"], platforms: ["Desktop", "Cloud"], developer: DEV.quiet, achievements: { unlocked: 12, total: 20 } },
  { id: "g-orchard", title: "Paper Orchard", hours: 0, lastPlayed: null, install: "not-installed", size: 3.4 * GB, genres: ["Puzzle", "Simulation"], platforms: ["Desktop", "Handheld"], developer: DEV.fern, achievements: { unlocked: 0, total: 30 } },
  { id: "g-comet", title: "Copper Comet", hours: 6.5, lastPlayed: NOW - 3 * DAY, install: "downloading", progress: 0.42, size: 58 * GB, genres: ["Racing"], platforms: ["Desktop"], developer: "Kestrel Forge", favourite: true },
  { id: "g-huge", title: "Lantern Meridian: The Complete Saga (Definitive Edition)", hours: 1204.3, lastPlayed: NOW - 9 * DAY, install: "installed", size: 186.7 * GB, genres: ["RPG"], platforms: ["Desktop", "VR"], developer: "Hollowpine Interactive", achievements: { unlocked: 120, total: 120 } },
  { id: "g-quiet", title: "Saffron Signal", hours: 0.3, lastPlayed: NOW - 40 * DAY, install: "paused", progress: 0.71, size: 9.9 * GB, genres: ["Rhythm"], platforms: ["Desktop", "Handheld"], developer: DEV.tide },
  { id: "g-noart", title: "Untitled Prototype (no art)", hours: 0, lastPlayed: null, install: "installed", size: 210 * MB, genres: ["Platformer"], platforms: ["Desktop"], developer: "Tin Robot Co." },
];

/** The 500-game library (7 hand-written games, the rest generated). */
export function library(n = 500): LibraryGame[] {
  const r = rng(7);
  const out: LibraryGame[] = [];
  const used = new Set<string>();
  for (const c of CURATED) {
    used.add(c.title!);
    const g = { ...c } as LibraryGame;
    if (c.id !== "g-noart") {
      lazy(g as LibraryGame & { cover: string }, "cover", () => generatedArt({ seed: c.id!, shape: "poster", title: c.title }));
      lazy(g as LibraryGame & { capsule: string }, "capsule", () => generatedArt({ seed: c.id!, shape: "still", title: c.title }));
      lazy(g as LibraryGame & { hero: string }, "hero", () => generatedArt({ seed: c.id!, shape: "backdrop" }));
    }
    out.push(g);
  }
  for (let i = 0; out.length < n; i++) {
    const title = `${ADJ[i % ADJ.length]} ${NOUN[(i * 7 + Math.floor(i / ADJ.length)) % NOUN.length]}`;
    if (used.has(title)) continue;
    used.add(title);
    const id = `g${i}`;
    const played = r() > 0.35;
    const st = r();
    const g: LibraryGame = {
      id,
      title,
      hours: played ? Math.round(r() * r() * 400 * 10) / 10 : 0,
      lastPlayed: played ? NOW - Math.floor(r() * r() * 900) * DAY - Math.floor(r() * DAY) : null,
      install: st > 0.62 ? "installed" : st > 0.58 ? "update" : "not-installed",
      size: Math.round((0.3 + r() * r() * 120) * GB),
      favourite: r() > 0.93,
      genres: [GENRES[Math.floor(r() * GENRES.length)]!],
      platforms: PLATFORMS.filter((_, k) => k === 0 || r() > 0.7),
      developer: STUDIOS[i % STUDIOS.length],
      achievements: r() > 0.3 ? { unlocked: Math.floor(r() * 40), total: 40 } : undefined,
    };
    // Generated covers skip the set title (the card prints it): text in SVG is the costly part to draw.
    lazy(g as LibraryGame & { cover: string }, "cover", () => generatedArt({ seed: id, shape: "poster" }));
    lazy(g as LibraryGame & { capsule: string }, "capsule", () => generatedArt({ seed: id, shape: "still" }));
    lazy(g as LibraryGame & { hero: string }, "hero", () => generatedArt({ seed: id, shape: "backdrop" }));
    out.push(g);
  }
  return out;
}

export const COLLECTIONS: LibraryCollection[] = [
  { id: "c-couch", name: "Couch co-op", gameIds: ["g-ember", "g-comet", "g1", "g5"] },
  { id: "c-backlog", name: "Backlog", gameIds: ["g-orchard", "g3", "g8", "g13"] },
  { id: "c-big", name: "Installed, 10+ hours", rule: { installed: true, minHours: 10 } },
  { id: "c-never", name: "Never played", rule: { neverPlayed: true } },
];

export function achievementsFor(g: LibraryGame): Achievement[] {
  const total = g.achievements?.total ?? 0;
  const got = g.achievements?.unlocked ?? 0;
  const names = ["First Light", "Thermal Rider", "Ash Walker", "No Feathers Lost", "Bloom Again", "Night Glide", "Ghost Racer", "Long Way Home", "Quiet Sky", "Spark Keeper"];
  return Array.from({ length: total }, (_, i) => ({ id: `${g.id}-a${i}`, name: names[i % names.length]! + (i >= names.length ? ` ${Math.floor(i / names.length) + 1}` : ""), description: i < 3 ? ["Finish the first flight", "Ride ten thermals in a row", "Cross the Ash Coast"][i] : undefined, unlockedAt: i < got ? NOW - (i + 1) * 3 * DAY : null }));
}

export const FRIENDS: GameFriend[] = [
  { id: "f1", name: "Kabir", seed: "kabir", avatar: face("kabir"), status: "in-game", hours: 210 },
  { id: "f2", name: "Meera", seed: "meera", avatar: face("meera"), status: "online", hours: 44.5 },
  { id: "f3", name: "Tomás", seed: "tomas", avatar: face("tomas"), status: "offline", hours: 3 },
];
export const ACTIVITY: GameActivity[] = [
  { id: "a1", who: "You", text: "unlocked “Thermal Rider”", time: NOW - 2 * 3600_000 },
  { id: "a2", who: "Kabir", avatar: face("kabir"), text: "set a new best time on Ash Coast", time: NOW - 1 * DAY },
  { id: "a3", who: "Meera", avatar: face("meera"), text: "started playing", time: NOW - 4 * DAY },
];
export const DLC: GameDlc[] = [
  { id: "d1", name: "Ash Coast region", owned: true, installed: true, size: 3.1 * GB },
  { id: "d2", name: "Original soundtrack", owned: true, installed: false, size: 420 * MB },
  { id: "d3", name: "Glider pack", price: 79 },
  { id: "d4", name: "Season pass", price: 399 },
];
export const LAUNCH: LaunchOption[] = [
  { id: "safe", label: "Play in safe mode" },
  { id: "window", label: "Play in a window" },
  { id: "vr", label: "Play in VR (beta)" },
];

export function downloads(lib: LibraryGame[]): DownloadTask[] {
  const g = (id: string) => lib.find((x) => x.id === id) ?? lib[0]!;
  const pick = (id: string) => {
    const x = g(id);
    return { id: x.id, title: x.title, get capsule() { return x.capsule; }, accent: x.accent };
  };
  return [
    { id: "t1", game: pick("g-comet"), kind: "install", status: "downloading", bytesTotal: 58 * GB, bytesDone: 24.4 * GB },
    { id: "t2", game: pick("g-tidal"), kind: "update", label: "Update 1.4.2", status: "queued", bytesTotal: 1.2 * GB },
    { id: "t3", game: pick("g-quiet"), kind: "install", status: "queued", bytesTotal: 9.9 * GB, bytesDone: 7 * GB },
    { id: "t4", game: pick("g12"), kind: "install", status: "error", error: "Not enough space on the disk", bytesTotal: 88 * GB },
    { id: "t5", game: pick("g-orchard"), kind: "install", status: "scheduled", scheduledAt: NOW + 10 * 3600_000, bytesTotal: 3.4 * GB },
    { id: "t6", game: pick("g-ember"), kind: "dlc", label: "Ash Coast region", status: "done", bytesTotal: 3.1 * GB, finishedAt: NOW - 3600_000 },
  ];
}

/* ================================================================== account */

export const DEVICES: AccountDevice[] = [
  { id: "dv1", name: "Aarav’s laptop", kind: "laptop", detail: "Web browser", location: "Pune, India", lastActive: NOW - 60_000, current: true },
  { id: "dv2", name: "Pocket phone", kind: "phone", detail: "App 7.2", location: "Pune, India", lastActive: NOW - 3 * 3600_000 },
  { id: "dv3", name: "Living room TV", kind: "tv", detail: "TV app", location: "Pune, India", lastActive: NOW - 2 * DAY },
  { id: "dv4", name: "Game console", kind: "console", detail: "Console app", location: "Mumbai, India", lastActive: NOW - 20 * DAY },
  { id: "dv5", name: "Study tablet", kind: "tablet", detail: "App 7.1", location: "Bengaluru, India", lastActive: NOW - 64 * DAY },
];

export const SIGNIN: SignInRequest = { id: "req1", device: "Laptop · Web browser", deviceKind: "laptop", location: "Near Nashik, Maharashtra", time: NOW, code: "47", choices: ["19", "47", "82"] };

/** Demo-only: the code every preview authenticator accepts. */
export const DEMO_OTP = "123456";
/** Demo-only setup key (not a real secret). */
export const DEMO_SECRET = "DEMOKEY7CSTOREAPPX4Q2LM9";
export function demoBackupCodes(seed = 1): string[] {
  const r = rng(seed * 977);
  const ch = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 10 }, () => Array.from({ length: 2 }, () => Array.from({ length: 4 }, () => ch[Math.floor(r() * ch.length)]).join("")).join("-"));
}

/* ================================================================== 3D */

export const COVERS = ["Tidewater Sessions", "Paper Satellites OST", "Brass & Monsoon", "Night Ferry Radio", "Quiet Hours", "Saffron Skies", "Lumen", "Amber Relay", "Velvet Engine", "Copper Coast", "Glass Garden", "Salt Signal"].map((t, i) => ({ id: `cv${i}`, title: t, subtitle: ["Mira Castell", "The Long Afternoons", "Kabir Sethi Trio", "Lena Okafor", "Nora Lindqvist", "Sundial", "Moth & Lantern", "Arjun Rao", "Velvet Engine", "Ines Duarte", "Hana Sato", "Felix Brandt"][i], get art() { return generatedArt({ seed: `cover-${i}`, shape: "square", title: t }); } }));
