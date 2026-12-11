// Batch 7b: server-render every @aadi-ui/media streaming browse component with no DOM, as Next.js would.
// Run like ssr_7a.mjs (`node ssr_7b.mjs` in the consumer app), or from source with Vite's SSR loader:
//   node -e "import('vite').then(async v=>{const s=await v.createServer({configFile:'apps/preview/vite.config.ts',server:{middlewareMode:true},appType:'custom'});await s.ssrLoadModule('/tests/consumer/ssr_7b.mjs');await s.close()})"
// Expect "all server-rendered" and no warnings on stderr.
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as M from "@aadi-ui/media";

const noop = () => {};
const art = (id, title) => ({
  poster: M.generatedArt({ seed: id, shape: "poster", title }),
  still: M.generatedArt({ seed: id, shape: "still", title }),
  backdrop: M.generatedArt({ seed: id, shape: "backdrop" }),
});
const t = (i, extra = {}) => ({ id: `t${i}`, title: `Title ${i}`, kind: i % 2 ? "show" : "film", year: 2020 + i, maturity: ["U", "7+", "13+", "16+"][i % 4], runtime: 90 + i, seasons: i % 2 ? 2 : undefined, genres: ["Drama", "Comedy"], moods: ["Warm"], badges: ["HD", "AD", "CC"], synopsis: "A synopsis.", cast: ["A Person", "B Person"], creators: ["C Person"], ...art(`t${i}`, `Title ${i}`), ...extra });
const titles = Array.from({ length: 12 }, (_, i) => t(i));
const noArt = t(99, { poster: undefined, still: undefined, backdrop: undefined, title: "No art at all, and a very long title that keeps going past the edge" });
const soon = [t(20, { releaseDate: "2027-03-12" }), t(21, { releaseDate: "2027-04-01" })];
const cw = [
  { title: titles[1], progress: 0.62, season: 2, episode: 4, episodeTitle: "Ep", minutesLeft: 18 },
  { title: titles[2], progress: 0 },
  { title: titles[3], progress: 1 },
  { title: noArt, progress: 0.4 },
];
const eps = (s, n, w) => Array.from({ length: n }, (_, k) => ({ id: `s${s}e${k + 1}`, number: k + 1, title: `Episode ${k + 1}`, runtime: 45, synopsis: "Something happens. ".repeat(k === 1 ? 20 : 1), still: M.generatedArt({ seed: `s${s}e${k}`, shape: "still" }), progress: k < w ? 1 : k === w ? 0.3 : undefined }));
const seasons = [
  { id: "s1", label: "Season 1", episodes: eps(1, 6, 6) },
  { id: "s2", label: "Season 2", episodes: [...eps(2, 4, 2), { id: "s2e5", number: 5, title: "Later", comingOn: "20 Dec" }] },
  { id: "s3", label: "Season 3", episodes: [] },
];
const profiles = [
  { id: "a", name: "Asha" },
  { id: "k", name: "Kids", kids: true },
  { id: "m", name: "Meera", locked: true, seed: 7 },
  { id: "x", name: "A very long profile name indeed", avatar: "/a.png" },
];
const now = Date.UTC(2026, 11, 11);
const downloads = [
  { id: "d1", title: titles[1], subtitle: "S1 · E1", status: "downloading", progress: 0.4, bytes: 8e8, quality: "HD" },
  { id: "d2", title: titles[2], status: "done", bytes: 2e9, quality: "4K", expiresAt: now + 2 * 864e5 },
  { id: "d3", title: titles[3], status: "error", error: "Not enough storage" },
  { id: "d4", title: titles[4], status: "done", expiresAt: now - 864e5 },
  { id: "d5", title: titles[5], status: "paused", progress: 0.5, bytes: 6e8 },
  { id: "d6", title: noArt, status: "queued" },
];
const storage = { app: 6e9, other: 4e10, free: 8e8 };
const trailers = { t0: [{ src: "/clip.webm", type: "video/webm" }] };

const cases = {
  Art: h("img", { src: M.generatedArt({ seed: "x", shape: "poster", title: "X" }), alt: "" }),
  ArtDeterministic: h("span", null, String(M.generatedArt({ seed: "same", shape: "backdrop" }) === M.generatedArt({ seed: "same", shape: "backdrop" }))),
  TitleArt: h("img", { src: M.titleArt({ title: "Night Ferry" }), alt: "Night Ferry" }),
  Helpers: h("span", null, [M.runtimeText(112), M.runtimeSpoken(61), M.seasonsText(1), M.lengthText(titles[1]), M.titleSpoken(titles[0]), M.formatPrice(149), M.formatPrice(3.99, "EUR", "de-DE"), M.shortDate("2027-03-12", "en-US"), M.continueText(cw[0]).spoken, M.searchTitles(titles, "title 1").length, M.nextEpisode(seasons)?.episode.id].join(" | ")),
  CardArt: h(M.CardArt, { title: titles[0] }),
  CardArtMissing: h(M.CardArt, { title: noArt, variant: "landscape" }),
  ContentRow: h(M.ContentRow, { title: "Trending", items: titles, onSelect: noop, onPlay: noop, myList: ["t1"], onMyListChange: noop, onSeeAll: noop, eager: true }),
  ContentRowLandscape: h(M.ContentRow, { title: "Landscape", items: [...titles, noArt], variant: "landscape", headingLevel: 3 }),
  ContentRowSquare: h(M.ContentRow, { title: "Square", items: titles, variant: "square", preview: false }),
  ContentRowLoading: h(M.ContentRow, { title: "Loading", items: [], loading: true }),
  ContentRowEmpty: h(M.ContentRow, { title: "Empty", items: [] }),
  Top10Row: h(M.Top10Row, { title: "Top 10", items: titles, onSelect: noop }),
  ContinueWatchingRow: h(M.ContinueWatchingRow, { items: cw, onResume: noop, onRemove: noop, onMarkWatched: noop, onInfo: noop }),
  ContinueWatchingEmpty: h(M.ContinueWatchingRow, { items: [] }),
  ComingSoonRow: h(M.ComingSoonRow, { items: soon, reminders: ["t20"], onRemindersChange: noop }),
  HeroRotator: h(M.HeroRotator, { items: [titles[0], titles[1], noArt], trailers, onPlay: noop, onMoreInfo: noop, myList: [], onMyListChange: noop }),
  HeroOne: h(M.HeroRotator, { items: [{ ...titles[0], logo: M.titleArt({ title: "Title 0" }), label: "New" }], headingLevel: 1 }),
  HeroNone: h(M.HeroRotator, { items: [] }),
  TitleDetailPage: h(M.TitleDetail, { title: titles[1], mode: "page", onPlay: noop, playLabel: "Resume S2 · E4", progress: 0.6, playNote: "18 min left", inMyList: true, onMyListChange: noop, rating: "up", onRatingChange: noop, onShare: noop, episodes: h(M.EpisodeList, { seasons }), extras: titles.slice(0, 2), moreLikeThis: titles.slice(2, 6), onSelect: noop }),
  TitleDetailModalContained: h("div", { style: { position: "relative" } }, h(M.TitleDetail, { title: noArt, open: true, onOpenChange: noop, contained: true, layoutId: "x" })),
  TitleDetailModalPortal: h(M.TitleDetail, { title: titles[0], open: true, onOpenChange: noop }),
  EpisodeList: h(M.EpisodeList, { seasons, onPlay: noop, downloads: { s1e1: { status: "done" }, s1e2: { status: "downloading", progress: 0.3 }, s1e3: { status: "error" } }, onDownloadAction: noop, titleName: "Show" }),
  EpisodeListOneSeason: h(M.EpisodeList, { seasons: seasons.slice(0, 1), defaultValue: "s1" }),
  EpisodeListEmpty: h(M.EpisodeList, { seasons: [] }),
  RentBuy: h(M.RentBuy, { title: titles[0], prices: { rent: { HD: 149, "4K": 199 }, buy: { HD: 499 } }, onConfirm: noop }),
  RentBuyEuro: h(M.RentBuy, { title: titles[0], prices: { rent: { HD: 3.99 } }, currency: "EUR", locale: "de-DE", contained: true }),
  RentBuyOwned: h(M.RentBuy, { title: titles[0], prices: {}, owned: { kind: "rent", quality: "4K", note: "29 days left" } }),
  ProfilePicker: h(M.ProfilePicker, { profiles, onSelect: noop, onAdd: noop, onEdit: noop, onDelete: noop, verifyPin: () => true }),
  ProfilePickerEditing: h(M.ProfilePicker, { profiles, editing: true, onEditingChange: noop, onEdit: noop, onDelete: noop }),
  ProfilePickerNone: h(M.ProfilePicker, { profiles: [], onAdd: noop }),
  ProfileAvatar: h(M.ProfileAvatar, { seed: "asha", size: 48 }),
  CategoryBar: h(M.CategoryBar, { items: [{ id: "home", label: "Home" }, { id: "films", label: "Films" }], genres: [{ id: "drama", label: "Drama" }], genre: "drama", onGenreChange: noop, overlay: true, start: "Logo", end: "End" }),
  CategoryBarCondensed: h(M.CategoryBar, { items: [{ id: "a", label: "A" }], condensed: true }),
  MoodTiles: h(M.MoodTiles, { items: [{ id: "feel", label: "Feel-good", description: "Comfort" }, { id: "edge", label: "Edge of your seat", colors: ["#f00", "#00f"] }], onSelect: noop }),
  MoodTilesEmpty: h(M.MoodTiles, { items: [] }),
  Downloads: h(M.Downloads, { items: downloads, onAction: noop, storage, smart: true, onSmartChange: noop, now }),
  DownloadsOffline: h(M.Downloads, { items: downloads, offline: true, now, locale: "de-DE" }),
  DownloadsEmpty: h(M.Downloads, { items: [], onBrowse: noop }),
  BrowseSearch: h(M.BrowseSearch, { items: titles, recent: ["one", "two"], onRecentRemove: noop, onRecentClear: noop, suggestions: titles.slice(0, 3) }),
  BrowseSearchResults: h(M.BrowseSearch, { items: titles, defaultValue: "title" }),
  BrowseSearchNone: h(M.BrowseSearch, { items: titles, defaultValue: "zzz" }),
  BrowseSearchLoading: h(M.BrowseSearch, { defaultValue: "x", loading: true }),
  AutoplayNextOpen: h(M.AutoplayNextCard, { open: true, onOpenChange: noop, next: { title: "Episode 5", subtitle: "S1 · E5", still: "/s.png" }, onPlayNext: noop }),
  AutoplayNextClosed: h(M.AutoplayNextCard, { open: false, onOpenChange: noop, next: { title: "x" }, onPlayNext: noop }),
  StillWatching: h(M.StillWatchingPrompt, { open: true, onOpenChange: noop, titleName: "Show", onContinue: noop, onStop: noop }),
  MaturityBadge: h(M.MaturityBadge, { rating: "16+", reasons: ["language"], showReasons: true }),
  QualityBadges: h(M.QualityBadges, { badges: ["HD", "4K", "HDR", "5.1", "AD", "CC"] }),
  MyListButton: h("div", null, h(M.MyListButton, { defaultPressed: true, titleName: "X" }), h(M.MyListButton, { variant: "pill", pressed: false, onPressedChange: noop, size: "lg" })),
  RemindMeButton: h("div", null, h(M.RemindMeButton, { releaseDate: "2027-03-12", titleName: "X" }), h(M.RemindMeButton, { variant: "pill", pressed: true, onPressedChange: noop }), h(M.RemindMeButton, { variant: "icon", announce: false })),
  RatingButtons: h(M.RatingButtons, { defaultValue: "love", titleName: "X", size: "sm" }),
};

// Any React warning during render counts as a failure.
const warnings = [];
const origError = console.error;
const origWarn = console.warn;
console.error = (...a) => warnings.push(a.join(" "));
console.warn = (...a) => warnings.push(a.join(" "));
let fail = 0;
for (const [name, el] of Object.entries(cases)) {
  const before = warnings.length;
  try {
    const html = renderToString(el);
    if (warnings.length > before) {
      fail++;
      origError("FAIL", name, warnings.slice(before).join(" | ").slice(0, 300));
    } else if (name === "ArtDeterministic" && !html.includes("true")) {
      fail++;
      console.log("FAIL", name, "art differs between calls");
    } else console.log("PASS", name.padEnd(28), html.length, "bytes");
  } catch (e) {
    fail++;
    console.log("FAIL", name, String(e).slice(0, 300));
  }
}
console.error = origError;
console.warn = origWarn;
console.log(fail ? `${fail} failed` : `all server-rendered (${Object.keys(cases).length} cases)`);
if (typeof process !== "undefined" && process.argv[1]?.endsWith("ssr_7b.mjs")) process.exit(fail ? 1 : 0);
else if (fail) throw new Error(`${fail} SSR cases failed`);
