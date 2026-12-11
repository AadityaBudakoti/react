/**
 * StoreCollection: a curated collection (“Games to play offline”): a header with eyebrow, title,
 * description and optional art, then apps as a grid of lockups or a numbered list, and “See All”.
 */
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { cx } from "@aadi-ui/react";
import { placeholderColor, useRove } from "../browse/shared";
import { AppLockup } from "./Lockups";
import type { StoreApp } from "./shared";

/** Props for `StoreCollection`. */
export interface StoreCollectionProps {
  /** Stable id (placeholder colour). */
  id: string;
  /** Title. */
  title: string;
  /** Small line above the title (“Collection”, “Editors’ picks”). */
  eyebrow?: string;
  /** One or two sentences under the title. */
  description?: string;
  /** Header art URL (decorative). */
  art?: string;
  /** Accent colour for the header without art. */
  accent?: string;
  /** Apps in the collection. */
  apps: StoreApp[];
  /** "grid" (default) or "list". */
  layout?: "grid" | "list";
  /** Apps shown before “See All”. Default 6. */
  limit?: number;
  /** “See All”: pass to open your own page; without it the button expands in place. */
  onSeeAll?: () => void;
  /** Trailing action per app (usually a `GetButton`). */
  renderAction?: (app: StoreApp) => ReactNode;
  /** Opens an app. */
  onSelectApp?: (app: StoreApp) => void;
  /** Heading level. Default 2. */
  headingLevel?: 2 | 3;
  /** Extra class on the root element. */
  className?: string;
}

/** A collection section. The apps are one Tab stop with arrow keys by position. */
export function StoreCollection({ id, title, eyebrow, description, art, accent, apps, layout = "grid", limit = 6, onSeeAll, renderAction, onSelectApp, headingLevel = 2, className }: StoreCollectionProps) {
  const hid = useId();
  const H = `h${headingLevel}` as "h2";
  const [all, setAll] = useState(false);
  const shown = all ? apps : apps.slice(0, limit);
  const rove = useRove<HTMLOListElement>(shown.flatMap((a) => (renderAction ? [a.id, `${a.id}~act`] : [a.id])), { mode: "grid" });
  return (
    <section className={cx("lkm-coll", className)} data-layout={layout} aria-labelledby={hid}>
      <header className="lkm-coll__head" style={{ "--lkm-ph": accent ?? placeholderColor(id) } as CSSProperties} data-art={art ? "" : undefined}>
        {art && <img className="lkm-coll__art" src={art} alt="" decoding="async" draggable={false} />}
        <div className="lkm-coll__text">
          {eyebrow && <p className="lkm-coll__eyebrow">{eyebrow}</p>}
          <H id={hid} className="lkm-coll__t">{title}</H>
          {description && <p className="lkm-coll__d">{description}</p>}
        </div>
      </header>
      {apps.length === 0 ? (
        <p className="lkm-muted">Nothing in this collection yet.</p>
      ) : (
        <ol ref={rove.ref} className="lkm-coll__apps" aria-label={`${title}, ${apps.length} ${apps.length === 1 ? "app" : "apps"}`} onFocus={rove.onFocus} onKeyDown={rove.onKeyDown}>
          {shown.map((a, i) => (
            <li key={a.id}>
              <AppLockup app={a} rank={layout === "list" ? i + 1 : undefined} onSelect={onSelectApp} action={renderAction?.(a)} iconSize={layout === "list" ? 48 : 64} rove={{ key: a.id, tabIndex: rove.tabIndex(a.id), actionTabIndex: rove.tabIndex(`${a.id}~act`) }} />
            </li>
          ))}
        </ol>
      )}
      {apps.length > limit && (
        <button type="button" className="lkm-seeall lkm-coll__all" aria-expanded={onSeeAll ? undefined : all} onClick={() => (onSeeAll ? onSeeAll() : setAll((x) => !x))}>
          {onSeeAll || !all ? `See All ${apps.length}` : "Show fewer"}<span className="lk-sr-only"> in {title}</span>
        </button>
      )}
    </section>
  );
}
