/**
 * Demo only: made-up people. Each profile's main picture (and every face) is generated art; the
 * gallery build adds stock "extra" photos after it that never show an identifiable face (people
 * from behind, at a distance or in silhouette, or just hands). A real stranger's face is never
 * presented as a dating profile with an invented name, age and bio.
 */
import type { DatingPhoto, DatingProfile } from "@aadi-ui/dating";
import { photo } from "@photos";
import { portrait, thing } from "./dating-art";

/** Extra photos for a profile (gallery build only; none in the single-file preview). */
function extras(profile: string, items: [key: string, alt: string][]): DatingPhoto[] {
  return items.flatMap(([key, alt]) => {
    const src = photo(`dating-${profile}-${key}`);
    return src ? [{ id: `${profile}-${key}`, src, alt }] : [];
  });
}

export const INTERESTS: Record<string, string> = {
  hiking: "Hiking",
  coffee: "Coffee",
  films: "Films",
  cooking: "Cooking",
  dogs: "Dogs",
  music: "Live music",
  books: "Books",
  travel: "Travel",
  yoga: "Yoga",
  photo: "Photography",
  games: "Board games",
  running: "Running",
  art: "Art galleries",
  cricket: "Cricket",
};
export const MY_INTERESTS = ["hiking", "coffee", "books", "dogs"];

export const INTENTS = [
  { id: "long", label: "Long-term" },
  { id: "short", label: "Short-term, open to long" },
  { id: "figuring", label: "Still figuring it out" },
  { id: "friends", label: "New friends" },
];

export function makeProfiles(): DatingProfile[] {
  return [
    {
      id: "maya",
      members: [{ name: "Maya", age: 27, pronouns: "she/her" }],
      photos: [
        { id: "m1", src: portrait({ scene: "sunset", skin: "#c68c5c", hair: "long", hairColor: "#2a1a14", shirt: "#f2efe9" }), alt: "Maya smiling at sunset on a hilltop" },
        ...extras("maya", [["trail", "Maya walking up a rocky mountain trail, seen from behind"], ["boots", "Her worn hiking boots on a pine-needle trail"], ["camera", "Maya photographing city lights at dusk, seen from behind"]]),
        { id: "m2", src: thing("dog"), alt: "Her dog, a golden mix, looking at the camera" },
        { id: "m3", src: portrait({ scene: "cafe", skin: "#c68c5c", hair: "bun", hairColor: "#2a1a14", shirt: "#3b6ea8", x: -0.4 }), alt: "Maya in a café with her hair up" },
        { id: "m4", src: thing("mountains"), alt: "Snowy mountains from a trail" },
      ],
      prompts: [
        { id: "p1", question: "My simple pleasures", answer: "Chai on the balcony when it rains, and finishing a book in one sitting." },
        { id: "p2", question: "We'll get along if", answer: "You're up for a sunrise hike and don't mind me stopping for every dog." },
        { id: "p3", question: "A fact about me that surprises people", answer: "I can name every hill station in Uttarakhand in order of altitude." },
      ],
      voice: { duration: 14, prompt: "The way to win me over is" },
      verified: true,
      distanceKm: 3,
      location: "Dehradun",
      facts: [
        { kind: "height", value: "165" },
        { kind: "work", value: "Product designer" },
        { kind: "school", value: "NID" },
        { kind: "intent", value: "Long-term" },
        { kind: "drinks", value: "Sometimes" },
        { kind: "smokes", value: "No" },
        { kind: "pets", value: "Dog" },
        { kind: "zodiac", value: "Virgo" },
      ],
      interests: ["hiking", "coffee", "books", "dogs", "photo"],
      match: 92,
      active: "now",
    },
    {
      id: "robin-sky",
      members: [
        { name: "Robin", age: 29, pronouns: "they/them", photo: portrait({ scene: "studio", skin: "#f0c7a4", hair: "short", hairColor: "#7a4a22", shirt: "#e46a4a", scale: 1.5 }) },
        { name: "Sky", age: 31, pronouns: "she/her", photo: portrait({ scene: "studio", skin: "#8d5a3b", hair: "curly", hairColor: "#1b1210", shirt: "#2e7d6b", scale: 1.5 }) },
      ],
      photos: [
        { id: "r1", src: portrait({ scene: "beach", skin: "#f0c7a4", hair: "short", hairColor: "#7a4a22", shirt: "#e46a4a", with: { skin: "#8d5a3b", hair: "curly", hairColor: "#1b1210", shirt: "#2e7d6b" } }), alt: "Robin and Sky together on a beach" },
        ...extras("robin-sky", [["beach", "Robin and Sky walking along a beach at sunset, in silhouette"], ["dough", "Their hands kneading dough together"], ["chess", "A hand moving a piece in their game of chess"]]),
        { id: "r2", src: thing("plate"), alt: "A colourful plate of food they cooked" },
        { id: "r3", src: portrait({ scene: "city", skin: "#8d5a3b", hair: "curly", hairColor: "#1b1210", shirt: "#d8c35a" }), alt: "Sky on a rooftop at night" },
      ],
      prompts: [
        { id: "q1", question: "Together, we're looking for", answer: "Friends first. Someone to cook with on Sundays and argue about films." },
        { id: "q2", question: "Our ideal weekend", answer: "Farmers' market, a long lunch, a board game that gets too competitive." },
      ],
      verified: true,
      distanceKm: 8,
      facts: [
        { kind: "intent", value: "New friends" },
        { kind: "drinks", value: "Socially" },
        { kind: "kids", value: "Not sure yet" },
      ],
      interests: ["cooking", "films", "games", "music"],
      match: 74,
      active: "today",
    },
    {
      id: "arjun",
      members: [{ name: "Arjun", age: 30, pronouns: "he/him" }],
      photos: [
        { id: "a1", src: portrait({ scene: "forest", skin: "#a8714a", hair: "short", hairColor: "#141010", shirt: "#4a6b3a" }), alt: "Arjun on a forest trail" },
        ...extras("arjun", [["guitar", "Arjun's hands strumming an acoustic guitar"], ["cycling", "Arjun cycling up a road through green hills, seen from behind"], ["train", "Sitting at an open train door as green fields rush past"]]),
        { id: "a2", src: thing("guitar"), alt: "An acoustic guitar against a wall" },
        { id: "a3", src: portrait({ scene: "studio", skin: "#a8714a", hair: "short", hairColor: "#141010", shirt: "#1d1d1f", scale: 1.1 }), alt: "Arjun in a plain studio portrait" },
      ],
      prompts: [{ id: "x1", question: "I'm convinced that", answer: "The best conversations happen on long train rides." }],
      voice: { duration: 9, prompt: "Two truths and a lie" },
      distanceKm: 12,
      facts: [
        { kind: "height", value: "180" },
        { kind: "work", value: "Civil engineer" },
        { kind: "exercise", value: "Often" },
      ],
      interests: ["music", "cricket", "travel", "running"],
      match: 61,
      isNew: true,
    },
    {
      id: "leah",
      members: [{ name: "Leah", age: 26 }],
      photos: [
        { id: "l1", src: portrait({ scene: "snow", skin: "#f3d2bf", hair: "wavy", hairColor: "#c46a2a", shirt: "#b23a48" }), alt: "Leah in the snow wearing a red jacket" },
        ...extras("leah", [["yoga", "Leah meditating by the sea at sunrise, in silhouette"], ["reading", "A green mug of coffee held over an open book"], ["street", "Leah walking down a lamplit cobbled street at night, seen from behind"]]),
        { id: "l2", src: thing("coffee"), alt: "A flat white with latte art" },
      ],
      prompts: [{ id: "y1", question: "Green flags I look for", answer: "Remembers how I take my coffee. Asks a second question." }],
      verified: false,
      distanceKm: 1.5,
      facts: [{ kind: "work", value: "Nurse" }],
      interests: ["coffee", "yoga", "books"],
      match: 48,
      active: "week",
    },
    {
      id: "kenji",
      members: [{ name: "Kenji", age: 33, pronouns: "he/him" }],
      photos: [
        { id: "k1", src: portrait({ scene: "dusk", skin: "#e8c39e", hair: "buzz", hairColor: "#1a1a1a", shirt: "#6b5bd6" }), alt: "Kenji at dusk by the river" },
        ...extras("kenji", [["noodles", "Chopsticks lifting fresh noodles from a bowl he made"], ["palette", "Kenji's hands with a fine brush and a watercolour palette"], ["camera", "Kenji photographing an orange dusk sky, in silhouette"]]),
        { id: "k2", src: thing("plant"), alt: "A big leafy plant in a clay pot" },
      ],
      prompts: [{ id: "z1", question: "The key to my heart is", answer: "Homemade ramen and terrible puns. Mostly the puns." }],
      verified: true,
      distanceKm: 22,
      facts: [{ kind: "height", value: "175" }, { kind: "kids", value: "Want someday" }],
      interests: ["cooking", "art", "photo"],
      match: 83,
      active: "today",
    },
    {
      id: "zara",
      members: [{ name: "Zara", age: 28, pronouns: "she/her" }],
      photos: [
        { id: "z1", src: portrait({ scene: "city", skin: "#6b4128", hair: "curly", hairColor: "#0f0b09", shirt: "#f2b134" }), alt: "Zara in the city at night" },
        ...extras("zara", [["concert", "Zara's raised hands in the crowd at a concert"], ["gallery", "Zara in a gallery facing a wall of framed pictures"], ["travel", "Zara with a red backpack looking out from a carved sandstone fort"]]),
      ],
      prompts: [{ id: "w1", question: "Dating me is like", answer: "A playlist on shuffle: you'll like more of it than you expect." }],
      distanceKm: 6,
      interests: ["music", "art", "travel", "films"],
      match: 79,
      active: "now",
    },
  ];
}

/* ---------------- 6b/6c demo data ---------------- */
import type { Crossing, LikeReceived, MatchItem, NearbyPerson } from "@aadi-ui/dating";

export const ME = { name: "You", photo: portrait({ scene: "studio", skin: "#d6a27c", hair: "short", hairColor: "#2b1d16", shirt: "#3a6ea5", scale: 1.5 }) };

const H = 3600e3;
const M = 60e3;

export function makeLikes(now: number): LikeReceived[] {
  const p = makeProfiles();
  const by = (id: string) => p.find((x) => x.id === id)!;
  return [
    { id: "l1", profile: by("kenji"), at: now - 12 * M, liked: "your photo at the lake", comment: "That view! Which trail is this?" },
    { id: "l2", profile: by("zara"), at: now - 2 * H, rose: true, liked: "your answer about chai" },
    { id: "l3", profile: by("leah"), at: now - 5 * H, liked: "your voice intro" },
    { id: "l4", profile: by("arjun"), at: now - 26 * H, comment: "Fellow train-ride person, hello" },
  ];
}

export function makeMatches(now: number): MatchItem[] {
  const p = makeProfiles();
  const by = (id: string) => p.find((x) => x.id === id)!;
  const withFace = (id: string) => {
    const x = by(id);
    return { ...x, members: x.members.map((m) => ({ ...m, photo: m.photo ?? x.photos[0]!.src })) };
  };
  return [
    { id: "m1", profile: withFace("maya"), matchedAt: now - 20 * H, expiresAt: now + 4 * H, yourTurn: true },
    { id: "m2", profile: withFace("kenji"), matchedAt: now - 2 * H, expiresAt: now + 22 * H },
    { id: "m3", profile: withFace("robin-sky"), matchedAt: now - 3 * 24 * H, lastMessage: { text: "Sunday works! Farmers' market at 10?", at: now - 25 * M, fromMe: false }, unread: 2, yourTurn: true },
    { id: "m4", profile: withFace("zara"), matchedAt: now - 5 * 24 * H, expiresAt: now + 30 * H, lastMessage: { text: "Haha okay, you win the playlist argument", at: now - 3 * H, fromMe: true } },
    { id: "m5", profile: withFace("arjun"), matchedAt: now - 9 * 24 * H, lastMessage: { text: "Good luck with the exam!", at: now - 2 * 24 * H, fromMe: false } },
  ];
}

export function makeCrossings(now: number): Crossing[] {
  const p = makeProfiles();
  const by = (id: string) => p.find((x) => x.id === id)!;
  return [
    { id: "c1", profile: by("maya"), place: "Café on Rajpur Road", at: now - 11 * M, times: 3, x: 0.3, y: 0.34 },
    { id: "c2", profile: by("leah"), place: "Paltan Bazaar", at: now - 2 * H, times: 1, x: 0.62, y: 0.56 },
    { id: "c3", profile: by("kenji"), place: "Gandhi Park", at: now - 6 * H, times: 2, x: 0.78, y: 0.24, mutual: true, charmed: true },
    { id: "c4", profile: by("zara"), place: "Clock Tower", at: now - 26 * H, times: 1, x: 0.45, y: 0.7 },
  ];
}

const FACES: [string, string, "short" | "long" | "bun" | "curly" | "buzz" | "wavy", string, string, number, number][] = [
  ["ishaan", "Ishaan", "short", "#a8714a", "#1a1a1a", 25, 0.4],
  ["noor", "Noor", "long", "#c68c5c", "#2a1a14", 29, 0.7],
  ["tom", "Tom", "buzz", "#f0c7a4", "#7a4a22", 31, 1.1],
  ["aiko", "Aiko", "bun", "#e8c39e", "#141010", 27, 1.6],
  ["dev", "Dev", "curly", "#8d5a3b", "#0f0b09", 30, 2.2],
  ["lena", "Lena", "wavy", "#f3d2bf", "#c46a2a", 26, 2.9],
  ["omar", "Omar", "short", "#6b4128", "#0f0b09", 33, 3.4],
  ["mia", "Mia", "long", "#f0c7a4", "#d9a066", 24, 4.8],
  ["raj", "Raj", "short", "#c68c5c", "#141010", 28, 6.5],
];
const SHIRTS = ["#3b6ea8", "#e46a4a", "#2e7d6b", "#6b5bd6", "#d8c35a", "#b23a48", "#1d1d1f", "#4a6b3a", "#f2efe9"];

export function makeNearby(): NearbyPerson[] {
  return FACES.map(([id, name, hair, skin, hairColor, age, km], i) => {
    const src = portrait({ scene: (["studio", "city", "forest", "beach", "dusk", "cafe"] as const)[i % 6]!, skin, hair, hairColor, shirt: SHIRTS[i]!, scale: 1.35 });
    return { id, online: i % 3 !== 2, profile: { id, members: [{ name, age }], photos: [{ id: `${id}1`, src, alt: `${name}'s photo` }], distanceKm: km } };
  });
}
