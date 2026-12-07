const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 31536000],
  ["month", 2592000],
  ["week", 604800],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

/**
 * "just now", "5 min ago", "yesterday", "3 days ago"; past a week it shows the date.
 * `now` is injectable so server and client render the same string.
 */
export function relativeTime(date: Date | number, now: number = Date.now(), locale?: string): string {
  const t = typeof date === "number" ? date : date.getTime();
  if (!Number.isFinite(t)) return "";
  const diff = Math.round((t - now) / 1000);
  const abs = Math.abs(diff);
  if (abs < 45) return diff > 0 ? "in a moment" : "just now";
  if (abs >= 604800) {
    const d = new Date(t);
    const sameYear = d.getFullYear() === new Date(now).getFullYear();
    return d.toLocaleDateString(locale, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
  }
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  for (const [unit, secs] of UNITS) {
    if (abs >= secs) return rtf.format(Math.round(diff / secs), unit);
  }
  return rtf.format(Math.round(diff / 60), "minute");
}

/** Full date + time for tooltips and <time title>. */
export function fullTime(date: Date | number, locale?: string): string {
  const d = new Date(date);
  if (!Number.isFinite(d.getTime())) return "";
  return d.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
}

/** "Today", "Yesterday", or a long date — for grouping lists by day. */
export function dayLabel(date: Date | number, now: number = Date.now(), locale?: string): string {
  const d = new Date(date);
  const n = new Date(now);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(n) - start(d)) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return d.toLocaleDateString(locale, {
    weekday: days < 7 ? "long" : undefined,
    month: "long",
    day: "numeric",
    ...(d.getFullYear() === n.getFullYear() ? {} : { year: "numeric" }),
  });
}
