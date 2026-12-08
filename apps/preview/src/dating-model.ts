/** Demo only: made-up people, drawn as illustrations. */
import type { DatingProfile } from "@lib/dating";
import { portrait, thing } from "./dating-art";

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
      photos: [{ id: "z1", src: portrait({ scene: "city", skin: "#6b4128", hair: "curly", hairColor: "#0f0b09", shirt: "#f2b134" }), alt: "Zara in the city at night" }],
      prompts: [{ id: "w1", question: "Dating me is like", answer: "A playlist on shuffle: you'll like more of it than you expect." }],
      distanceKm: 6,
      interests: ["music", "art", "travel", "films"],
      match: 79,
      active: "now",
    },
  ];
}
