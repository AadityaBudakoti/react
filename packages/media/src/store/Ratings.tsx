/**
 * Ratings & reviews for the store (batch 7c): the big average with a 5→1 distribution, review cards
 * with “more” and a developer response, a star input made of real radios, and the write-a-review
 * sheet (BottomSheet). The commerce kit's `RatingSummary` / `ReviewCard` are the shop versions.
 */
import { useId, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { BottomSheet, cx, Field, TextInput, Textarea } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { longDate } from "../browse/shared";
import { compactCount, fullNumber, InBounds, ratingText, Stars } from "./shared";

/* ================================================================== summary */

/** Props for `StoreRatings`. */
export interface StoreRatingsProps {
  /** Average 0–5. */
  average?: number;
  /** Number of ratings. 0 or missing shows “Not enough ratings”. */
  count?: number;
  /** Share per star, 5★ first (any scale; normalised). */
  distribution?: number[];
  /** Locale for numbers. Default "en-IN". */
  locale?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** “4.6 out of 5” with five bars (5★ → 1★) and the count. One spoken summary; the bars are decorative. */
export function StoreRatings({ average, count, distribution, locale = "en-IN", className }: StoreRatingsProps) {
  if (!count || average == null) {
    return (
      <div className={cx("lkm-sratings", className)} data-empty="">
        <p className="lkm-sratings__none">Not enough ratings or reviews to show a summary yet.</p>
      </div>
    );
  }
  const d = (distribution?.length === 5 ? distribution : [0, 0, 0, 0, 0]).map((x) => Math.max(0, x));
  const sum = d.reduce((a, b) => a + b, 0) || 1;
  const pcts = d.map((x) => Math.round((x / sum) * 100));
  const spoken = `Rated ${ratingText(average, locale)} out of 5 from ${fullNumber(count, locale)} ${count === 1 ? "rating" : "ratings"}. ${pcts.map((p, i) => `${5 - i} stars: ${p}%`).join(", ")}.`;
  return (
    <div className={cx("lkm-sratings", className)}>
      <p className="lk-sr-only">{spoken}</p>
      <div className="lkm-sratings__big" aria-hidden="true">
        <span className="lkm-sratings__avg">{ratingText(average, locale)}</span>
        <span className="lkm-sratings__of">out of 5</span>
      </div>
      <div className="lkm-sratings__dist" aria-hidden="true">
        {pcts.map((p, i) => (
          <div key={i} className="lkm-sratings__row">
            <span className="lkm-sratings__stars">{"★".repeat(5 - i)}</span>
            <span className="lkm-sratings__bar"><span style={{ "--w": `${p}%` } as CSSProperties} /></span>
          </div>
        ))}
        <span className="lkm-sratings__count">{compactCount(count, locale)} {count === 1 ? "Rating" : "Ratings"}</span>
      </div>
    </div>
  );
}

/* ================================================================== review card */

/** One review. */
export interface StoreReview {
  /** Stable id. */
  id: string;
  /** 1–5 stars. */
  rating: number;
  /** Review title. */
  title: string;
  /** Review text. */
  body: string;
  /** Author's display name (invented in previews). */
  author: string;
  /** Date (ISO or ms). */
  date: string | number;
  /** Developer's reply. */
  response?: { body: string; date: string | number };
}

/** Props for `StoreReviewCard`. */
export interface StoreReviewCardProps {
  /** The review. */
  review: StoreReview;
  /** Locale for the date. Default "en-IN". */
  locale?: string;
  /** Heading level of the review title. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5;
  /** Extra class on the root element. */
  className?: string;
}

/** A review card: stars, title, date, author, text clamped with “more”, and the developer's response. */
export function StoreReviewCard({ review: r, locale = "en-IN", headingLevel = 3, className }: StoreReviewCardProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const H = `h${headingLevel}` as "h4";
  const long = r.body.length > 180;
  return (
    <article className={cx("lkm-review", className)} aria-labelledby={`${id}-t`}>
      <H id={`${id}-t`} className="lkm-review__t">{r.title}</H>
      <p className="lkm-review__meta">
        <Stars value={r.rating} size={12} />
        <span className="lk-sr-only">{r.rating} out of 5 stars. </span>
        <span>{longDate(r.date, locale)}</span>
        <span aria-hidden="true"> · </span>
        <span className="lkm-review__who">{r.author}</span>
      </p>
      <p id={`${id}-b`} className="lkm-review__body" data-open={open || !long || undefined}>{r.body}</p>
      {long && (
        <button type="button" className="lkm-link lkm-review__more" aria-expanded={open} aria-controls={`${id}-b`} onClick={() => setOpen((o) => !o)}>
          {open ? "less" : "more"}<span className="lk-sr-only"> of {r.author}’s review</span>
        </button>
      )}
      {r.response && (
        <div className="lkm-review__resp">
          <p className="lkm-review__rh">Developer Response <span>{longDate(r.response.date, locale)}</span></p>
          <p className="lkm-review__body" data-open="">{r.response.body}</p>
        </div>
      )}
    </article>
  );
}

/* ================================================================== star input */

/** Props for `StarRatingInput`. */
export interface StarRatingInputProps {
  /** 0 (none) to 5 (controlled). */
  value: number;
  /** Called with the new rating. */
  onValueChange: (v: number) => void;
  /** Group name read by screen readers. Default "Rating". */
  label?: string;
  /** Star size in px. Default 32. */
  size?: number;
  /** Error text (e.g. “Choose a rating”); marks the group invalid. */
  error?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Tap-to-rate stars made of five real radio buttons (arrow keys move, Space picks; each is named
 * “3 stars”). Hovering previews the fill with a fine pointer.
 */
export function StarRatingInput({ value, onValueChange, label = "Rating", size = 32, error, className }: StarRatingInputProps) {
  const name = useId();
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset className={cx("lkm-starin", className)} aria-invalid={error ? true : undefined} aria-describedby={error ? `${name}-e` : undefined} style={{ "--s": `${size}px` } as CSSProperties} onPointerLeave={() => setHover(0)}>
      <legend className="lk-sr-only">{label}</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className="lkm-starin__s" data-on={n <= shown || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && setHover(n)}>
          <input type="radio" name={name} value={n} checked={value === n} onChange={() => onValueChange(n)} className="lk-sr-only" />
          <MediaIcon name={n <= shown ? "starFill" : "star"} size={size} />
          <span className="lk-sr-only">{n} {n === 1 ? "star" : "stars"}</span>
        </label>
      ))}
      {error && <p id={`${name}-e`} className="lkm-starin__err">{error}</p>}
    </fieldset>
  );
}

/* ================================================================== write a review */

/** What the review form sends. */
export interface ReviewDraft {
  /** 1–5. */
  rating: number;
  /** Title (may be empty). */
  title: string;
  /** Text (may be empty). */
  body: string;
}

/** Props for `WriteReviewSheet`. */
export interface WriteReviewSheetProps {
  /** Shown (controlled). */
  open: boolean;
  /** Called with false on Cancel, Esc and backdrop. */
  onOpenChange: (open: boolean) => void;
  /** App name for the title. */
  appName: string;
  /** Starting rating (from a tap on “Tap to Rate”). */
  initialRating?: number;
  /** Called with the review on Send. The sheet closes afterwards. */
  onSubmit?: (draft: ReviewDraft) => void;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, an app window) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the sheet. */
  className?: string;
}

/** Write a Review: stars (required), title and text, Send. Errors show on Send and focus the stars. */
export function WriteReviewSheet({ open, onOpenChange, appName, initialRating = 0, onSubmit, contained, className }: WriteReviewSheetProps) {
  return (
    <InBounds contained={contained}>
      <BottomSheet open={open} onOpenChange={onOpenChange} title="Write a Review" detents={[0.92]} contained={contained} className={cx("lkm-wr", className)}>
        {open && <ReviewForm key={initialRating} appName={appName} initialRating={initialRating} onSubmit={(d) => { onSubmit?.(d); onOpenChange(false); }} onCancel={() => onOpenChange(false)} />}
      </BottomSheet>
    </InBounds>
  );
}

function ReviewForm({ appName, initialRating, onSubmit, onCancel }: { appName: string; initialRating: number; onSubmit: (d: ReviewDraft) => void; onCancel: () => void }) {
  const [rating, setRating] = useState(initialRating);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tried, setTried] = useState(false);
  const starsRef = useRef<HTMLDivElement>(null);
  const send = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!rating) {
      starsRef.current?.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }
    onSubmit({ rating, title: title.trim(), body: body.trim() });
  };
  return (
    <form className="lkm-wr__form" onSubmit={send} noValidate>
      <p className="lkm-wr__app">Reviewing <strong>{appName}</strong></p>
      <div ref={starsRef}>
        <StarRatingInput value={rating} onValueChange={setRating} label={`Your rating for ${appName}`} error={tried && !rating ? "Choose a star rating to send your review." : undefined} />
      </div>
      <Field label="Title" maxLength={80}>
        <TextInput value={title} onValueChange={setTitle} />
      </Field>
      <Field label="Review" hint="Optional. Tell others what you liked or what could be better." maxLength={4000}>
        <Textarea value={body} onValueChange={setBody} minRows={4} maxRows={8} />
      </Field>
      <div className="lkm-wr__acts">
        <button type="button" className="lkm-btn" data-size="sm" onClick={onCancel}>Cancel</button>
        <button type="submit" className="lkm-btn" data-size="sm" data-kind="accent">Send</button>
      </div>
    </form>
  );
}
