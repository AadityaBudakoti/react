/** What may be shown, opened or loaded from text an AI wrote. No React here. */

/** The address if it's safe to open: http, https, mailto or tel. null for anything else (javascript:, data:, relative paths). */
export function safeHref(raw: string): string | null {
  // Browsers ignore control characters and tabs inside a scheme, so "java\tscript:" has to be judged without them.
  const s = raw.replace(/[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g, "");
  if (!/^(https?:\/\/|mailto:|tel:)/i.test(s)) return null;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && !u.hostname ? null : u.href; } catch { return null; }
}
export function hostOf(href: string): string { try { return new URL(href).hostname.replace(/^www\./, ""); } catch { return ""; } }
/** The real site, when the words of a link name a different one. null when nothing is misleading. */
export function linkMismatch(label: string, href: string): string | null {
  const real = hostOf(href);
  if (!real) return null;
  const said = /(?:^|[\s(/@])((?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,})(?=$|[\s/:?#),@])/iu.exec(label.replace(/^https?:\/\//i, "").trim());
  let name = ""; try { name = said ? new URL(`https://${said[1]}`).hostname.replace(/^www\./, "") : ""; } catch { /* not a site */ }
  let user = false; try { user = !!new URL(href).username; } catch { /* checked above */ }
  if (user) return real;
  return name && name !== real && !real.endsWith(`.${name}`) ? real : null;
}
/** Whether a picture may load by itself: https, from a host you listed. ".example.com" also allows its subdomains. */
export function imageAllowed(raw: string, hosts: string[]): boolean {
  const h = safeHref(raw);
  if (!h || !/^https:/.test(h)) return false;
  const host = new URL(h).hostname;
  return hosts.some((x) => (x.startsWith(".") ? host === x.slice(1) || host.endsWith(x) : host === x));
}
const NAMES: Record<number, string> = { 0x200b: "zero-width space", 0x200e: "direction mark", 0x200f: "direction mark", 0x2060: "word joiner", 0xfeff: "zero-width space" };
/**
 * Text with invisible characters pulled out, so nothing can hide in what you're
 * asked to approve. Joiners that Hindi and emoji need are left alone.
 */
export function revealHidden(text: string): { text: string; hidden: boolean }[] {
  const out: { text: string; hidden: boolean }[] = [];
  const put = (t: string, hidden: boolean) => { const l = out[out.length - 1]; if (l && !l.hidden && !hidden) l.text += t; else if (l && l.hidden && hidden && l.text === t) return; else out.push({ text: t, hidden }); };
  for (const c of text) {
    const n = c.codePointAt(0)!;
    if (n in NAMES) put(NAMES[n]!, true);
    else if ((n >= 0x202a && n <= 0x202e) || (n >= 0x2066 && n <= 0x2069)) put("text direction change", true);
    else if (n >= 0xe0000 && n <= 0xe007f) put("hidden text", true);
    else if ((n < 0x20 && n !== 9 && n !== 10 && n !== 13) || (n >= 0x7f && n < 0xa0)) put("control character", true);
    else put(c, false);
  }
  return out;
}
const SECRET = /(^|[^a-z])(pass(word|code|phrase)?|pwd|secret|token|api[-_ ]?key|private[-_ ]?key|authorization|auth|cookie|credentials?|otp|pin|cvv)($|[^a-z])/i;
/** Whether a field's name says its value is a secret. */
export const isSecret = (key: string) => SECRET.test(key.replace(/([a-z])([A-Z])/g, "$1_$2"));
/** Any value as text to show, with secrets masked and loops survived. */
export function showValue(v: unknown): string {
  if (typeof v === "string") return v;
  if (v === undefined) return "";
  const open: unknown[] = [];
  const walk = (x: unknown, d: number): unknown => {
    if (typeof x === "bigint") return `${x}`;
    if (typeof x === "function" || typeof x === "symbol") return String(x).slice(0, 40);
    if (!x || typeof x !== "object") return x;
    if (open.includes(x)) return "(the same again)";
    if (d > 12) return "…";
    if (x instanceof Date) return Number.isNaN(+x) ? "Invalid date" : x.toISOString();
    open.push(x);
    const r = Array.isArray(x) ? x.map((y) => walk(y, d + 1)) : Object.fromEntries(Object.entries(x).map(([k, y]) => [k, isSecret(k) && y !== null && y !== undefined && y !== "" ? "••••••" : walk(y, d + 1)]));
    open.pop();
    return r;
  };
  try { return JSON.stringify(walk(v, 0), null, 2) ?? ""; } catch { return String(v); }
}

export interface DiffLine { kind: "same" | "add" | "del"; text: string; a?: number; b?: number }
/** Line-by-line changes. Very large changed parts are shown as replaced rather than freezing the page. */
export function lineDiff(before: string, after: string): DiffLine[] {
  const split = (s: string) => { if (!s) return []; const l = s.replace(/\r\n?/g, "\n").split("\n"); if (l[l.length - 1] === "") l.pop(); return l; };
  const A = split(before), B = split(after), out: DiffLine[] = [];
  let s = 0; while (s < A.length && s < B.length && A[s] === B[s]) s++;
  let e = 0; while (e < A.length - s && e < B.length - s && A[A.length - 1 - e] === B[B.length - 1 - e]) e++;
  const a = A.slice(s, A.length - e), b = B.slice(s, B.length - e), same = (i: number, j: number) => out.push({ kind: "same", text: A[i]!, a: i + 1, b: j + 1 });
  for (let i = 0; i < s; i++) same(i, i);
  if (a.length * b.length > 4e6) { a.forEach((t, i) => out.push({ kind: "del", text: t, a: s + i + 1 })); b.forEach((t, j) => out.push({ kind: "add", text: t, b: s + j + 1 })); }
  else {
    const W = b.length + 1, T = new Uint32Array((a.length + 1) * W);
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i * W + j] = a[i] === b[j] ? T[(i + 1) * W + j + 1]! + 1 : Math.max(T[(i + 1) * W + j]!, T[i * W + j + 1]!);
    let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) same(s + i++, s + j++);
      else if (i < a.length && (j >= b.length || T[(i + 1) * W + j]! >= T[i * W + j + 1]!)) { out.push({ kind: "del", text: a[i]!, a: s + i + 1 }); i++; }
      else { out.push({ kind: "add", text: b[j]!, b: s + j + 1 }); j++; }
    }
  }
  for (let k = e; k > 0; k--) same(A.length - k, B.length - k);
  return out;
}
/** "4.2 s", "1 min 5 s". */
export function tookText(ms: number): string { if (!Number.isFinite(ms) || ms < 0) return ""; const s = ms / 1000; if (s < 10) return `${Math.max(0.1, Math.round(s * 10) / 10)} s`; const r = Math.round(s); return r < 60 ? `${r} s` : `${Math.floor(r / 60)} min${r % 60 ? ` ${r % 60} s` : ""}`; }
export const sizeText = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1).replace(/\.0$/, "")} MB`);
