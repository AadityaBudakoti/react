/** Markdown for AI replies, with no HTML anywhere: it returns a plain tree that React draws. Written for text that's still arriving. */
export type Inline =
  | { t: "text"; v: string } | { t: "code"; v: string } | { t: "br" }
  | { t: "strong" | "em" | "del"; c: Inline[] }
  | { t: "link"; href: string; c: Inline[] } | { t: "image"; src: string; alt: string } | { t: "cite"; n: string };
export type Block =
  | { t: "p"; c: Inline[] } | { t: "h"; level: number; c: Inline[] } | { t: "hr" }
  | { t: "code"; lang: string; v: string; open: boolean }
  | { t: "quote"; c: Block[] } | { t: "list"; start: number | null; items: { task: boolean | null; c: Block[] }[] }
  | { t: "table"; align: ("left" | "right" | "center" | null)[]; head: Inline[][]; rows: Inline[][][] };

const URL_AT = /https?:\/\/[^\s<>"`]+/iy, PUNCT = /[!-/:-@[-`{-~]/;
const plain = (c: Inline[]): string => c.map((x) => ("v" in x ? x.v : "c" in x ? plain(x.c) : "")).join("");
export const inlineText = plain;

/** `live`: this is the end of a reply that's still arriving, so an unfinished `**bold` is drawn as bold, not as stars. */
export function parseInline(src: string, live = false, depth = 0): Inline[] {
  const out: Inline[] = [], none = new Set<string>();
  let buf = "", i = 0;
  const flush = () => { if (buf) { out.push({ t: "text", v: buf }); buf = ""; } };
  const push = (x: Inline) => { flush(); out.push(x); };
  while (i < src.length) {
    const ch = src[i]!;
    if (ch === "\\" && i + 1 < src.length && PUNCT.test(src[i + 1]!)) { buf += src[i + 1]; i += 2; continue; }
    if (ch === "\n") { buf = buf.replace(/[ \\]+$/, ""); push({ t: "br" }); i++; continue; }
    if (ch === "`") {
      let n = 1; while (src[i + n] === "`") n++;
      const mark = "`".repeat(n); let end = -1;
      if (!none.has(mark)) { let k = i + n; for (;;) { k = src.indexOf(mark, k); if (k < 0) break; let m = n; while (src[k + m] === "`") m++; if (m === n) { end = k; break; } k += m; } if (end < 0) none.add(mark); }
      if (end >= 0 || live) { const v = src.slice(i + n, end < 0 ? undefined : end); if (v.trim()) push({ t: "code", v: v.replace(/^ (.*) $/, "$1") }); i = end < 0 ? src.length : end + n; } else { buf += mark; i += n; }
      continue;
    }
    if (ch === "[" || (ch === "!" && src[i + 1] === "[")) {
      const img = ch === "!", s = i + (img ? 2 : 1);
      let d = 1, k = s; const stop = Math.min(src.length, s + 2000);
      for (; k < stop; k++) { if (src[k] === "\\") k++; else if (src[k] === "[") d++; else if (src[k] === "]" && !--d) break; }
      const label = src.slice(s, k), closed = d === 0;
      if (closed && src[k + 1] === "(") {
        let p = 0, e = k + 2; const lim = Math.min(src.length, e + 4000);
        for (; e < lim; e++) { if (src[e] === "(") p++; else if (src[e] === ")" && !p--) break; else if (src[e] === "\n") { e = lim; break; } }
        if (e < lim && src[e] === ")") {
          const href = src.slice(k + 2, e).trim().replace(/\s+["'(][^]*$/, "").replace(/^<|>$/g, "");
          push(img ? { t: "image", src: href, alt: label } : { t: "link", href, c: depth > 5 ? [{ t: "text", v: label }] : parseInline(label, false, depth + 1) }); i = e + 1; continue;
        }
        if (live && e >= src.length) { if (!img) for (const x of parseInline(label, false, depth + 1)) push(x); i = src.length; continue; }
      } else if (closed && !img && /^\^?\d{1,3}$/.test(label)) { push({ t: "cite", n: label.replace("^", "") }); i = k + 1; continue; }
      else if (!closed && live && k >= src.length) { if (!img && !/^\^?\d*$/.test(label)) for (const x of parseInline(label, true, depth + 1)) push(x); i = src.length; continue; }
      // "[words]" at the very end may be about to become a link, so its brackets wait.
      if (closed && live && k + 1 >= src.length) { if (!img) for (const x of parseInline(label, false, depth + 1)) push(x); i = src.length; continue; }
      buf += img ? "![" : "["; i = s; continue;
    }
    if (ch === "*" || ch === "_" || ch === "~") {
      let n = 1; while (src[i + n] === ch) n++;
      const size = ch === "~" ? (n === 2 ? 2 : 0) : n >= 2 ? 2 : 1, next = src[i + n], prev = src[i - 1];
      if (live && i + n >= src.length && size) { i = src.length; break; }
      const opens = size && next && !/\s/.test(next) && !(ch === "_" && prev && /[\p{L}\p{N}]/u.test(prev)) && depth < 8;
      if (opens) {
        const mark = ch.repeat(size); let end = -1;
        if (!none.has(mark)) {
          let k = i + size;
          for (;;) {
            k = src.indexOf(mark, k); if (k < 0) break;
            let run = 1; while (src[k + run] === ch) run++;
            const after = src[k + run];
            if (k > i + size && !/\s/.test(src[k - 1]!) && run >= size && !(size === 1 && run === 2) && !(ch === "_" && after && /[\p{L}\p{N}]/u.test(after))) { end = k + run - size; break; }
            k += run;
          }
          if (end < 0) none.add(mark);
        }
        if (end >= 0 || live) { push({ t: ch === "~" ? "del" : size === 2 ? "strong" : "em", c: parseInline(src.slice(i + size, end < 0 ? undefined : end), live && end < 0, depth + 1) }); i = end < 0 ? src.length : end + size; continue; }
      }
      buf += ch.repeat(n); i += n; continue;
    }
    if ((ch === "h" || ch === "H") && !/[\p{L}\p{N}]/u.test(src[i - 1] ?? " ")) {
      URL_AT.lastIndex = i; const m = URL_AT.exec(src);
      if (m) { let u = m[0].replace(/[.,;:!?'"*_~\]]+$/, ""); while (u.endsWith(")") && u.split(")").length > u.split("(").length) u = u.slice(0, -1); push({ t: "link", href: u, c: [{ t: "text", v: u }] }); i += u.length; continue; }
    }
    buf += ch; i++;
  }
  flush();
  return out;
}

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)[^`]*$/, HEAD = /^ {0,3}(#{1,6})(?:\s+(.*?))?(?:\s+#+)?\s*$/, HR = /^ {0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/, ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])(?:( +)(.*)|)$/, RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const cells = (l: string) => { const out: string[] = []; let c = ""; const s = l.trim().replace(/^\|/, ""); for (let i = 0; i < s.length; i++) { if (s[i] === "\\" && s[i + 1] === "|") { c += "|"; i++; } else if (s[i] === "|") { out.push(c); c = ""; } else c += s[i]; } if (c.trim()) out.push(c); return out.map((x) => x.trim()); };

export function parseBlocks(src: string, live = false, depth = 0): Block[] {
  const L = src.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n"), out: Block[] = [];
  let i = 0;
  while (i < L.length) {
    const l = L[i]!;
    if (!l.trim()) { i++; continue; }
    const f = FENCE.exec(l);
    if (f) {
      const mark = f[1]!, body: string[] = []; let open = true; i++;
      for (; i < L.length; i++) { const x = L[i]!.trim(); if (x.length >= mark.length && x[0] === mark[0] && x === mark[0]!.repeat(x.length)) { open = false; i++; break; } body.push(L[i]!); }
      // Half a closing fence isn't code.
      if (open && live && body.length && /^\s*(`{1,}|~{1,})$/.test(body[body.length - 1]!)) body.pop();
      out.push({ t: "code", lang: f[2]!.toLowerCase(), v: body.join("\n"), open }); continue;
    }
    if (HR.test(l) && !(live && i === L.length - 1 && l.trim().length < 3)) { out.push({ t: "hr" }); i++; continue; }
    const last = live && i === L.length - 1;
    if (last && /^\s*(#{1,6}|[-*+]|\d{1,9}[.)]?|>|[-*_]{2}|`{1,2}|~{1,2})\s*$/.test(l) && !/^\s*\d+$/.test(l)) break; // a marker with nothing after it yet
    const h = HEAD.exec(l);
    if (h) { out.push({ t: "h", level: h[1]!.length, c: parseInline(h[2] ?? "", last) }); i++; continue; }
    if (/^ {0,3}>/.test(l) && depth < 6) {
      const q: string[] = [];
      while (i < L.length && L[i]!.trim() && (/^ {0,3}>/.test(L[i]!) || !startsBlock(L, i))) q.push(L[i++]!.replace(/^ {0,3}> ?/, ""));
      out.push({ t: "quote", c: parseBlocks(q.join("\n"), live && i >= L.length, depth + 1) }); continue;
    }
    const it = ITEM.exec(l);
    if (it && depth < 8) {
      const num = /\d/.test(it[2]!), kind = num ? it[2]!.slice(-1) : it[2]!, items: { task: boolean | null; c: Block[] }[] = [];
      while (i < L.length) {
        const m = ITEM.exec(L[i]!);
        if (!m || (/\d/.test(m[2]!) ? m[2]!.slice(-1) : m[2]!) !== kind || HR.test(L[i]!)) break;
        const pad = m[1]!.length + m[2]!.length + Math.min(m[3]?.length ?? 1, 4), body = [m[4] ?? ""]; i++;
        while (i < L.length) {
          const x = L[i]!;
          if (!x.trim()) { let k = i + 1; while (k < L.length && !L[k]!.trim()) k++; if (k < L.length && /^ {2,}/.test(L[k]!) && L[k]!.search(/\S/) >= Math.min(pad, 2)) { body.push(""); i++; continue; } break; }
          const ind = x.search(/\S/);
          if (ind >= Math.min(pad, 2) && !(ITEM.test(x) && ind < Math.min(pad, 2))) { body.push(x.slice(Math.min(ind, pad))); i++; continue; }
          if (startsBlock(L, i) || ITEM.test(x) || !L[i - 1]!.trim()) break;
          body.push(x); i++;
        }
        const task = /^\[([ xX])\]\s+/.exec(body[0]!);
        if (task) body[0] = body[0]!.slice(task[0].length);
        items.push({ task: task ? task[1] !== " " : null, c: parseBlocks(body.join("\n"), live && i >= L.length, depth + 1) });
        let k = i; while (k < L.length && !L[k]!.trim()) k++;
        if (k > i && k < L.length && ITEM.test(L[k]!)) i = k;
      }
      out.push({ t: "list", start: num ? parseInt(it[2]!, 10) : null, items }); continue;
    }
    if (l.includes("|") && RULE.test(L[i + 1] ?? "") && (L[i + 1]!.includes("|") || cells(l).length === 1) && !(live && i + 1 === L.length - 1)) {
      const head = cells(l), n = head.length, align = cells(L[i + 1]!).map((c) => (/^:.*:$/.test(c) ? "center" : c.endsWith(":") ? "right" : c.startsWith(":") ? "left" : null) as "left" | null), rows: Inline[][][] = [];
      i += 2;
      for (; i < L.length && L[i]!.trim() && L[i]!.includes("|"); i++) { const c = cells(L[i]!); rows.push(Array.from({ length: n }, (_, k) => parseInline(c[k] ?? "", live && i === L.length - 1 && k === c.length - 1))); }
      out.push({ t: "table", align: Array.from({ length: n }, (_, k) => align[k] ?? null), head: head.map((c) => parseInline(c)), rows }); continue;
    }
    // The first lines of a table would flash as raw pipes, so they wait for the line that makes them one.
    if (live && /^\s*\|/.test(l) && (last || (i + 1 === L.length - 1 && /^[\s|:-]*$/.test(L[i + 1]!)))) break;
    const p = [l.trimStart()]; i++;
    while (i < L.length && L[i]!.trim() && !startsBlock(L, i)) p.push(L[i++]!.trimStart());
    out.push({ t: "p", c: parseInline(p.join("\n").trimEnd(), live && i >= L.length) });
  }
  return out;
}
function startsBlock(L: string[], i: number): boolean { const l = L[i]!; return FENCE.test(l) || HEAD.test(l) || HR.test(l) || /^ {0,3}>/.test(l) || /^ {0,3}([-*+]|1[.)]) +\S/.test(l) || (l.includes("|") && RULE.test(L[i + 1] ?? "") && (L[i + 1] ?? "").includes("|")); }

/** Splits a reply where a block safely ends, so finished parts never have to be drawn again. Joining the pieces gives the same text back. */
export function splitReply(src: string): string[] {
  const L = src.split("\n"), out: string[] = []; let cur: string[] = [], fence = "", list = false;
  for (let i = 0; i < L.length; i++) {
    const l = L[i]!, x = l.trim();
    cur.push(l);
    if (fence) { if (x.length >= fence.length && x === fence[0]!.repeat(x.length)) fence = ""; }
    else { const f = FENCE.exec(l); if (f) fence = f[1]!; else if (ITEM.test(l)) list = true; }
    const nx = L[i + 1];
    if (!fence && !x && nx !== undefined && nx.trim() && !/^\s/.test(nx) && !(list && (ITEM.test(nx) || (i + 1 === L.length - 1 && /^\d{1,9}$/.test(nx))))) { out.push(cur.join("\n")); cur = []; list = false; }
  }
  out.push(cur.join("\n"));
  return out;
}
