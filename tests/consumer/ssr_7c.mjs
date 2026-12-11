// Batch 7c: server-render every new @aadi-ui/media store, library and account component and the three
// @aadi-ui/react-three media showpieces with no DOM, as Next.js would. Run like ssr_7b.mjs (`node ssr_7c.mjs`
// in the consumer app), or from source with Vite's SSR loader:
//   node -e "import('vite').then(async v=>{const s=await v.createServer({configFile:'apps/preview/vite.config.ts',server:{middlewareMode:true},appType:'custom'});await s.ssrLoadModule('/tests/consumer/ssr_7c.mjs');await s.close()})"
// Expect "all server-rendered" and no warnings on stderr. The 3D pieces must render their DOM fallback
// on the server (no WebGL work, no three.js loaded).
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as M from "@aadi-ui/media";
import * as R3 from "@aadi-ui/react-three";

const noop = () => {};
const now = Date.UTC(2026, 11, 11, 10, 30);
const icon = (id) => M.appIconArt({ seed: id });
const shots = (id, n, kind = "phone") => Array.from({ length: n }, (_, i) => ({ src: M.screenshotArt({ seed: `${id}${i}`, kind, caption: "Plan your week" }), kind, alt: `Shot ${i}` }));
const app = (i, extra = {}) => ({ id: `a${i}`, name: `App ${i}`, subtitle: "Does a thing", developer: "Studio", category: i % 2 ? "Productivity" : "Games", kind: i % 2 ? "app" : "game", rank: i + 1, rating: 4.5, ratingCount: 12844 + i, ratingDist: [70, 15, 8, 4, 3], age: "4+", size: 182_400_000, price: i % 3 === 0 ? 299 : undefined, inAppPurchases: i % 2 === 0, languages: ["English", "Hindi"], compatibility: ["Phone", "Tablet"], icon: icon(`a${i}`), screenshots: [...shots(`a${i}`, 3), ...shots(`a${i}t`, 1, "tablet")], description: "A description.\nSecond paragraph.", versions: [{ version: "2.0", date: "2026-12-01", notes: "New things" }, { version: "1.9", date: "2026-11-01", notes: "Fixes" }], privacy: { tracking: ["Identifiers"], linked: ["Contact info"], notLinked: ["Diagnostics"] }, purchases: [{ name: "Pro", price: 149 }], copyright: "© 2026 Studio", ...extra });
const apps = Array.from({ length: 12 }, (_, i) => app(i));
const bare = { id: "bare", name: "Brand-new app with a very long name that keeps going and going" };
const reviews = [
  { id: "r1", rating: 5, title: "Great", body: "Long text. ".repeat(40), author: "A. Person", date: "2026-12-01", response: { body: "Thanks", date: "2026-12-02" } },
  { id: "r2", rating: 2, title: "Meh", body: "Short", author: "B. Person", date: now },
];
const story = (kind, extra = {}) => ({ id: `s-${kind}`, kind, title: `Story ${kind}`, subtitle: "Sub", art: M.generatedArt({ seed: kind, shape: "backdrop" }), apps: apps.slice(0, 4), sections: [{ heading: "H", text: "Para one.\nPara two." }], ...extra });
const game = (i, extra = {}) => ({ id: `g${i}`, title: `Game ${i}`, cover: M.generatedArt({ seed: `g${i}`, shape: "poster" }), capsule: M.generatedArt({ seed: `g${i}`, shape: "still" }), hours: i * 3.5, lastPlayed: i % 3 ? now - i * 86400000 : null, install: ["installed", "not-installed", "update", "downloading", "paused", "queued"][i % 6], progress: 0.4, size: 2e10, platforms: ["Desktop"], favourite: i % 4 === 0, genres: ["RPG"], developer: "Studio", achievements: { unlocked: i, total: 20 }, ...extra });
const games = Array.from({ length: 30 }, (_, i) => game(i));
const collections = [{ id: "c1", name: "Couch", gameIds: ["g1", "g2"] }, { id: "c2", name: "Installed 10+", rule: { installed: true, minHours: 10 } }];
const tasks = [
  { id: "t1", game: games[1], status: "downloading", bytesTotal: 5.8e10, bytesDone: 2.4e10 },
  { id: "t2", game: games[2], status: "queued", label: "Update 1.2", bytesTotal: 1.2e9 },
  { id: "t3", game: games[3], status: "error", error: "Not enough space", bytesTotal: 8.8e10 },
  { id: "t4", game: games[4], status: "scheduled", scheduledAt: now + 3.6e7, bytesTotal: 3e9 },
  { id: "t5", game: games[5], status: "done", bytesTotal: 3e9 },
];
const req = { id: "q", device: "Laptop · Web browser", deviceKind: "laptop", location: "Near Pune", time: now, code: "47", choices: ["19", "47", "82"] };
const devices = [
  { id: "d1", name: "This laptop", kind: "laptop", lastActive: now, current: true },
  { id: "d2", name: "TV", kind: "tv", lastActive: now - 3e8, location: "Pune" },
  { id: "d3", name: "Console", kind: "console", lastActive: now - 3e9 },
];
const covers = Array.from({ length: 6 }, (_, i) => ({ id: `c${i}`, title: `Cover ${i}`, subtitle: "Artist", art: M.generatedArt({ seed: i, shape: "square" }) }));

const cases = {
  Art: h("span", null, [M.appIconArt({ seed: "x" }) === M.appIconArt({ seed: "x" }), M.screenshotArt({ seed: 1, kind: "tablet" }).length > 100, M.badgeArt({ seed: 1, locked: true }).length > 100, M.demoQrSvg("k").includes("<svg")].join(" ")),
  Helpers: h("span", null, [M.priceText(299), M.priceText(2.99, "EUR", "de-DE"), M.priceText(0), M.compactCount(128440), M.sizeText(1.8e11), M.sizeText(undefined), M.appSpoken(apps[0]), M.rankText(apps[1]), M.hoursText(0), M.hoursText(1204.3), M.lastPlayedText(null, now), M.lastPlayedText(now - 86400000, now), M.installText(games[3]), M.speedText(2.1e7), M.etaText(252), M.groupKey("ABCDEFGHIJKL"), M.activeText(now - 6e5, now), M.searchApps(apps, "app 1").length, M.sortGames(games, "name").length, M.filterGames(games, { installed: true }, "", collections).length, M.ruleText({ installed: true, minHours: 10 })].join(" | ")),
  AppIcon: h(M.AppIcon, { app: apps[0], size: 64 }),
  AppIconMissing: h(M.AppIcon, { app: bare }),
  Stars: h(M.Stars, { value: 3.5 }),
  GetButtonStates: h("div", null, ["get", "loading", "downloading", "paused", "waiting", "installing", "open", "update", "redownload", "error"].map((s) => h(M.GetButton, { key: s, state: s, progress: 0.42, appName: "X" }))),
  GetButtonPaid: h(M.GetButton, { state: "get", price: 299, appName: "X", inAppPurchases: true, variant: "filled", size: "sm", accent: "#ff2d55" }),
  GetButtonGlass: h(M.GetButton, { state: "get", appName: "X", variant: "glass", announce: false }),
  AppLockup: h(M.AppLockup, { app: apps[0], onSelect: noop, action: h(M.GetButton, { state: "get", appName: "App 0" }), rank: 1 }),
  AppShelf: h(M.AppShelf, { title: "More", apps, onSelect: noop, renderAction: (a) => h(M.GetButton, { state: "get", appName: a.name }), onSeeAll: noop }),
  AppShelfEmpty: h(M.AppShelf, { title: "None", apps: [] }),
  ExpandableText: h(M.ExpandableText, { text: "One.\nTwo." }),
  ScreenshotGallery: h(M.ScreenshotGallery, { shots: shots("x", 4), appName: "X" }),
  ScreenshotGalleryEmpty: h(M.ScreenshotGallery, { shots: [], appName: "X" }),
  StoreRatings: h(M.StoreRatings, { average: 4.6, count: 128440, distribution: [70, 15, 8, 4, 3] }),
  StoreRatingsNone: h(M.StoreRatings, {}),
  StoreReviewCard: h(M.StoreReviewCard, { review: reviews[0] }),
  StarRatingInput: h(M.StarRatingInput, { value: 3, onValueChange: noop, error: "Pick one" }),
  WriteReviewSheet: h(M.WriteReviewSheet, { open: true, onOpenChange: noop, appName: "X", contained: true }),
  AppListing: h(M.AppListing, { app: apps[0], getState: "downloading", progress: 0.3, onGetAction: noop, reviews, onSubmitReview: noop, moreByDeveloper: apps.slice(1, 4), alsoLike: apps.slice(4, 8), onSelectApp: noop, onDeveloper: noop, onShare: noop, renderAction: (a) => h(M.GetButton, { state: "get", appName: a.name }) }),
  AppListingBare: h(M.AppListing, { app: bare, headingLevel: 1, contained: true }),
  EditorialCards: h("div", null, ["feature", "app-of-day", "game-of-day", "collection", "tip"].map((k) => h(M.EditorialCard, { key: k, story: story(k), renderAction: (a) => h(M.GetButton, { state: "get", appName: a.name }) }))),
  EditorialOpenContained: h("div", { "data-lks-bounds": "" }, h(M.EditorialCard, { story: story("feature", { art: undefined, ink: "dark" }), defaultOpen: true, contained: true })),
  ChartsList: h(M.ChartsList, { lists: { free: apps, paid: apps.slice(0, 3), grossing: [] }, categories: ["Games", "Productivity"], renderAction: (a) => h(M.GetButton, { state: "get", appName: a.name }), onSelectApp: noop, pageSize: 5 }),
  ChartsListEmptyCategory: h(M.ChartsList, { lists: { free: apps }, defaultCategory: "Weather", categories: ["Weather"] }),
  StoreSearch: h(M.StoreSearch, { apps, trending: ["a", "b"], categories: ["Games"] }),
  StoreSearchResults: h(M.StoreSearch, { apps, defaultValue: "app", renderAction: (a) => h(M.GetButton, { state: "get", appName: a.name }) }),
  StoreSearchNone: h(M.StoreSearch, { apps, defaultValue: "zzz" }),
  StoreCollection: h(M.StoreCollection, { id: "c", title: "Calm", eyebrow: "Collection", description: "D", apps, onSeeAll: noop }),
  StoreCollectionList: h(M.StoreCollection, { id: "c2", title: "List", apps: apps.slice(0, 3), layout: "list", art: M.generatedArt({ seed: 1, shape: "backdrop" }) }),
  StoreCollectionEmpty: h(M.StoreCollection, { id: "c3", title: "Empty", apps: [] }),
  GameLibrary: h(M.GameLibrary, { games, collections, onCollectionsChange: noop, now, onSelect: noop, onAction: noop, sidebar: h(M.LibraryCollections, { collections, onCollectionsChange: noop, games, value: "c1", onValueChange: noop, platforms: ["Desktop"], genres: ["RPG"] }) }),
  GameLibraryList: h(M.GameLibrary, { games, defaultView: "list", defaultSort: "size", defaultFilter: { installed: true }, defaultQuery: "game", locale: "de-DE" }),
  GameLibraryEmpty: h(M.GameLibrary, { games: [] }),
  LibraryCollectionsEmpty: h(M.LibraryCollections, { collections: [], onCollectionsChange: noop, games, value: null, onValueChange: noop }),
  GameDetail: h(M.GameDetail, { game: games[0], now, onAction: noop, launchOptions: [{ id: "safe", label: "Safe mode" }], onLaunch: noop, achievements: [{ id: "a1", name: "First", unlockedAt: now - 1e8 }, { id: "a2", name: "Locked" }], friends: [{ id: "f", name: "Kabir", status: "in-game", hours: 3 }], activity: [{ id: "x", who: "You", text: "played", time: now }], dlc: [{ id: "d", name: "DLC", price: 79 }, { id: "e", name: "OST", owned: true }], installPath: "/Games/X", onVerify: noop, verifyProgress: 0.4, onUninstall: noop, onFavouriteChange: noop, collections, onCollectionsChange: noop, onBack: noop }),
  GameDetailBare: h(M.GameDetail, { game: { id: "bare", title: "No art, never played" } }),
  DownloadMonitor: h(M.DownloadMonitor, { tasks, speedHistory: [1e7, 2e7, 1.5e7], diskSpeed: 3e7, limit: 5e6, onLimitChange: noop, onAction: noop, onReorder: noop, now }),
  DownloadMonitorOffline: h(M.DownloadMonitor, { tasks: tasks.map((t) => (t.status === "downloading" ? { ...t, status: "paused" } : t)), offline: true, now }),
  DownloadMonitorEmpty: h(M.DownloadMonitor, { tasks: [] }),
  SignInApproval: h(M.SignInApproval, { request: req, expiresAt: now + 6e4, now, onSecure: noop }),
  SignInApprovalCompare: h(M.SignInApproval, { request: { ...req, choices: undefined }, expiresAt: now + 6e4, now, demo: false }),
  SignInApprovalExpired: h(M.SignInApproval, { request: req, expiresAt: now - 1, now, status: "expired" }),
  SignInApprovalSheet: h(M.SignInApproval, { request: req, expiresAt: now + 6e4, variant: "sheet", open: true, onOpenChange: noop, contained: true }),
  DevicesList: h(M.DevicesList, { devices, now, onSignOut: noop, onSignOutOthers: noop }),
  DevicesListNone: h(M.DevicesList, { devices: [] }),
  TwoFactorSetup: h(M.TwoFactorSetup, { secret: "DEMOKEY", verifyCode: () => true, backupCodes: ["AAAA-BBBB"], demoHint: "123456" }),
  TwoFactorManage: h(M.TwoFactorSetup, { enabled: true, onEnabledChange: noop, method: "sms", secret: "DEMOKEY", verifyCode: () => true, backupCodes: ["AAAA-BBBB"], onRegenerateCodes: () => ["CCCC-DDDD"] }),
  CoverFlow3D: h(R3.CoverFlow3D, { items: covers, label: "Albums", onSelect: noop, defaultValue: "c2" }),
  CoverFlow3DEmpty: h(R3.CoverFlow3D, { items: [], label: "None" }),
  RecordDisc3D: h(R3.RecordDisc3D, { playing: true, art: covers[0].art, title: "Album", subtitle: "Artist", onScratch: noop }),
  GameShelf3D: h(R3.GameShelf3D, { games: games.slice(0, 5).map((g) => ({ id: g.id, title: g.title, cover: g.cover })), label: "Shelf", onSelect: noop }),
};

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
    } else if (name === "Art" && !html.startsWith("<span>true true true true")) {
      fail++;
      console.log("FAIL", name, "art not deterministic", html.slice(0, 80));
    } else if (/3D/.test(name) && /<canvas/.test(html)) {
      fail++;
      console.log("FAIL", name, "rendered a canvas on the server");
    } else console.log("PASS", name.padEnd(28), html.length, "bytes");
  } catch (e) {
    fail++;
    console.log("FAIL", name, String(e).slice(0, 300));
  }
}
console.error = origError;
console.warn = origWarn;
console.log(fail ? `${fail} failed` : `all server-rendered (${Object.keys(cases).length} cases)`);
if (typeof process !== "undefined" && process.argv[1]?.endsWith("ssr_7c.mjs")) process.exit(fail ? 1 : 0);
else if (fail) throw new Error(`${fail} SSR cases failed`);
