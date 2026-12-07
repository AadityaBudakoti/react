export interface FindOptions {
  caseSensitive?: boolean;
  wholeWord?: boolean;
  regex?: boolean;
}

export interface FindMatch {
  start: number;
  end: number;
}

export type FindResult = { ok: true; matches: FindMatch[] } | { ok: false; error: string };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Finds matches in plain text the way document apps do. Engine-agnostic: give it the
 * text of a block (or the whole document) and map offsets back yourself.
 * Never throws: bad regexes come back as { ok: false, error } for the UI to show.
 */
export function findMatches(text: string, query: string, opts: FindOptions = {}, limit = 10000): FindResult {
  if (!query) return { ok: true, matches: [] };
  let source = opts.regex ? query : escape(query);
  // \b only understands ASCII word characters; use Unicode-aware boundaries so
  // "whole word" works for accented letters, Devanagari, Cyrillic…
  if (opts.wholeWord) source = `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])`;
  let re: RegExp;
  try {
    re = new RegExp(source, `gu${opts.caseSensitive ? "" : "i"}`);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.replace(/^Invalid regular expression: /, "") : "Invalid pattern" };
  }
  const matches: FindMatch[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) && matches.length < limit) {
    if (m[0].length === 0) {
      // Patterns like "^" or "a*" can match empty strings forever; skip ahead.
      re.lastIndex++;
      continue;
    }
    matches.push({ start: m.index, end: m.index + m[0].length });
  }
  return { ok: true, matches };
}
