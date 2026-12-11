// formatCount / fullCount / formatDuration live in @aadi-ui/core since 2.3; re-exported here unchanged.
export { formatCount, fullCount, formatDuration } from "@aadi-ui/core";

/** "now", "5m", "3h", "2d", "4w", then "12 Mar" — compact feed timestamps. */
export function shortTime(t: number, now = Date.now(), locale?: string): string {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  if (s < 2419200) return `${Math.floor(s / 604800)}w`;
  const d = new Date(t);
  return d.toLocaleDateString(locale, { day: "numeric", month: "short", ...(d.getFullYear() !== new Date(now).getFullYear() ? { year: "numeric" } : {}) });
}
