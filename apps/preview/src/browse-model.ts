/**
 * Preview content for the streaming browse kit (batch 7b). Every title, studio and person is
 * invented; all art is generated SVG (the gallery build gives the adult profiles stock portrait avatars) (deterministic per id, so server and client match), drawn
 * on first use. The trailer and the player use the 7a generated clip.
 */
import { face } from "@photos";
import { generatedArt, titleArt, type BrowseTitle, type ContinueItem, type DownloadItem, type Episode, type MoodTile, type Season, type StreamProfile } from "@aadi-ui/media";

type Raw = Omit<BrowseTitle, "poster" | "backdrop" | "still" | "square" | "logo"> & { noArt?: boolean; logo?: boolean };

const RAW: Raw[] = [
  { id: "night-ferry", title: "Night Ferry", kind: "show", year: 2026, maturity: "16+", maturityReasons: ["language", "violence"], seasons: 2, genres: ["Thriller", "Drama"], moods: ["Tense", "Atmospheric", "Slow burn"], badges: ["4K", "HDR", "5.1", "AD", "CC"], label: "New season", logo: true, synopsis: "A ferry pilot on the last crossing of the night finds a passenger who isn’t on the manifest, and a harbour town that would rather she hadn’t. Every crossing after that takes her a little further from the shore she knows.", cast: ["Asha Verma", "Tomás Ibarra", "Lena Okafor", "Dev Arora", "Ines Duarte", "Kabir Sethi"], creators: ["Mira Castell"] },
  { id: "paper-satellites", title: "Paper Satellites", kind: "film", year: 2026, maturity: "13+", maturityReasons: ["mild peril"], runtime: 118, genres: ["Sci-fi", "Adventure"], moods: ["Hopeful", "Big ideas"], badges: ["4K", "HDR", "AD", "CC"], logo: true, synopsis: "Two teenagers build a satellite from school-fair parts and catch a signal nobody else can hear.", cast: ["Mei Lin", "Arjun Rao", "Nora Lindqvist"], creators: ["Felix Brandt"] },
  { id: "monsoon-letters", title: "Monsoon Letters", kind: "film", year: 2025, maturity: "13+", runtime: 104, genres: ["Romance", "Drama"], moods: ["Heartfelt", "Rainy day"], badges: ["HD", "CC"], logo: true, synopsis: "Letters left in a library book start arriving with every rain, written by someone who seems to know what happens next.", cast: ["Priya Nair", "Ravi Menon"], creators: ["Hana Sato"] },
  { id: "glasshouse", title: "Glasshouse", kind: "show", year: 2024, maturity: "16+", seasons: 3, genres: ["Mystery", "Crime"], moods: ["Twisty", "Dark"], badges: ["4K", "AD", "CC"], synopsis: "A botanist inherits a greenhouse and the twelve secrets planted in it.", cast: ["Lena Okafor", "Sam Whitlock", "Zara Qureshi"], creators: ["Ines Duarte"] },
  { id: "orbit-small", title: "Orbit of Small Things", kind: "film", year: 2026, maturity: "U", runtime: 92, genres: ["Animation", "Family"], moods: ["Feel-good", "Gentle"], badges: ["4K", "AD", "CC"], logo: true, synopsis: "A tiny moon decides it’s tired of going round in circles.", cast: ["Kabir Sethi", "Hana Sato"], creators: ["Tomás Ibarra"] },
  { id: "quiet-hours", title: "The Quiet Hours", kind: "show", year: 2025, maturity: "7+", seasons: 1, genres: ["Documentary", "Nature"], moods: ["Calm", "Beautiful"], badges: ["4K", "HDR", "CC"], synopsis: "What the world does between three and five in the morning, filmed in nine cities.", cast: ["Narrated by Nora Lindqvist"], creators: ["Felix Brandt"] },
  { id: "iron-indigo", title: "Iron & Indigo", kind: "show", year: 2023, maturity: "16+", seasons: 2, genres: ["Period drama"], moods: ["Sweeping", "Romantic"], badges: ["HD", "AD", "CC"], synopsis: "Dyers, smiths and one stubborn heir in a river port on the edge of change.", cast: ["Ravi Menon", "Ines Duarte", "Dev Arora"], creators: ["Mira Castell"] },
  { id: "kitchen-midnight", title: "Kitchen at Midnight", kind: "show", year: 2026, maturity: "7+", seasons: 4, genres: ["Reality", "Food"], moods: ["Fun", "Competitive"], badges: ["HD", "CC"], label: "New episodes", synopsis: "Eight cooks, one night market, no recipes.", cast: ["Sam Whitlock"], creators: ["Arjun Rao"] },
  { id: "static-bloom", title: "Static Bloom", kind: "film", year: 2024, maturity: "18+", maturityReasons: ["horror", "gore"], runtime: 96, genres: ["Horror"], moods: ["Scary", "Late night"], badges: ["4K", "5.1", "CC"], synopsis: "An old radio in a new flat picks up a station that plays tomorrow’s news.", cast: ["Zara Qureshi", "Felix Brandt"], creators: ["Lena Okafor"] },
  { id: "second-innings", title: "Second Innings", kind: "film", year: 2025, maturity: "7+", runtime: 131, genres: ["Sports", "Drama"], moods: ["Rousing", "Feel-good"], badges: ["HD", "AD", "CC"], synopsis: "A retired bowler coaches a village team of misfits to the district final.", cast: ["Dev Arora", "Priya Nair", "Kabir Sethi"], creators: ["Ravi Menon"] },
  { id: "copper-coast", title: "Copper Coast", kind: "show", year: 2025, maturity: "16+", seasons: 2, genres: ["Crime", "Thriller"], moods: ["Gritty", "Twisty"], badges: ["4K", "CC"], synopsis: "Two detectives, one coastline, and a summer that won’t stay quiet.", cast: ["Tomás Ibarra", "Mei Lin"], creators: ["Sam Whitlock"] },
  { id: "wild-freq", title: "Wild Frequencies", kind: "show", year: 2026, maturity: "U", seasons: 1, genres: ["Documentary", "Nature"], moods: ["Awe", "Calm"], badges: ["4K", "HDR", "AD"], synopsis: "The sounds animals make when they think no one is listening.", cast: ["Narrated by Hana Sato"], creators: ["Nora Lindqvist"] },
  { id: "very-long", title: "A Very Long Title That Keeps Going and Going Past Where Any Card Would Expect It to End", kind: "film", year: 2024, maturity: "13+", runtime: 141, genres: ["Comedy", "Drama"], moods: ["Quirky"], badges: ["HD"], synopsis: "A film with a title so long the poster designer quit. (Edge case: very long titles wrap, clamp and still read in full.)", cast: ["Ines Duarte"], creators: ["Arjun Rao"] },
  { id: "northbound", title: "Northbound", kind: "film", year: 2023, maturity: "13+", runtime: 101, genres: ["Road movie", "Comedy"], moods: ["Warm", "Funny"], badges: ["HD", "CC"], synopsis: "Three cousins, one borrowed van and a wedding they weren’t invited to.", cast: ["Arjun Rao", "Zara Qureshi", "Sam Whitlock"], creators: ["Mei Lin"] },
  { id: "little-lighthouse", title: "Little Lighthouse", kind: "show", year: 2026, maturity: "U", seasons: 3, genres: ["Kids", "Animation"], moods: ["Gentle", "Funny"], badges: ["HD", "AD", "CC"], synopsis: "A lighthouse that is afraid of the dark learns to shine anyway.", cast: ["Hana Sato", "Kabir Sethi"], creators: ["Priya Nair"] },
  { id: "cartographer", title: "The Cartographer’s Daughter", kind: "film", year: 2022, maturity: "13+", runtime: 124, genres: ["Adventure", "Drama"], moods: ["Sweeping"], badges: ["4K", "CC"], synopsis: "She inherits a map of a country that doesn’t exist, and a ticket to get there.", cast: ["Nora Lindqvist", "Dev Arora"], creators: ["Lena Okafor"] },
  { id: "dust-neon", title: "Dust & Neon", kind: "show", year: 2024, maturity: "18+", seasons: 1, genres: ["Sci-fi", "Noir"], moods: ["Stylish", "Dark"], badges: ["4K", "HDR", "5.1"], synopsis: "A desert city where the lights never go off and neither does the past.", cast: ["Felix Brandt", "Mei Lin"], creators: ["Tomás Ibarra"] },
  { id: "mango-season", title: "Mango Season", kind: "film", year: 2026, maturity: "U", runtime: 98, genres: ["Comedy", "Family"], moods: ["Feel-good", "Sunny"], badges: ["HD", "AD", "CC"], label: "Recently added", synopsis: "A family feud over one very old tree.", cast: ["Priya Nair", "Ravi Menon", "Kabir Sethi"], creators: ["Hana Sato"] },
  { id: "undertow", title: "Undertow", kind: "film", year: 2025, maturity: "16+", runtime: 107, genres: ["Thriller"], moods: ["Edge of your seat"], badges: ["4K", "CC"], synopsis: "A lifeguard sees something under the water that the tide keeps bringing back.", cast: ["Lena Okafor", "Arjun Rao"], creators: ["Zara Qureshi"] },
  { id: "last-tram", title: "The Last Tram", kind: "film", year: 2021, maturity: "13+", runtime: 88, genres: ["Romance", "Comedy"], moods: ["Charming"], badges: ["HD"], synopsis: "Two strangers miss the last tram and walk the whole city instead.", cast: ["Sam Whitlock", "Ines Duarte"], creators: ["Dev Arora"] },
  { id: "no-art", title: "Untitled Pilot (no artwork)", kind: "show", year: 2026, maturity: "13+", seasons: 1, genres: ["Drama"], badges: ["HD"], noArt: true, synopsis: "Edge case: this title has no artwork, so cards set its name in type on its placeholder colour.", cast: ["Kabir Sethi"], creators: ["Mira Castell"] },
  { id: "fieldnotes", title: "Fieldnotes", kind: "show", year: 2023, maturity: "7+", seasons: 2, genres: ["Documentary"], moods: ["Curious"], badges: ["HD", "CC"], synopsis: "A botanist, a notebook and the smallest wild places in big cities.", cast: ["Nora Lindqvist"], creators: ["Felix Brandt"] },
  { id: "ember-street", title: "Ember Street", kind: "show", year: 2026, maturity: "16+", seasons: 1, genres: ["Drama", "Music"], moods: ["Moving", "Late night"], badges: ["4K", "AD", "CC"], synopsis: "A jazz club, a fire, and the band that played on.", cast: ["Dev Arora", "Mei Lin", "Ravi Menon"], creators: ["Ines Duarte"] },
  { id: "salt-kings", title: "Saltwater Kings", kind: "show", year: 2022, maturity: "13+", seasons: 3, genres: ["Adventure", "Drama"], moods: ["Rousing"], badges: ["HD", "CC"], synopsis: "Pearl divers, rival families and a storm season like no other.", cast: ["Tomás Ibarra", "Priya Nair"], creators: ["Sam Whitlock"] },
];

export const UPCOMING_RAW: Raw[] = [
  { id: "afterglow", title: "Afterglow Express", kind: "film", year: 2027, maturity: "13+", runtime: 110, genres: ["Adventure", "Comedy"], releaseDate: "2027-01-15", synopsis: "A sleeper train, a stolen violin and nine passengers with alibis.", cast: ["Mei Lin", "Dev Arora"], creators: ["Hana Sato"] },
  { id: "seven-rebellions", title: "Seven Small Rebellions", kind: "show", year: 2027, maturity: "16+", seasons: 1, genres: ["Drama"], releaseDate: "2027-02-02", synopsis: "Seven people, seven ordinary acts of defiance, one long week.", cast: ["Lena Okafor"], creators: ["Arjun Rao"] },
  { id: "tide-clock", title: "The Tide Clock", kind: "film", year: 2027, maturity: "7+", runtime: 95, genres: ["Fantasy", "Family"], releaseDate: "2027-03-12", synopsis: "A clockmaker’s apprentice can stop the sea for exactly one minute a day.", cast: ["Kabir Sethi"], creators: ["Nora Lindqvist"] },
  { id: "ghostlight", title: "Ghostlight", kind: "show", year: 2027, maturity: "16+", seasons: 1, genres: ["Mystery"], releaseDate: "2027-04-01", synopsis: "A theatre that keeps one light on for the actors who never left.", cast: ["Zara Qureshi", "Felix Brandt"], creators: ["Ines Duarte"] },
];

/* ------------------------------------------------------------------ art (lazy, memoised) */
const memo = new Map<string, BrowseTitle>();
function dress(r: Raw): BrowseTitle {
  const hit = memo.get(r.id);
  if (hit) return hit;
  const { noArt, logo, ...rest } = r;
  const t: BrowseTitle = noArt
    ? { ...rest }
    : {
        ...rest,
        poster: generatedArt({ seed: r.id, shape: "poster", title: r.title }),
        still: generatedArt({ seed: r.id, shape: "still", title: r.title }),
        square: generatedArt({ seed: r.id, shape: "square", title: r.title }),
        backdrop: generatedArt({ seed: r.id, shape: "backdrop" }),
        logo: logo ? titleArt({ title: r.title, seed: r.id }) : undefined,
      };
  memo.set(r.id, t);
  return t;
}

/* ------------------------------------------------------------------ catalogue */
let all: BrowseTitle[] | null = null;
/** The hand-written catalogue (24 titles, two edge cases). */
export function catalogue(): BrowseTitle[] {
  if (!all) all = RAW.map(dress);
  return all;
}
export const byId = (id: string) => catalogue().find((t) => t.id === id) ?? upcoming().find((t) => t.id === id);
export const pick = (...ids: string[]) => ids.map((id) => byId(id)!).filter(Boolean);
let up: BrowseTitle[] | null = null;
export function upcoming(): BrowseTitle[] {
  if (!up) up = UPCOMING_RAW.map(dress);
  return up;
}

const A = ["Silver", "Hollow", "Bright", "Quiet", "Lost", "Paper", "Velvet", "Iron", "Golden", "Distant", "Midnight", "Little", "Crimson", "Northern", "Electric"];
const B = ["Harbour", "Garden", "Signal", "River", "Orchard", "Station", "Archive", "Comet", "Lantern", "Kingdom", "Weather", "Engine", "Island", "Atlas", "Choir"];
const G = ["Drama", "Comedy", "Thriller", "Documentary", "Romance", "Sci-fi", "Mystery", "Family"];
/** A long, generated list (for the 60-card performance row). Names are combinations of plain words. */
export function longList(n = 60): BrowseTitle[] {
  const out: BrowseTitle[] = [];
  for (let i = 0; i < n; i++) {
    const title = `The ${A[i % A.length]} ${B[(i * 7) % B.length]}`;
    const show = i % 3 === 0;
    out.push(
      dress({
        id: `gen-${i}`,
        title,
        kind: show ? "show" : "film",
        year: 2016 + (i % 11),
        maturity: ["U", "7+", "13+", "16+"][i % 4],
        seasons: show ? 1 + (i % 4) : undefined,
        runtime: show ? undefined : 84 + ((i * 13) % 60),
        genres: [G[i % G.length]!, G[(i + 3) % G.length]!],
        moods: ["Calm", "Witty", "Tense", "Warm"].slice(i % 2, (i % 2) + 2),
        badges: i % 2 ? ["HD", "CC"] : ["4K", "AD", "CC"],
        synopsis: "A generated title for the long-row demo.",
      }),
    );
  }
  return out;
}

/* ------------------------------------------------------------------ rows */
export const HERO_IDS = ["night-ferry", "paper-satellites", "orbit-small", "monsoon-letters"];
export const TOP10_IDS = ["night-ferry", "glasshouse", "copper-coast", "paper-satellites", "kitchen-midnight", "undertow", "dust-neon", "second-innings", "iron-indigo", "mango-season"];

export function continueItems(): ContinueItem[] {
  return [
    { title: byId("night-ferry")!, progress: 0.62, season: 2, episode: 4, episodeTitle: "The Breakwater", minutesLeft: 18 },
    { title: byId("paper-satellites")!, progress: 0.31 },
    { title: byId("glasshouse")!, progress: 0.9, season: 3, episode: 1, episodeTitle: "Seedlings", minutesLeft: 5 },
    { title: byId("kitchen-midnight")!, progress: 0, season: 4, episode: 2, episodeTitle: "Smoke" },
    { title: byId("very-long")!, progress: 1 },
    { title: byId("no-art")!, progress: 0.12, season: 1, episode: 1, episodeTitle: "Pilot", minutesLeft: 41 },
  ];
}

/* ------------------------------------------------------------------ episodes */
const EP_WORDS = ["The Breakwater", "Low Water", "Signal Fires", "Harbour Master", "Crossing", "The Manifest", "Fog Bank", "Last Call", "Undercurrent", "Slack Tide", "Beacon", "The Return"];
const LONG_SYN = "The harbour master closes the port for the night, but the ferry sails anyway. On board, Ana finds a second ticket stub with her own name on it, dated thirty years ago, and a passenger who insists they have met before. Meanwhile the town council votes on the one thing nobody wants to talk about, and the lighthouse keeper keeps a log that doesn’t match the weather.";
export function episodes(showId: string, season: number, count: number, watchedUpTo: number, partial?: number): Episode[] {
  return Array.from({ length: count }, (_, k) => {
    const n = k + 1;
    const progress = n < watchedUpTo ? 1 : n === watchedUpTo ? (partial ?? 1) : 0;
    return {
      id: `${showId}-s${season}e${n}`,
      number: n,
      title: EP_WORDS[(k + season * 3) % EP_WORDS.length]!,
      runtime: 42 + ((n * 7 + season) % 16),
      synopsis: n === 2 ? LONG_SYN : `Episode ${n}: the crossing gets stranger, and somebody on shore starts asking the right questions.`,
      still: generatedArt({ seed: `${showId}-${season}-${n}`, shape: "still" }),
      progress: progress || undefined,
    };
  });
}
export function nightFerrySeasons(): Season[] {
  return [
    { id: "s1", label: "Season 1", episodes: episodes("night-ferry", 1, 8, 9) },
    { id: "s2", label: "Season 2", episodes: [...episodes("night-ferry", 2, 6, 4, 0.62), { id: "night-ferry-s2e7", number: 7, title: "Beacon", runtime: 51, comingOn: "20 Dec", still: undefined }] },
    { id: "s3", label: "Season 3", episodes: [] },
  ];
}

/* ------------------------------------------------------------------ other data */
export const PROFILES: StreamProfile[] = [
  { id: "asha", name: "Asha", seed: "asha", avatar: face("asha") },
  { id: "ravi", name: "Ravi", seed: "ravi-2", avatar: face("ravi") },
  { id: "meera", name: "Meera", seed: "meera", locked: true, avatar: face("meera") },
  { id: "kids", name: "Kids", seed: "kids-7", kids: true },
];
export const PROFILE_PIN = "2580";

export const MOODS: MoodTile[] = [
  { id: "feel-good", label: "Feel-good", description: "Comfort and sunshine" },
  { id: "edge", label: "Edge of your seat", description: "Thrillers that don’t let go" },
  { id: "late-night", label: "Late night", description: "For when everyone’s asleep" },
  { id: "slow-burn", label: "Slow burn", description: "Patient, rewarding stories" },
  { id: "laugh", label: "Laugh out loud", description: "Comedies, big and small" },
  { id: "mind", label: "Mind-bending", description: "Puzzles and paradoxes" },
  { id: "true", label: "Based on a true story" },
  { id: "rewatch", label: "Comfort rewatch" },
];

export const GENRES = ["Drama", "Comedy", "Thriller", "Sci-fi", "Documentary", "Family", "Romance", "Horror"].map((g) => ({ id: g.toLowerCase(), label: g }));

const GB = 1e9;
export function demoDownloads(): DownloadItem[] {
  return [
    { id: "d1", title: byId("night-ferry")!, subtitle: "S2 · E3 · Signal Fires", status: "downloading", progress: 0.18, bytes: 0.82 * GB, quality: "HD" },
    { id: "d2", title: byId("paper-satellites")!, subtitle: "Film · 1h 58m", status: "done", bytes: 2.4 * GB, quality: "4K", expiresAt: Date.now() + 2 * 86_400_000 - 3600_000 },
    { id: "d3", title: byId("glasshouse")!, subtitle: "S3 · E1 · Seedlings", status: "error", error: "Not enough storage", bytes: 0.9 * GB, quality: "HD" },
    { id: "d4", title: byId("monsoon-letters")!, subtitle: "Film · 1h 44m", status: "done", bytes: 1.1 * GB, quality: "HD", expiresAt: Date.now() - 86_400_000 },
    { id: "d5", title: byId("quiet-hours")!, subtitle: "E2 · Night Bus", status: "paused", progress: 0.47, bytes: 0.6 * GB, quality: "HD" },
    { id: "d6", title: byId("orbit-small")!, subtitle: "Film · 1h 32m", status: "done", bytes: 1.3 * GB, quality: "HD", expiresAt: Date.now() + 25 * 86_400_000 },
  ];
}
export const STORAGE = { app: 6.2 * GB, other: 41.5 * GB, free: 16.3 * GB };

export const PRICES = {
  INR: { rent: { HD: 149, "4K": 199 }, buy: { HD: 499, "4K": 649 } },
  EUR: { rent: { HD: 3.99, "4K": 4.99 }, buy: { HD: 12.99, "4K": 14.99 } },
  USD: { rent: { HD: 3.99, "4K": 5.99 }, buy: { HD: 14.99 } },
} as const;
export const LOCALES = { INR: "en-IN", EUR: "de-DE", USD: "en-US" } as const;

const seasonMemo = new Map<string, Season[]>();
/** Seasons for any show in the catalogue (Night Ferry has hand-made ones with progress). */
export function seasonsFor(t: BrowseTitle): Season[] | undefined {
  if (t.kind !== "show") return undefined;
  const hit = seasonMemo.get(t.id);
  if (hit) return hit;
  const s = t.id === "night-ferry" ? nightFerrySeasons() : Array.from({ length: Math.min(t.seasons ?? 1, 3) }, (_, i) => ({ id: `s${i + 1}`, label: `Season ${i + 1}`, episodes: episodes(t.id, i + 1, 6, i === 0 ? 2 : 0, i === 0 ? 0.4 : undefined) }));
  seasonMemo.set(t.id, s);
  return s;
}
/** Trailers and extras for a title (generated stills). */
export function extrasFor(t: BrowseTitle): BrowseTitle[] {
  return [
    { id: `${t.id}-trailer`, title: "Official trailer", kind: "special", runtime: 2, still: generatedArt({ seed: `${t.id}-tr`, shape: "still", title: "Trailer" }) },
    { id: `${t.id}-teaser`, title: "Teaser", kind: "special", runtime: 1, still: generatedArt({ seed: `${t.id}-te`, shape: "still", title: "Teaser" }) },
    { id: `${t.id}-bts`, title: "Behind the scenes", kind: "special", runtime: 14, still: generatedArt({ seed: `${t.id}-bts`, shape: "still" }) },
  ];
}
/** Titles sharing a genre (More like this). */
export function moreLike(t: BrowseTitle): BrowseTitle[] {
  const g = new Set(t.genres ?? []);
  return catalogue().filter((x) => x.id !== t.id && (x.genres ?? []).some((y) => g.has(y))).slice(0, 9);
}
