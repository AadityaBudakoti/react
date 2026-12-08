/** Shared dating types. A profile can be one person, a couple or a group: never assume one. */

export interface DatingPhoto {
  id: string;
  src: string;
  /** Describe the photo ("Maya hiking at sunset"). Required: photos carry most of a profile. */
  alt: string;
}

export interface DatingPrompt {
  id: string;
  question: string;
  answer: string;
}

export interface DatingMember {
  name: string;
  age: number;
  pronouns?: string;
  /** Small face photo for couples and groups (decorative; the name carries it). */
  photo?: string;
}

export type LifestyleKind = "height" | "work" | "school" | "home" | "drinks" | "smokes" | "pets" | "kids" | "exercise" | "zodiac" | "intent" | "pronouns";

export interface LifestyleFact {
  kind: LifestyleKind;
  /** Visible value ("Sometimes", "Product designer"). Height is in cm; use `formatHeight`. */
  value: string;
}

export interface VoiceIntroData {
  /** Audio URL. Without it the player shows its UI and runs on a timer (for previews). */
  src?: string;
  /** Seconds. */
  duration: number;
  /** The prompt it answers ("My simple pleasures"). */
  prompt?: string;
}

export interface DatingProfile {
  id: string;
  /** One member for a single profile; two or more for a couple or group. */
  members: DatingMember[];
  photos: DatingPhoto[];
  prompts?: DatingPrompt[];
  voice?: VoiceIntroData;
  verified?: boolean;
  /** Distance in km; shown in the viewer's units. */
  distanceKm?: number;
  /** "Lives in Dehradun". */
  location?: string;
  facts?: LifestyleFact[];
  interests?: string[];
  /** Compatibility 0–100. */
  match?: number;
  active?: "now" | "today" | "week";
  /** "New here" marker. */
  isNew?: boolean;
}

export type Decision = "like" | "pass" | "super";
export type DistanceUnit = "km" | "mi";

/** "Maya", "Robin & Sky", "Ana, Lee & Kai". */
export function profileName(p: Pick<DatingProfile, "members">): string {
  const n = p.members.map((m) => m.name);
  if (n.length <= 1) return n[0] ?? "";
  return `${n.slice(0, -1).join(", ")} & ${n[n.length - 1]}`;
}

/** "27" or "29 · 31". */
export function profileAges(p: Pick<DatingProfile, "members">): string {
  return p.members.map((m) => m.age).join(" · ");
}

/** Spoken "Maya, 27" / "Robin, 29, and Sky, 31". */
export function profileSpoken(p: Pick<DatingProfile, "members">): string {
  const parts = p.members.map((m) => `${m.name}, ${m.age}`);
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

export function formatDistance(km: number, unit: DistanceUnit): string {
  const v = unit === "mi" ? km * 0.621371 : km;
  if (v < 1) return unit === "mi" ? "Less than a mile away" : "Less than 1 km away";
  const n = Math.round(v);
  return unit === "mi" ? `${n} ${n === 1 ? "mile" : "miles"} away` : `${n} km away`;
}

/** 170 → `170 cm` or `5′ 7″`. */
export function formatHeight(cm: number, unit: DistanceUnit): string {
  if (unit === "km") return `${Math.round(cm)} cm`;
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}′ ${inches % 12}″`;
}

/** Spoken height ("5 feet 7 inches"). */
export function spokenHeight(cm: number, unit: DistanceUnit): string {
  if (unit === "km") return `${Math.round(cm)} centimetres`;
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)} feet ${inches % 12} inches`;
}
