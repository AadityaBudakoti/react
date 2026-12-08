/**
 * Turns a demo file's source into a copy-paste snippet for one demo: the
 * imports it uses, the file-level helpers it references (transitively), then
 * the demo function itself. Plus a tiny TSX highlighter for the Code tab.
 */
import type { ReactNode } from "react";

interface Chunk {
  name: string | null;
  text: string;
}

const cache = new Map<string, { imports: { names: string[]; typeNames: Set<string>; from: string; side: boolean }[]; chunks: Chunk[] }>();

function parse(src: string) {
  const hit = cache.get(src);
  if (hit) return hit;
  const imports: { names: string[]; typeNames: Set<string>; from: string; side: boolean }[] = [];
  const body = src.replace(/^import\s+(type\s+)?([\s\S]*?)\s+from\s+"([^"]+)";?\s*$|^import\s+"([^"]+)";?\s*$/gm, (_m, allType, what: string | undefined, from: string | undefined, side: string | undefined) => {
    if (side) {
      imports.push({ names: [], typeNames: new Set(), from: side, side: true });
      return "";
    }
    const names: string[] = [];
    const typeNames = new Set<string>();
    const braces = /\{([\s\S]*)\}/.exec(what ?? "");
    if (braces) {
      for (const raw of braces[1]!.split(",")) {
        const t = raw.trim();
        if (!t) continue;
        const isType = !!allType || t.startsWith("type ");
        const n = t.replace(/^type\s+/, "").split(/\s+as\s+/).pop()!.trim();
        names.push(t.replace(/^type\s+/, ""));
        if (isType) typeNames.add(n);
      }
    }
    const def = /^\s*(\w+)/.exec((what ?? "").replace(/\{[\s\S]*\}/, ""));
    if (def && def[1] !== "type") names.unshift(`default:${def[1]}`);
    const ns = /\*\s+as\s+(\w+)/.exec(what ?? "");
    if (ns) names.unshift(`ns:${ns[1]}`);
    imports.push({ names, typeNames, from: from!, side: false });
    return "";
  });
  // Split into top-level chunks: a chunk starts at a line that begins in column 0
  // with something other than a closing bracket.
  const lines = body.split("\n");
  const chunks: Chunk[] = [];
  let cur: string[] = [];
  const flush = () => {
    const text = cur.join("\n").replace(/^\s*\n|\s+$/g, "");
    if (text.trim()) {
      const m = /^(?:\/\*[\s\S]*?\*\/\s*|\/\/.*\n)*(?:export\s+)?(?:async\s+)?(?:const|let|function|type|interface|class)\s+(\w+)/.exec(text);
      chunks.push({ name: m?.[1] ?? null, text });
    }
    cur = [];
  };
  const isComment = (l: string) => /^\s*(\/\/|\/\*|\*|$)/.test(l);
  for (const line of lines) {
    // A new top-level statement starts in column 0 (not a closing bracket). A comment
    // block stays attached to the declaration below it.
    if (/^[^\s})\]]/.test(line) && !/^\s*\*/.test(line) && cur.some((l) => !isComment(l))) flush();
    cur.push(line);
  }
  flush();
  const out = { imports, chunks };
  cache.set(src, out);
  return out;
}

const uses = (text: string, name: string) => new RegExp(`(?<![\\w.$])${name.replace(/\$/g, "\\$")}(?![\\w$])`).test(text);

const isIconBag = (c: Chunk) => !!c.name && new RegExp(`^const ${c.name} = \\{\\n`).test(c.text);
function trimBag(c: Chunk, used: string): string {
  const lines = c.text.split("\n");
  const keep = lines.filter((l, i) => i === 0 || i === lines.length - 1 || ((/^\s{2}(\w+):/.exec(l)?.[1] ?? "") && uses(used, `${c.name}\\.${/^\s{2}(\w+):/.exec(l)![1]}`)));
  return keep.join("\n");
}

/** Build the snippet for `fn` from the demo file `src`. */
export function snippetFor(src: string, fn: string): string {
  const { imports, chunks } = parse(src);
  const main = chunks.find((c) => c.name === fn);
  if (!main) return `// Source for ${fn} not found`;
  // Pull in helpers transitively.
  const picked = new Set<Chunk>([main]);
  const queue = [main];
  while (queue.length) {
    const c = queue.pop()!;
    for (const other of chunks) {
      if (picked.has(other) || !other.name || other.name === "meta" || other.name === "defaults") continue;
      if (uses(c.text, other.name)) {
        picked.add(other);
        queue.push(other);
      }
    }
  }
  const ordered = chunks.filter((c) => picked.has(c));
  const body = ordered.filter((c) => c !== main && !isIconBag(c)).map((c) => c.text).join("\n") + main.text;
  // Icon bags (const I = { a: <svg…/>, b: … }) are trimmed to the keys the demo uses.
  const code = ordered.map((c) => (isIconBag(c) ? trimBag(c, body) : c.text)).join("\n\n");
  const lines: string[] = [];
  for (const im of imports) {
    if (im.side || im.from.startsWith("../") || im.from.startsWith("./")) continue;
    const keep = im.names.filter((n) => {
      const local = n.startsWith("default:") || n.startsWith("ns:") ? n.split(":")[1]! : n.split(/\s+as\s+/).pop()!.trim();
      return uses(code, local);
    });
    if (!keep.length) continue;
    const def = keep.find((n) => n.startsWith("default:"));
    const named = keep.filter((n) => !n.includes(":")).map((n) => (im.typeNames.has(n.split(/\s+as\s+/).pop()!.trim()) ? `type ${n}` : n));
    const parts = [def?.split(":")[1], named.length ? `{ ${named.join(", ")} }` : null].filter(Boolean).join(", ");
    lines.push(`import ${parts} from "${im.from}";`);
  }
  // Local demo helpers (./data etc.) are listed so readers know where data comes from.
  const local = imports.filter((im) => !im.side && (im.from.startsWith("./") || im.from.startsWith("../")));
  const localUsed = local.flatMap((im) => im.names.filter((n) => !n.includes(":") && uses(code, n.split(/\s+as\s+/).pop()!.trim())));
  if (localUsed.length) lines.push(`// Demo data: ${localUsed.join(", ")} (made-up content; swap in your own)`);
  return `${lines.join("\n")}\n\n${code.replace(/^export function /m, "export function ")}\n`;
}

/* ------------------------------------------------------------------ highlighting */
const KW = new Set("import export from const let var function return if else for while of in new typeof as type interface extends default async await true false null undefined void".split(" "));

export function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(<\/?[A-Za-z][\w.]*)|(\b\d[\d_.]*\b)|(\b[A-Za-z_$][\w$]*\b)/g;
  let last = 0;
  let k = 0;
  for (let m = re.exec(code); m; m = re.exec(code)) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const [t] = m;
    if (m[1]) out.push(<span key={k++} className="g-tk-c">{t}</span>);
    else if (m[2]) out.push(<span key={k++} className="g-tk-s">{t}</span>);
    else if (m[3]) {
      const slash = t.startsWith("</") ? 2 : 1;
      out.push(t.slice(0, slash));
      const name = t.slice(slash);
      out.push(<span key={k++} className={/^[A-Z]/.test(name) ? "g-tk-t" : "g-tk-h"}>{name}</span>);
    } else if (m[4]) out.push(<span key={k++} className="g-tk-n">{t}</span>);
    else if (m[5]) {
      if (KW.has(t)) out.push(<span key={k++} className="g-tk-k">{t}</span>);
      else if (/^[A-Z]/.test(t)) out.push(<span key={k++} className="g-tk-t">{t}</span>);
      else if (code[re.lastIndex] === "(") out.push(<span key={k++} className="g-tk-f">{t}</span>);
      else if (code[re.lastIndex] === "=" && code[re.lastIndex + 1] !== "=" && /[\s{]/.test(code[m.index - 1] ?? "")) out.push(<span key={k++} className="g-tk-a">{t}</span>);
      else out.push(t);
    }
    last = re.lastIndex;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}
