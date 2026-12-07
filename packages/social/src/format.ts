/** "1.2K", "12M", "८.४ हज़ार" — short counts for display, in the user's locale. */
export function formatCount(n: number, locale?: string): string {
  if (!Number.isFinite(n)) return "";
  const v = Math.max(0, Math.floor(n));
  if (v < 1000) return new Intl.NumberFormat(locale).format(v);
  const unit = v >= 1e9 ? 1e9 : v >= 1e6 ? 1e6 : 1e3;
  const q = v / unit;
  // Truncate rather than round, so 999,950 shows "999K", never a premature "1M".
  const t = (q < 10 ? Math.floor(q * 10) / 10 : Math.floor(q)) * unit;
  try {
    return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(t);
  } catch {
    return `${t / unit}${unit === 1e9 ? "B" : unit === 1e6 ? "M" : "K"}`;
  }
}

/** Full number for screen readers and tooltips: "1,204 likes". */
export function fullCount(n: number, one: string, many: string, locale?: string): string {
  const v = Math.max(0, Math.floor(n));
  return `${new Intl.NumberFormat(locale).format(v)} ${v === 1 ? one : many}`;
}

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

/** "0:07", "1:05:09" */
export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}
