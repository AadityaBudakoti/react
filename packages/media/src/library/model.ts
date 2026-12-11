/**
 * Game library model (batch 7c): the game record, collections (hand-picked or dynamic by rules),
 * sorting, filtering and the text helpers the library screens share. Pure functions.
 */
import { formatBytes } from "@aadi-ui/react";

/** Install state of a game. */
export type InstallState = "installed" | "not-installed" | "update" | "downloading" | "queued" | "paused";

/** One game in the library. Only `id` and `title` are required. */
export interface LibraryGame {
  /** Stable id. */
  id: string;
  /** Title. */
  title: string;
  /** 2:3 cover art (grid). */
  cover?: string;
  /** 16:9 capsule art (lists, shelves, downloads). */
  capsule?: string;
  /** Wide hero art for the detail page. */
  hero?: string;
  /** Placeholder / accent colour. */
  accent?: string;
  /** Hours played (decimals allowed). */
  hours?: number;
  /** Last played (ms); null or missing = never. */
  lastPlayed?: number | null;
  /** Install state. Default "not-installed". */
  install?: InstallState;
  /** Size on disk / download size in bytes. */
  size?: number;
  /** 0–1 while downloading or paused. */
  progress?: number;
  /** Platform labels (generic: “Desktop”, “Handheld”, “Cloud”, “VR”). */
  platforms?: string[];
  /** Marked as a favourite. */
  favourite?: boolean;
  /** Studio. */
  developer?: string;
  /** Genres. */
  genres?: string[];
  /** Achievements unlocked / total. */
  achievements?: { unlocked: number; total: number };
}

/** Rules for a dynamic collection: a game is in it when it matches every rule given. */
export interface CollectionRule {
  /** Installed (or update available). */
  installed?: boolean;
  /** Marked favourite. */
  favourite?: boolean;
  /** Runs on any of these platforms. */
  platforms?: string[];
  /** Has any of these genres. */
  genres?: string[];
  /** Played at least this many hours. */
  minHours?: number;
  /** Never played. */
  neverPlayed?: boolean;
}

/** A collection: hand-picked (`gameIds`) or dynamic (`rule`). */
export interface LibraryCollection {
  /** Stable id. */
  id: string;
  /** Name. */
  name: string;
  /** Games in a hand-picked collection. */
  gameIds?: string[];
  /** Rules for a dynamic collection (then `gameIds` is ignored). */
  rule?: CollectionRule;
}

/** Sort orders. */
export type LibrarySort = "recent" | "name" | "hours" | "size";

/** Filters. */
export interface LibraryFilter {
  /** Only installed games (incl. updates). */
  installed?: boolean;
  /** Only favourites. */
  favourites?: boolean;
  /** Only games on any of these platforms. */
  platforms?: string[];
  /** Only games in this collection (id). */
  collection?: string | null;
}

/** True when the game is on disk (installed or with an update waiting). */
export const isInstalled = (g: LibraryGame) => g.install === "installed" || g.install === "update";

/** True when the game matches every rule. */
export function gameMatches(g: LibraryGame, r: CollectionRule): boolean {
  if (r.installed != null && isInstalled(g) !== r.installed) return false;
  if (r.favourite != null && !!g.favourite !== r.favourite) return false;
  if (r.platforms?.length && !r.platforms.some((p) => g.platforms?.includes(p))) return false;
  if (r.genres?.length && !r.genres.some((x) => g.genres?.includes(x))) return false;
  if (r.minHours != null && (g.hours ?? 0) < r.minHours) return false;
  if (r.neverPlayed && (g.hours ?? 0) > 0) return false;
  return true;
}

/** Games in a collection, in library order. */
export function collectionGames(c: LibraryCollection, games: LibraryGame[]): LibraryGame[] {
  if (c.rule) return games.filter((g) => gameMatches(g, c.rule!));
  const ids = new Set(c.gameIds ?? []);
  return games.filter((g) => ids.has(g.id));
}

/** A plain-language summary of a rule (“Installed · Desktop · 10+ hours”). */
export function ruleText(r: CollectionRule): string {
  const p: string[] = [];
  if (r.installed != null) p.push(r.installed ? "Installed" : "Not installed");
  if (r.favourite) p.push("Favourites");
  if (r.platforms?.length) p.push(r.platforms.join(" or "));
  if (r.genres?.length) p.push(r.genres.join(" or "));
  if (r.minHours != null) p.push(`${r.minHours}+ hours`);
  if (r.neverPlayed) p.push("Never played");
  return p.join(" · ") || "All games";
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Filters by search text, filters and collection. */
export function filterGames(games: LibraryGame[], f: LibraryFilter, query = "", collections: LibraryCollection[] = []): LibraryGame[] {
  const q = norm(query.trim());
  const coll = f.collection ? collections.find((c) => c.id === f.collection) : null;
  const inColl = coll ? new Set(collectionGames(coll, games).map((g) => g.id)) : null;
  return games.filter((g) => {
    if (q && !norm(g.title).includes(q) && !norm(g.developer ?? "").includes(q)) return false;
    if (f.installed && !isInstalled(g)) return false;
    if (f.favourites && !g.favourite) return false;
    if (f.platforms?.length && !f.platforms.some((p) => g.platforms?.includes(p))) return false;
    if (inColl && !inColl.has(g.id)) return false;
    return true;
  });
}

/** Sorts a copy. Recent: last played first, never-played last (by name). */
export function sortGames(games: LibraryGame[], sort: LibrarySort, locale = "en-IN"): LibraryGame[] {
  const coll = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const byName = (a: LibraryGame, b: LibraryGame) => coll.compare(a.title, b.title);
  const out = games.slice();
  switch (sort) {
    case "name": return out.sort(byName);
    case "hours": return out.sort((a, b) => (b.hours ?? 0) - (a.hours ?? 0) || byName(a, b));
    case "size": return out.sort((a, b) => (b.size ?? -1) - (a.size ?? -1) || byName(a, b));
    default: return out.sort((a, b) => (b.lastPlayed ?? -1) - (a.lastPlayed ?? -1) || byName(a, b));
  }
}

/** "12.4 hrs", "0 hrs", "1 hr". */
export function hoursText(h: number | undefined, locale = "en-IN"): string {
  const v = Math.max(0, h ?? 0);
  const n = new Intl.NumberFormat(locale, { maximumFractionDigits: v < 100 ? 1 : 0 }).format(v);
  return `${n} ${v === 1 ? "hr" : "hrs"}`;
}

/** "12.4 hours played", "Never played". */
export function hoursSpoken(h: number | undefined, locale = "en-IN"): string {
  const v = Math.max(0, h ?? 0);
  if (!v) return "never played";
  const n = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v);
  return `${n} ${v === 1 ? "hour" : "hours"} played`;
}

/** "Today", "Yesterday", "3 days ago", "12 Mar 2025", "Never". */
export function lastPlayedText(t: number | null | undefined, now: number | null, locale = "en-IN"): string {
  if (t == null) return "Never";
  if (now == null) return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(t);
  const day = 86_400_000;
  const d0 = new Date(now);
  d0.setHours(0, 0, 0, 0);
  if (t >= d0.getTime()) return "Today";
  const days = Math.ceil((d0.getTime() - t) / day);
  if (days <= 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  const sameYear = new Date(t).getFullYear() === d0.getFullYear();
  return new Intl.DateTimeFormat(locale, sameYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }).format(t);
}

/** "Installed · 42.1 GB", "Update available", "Downloading 40%", "Not installed · 12 GB". */
export function installText(g: LibraryGame, locale = "en-IN"): string {
  const size = g.size != null ? formatBytes(g.size, locale) : "";
  const pct = Math.round((g.progress ?? 0) * 100);
  switch (g.install) {
    case "installed": return size ? `Installed · ${size}` : "Installed";
    case "update": return "Update available";
    case "downloading": return `Downloading ${pct}%`;
    case "paused": return `Paused at ${pct}%`;
    case "queued": return "Queued";
    default: return size ? `Not installed · ${size}` : "Not installed";
  }
}

/** The main action for a game's state. */
export type GameAction = "play" | "install" | "update" | "pause" | "resume" | "cancel";

/** What the primary button does in each state. */
export function primaryAction(g: LibraryGame): { action: GameAction; label: string } {
  switch (g.install) {
    case "installed": return { action: "play", label: "Play" };
    case "update": return { action: "update", label: "Update" };
    case "downloading": return { action: "pause", label: "Pause" };
    case "paused": return { action: "resume", label: "Resume" };
    case "queued": return { action: "cancel", label: "Queued" };
    default: return { action: "install", label: "Install" };
  }
}

/** The spoken summary used in card names. */
export function gameSpoken(g: LibraryGame, now: number | null, locale = "en-IN"): string {
  const p = [g.title, installText(g, locale), hoursSpoken(g.hours, locale)];
  if (g.lastPlayed != null) p.push(`last played ${lastPlayedText(g.lastPlayed, now, locale).toLowerCase()}`);
  if (g.favourite) p.push("favourite");
  return p.join(", ");
}
