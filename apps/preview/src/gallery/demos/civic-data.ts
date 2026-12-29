/** Invented town, people, offices and drawings for the civic demos. Nothing here is real. */
import type { Complaint, SimilarReport, WardArea } from "@aadi-ui/civic";

export const NOW = new Date("2026-12-29T11:20:00+05:30").getTime();
const rnd = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

const NAMES: [string, string][] = [["Amla Vihar", "आँवला विहार"], ["Old Bazaar", "पुराना बाज़ार"], ["Canal Side", "नहर किनारा"], ["Pine Hill", "चीड़ टीला"], ["Mill Road", "मिल रोड"], ["Lotus Colony", "कमल कॉलोनी"], ["Station Yard", "स्टेशन यार्ड"], ["Banyan Chowk", "बरगद चौक"], ["River Bend", "नदी मोड़"], ["Sundar Bagh", "सुंदर बाग"], ["Potter’s Lane", "कुम्हार गली"], ["Lake View", "झील किनारा"], ["Mango Grove", "आम बाग"], ["East Gate", "पूर्वी द्वार"], ["Silver Oak", "सिल्वर ओक"], ["Weavers’ Colony", "बुनकर कॉलोनी"], ["Temple Tank", "मंदिर ताल"], ["Tea Garden", "चाय बाग"], ["Stone Bridge", "पत्थर पुल"], ["New Market", "नया बाज़ार"], ["Fort Side", "किला मार्ग"], ["Neem Nagar", "नीम नगर"], ["Sunrise Park", "सूर्योदय पार्क"], ["Bamboo Ridge", "बाँस टीला"]];
const LNG = 78, LAT = 30, CW = 0.012, CH = 0.0105;
/** Corner of the ward grid, pushed about so nothing looks like a grid. */
const node = (i: number, j: number): [number, number] => [LNG + (i + (rnd(i * 7 + j * 31) - 0.5) * 0.62 + Math.sin(j * 1.3) * 0.22) * CW, LAT + (j + (rnd(i * 17 + j * 5 + 3) - 0.5) * 0.62 + Math.sin(i * 1.1) * 0.25) * CH];
/** The shared edge between two corners, wobbled the same way from either side. */
function edge(a: [number, number], b: [number, number]): [number, number][] {
  const p: [number, number, number, number] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [...a, ...b] : [...b, ...a], seed = p[0] * 9e4 + p[1] * 7e4, out: [number, number][] = [];
  for (let k = 0; k < 7; k++) { const t = k / 7, w = k ? (rnd(seed + k) - 0.5) * 0.0016 : 0; out.push([p[0] + (p[2] - p[0]) * t + w, p[1] + (p[3] - p[1]) * t - w]); }
  out.push([p[2], p[3]]);
  return p[0] === a[0] && p[1] === a[1] ? out : out.reverse();
}
const SKIP = new Set(["0,0", "5,0", "0,4", "5,4", "1,0", "4,4"]);
export const WARDS: WardArea[] = [];
for (let j = 4; j >= 0; j--) for (let i = 0; i < 6; i++) {
  if (SKIP.has(`${i},${j}`)) continue;
  const n = WARDS.length, c = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)] as const;
  WARDS.push({ id: `w${n + 1}`, number: n + 1, name: { en: NAMES[n]![0], hi: NAMES[n]![1] }, shape: { type: "Polygon", coordinates: [[...edge(c[0], c[1]), ...edge(c[1], c[2]), ...edge(c[2], c[3]), ...edge(c[3], c[0])]] } });
}
export const COUNTS: Record<string, number | null> = Object.fromEntries(WARDS.map((w, i) => [w.id, i === 9 || i === 20 ? null : i === 22 ? 0 : i === 13 ? 96 : Math.round(3 + rnd(i + 2) * 34)]));

const svg = (body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">${body}</svg>`)}`;
const street = (sky: string, hill: string, road: string, extra: string) => svg(`<rect width="400" height="300" fill="${sky}"/><path d="M0 170Q90 100 190 160T400 140V300H0Z" fill="${hill}"/><path d="M150 180H250L400 300H0Z" fill="${road}"/>${extra}`);
const lamp = (on: boolean) => `<path d="M290 260V80q0-26-34-26" stroke="${on ? "#5c6470" : "#3c4452"}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M226 56h36l-6 14h-24z" fill="#2b313c"/>${on ? '<path d="M230 70h28l70 190H150z" fill="#ffe9a8" opacity=".5"/><ellipse cx="244" cy="70" rx="14" ry="5" fill="#fff6d6"/>' : ""}`;
export const ART = {
  dark: street("#1c2740", "#141d31", "#232a38", `<circle cx="80" cy="60" r="14" fill="#cfd6e6"/>${lamp(false)}`),
  lit: street("#27365a", "#1b2742", "#3a4254", `<circle cx="80" cy="60" r="14" fill="#cfd6e6"/>${lamp(true)}`),
  pothole: street("#cfe0ee", "#8fb08a", "#6b7078", `<path d="M200 184v22M200 224v30" stroke="#e8e8e8" stroke-width="6"/><path d="M96 262q14-26 60-26t62 18-26 30-70 6-26-28z" fill="#3d4046"/><path d="M116 262q14-16 44-15t42 12-24 16-46 4-16-17z" fill="#6f8799"/>`),
  bin: street("#e6ecdf", "#a5bb93", "#9a9d98", `<rect x="150" y="150" width="96" height="112" rx="8" fill="#2f7d4f"/><rect x="142" y="138" width="112" height="16" rx="6" fill="#25663f"/><path d="M148 138q10-34 40-28 8-22 34-12 26 6 24 40z" fill="#4c4f57"/><path d="M120 262q-4-26 22-28t26 28zM238 262q0-22 24-20t24 20z" fill="#5d6068"/>`),
  pipe: street("#d5e5ef", "#94b3a0", "#7e838b", `<path d="M40 236h130M210 236h150" stroke="#4f6f8d" stroke-width="26"/><path d="M170 218v36M210 218v36" stroke="#3d5871" stroke-width="12"/><path d="M190 224q-8-70-50-84M190 224q4-80 46-96M190 224q0-60 2-110" stroke="#58a9e0" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="194" cy="272" rx="110" ry="14" fill="#7cbce6"/>`),
};

export const LAMP: Complaint = {
  id: "DEV-2026-004182", status: "in-progress", filedAt: "2026-12-21", dueBy: "2027-01-01", supporters: 14,
  title: { en: "Streetlight out near the school gate", hi: "स्कूल के गेट के पास स्ट्रीटलाइट बंद है" }, category: { en: "Streetlight", hi: "स्ट्रीटलाइट" },
  place: { en: "Mill Road, Ward 5", hi: "मिल रोड, वार्ड 5" }, office: { en: "Electrical team", hi: "बिजली टीम" }, photo: { src: ART.dark, alt: "An unlit streetlight beside a dark road" },
  events: [
    { id: "1", kind: "submitted", at: "2026-12-21T19:42:00+05:30", photos: [{ src: ART.dark, alt: "An unlit streetlight beside a dark road" }] },
    { id: "2", kind: "assigned", at: "2026-12-22T10:05:00+05:30", by: { en: "Roads team", hi: "सड़क टीम" } },
    { id: "3", kind: "reassigned", at: "2026-12-23T12:30:00+05:30", by: { en: "Electrical team", hi: "बिजली टीम" }, note: { en: "Streetlights are looked after by the electrical team, not roads.", hi: "स्ट्रीटलाइट का काम बिजली टीम देखती है, सड़क टीम नहीं।" } },
    { id: "4", kind: "interim", at: "2026-12-27T16:10:00+05:30", by: { en: "Electrical team", hi: "बिजली टीम" }, note: { en: "The pole needs a new cable. It arrives on Wednesday.", hi: "खंभे में नई केबल लगेगी, जो बुधवार को आएगी।" }, newDue: "2027-01-01" },
    { id: "5", kind: "started", at: "2026-12-28T09:20:00+05:30", by: { en: "Electrical team", hi: "बिजली टीम" } },
  ],
};
export const COMPLAINTS: Complaint[] = [
  LAMP,
  { id: "DEV-2026-003977", status: "need-info", filedAt: "2026-12-18", dueBy: "2026-12-30", title: { en: "Water pipe leaking for a week", hi: "एक हफ़्ते से पानी की पाइप टपक रही है" }, place: { en: "Canal Side, Ward 3", hi: "नहर किनारा, वार्ड 3" }, photo: { src: ART.pipe, alt: "" }, events: [{ id: "1", kind: "submitted", at: "2026-12-18T08:12:00+05:30" }, { id: "2", kind: "info-asked", at: "2026-12-28T15:00:00+05:30", by: { en: "Water team", hi: "जल टीम" }, note: { en: "We found two pipes on this lane. Which house is it closest to?", hi: "इस गली में दो पाइप हैं। यह किस मकान के पास है?" } }] },
  { id: "DEV-2026-003610", status: "assigned", filedAt: "2026-12-10", dueBy: "2026-12-26", supporters: 31, title: { en: "Deep pothole at Banyan Chowk", hi: "बरगद चौक पर गहरा गड्ढा" }, place: { en: "Banyan Chowk, Ward 8", hi: "बरगद चौक, वार्ड 8" }, photo: { src: ART.pothole, alt: "" }, events: [{ id: "1", kind: "submitted", at: "2026-12-10T07:55:00+05:30" }, { id: "2", kind: "assigned", at: "2026-12-11T11:00:00+05:30" }] },
  { id: "DEV-2026-003204", status: "rejected", filedAt: "2026-12-02", title: { en: "Boundary wall between two houses", hi: "दो घरों के बीच की दीवार" }, place: { en: "Lake View, Ward 12", hi: "झील किनारा, वार्ड 12" }, events: [{ id: "1", kind: "submitted", at: "2026-12-02T17:30:00+05:30" }, { id: "2", kind: "rejected", at: "2026-12-04T12:00:00+05:30", by: { en: "Ward office", hi: "वार्ड कार्यालय" }, note: { en: "This is a dispute between two owners, so the ward can’t decide it. The free legal aid clinic can help.", hi: "यह दो मालिकों के बीच का विवाद है, इसलिए वार्ड इस पर फ़ैसला नहीं कर सकता। मुफ़्त कानूनी सहायता केंद्र मदद कर सकता है।" } }] },
];
export const SIMILAR: SimilarReport[] = [
  { id: "DEV-2026-004182", title: LAMP.title, status: "in-progress", distance: 40, place: LAMP.place, supporters: 14, photo: LAMP.photo },
  { id: "DEV-2026-004090", title: { en: "Three lamps off along the lane", hi: "गली की तीन बत्तियाँ बंद हैं" }, status: "submitted", distance: 180, place: { en: "Mill Road, Ward 5", hi: "मिल रोड, वार्ड 5" }, supporters: 3 },
];
