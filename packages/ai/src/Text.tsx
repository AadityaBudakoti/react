import { Fragment, memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Popover, cx } from "@aadi-ui/react";
import { CheckIcon, CopyIcon, ImageIcon } from "@aadi-ui/icons";
import { useAi } from "./labels";
import { inlineText, parseBlocks, splitReply, type Block, type Inline } from "./md";
import { hostOf, imageAllowed, linkMismatch, safeHref } from "./safety";
import "./ai.css";

export interface AiSource {
  /** Number used in the text, as in [1]. */
  n: number | string;
  title: string;
  url?: string;
  /** The part of the page that was used. */
  quote?: string;
}
/** Copies text and says so. Works without the clipboard permission where the browser allows it. */
export function useCopyText() {
  const [state, setState] = useState<"idle" | "ok" | "bad">("idle"), t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const copy = async (text: string) => {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch {
      const el = document.createElement("textarea"), back = document.activeElement as HTMLElement | null;
      el.value = text; el.setAttribute("readonly", ""); el.style.cssText = "position:fixed;opacity:0"; document.body.append(el); el.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      el.remove(); back?.focus?.({ preventScroll: true });
    }
    setState(ok ? "ok" : "bad"); clearTimeout(t.current); t.current = setTimeout(() => setState("idle"), 2000);
  };
  return { state, copy };
}
function CodeBox({ lang, v, open }: { lang: string; v: string; open: boolean }) {
  const { s } = useAi(), { state, copy } = useCopyText();
  return <div className="lkai-code" data-open={open || undefined}><div><span>{lang || s("code")}</span><button type="button" aria-label={s(state === "ok" ? "copied" : state === "bad" ? "copyFailed" : "copyCode")} onClick={() => copy(v)}>{state === "ok" ? <CheckIcon size={16} weight="bold" /> : <CopyIcon size={16} />}<span>{s(state === "ok" ? "copied" : state === "bad" ? "copyFailed" : "copy")}</span></button></div><pre tabIndex={0} aria-label={lang || s("code")}><code>{v}</code></pre></div>;
}
function Picture({ src, alt }: { src: string; alt: string }) {
  const { s, imageHosts } = useAi(), [ok, setOk] = useState(false), [bad, setBad] = useState(false), href = safeHref(src), web = href && /^https?:/.test(href);
  if (!web || bad) return <span className="lkai-pic"><ImageIcon size={18} /><span><b>{s("imageBad")}</b>{alt && <small>{alt}</small>}</span></span>;
  if (ok || imageAllowed(src, imageHosts)) return <img className="lkai-img" src={href} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBad(true)} />;
  return <span className="lkai-pic"><ImageIcon size={18} /><span><b>{s("imageFrom", { host: hostOf(href) })}</b>{alt && <small>{alt}</small>}<small className="lkai-pic__url" dir="ltr">{href.length > 300 ? `${href.slice(0, 300)}…` : href}</small><small>{s("imageWhy")}</small><button type="button" className="lkai-btn" onClick={() => setOk(true)}>{s("loadImage")}</button></span></span>;
}
function Cite({ n, src }: { n: string; src?: AiSource }) {
  const { s } = useAi(), href = src?.url ? safeHref(src.url) : null;
  if (!src) return <>[{n}]</>;
  return <Popover label={src.title} content={<div className="lkai-cite__card"><b>{src.title}</b>{href && <small>{hostOf(href)}</small>}{src.quote && <p>{src.quote}</p>}{href && <a href={href} target="_blank" rel="noopener noreferrer nofollow">{s("openSource")}</a>}</div>}><button type="button" className="lkai-cite" aria-label={s("sourceN", { n, title: src.title })}>{n}</button></Popover>;
}
function Lines({ c, sources }: { c: Inline[]; sources?: AiSource[] }): ReactNode {
  const { s, onLink } = useAi();
  return c.map((x, i) => {
    switch (x.t) {
      case "text": return <Fragment key={i}>{c[i + 1]?.t === "cite" ? x.v.replace(/ $/, "\u00a0") : x.v}</Fragment>; // a source number stays with its word
      case "br": return <br key={i} />;
      case "code": return <code key={i}>{x.v}</code>;
      case "strong": return <strong key={i}><Lines c={x.c} sources={sources} /></strong>;
      case "em": return <em key={i}><Lines c={x.c} sources={sources} /></em>;
      case "del": return <del key={i}><Lines c={x.c} sources={sources} /></del>;
      case "image": return <Picture key={i} src={x.src} alt={x.alt} />;
      case "cite": return <Cite key={i} n={x.n} src={sources?.find((y) => String(y.n) === x.n)} />;
      case "link": {
        const href = safeHref(x.href), label = inlineText(x.c);
        if (!href) return <Fragment key={i}><Lines c={x.c} sources={sources} /></Fragment>;
        const real = linkMismatch(label, href);
        return <Fragment key={i}><a href={href} title={href} target="_blank" rel="noopener noreferrer nofollow" onClick={(e) => { if (onLink?.(href) === false) e.preventDefault(); }}>{label.trim() ? <Lines c={x.c.filter((y) => y.t !== "link" && y.t !== "cite")} /> : hostOf(href) || href}</a>{real && <span className="lkai-real"> ({s("goesTo", { host: real })})</span>}</Fragment>;
      }
    }
  });
}
function Tree({ blocks, sources }: { blocks: Block[]; sources?: AiSource[] }): ReactNode {
  const { s } = useAi();
  return blocks.map((b, i) => {
    switch (b.t) {
      case "p": return <p key={i}><Lines c={b.c} sources={sources} /></p>;
      // Headings in a reply sit below the page's own, so they never start at h1.
      case "h": { const H = `h${Math.min(6, b.level + 2)}` as "h3"; return <H key={i} data-level={b.level}><Lines c={b.c} sources={sources} /></H>; }
      case "hr": return <hr key={i} />;
      case "code": return <CodeBox key={i} lang={b.lang} v={b.v} open={b.open} />;
      case "quote": return <blockquote key={i}><Tree blocks={b.c} sources={sources} /></blockquote>;
      case "list": {
        const kids = b.items.map((it, k) => { const one = it.c.length > 0 && it.c[0]!.t === "p", first = one ? (it.c[0] as { c: Inline[] }).c : null; return <li key={k} data-task={it.task === null ? undefined : it.task}>{it.task !== null && <span className="lkai-task" role="img" aria-label={s(it.task ? "taskDone" : "taskOpen")}>{it.task && <CheckIcon size={12} weight="bold" />}</span>}{first && <Lines c={first} sources={sources} />}<Tree blocks={one ? it.c.slice(1) : it.c} sources={sources} /></li>; });
        return b.start === null ? <ul key={i}>{kids}</ul> : <ol key={i} start={b.start}>{kids}</ol>;
      }
      case "table": return <div key={i} className="lkai-table" tabIndex={0} role="group" aria-label={b.head.map(inlineText).join(", ")}><table><thead><tr>{b.head.map((c, k) => <th key={k} scope="col" style={{ textAlign: b.align[k] ?? undefined }}><Lines c={c} sources={sources} /></th>)}</tr></thead><tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} style={{ textAlign: b.align[k] ?? undefined }}><Lines c={c} sources={sources} /></td>)}</tr>)}</tbody></table></div>;
    }
  });
}
const Piece = memo(function Piece({ text, live, sources }: { text: string; live: boolean; sources?: AiSource[] }) { return <Tree blocks={useMemo(() => parseBlocks(text, live), [text, live])} sources={sources} />; });

export interface AiTextProps {
  /** The reply so far, as Markdown. Pass the whole text each time, not the new part. */
  text: string;
  /** More is coming: unfinished formatting is drawn as it will end up, with no stray marks. */
  streaming?: boolean;
  /** Sources for numbers like [1]. A number with no source stays as plain text. */
  sources?: AiSource[];
  className?: string;
}
/**
 * An AI's reply. Treats it as text from a stranger: no HTML, no scripts, no
 * picture from a site you haven't allowed, and links that say where they go.
 * Finished parts aren't drawn again as more arrives.
 */
export function AiText({ text, streaming = false, sources, className }: AiTextProps) {
  const parts = useMemo(() => splitReply(text), [text]);
  return <div className={cx("lkai-text", className)} data-streaming={streaming || undefined}>{parts.map((p, i) => <Piece key={i} text={p} live={streaming && i === parts.length - 1} sources={sources} />)}</div>;
}
