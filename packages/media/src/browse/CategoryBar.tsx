/**
 * CategoryBar (pill tabs): the top strip of a streaming app (Home, Shows, Films, New & Hot,
 * My List) with a sliding pill, a Genres menu, and a glass, condensed look once the page scrolls.
 */
import { useEffect, useId, useState, type ReactNode, type RefObject } from "react";
import { motion } from "motion/react";
import { springs } from "@aadi-ui/core";
import { DropdownMenu, cx, useControllableState, useReducedMotion } from "@aadi-ui/react";
import { MediaIcon } from "../icons";

/** One category. */
export interface CategoryItem {
  /** Value. */
  id: string;
  /** Label. */
  label: string;
}

/** Props for `CategoryBar`. */
export interface CategoryBarProps {
  /** Categories in order. */
  items: CategoryItem[];
  /** Current category (controlled). */
  value?: string;
  /** Initial category when uncontrolled. Default: the first. */
  defaultValue?: string;
  /** Called with the new category. */
  onValueChange?: (id: string) => void;
  /** Genres for the menu. Omit to hide it. */
  genres?: CategoryItem[];
  /** Current genre (null = all). */
  genre?: string | null;
  /** Called with the new genre (null = all genres). */
  onGenreChange?: (id: string | null) => void;
  /** Element whose scroll condenses the bar. Default: the window. */
  scrollRef?: RefObject<HTMLElement | null>;
  /** Condensed (controlled); overrides the scroll watcher. */
  condensed?: boolean;
  /** Scroll distance (px) after which it condenses. Default 12. */
  threshold?: number;
  /** Sits over hero art: light text on a soft dark gradient until it condenses. */
  overlay?: boolean;
  /** Leading content (a wordmark). */
  start?: ReactNode;
  /** Trailing content (search, profile). */
  end?: ReactNode;
  /** Accessible name of the navigation. Default "Browse". */
  "aria-label"?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Category pills in a `nav` (the current one is `aria-current="page"`) with a pill that slides
 * between them (motion `layoutId`; instant under Reduce Motion). Sticky: transparent over the
 * hero, then glass and a little shorter once `scrollRef` (or the window) scrolls. Reduce
 * Transparency gives a solid bar.
 */
export function CategoryBar({ items, value, defaultValue, onValueChange, genres, genre = null, onGenreChange, scrollRef, condensed, threshold = 12, overlay, start, end, "aria-label": label = "Browse", className }: CategoryBarProps) {
  const [v, setV] = useControllableState(value, defaultValue ?? items[0]?.id ?? "", onValueChange, "CategoryBar");
  const reduced = useReducedMotion();
  const pill = useId();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (condensed != null) return;
    const el = scrollRef?.current ?? null;
    const target: HTMLElement | Window = el ?? window;
    const read = () => setScrolled((el ? el.scrollTop : window.scrollY) > threshold);
    read();
    target.addEventListener("scroll", read, { passive: true });
    return () => target.removeEventListener("scroll", read);
  }, [scrollRef, condensed, threshold]);
  const isCondensed = condensed ?? scrolled;
  const genreLabel = genres?.find((g) => g.id === genre)?.label;
  return (
    <header className={cx("lkm-cat", className)} data-condensed={isCondensed || undefined} data-overlay={overlay || undefined}>
      {start && <div className="lkm-cat__start">{start}</div>}
      <nav className="lkm-cat__nav" aria-label={label}>
        <ul className="lkm-cat__list">
          {items.map((it) => {
            const on = it.id === v;
            return (
              <li key={it.id}>
                <button type="button" className="lkm-cat__pill" aria-current={on ? "page" : undefined} onClick={() => setV(it.id)}>
                  {on && <motion.span className="lkm-cat__bg" layoutId={pill} transition={reduced ? { duration: 0 } : { type: "spring", ...springs.glide }} aria-hidden="true" />}
                  <span className="lkm-cat__t">{it.label}</span>
                </button>
              </li>
            );
          })}
          {genres && genres.length > 0 && (
            <li>
              <DropdownMenu
                items={[{ type: "radio", value: genre ?? "", onValueChange: (g) => onGenreChange?.(g || null), options: [{ value: "", label: "All genres" }, ...genres.map((g) => ({ value: g.id, label: g.label }))] }]}
              >
                <button type="button" className="lkm-cat__pill" data-genre={genre ? "" : undefined}>
                  <span className="lkm-cat__t">{genreLabel ?? "Genres"}</span>
                  <MediaIcon name="chevronDown" size={16} />
                  <span className="lk-sr-only">{genreLabel ? ", genre" : ""}</span>
                </button>
              </DropdownMenu>
            </li>
          )}
        </ul>
      </nav>
      {end && <div className="lkm-cat__end">{end}</div>}
    </header>
  );
}
