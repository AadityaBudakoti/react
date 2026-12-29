import type { Glyph, IconEntry, IconGroup, MediaGlyph } from "../types";
import { commerceGlyphs } from "./commerce";
import { datingGlyphs } from "./dating";
import { extraGlyphs } from "./extra";
import { mediaGlyphs } from "./media";
import { socialGlyphs } from "./social";

const words = <T extends string>(s: string) => s.split(" ") as T[];

type SocialName = keyof typeof socialGlyphs;
/** Which group each kit glyph is catalogued under. Names repeated across kits are listed once. */
const SOCIAL: [IconGroup, SocialName[]][] = [
  ["interface", words("search plus plusSquare bell bellOff more moreCircle settings lock link eye eyeOff check checks clock alert info close grid copy edit trash archive flag bookmark star sparkle fire award hashtag at globe calendar poll hand")],
  ["arrows", words("chevronLeft chevronRight chevronDown arrowUp arrowUpCircle upvote downvote repost reply forward collapse flip share callIn callOut callMissed")],
  ["communication", words("comment send phone phoneDown inbox smile sticker gif waveform keypad paperclip")],
  ["people", words("user users userPlus userCheck")],
  ["media", words("camera cameraFlip video videoOff mic micOff headphones screenShare play pause stop volume mute speaker music image gallery film")],
  ["files", words("doc")],
  ["maps", words("location compass pin")],
  ["interface", words("home heart")],
  ["devices", words("bluetooth")],
];
const COMMERCE: [IconGroup, (keyof typeof commerceGlyphs)[]][] = [
  ["shopping", words("bag cart tag truck store gift ticket percent barcode scan box returns compare ruler tryOn")],
  ["payments", words("wallet coin cash card bank upi receipt")],
  ["interface", words("bolt sliders sort minus shield refresh")],
  ["people", words("briefcase")],
  ["arrows", words("chevronUp")],
];
const DATING: [IconGroup, (keyof typeof datingGlyphs)[]][] = [
  ["arrows", words("undo")],
  ["lifestyle", words("rose glass smoke paw baby dumbbell quote couple")],
  ["interface", words("moon")],
];
/** Media glyphs, with clearer names where the kit's own name was ambiguous. */
const MEDIA: [IconGroup, Record<string, keyof typeof mediaGlyphs>][] = [
  ["media", { next: "next", previous: "previous", shuffle: "shuffle", repeat: "repeat", repeatOne: "repeatOne", lyrics: "lyrics", queue: "queue", captions: "captions", pictureInPicture: "pip", fullscreen: "fullscreen", exitFullscreen: "exitFullscreen", back10: "back10", forward10: "fwd10", playNext: "playNext", volumeLow: "volumeLow" }],
  ["devices", { smartphone: "phone", speakerBox: "speaker", tv: "tv", laptop: "laptop", desktop: "desktop", tablet: "tablet", console: "console", gamepad: "gamepad", airOutput: "output", disk: "disk" }],
  ["travel", { car: "car" }],
  ["interface", { thumbUp: "thumbUp", thumbDown: "thumbDown", list: "list", key: "key", trophy: "trophy", chart: "chart", gauge: "gauge", logout: "logout", lightbulb: "tip", offline: "offline" }],
  ["files", { download: "download", cloudDown: "cloudDown", folder: "folder" }],
  ["communication", { message: "message" }],
  ["arrows", { arrowDown: "arrowDown", external: "external" }],
];

function build(): Record<string, IconEntry> {
  const out: Record<string, IconEntry> = {};
  const from = (src: Record<string, Glyph>, groups: [IconGroup, string[]][]) => {
    for (const [g, names] of groups) for (const n of names) out[n] ??= { ...src[n]!, g };
  };
  from(socialGlyphs, SOCIAL);
  from(commerceGlyphs, COMMERCE);
  from(datingGlyphs, DATING);
  for (const [g, names] of MEDIA) {
    for (const [name, key] of Object.entries(names)) {
      const m = (mediaGlyphs as Record<string, MediaGlyph>)[key]!;
      out[name] ??= { o: m.d ?? m.f!, f: m.f, g };
    }
  }
  for (const [n, e] of Object.entries(extraGlyphs)) out[n] = e;
  return out;
}

/** Source of truth for scripts/gen-icons.mjs, which writes one tree-shakable component per glyph. */
export const allGlyphs = build();
