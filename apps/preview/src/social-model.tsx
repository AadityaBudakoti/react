/**
 * Demo data: made-up people and posts. In the gallery build people get stock portrait
 * avatars and post, grid, reel and story scenes are stock photos (see src/photos); the
 * single-file preview shows initials and generated scenes.
 */
import { face, photo, photoAltOf } from "@photos";
import type { ChatMessage, ChatSummary, CommentData, GridItem, LiveComment, MediaItem, NotificationGroup, PostData, SocialPerson, StoryUser, Suggestion } from "@aadi-ui/social";

export const me: SocialPerson = { id: "me", name: "Alex Moreno", handle: "alex.moreno", color: "#5e5ce6", avatar: face("alex") };
export const people: Record<string, SocialPerson> = {
  mira: { id: "mira", name: "Mira Holt", handle: "mira.holt", color: "#ff375f", verified: true, avatar: face("mira") },
  theo: { id: "theo", name: "Theo Park", handle: "theopark", color: "#0a84ff", avatar: face("theo") },
  ananya: { id: "ananya", name: "Ananya Rao", handle: "ananya.draws", color: "#ff9f0a", avatar: face("ananya") },
  lucas: { id: "lucas", name: "Lucas Ferreira", handle: "lucasf", color: "#30d158", avatar: face("lucas") },
  noor: { id: "noor", name: "Noor Haddad", handle: "noor.h", color: "#bf5af2", avatar: face("noor") },
  kenji: { id: "kenji", name: "Kenji Sato", handle: "kenji.makes", color: "#64d2ff", avatar: face("kenji") },
  ava: { id: "ava", name: "Ava Brooks", handle: "avabrooks", color: "#ff6482", verified: true, avatar: face("ava") },
  sam: { id: "sam", name: "Sam Rivera", handle: "samriv", color: "#ffd60a", avatar: face("sam-rivera") },
  lena: { id: "lena", name: "Lena Novak", handle: "lena.nvk", color: "#ac8e68", avatar: face("lena") },
  omar: { id: "omar", name: "Omar Siddiq", handle: "omar.s", color: "#32ade6", avatar: face("omar") },
  wild: { id: "wild", name: "Northbound Studio", handle: "northbound", color: "#1c1c1e", verified: true },
};
const P = people as Record<string, SocialPerson> & { mira: SocialPerson; theo: SocialPerson; ananya: SocialPerson; lucas: SocialPerson; noor: SocialPerson; kenji: SocialPerson; ava: SocialPerson; sam: SocialPerson; lena: SocialPerson; omar: SocialPerson; wild: SocialPerson };

const palettes = [
  ["#ffb199", "#ff0844"],
  ["#a1c4fd", "#c2e9fb"],
  ["#f6d365", "#fda085"],
  ["#84fab0", "#8fd3f4"],
  ["#30cfd0", "#330867"],
  ["#fbc2eb", "#a6c1ee"],
  ["#ff9a9e", "#fecfef"],
  ["#43e97b", "#38f9d7"],
  ["#fa709a", "#fee140"],
  ["#667eea", "#764ba2"],
  ["#0c3483", "#a2b6df"],
  ["#ffecd2", "#fcb69f"],
] as const;

export const bg = (i: number, angle = 160) => {
  const p = palettes[i % palettes.length]!;
  return `linear-gradient(${angle}deg, ${p[0]}, ${p[1]})`;
};

/** A little generated landscape so media looks like media, not a flat block. */
export function Scene({ seed }: { seed: number }) {
  const s = (n: number) => ((Math.sin(seed * 9301 + n * 49297) + 1) / 2);
  const sun = { x: 20 + s(1) * 60, y: 18 + s(2) * 22, r: 8 + s(3) * 8 };
  const h1 = 58 + s(4) * 12, h2 = 70 + s(5) * 10;
  return (
    <svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      <circle cx={sun.x} cy={sun.y} r={sun.r} fill="rgb(255 255 255 / 0.75)" />
      <circle cx={sun.x} cy={sun.y} r={sun.r * 1.9} fill="rgb(255 255 255 / 0.14)" />
      <path d={`M0 ${h1} Q 25 ${h1 - 18 * s(6)} 50 ${h1 - 4} T 100 ${h1 - 10} V125 H0Z`} fill="rgb(0 0 0 / 0.14)" />
      <path d={`M0 ${h2} Q 30 ${h2 - 14} 60 ${h2 + 2} T 100 ${h2 - 6} V125 H0Z`} fill="rgb(0 0 0 / 0.24)" />
      <path d={`M0 ${h2 + 22} Q 40 ${h2 + 10} 100 ${h2 + 24} V125 H0Z`} fill="rgb(0 0 0 / 0.32)" />
    </svg>
  );
}

const fill = { position: "absolute", inset: 0, width: "100%", height: "100%" } as const;
/**
 * A scene photo filling its box (decorative: the surrounding element carries the alt
 * text), else the generated scene. Photos get a soft top and bottom shade so the white
 * controls and captions laid over them keep their contrast on bright skies and walls.
 */
export function ScenePhoto({ name, seed }: { name: string; seed: number }) {
  const src = photo(name);
  if (!src) return <Scene seed={seed} />;
  return (
    <span style={fill}>
      <img src={src} alt="" loading="lazy" decoding="async" draggable={false} style={{ ...fill, objectFit: "cover", display: "block" }} />
      <span aria-hidden="true" style={{ ...fill, background: "linear-gradient(rgb(0 0 0 / 0.32), transparent 26%, transparent 62%, rgb(0 0 0 / 0.38))" }} />
    </span>
  );
}

/** Post media: the photo `name` when there is one (with its own alt), else a generated scene. */
const media = (seed: number, name: string, alt: string, extra: Partial<MediaItem> = {}): MediaItem => {
  const src = photo(name);
  return src
    ? { id: `m${seed}`, alt: photoAltOf(name) ?? alt, background: bg(seed), src, ...extra }
    : { id: `m${seed}`, alt, background: bg(seed), children: <Scene seed={seed} />, ...extra };
};

const H = 3600e3, D = 24 * H;
export const NOW = Date.UTC(2026, 11, 7, 10, 30);

export const initialPosts: PostData[] = [
  {
    id: "p1",
    author: P.mira,
    ring: "new",
    time: NOW - 2 * H,
    location: "Lake Harmon",
    text: "First light over the water this morning. Five a.m. alarms are worth it about once a year and this was the day. #sunrise #slowmornings\nShot on a borrowed camera — thank you @theopark 🙏",
    media: [media(2, "social-lake", "Sunrise over a still lake with hills"), media(8, "social-sea-sunset", "Orange sky with a low sun"), media(5, "social-pink-clouds", "Pink clouds above the hills"), media(9, "social-dusk", "Purple dusk sky")],
    likes: 12844,
    liked: false,
    saved: false,
    comments: 214,
    likedBy: [P.theo],
    topComments: [{ author: P.ava, text: "The second one!! Frame it." }],
  },
  {
    id: "p2",
    author: P.kenji,
    time: NOW - 7 * H,
    text: "Shop update: the oak stool is finally done. Three weekends, one splinter, zero regrets.",
    media: [media(11, "social-stool", "Light wooden stool in a workshop", { aspect: 1 })],
    likes: 342,
    liked: true,
    saved: false,
    comments: 18,
    edited: true,
  },
  {
    id: "p3",
    author: P.wild,
    time: NOW - 1 * D,
    sponsored: true,
    text: "Trails for every pace. New routes added this week.",
    media: [media(3, "social-valley", "Green valley trail", { kind: "video", aspect: 4 / 5 })],
    likes: 1_204_331,
    liked: false,
    saved: true,
    comments: 9830,
    hideLikes: true,
  },
  {
    id: "p4",
    author: P.ananya,
    ring: "closeFriends",
    time: NOW - 3 * D,
    location: "Studio",
    text: "Sketchbook dump. Which one should I paint next? Comment a number 👇",
    media: [media(6, "social-sketches", "Pastel sketch 1"), media(0, "social-watercolours", "Red sketch 2"), media(7, "social-paints", "Green sketch 3")],
    likes: 1,
    liked: false,
    saved: false,
    comments: 1,
    topComments: [{ author: P.lena, text: "2, obviously" }],
  },
];

export const suggestions: Suggestion[] = [
  { person: P.noor, reason: "Followed by mira.holt + 3 more", state: "none" },
  { person: P.lucas, reason: "Follows you", state: "followsYou" },
  { person: P.ava, reason: "Popular in your area", state: "none" },
  { person: P.omar, reason: "New to Moments", state: "none" },
  { person: P.sam, reason: "Followed by theopark", state: "none" },
];

export const notifGroups: NotificationGroup[] = [
  {
    title: "Today",
    items: [
      { id: "n1", kind: "like", actors: [P.mira, P.theo], total: 26, time: NOW - 20 * 60e3, thumb: bg(2), unread: true },
      { id: "n2", kind: "comment", actors: [P.ava], time: NOW - 2 * H, text: "“The colours here are unreal 😍”", thumb: bg(8), unread: true },
      { id: "n3", kind: "request", actors: [P.omar], time: NOW - 3 * H },
    ],
  },
  {
    title: "This week",
    items: [
      { id: "n4", kind: "follow", actors: [P.lucas], time: NOW - 2 * D, followState: "followsYou" },
      { id: "n5", kind: "mention", actors: [P.kenji], time: NOW - 3 * D, text: "@alex.moreno want the plans?", thumb: bg(11) },
      { id: "n6", kind: "repost", actors: [P.noor, P.sam], time: NOW - 4 * D, thumb: bg(6) },
      { id: "n7", kind: "live", actors: [P.ananya], time: NOW - 5 * D },
    ],
  },
  {
    title: "Earlier",
    items: [
      { id: "n8", kind: "follow", actors: [P.lena], time: NOW - 12 * D, followState: "following" },
      { id: "n9", kind: "like", actors: [P.wild], time: NOW - 30 * D, thumb: bg(4) },
    ],
  },
];

const GRID = ["chai", "tea-hills", "thali", "river", "palms", "skyline", "peaks", "chai-tray", "tea-garden", "rooftops", "pav", "misty", "boats", "golden-peak", "river-dusk"];
const REELS = ["waterfall", "city-lights", "coffee", "pink-sky", "palms", "tower", "ukulele", "orange-clouds", "plant"];
export const gridItems: GridItem[] = Array.from({ length: 15 }, (_, i) => ({
  id: `g${i}`,
  alt: photoAltOf(`grid-${GRID[i]}`) ?? `Post ${i + 1}`,
  background: bg(i * 5 + 1, 140 + i * 13),
  src: photo(`grid-${GRID[i]}`),
  kind: i % 5 === 1 ? "carousel" : i % 4 === 3 ? "video" : "image",
  pinned: i < 2,
}));
export const reelItems: GridItem[] = Array.from({ length: 9 }, (_, i) => ({
  id: `r${i}`,
  alt: photoAltOf(`reel-${REELS[i]}`) ?? `Reel ${i + 1}`,
  background: bg(i * 3 + 2, 200),
  src: photo(`reel-${REELS[i]}`),
  views: [12800, 1_400_000, 532, 88_100, 4100, 901, 23_000, 7, 640_000][i]!,
}));

/* ---------------- stories ---------------- */

const seg = (n: number, name: string, alt: string, duration = 4500) => ({ id: `s${n}`, alt: photoAltOf(name) ?? alt, duration, background: bg(n, 175), children: <ScenePhoto name={name} seed={n + 40} /> });
export const storyUsers: StoryUser[] = [
  { person: P.mira, time: NOW - 3 * H, segments: [seg(2, "story-lake-dawn", "Lake at dawn"), seg(8, "story-coffee", "Coffee on the dock"), seg(5, "story-mist", "Hills in mist")] },
  { person: P.ananya, time: NOW - 5 * H, closeFriends: true, segments: [seg(6, "story-monsoon", "Pencil sketch in progress"), seg(0, "story-temple", "Paints on a table")] },
  { person: P.theo, time: NOW - 9 * H, segments: [seg(9, "story-city-night", "City lights at night")] },
  { person: P.kenji, time: NOW - 14 * H, segments: [seg(11, "story-station", "Workshop bench"), seg(3, "story-rooftop", "Finished stool")] },
  { person: P.ava, time: NOW - 20 * H, segments: [seg(1, "story-beach", "Beach at noon")] },
];

/* ---------------- reels ---------------- */
export const reels = [
  { id: "v1", author: P.lucas, caption: "Ten seconds of the calmest place I know. Sound on. #nature #calm", sound: "Lucas Ferreira · original audio", likes: 48_200, liked: false, comments: 512, shares: 1_310, background: bg(3, 180), seed: 3, photo: "reelv-valley" },
  { id: "v2", author: P.ava, caption: "Live from the rooftop 🌇 come say hi", likes: 9_100, liked: false, comments: 233, background: bg(8, 200), seed: 8, photo: "reelv-rooftop", live: true },
  { id: "v3", author: P.kenji, caption: "Oak stool, start to finish in 15 seconds. Plans in bio. #woodworking #diy #makersgonnamake", sound: "Workshop Beats · Kenji Sato", likes: 1_204_000, liked: true, comments: 8_840, shares: 22_100, background: bg(11, 160), seed: 11, photo: "reelv-woodwork" },
];
export const liveSeed: LiveComment[] = [
  { id: "l1", person: P.sam, text: "the light right now!!" },
  { id: "l2", person: P.noor, text: "hi from Lisbon 👋" },
  { id: "l3", person: P.omar, text: "what camera is this?" },
];
export const liveLines: Array<[keyof typeof people, string]> = [
  ["theo", "🔥🔥🔥"],
  ["lena", "this view is unreal"],
  ["lucas", "say hi to Kenji"],
  ["mira", "golden hour queen"],
  ["sam", "how high up is that?"],
  ["noor", "saving this one"],
];

/* ---------------- comments ---------------- */
export const comments: CommentData[] = [
  { id: "c1", author: P.ava, text: "The second one!! Frame it.", time: NOW - 90 * 60e3, likes: 214, liked: false, pinned: true, creatorLiked: true, replies: [
    { id: "c1r1", author: P.mira, text: "@avabrooks it's going on the wall 🖼️", time: NOW - 80 * 60e3, likes: 31, liked: false },
    { id: "c1r2", author: P.sam, text: "Agree, second one", time: NOW - 50 * 60e3, likes: 2, liked: false },
  ] },
  { id: "c2", author: P.theo, text: "Told you the 35mm was the one. #teamprime", time: NOW - 70 * 60e3, likes: 58, liked: true },
  { id: "c3", author: P.noor, text: "How early did you get there?", time: NOW - 40 * 60e3, likes: 0, liked: false },
  { id: "c4", author: P.lucas, text: "Colours are so soft. Did you edit these much or is it straight out of camera?", time: NOW - 20 * 60e3, likes: 4, liked: false },
];

/* ---------------- chats ---------------- */
export const chats: ChatSummary[] = [
  { id: "ch1", person: P.theo, last: "Sounds good, see you at 7", time: NOW - 4 * 60e3, fromMe: true, status: "read", online: true, pinned: true },
  { id: "ch2", person: { id: "trip", name: "Weekend trip", color: "#30d158" }, members: [P.mira, P.lucas], last: "Lucas: I'll bring the tent", time: NOW - 26 * 60e3, unread: 4 },
  { id: "ch3", person: P.ananya, last: "", typing: true, time: NOW - 60 * 60e3, unread: 1, online: true },
  { id: "ch4", person: P.kenji, last: "Voice message (0:23)", time: NOW - 5 * H, muted: true, unread: 12 },
  { id: "ch5", person: P.noor, last: "Haha that's perfect", time: NOW - 1 * D, draft: "I'll send the photos tonig" },
  { id: "ch6", person: P.lena, last: "Thanks for the book!", time: NOW - 3 * D, fromMe: true, status: "delivered" },
  { id: "ch7", person: P.omar, last: "Photo", time: NOW - 9 * D },
];

const wave = (seed: number) => Array.from({ length: 40 }, (_, i) => 0.2 + Math.abs(Math.sin(i * 0.7 + seed) * Math.cos(i * 0.23 + seed * 2)) * 0.8);
export const thread: ChatMessage[] = [
  { id: "t1", from: "theo", time: NOW - 1 * D - 3 * H, text: "Are you still up for the photo walk this weekend?" },
  { id: "t2", from: "me", time: NOW - 1 * D - 3 * H + 60e3, text: "Yes! Saturday morning works best for me", status: "read" },
  { id: "t3", from: "me", time: NOW - 1 * D - 3 * H + 90e3, text: "Mira said the lake is great at sunrise", status: "read" },
  { id: "t4", from: "theo", time: NOW - 1 * D - 3 * H + 5 * 60e3, text: "Sunrise 😅 okay fine", reactions: [{ glyph: "\u{1F602}", by: ["me"] }] },
  { id: "t5", from: "theo", time: NOW - 40 * 60e3, image: { background: bg(2), alt: "Photo of the lake at sunrise", aspect: 4 / 5, children: <Scene seed={2} /> } },
  { id: "t6", from: "theo", time: NOW - 39 * 60e3, text: "Scouted it this morning. This is the spot." },
  { id: "t7", from: "me", time: NOW - 30 * 60e3, voice: { duration: 14, waveform: wave(1) }, status: "read" },
  { id: "t8", from: "theo", time: NOW - 12 * 60e3, replyTo: "t3", text: "Ha, Mira was right", reactions: [{ glyph: "❤️", by: ["me", "theo"] }] },
  { id: "t9", from: "me", time: NOW - 5 * 60e3, text: "Bringing coffee for both of us", status: "failed" },
  { id: "t10", from: "me", time: NOW - 4 * 60e3, text: "Sounds good, see you at 7", status: "read" },
];
