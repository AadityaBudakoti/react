/**
 * EditorialCard: the store's “Today” story card. A big card (eyebrow, title, art, an app strip or a
 * short list) that expands into the full story with a shared-element morph (motion `layoutId`).
 * Variants: feature story, App of the Day, Game of the Day, a collection list and a tip.
 */
import { useId, useRef, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { springs } from "@aadi-ui/core";
import { cx, useControllableState, useReducedMotion } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { placeholderColor, useModalFocus, useMounted } from "../browse/shared";
import { AppLockup } from "./Lockups";
import { InBounds, type StoreApp } from "./shared";

/** Card layout. */
export type EditorialKind = "feature" | "app-of-day" | "game-of-day" | "collection" | "tip";

/** One section of the expanded story. */
export interface StorySection {
  /** Optional heading. */
  heading?: string;
  /** Paragraph text (newlines split paragraphs). */
  text: string;
  /** Optional illustration URL (decorative). */
  image?: string;
}

/** A story as the card reads it. */
export interface EditorialStory {
  /** Stable id (also the morph id). */
  id: string;
  /** Layout. Default "feature". */
  kind?: EditorialKind;
  /** Small line above the title. Default per kind (“App of the Day”, “Tip”…). */
  eyebrow?: string;
  /** Title. */
  title: string;
  /** Line under the title (or over the art's foot). */
  subtitle?: string;
  /** Art URL (16:10-ish; cropped to fill). Missing: the accent colour. */
  art?: string;
  /** Accent / placeholder colour; tip cards use it as their tint. */
  accent?: string;
  /** Text colour over the art: "light" (default, with a scrim) or "dark". */
  ink?: "light" | "dark";
  /** Apps in the story (app strip, collection list, the story's foot). */
  apps?: StoreApp[];
  /** The story itself. */
  sections?: StorySection[];
}

/** Props for `EditorialCard`. */
export interface EditorialCardProps {
  /** The story. */
  story: EditorialStory;
  /** Expanded (controlled). */
  open?: boolean;
  /** Initially expanded when uncontrolled. */
  defaultOpen?: boolean;
  /** Called with the new expanded state (card press, Close, Esc, backdrop). */
  onOpenChange?: (open: boolean) => void;
  /** Trailing action for each app (usually a `GetButton`). */
  renderAction?: (app: StoreApp) => ReactNode;
  /** Opens an app's page. */
  onSelectApp?: (app: StoreApp) => void;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, an app window) instead of over the whole viewport. */
  contained?: boolean;
  /** Heading level of the card title. Default 2. */
  headingLevel?: 2 | 3;
  /** Extra class on the root element. */
  className?: string;
}

const EYEBROW: Record<EditorialKind, string> = { feature: "Featured", "app-of-day": "App of the Day", "game-of-day": "Game of the Day", collection: "Collection", tip: "Tip" };

function Face({ story: s, big, hid, H }: { story: EditorialStory; big?: boolean; hid?: string; H: "h2" | "h3" }) {
  const kind = s.kind ?? "feature";
  const eyebrow = s.eyebrow ?? EYEBROW[kind];
  return (
    <>
      {kind !== "tip" && kind !== "collection" && (
        <span className="lkm-today__art">
          {s.art && <img src={s.art} alt="" decoding="async" draggable={false} />}
          <span className="lkm-today__scrim" aria-hidden="true" />
        </span>
      )}
      <span className="lkm-today__text">
        <span className="lkm-today__eyebrow">{kind === "tip" && <MediaIcon name="tip" size={16} />}{eyebrow}</span>
        <H id={hid} className="lkm-today__title" data-big={big || undefined}>{s.title}</H>
        {s.subtitle && (kind === "tip" || kind === "collection" || big) && <span className="lkm-today__sub">{s.subtitle}</span>}
      </span>
    </>
  );
}

/**
 * A Today card. The whole card is one button (“Read story: …”) except the app actions on it; the
 * story opens as a modal: focus moves to Close, Tab stays inside, Esc / Close / backdrop close it
 * and focus returns to the card. Under Reduce Motion it opens without the morph.
 */
export function EditorialCard({ story: s, open: openProp, defaultOpen = false, onOpenChange, renderAction, onSelectApp, contained, headingLevel = 2, className }: EditorialCardProps) {
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange, "EditorialCard");
  const reduced = useReducedMotion();
  const mounted = useMounted();
  const panel = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();
  const kind = s.kind ?? "feature";
  const H = `h${headingLevel}` as "h2";
  const layoutId = reduced ? undefined : `lkm-story-${s.id}`;
  const spring = reduced ? { duration: 0 } : { type: "spring" as const, ...springs.surface };
  useModalFocus(panel, open && (contained || mounted), () => setOpen(false), () => btn.current);
  const style = { "--lkm-ph": s.accent ?? placeholderColor(s.id) } as CSSProperties;
  const apps = s.apps ?? [];

  const story = (
    <AnimatePresence>
      {open && (
        <div key="story" className="lkm-storym" data-contained={contained || undefined}>
          <motion.div className="lkm-storym__bg" aria-hidden="true" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reduced ? { duration: 0 } : { duration: 0.25 }} />
          <motion.div
            ref={panel}
            className="lkm-story"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-st`}
            tabIndex={-1}
            data-kind={kind}
            data-ink={s.ink ?? "light"}
            style={style}
            layoutId={layoutId}
            transition={spring}
            initial={layoutId ? undefined : { opacity: 0 }}
            animate={layoutId ? undefined : { opacity: 1 }}
            exit={layoutId ? undefined : { opacity: 0 }}
          >
            <div className="lkm-story__hero lkm-today" data-kind={kind} data-ink={s.ink ?? "light"}>
              <Face story={s} big hid={`${id}-st`} H="h2" />
            </div>
            <button type="button" className="lkm-story__x" aria-label="Close story" data-autofocus="" onClick={() => setOpen(false)}>
              <MediaIcon name="close" size={20} />
            </button>
            <div className="lkm-story__body">
              {(s.sections ?? []).map((sec, i) => (
                <section key={i} className="lkm-story__sec">
                  {sec.heading && <h3 className="lkm-story__h">{sec.heading}</h3>}
                  {sec.text.split(/\n+/).map((p, j) => <p key={j}>{p}</p>)}
                  {sec.image && <img className="lkm-story__img" src={sec.image} alt="" loading="lazy" decoding="async" />}
                </section>
              ))}
              {apps.length > 0 && (
                <ul className="lkm-story__apps" aria-label="Apps in this story">
                  {apps.map((a) => (
                    <li key={a.id}>
                      <AppLockup app={a} onSelect={onSelectApp} action={renderAction?.(a)} iconSize={64} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <article className={cx("lkm-todaywrap", className)} data-kind={kind} aria-labelledby={`${id}-t`}>
      {!open || !layoutId ? (
        <motion.div className="lkm-today" data-kind={kind} data-ink={s.ink ?? "light"} style={style} layoutId={layoutId} transition={spring}>
          <Face story={s} hid={`${id}-t`} H={H} />
          {(kind === "app-of-day" || kind === "game-of-day") && apps[0] && (
            <div className="lkm-today__strip">
              <AppLockup app={apps[0]} action={renderAction?.(apps[0])} iconSize={48} />
            </div>
          )}
          {kind === "collection" && apps.length > 0 && (
            <ul className="lkm-today__list">
              {apps.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <AppLockup app={a} action={renderAction?.(a)} iconSize={48} />
                </li>
              ))}
            </ul>
          )}
          <button ref={btn} type="button" className="lkm-today__open" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <span className="lk-sr-only">{`Read story: ${s.eyebrow ?? EYEBROW[kind]}, ${s.title}`}</span>
          </button>
        </motion.div>
      ) : (
        <div className="lkm-today" data-kind={kind} data-placeholder="" style={style} aria-hidden="true">
          <button ref={btn} type="button" className="lkm-today__open" tabIndex={-1} />
        </div>
      )}
      {contained ? <InBounds contained>{story}</InBounds> : mounted ? createPortal(story, document.body) : null}
    </article>
  );
}
