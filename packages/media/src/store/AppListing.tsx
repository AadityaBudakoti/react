/**
 * AppListing: a store product page. Icon, name, subtitle, developer link, Get, an information strip
 * (ratings, age, chart rank, developer, languages, size), compatibility chips, screenshots with a
 * lightbox, description, What's New with version history, ratings & reviews with a write-review
 * sheet, privacy labels, in-app purchases, information, More by this developer and You might also like.
 */
import { useId, useState, type ReactNode } from "react";
import { cx, SegmentedControl } from "@aadi-ui/react";
import { MediaIcon, type MediaIconName } from "../icons";
import { longDate } from "../browse/shared";
import { GetButton, type GetAction, type GetState } from "./GetButton";
import { AppShelf, ExpandableText, ScreenshotGallery } from "./Lockups";
import { StarRatingInput, StoreRatings, StoreReviewCard, WriteReviewSheet, type ReviewDraft, type StoreReview } from "./Ratings";
import { AppIcon, compactCount, fullNumber, priceText, rankText, ratingText, sizeText, Stars, type StoreApp } from "./shared";

/** Props for `AppListing`. */
export interface AppListingProps {
  /** The app or game. */
  app: StoreApp;
  /** Get button state (the app owns the download). Default "get". */
  getState?: GetState;
  /** Download progress 0–1. */
  progress?: number;
  /** Called by the Get button. */
  onGetAction?: (action: GetAction) => void;
  /** Reviews to show (newest first). */
  reviews?: StoreReview[];
  /** Called with a new review from the write-review sheet. Omit to hide “Write a Review”. */
  onSubmitReview?: (draft: ReviewDraft) => void;
  /** Other apps from the same developer. */
  moreByDeveloper?: StoreApp[];
  /** Related apps. */
  alsoLike?: StoreApp[];
  /** Opens another app (shelves). */
  onSelectApp?: (app: StoreApp) => void;
  /** Trailing action for shelf lockups (usually a `GetButton` wired to your own state). */
  renderAction?: (app: StoreApp) => ReactNode;
  /** Developer link. Omit to show the name as text. */
  onDeveloper?: (name: string) => void;
  /** Share button. Omit to hide it. */
  onShare?: (app: StoreApp) => void;
  /** ISO currency for prices. Default "INR". */
  currency?: string;
  /** Locale for numbers, dates and prices. Default "en-IN". */
  locale?: string;
  /** Heading level of the app name; sections use the next level. Default 2. */
  headingLevel?: 1 | 2 | 3;
  /** Render inside the nearest `[data-lks-bounds]` frame (a phone mock-up, an app window) instead of over the whole viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const PRIVACY: { k: "tracking" | "linked" | "notLinked"; title: string; icon: MediaIconName; text: string }[] = [
  { k: "tracking", title: "Data Used to Track You", icon: "external", text: "This data may be used to track you across apps and websites owned by other companies:" },
  { k: "linked", title: "Data Linked to You", icon: "user", text: "This data may be collected and linked to your identity:" },
  { k: "notLinked", title: "Data Not Linked to You", icon: "shield", text: "This data may be collected but is not linked to your identity:" },
];

/**
 * The product page. Sections are landmarks named by their headings; screenshots and shelves are
 * one Tab stop each with arrow keys; the Get button's name follows its state.
 */
export function AppListing({ app, getState = "get", progress, onGetAction, reviews = [], onSubmitReview, moreByDeveloper = [], alsoLike = [], onSelectApp, renderAction, onDeveloper, onShare, currency = "INR", locale = "en-IN", headingLevel = 2, contained, className }: AppListingProps) {
  const H = `h${headingLevel}` as "h2";
  const S = `h${Math.min(6, headingLevel + 1)}` as "h3";
  const R = `h${Math.min(6, headingLevel + 2)}` as "h4";
  const id = useId();
  const kinds = [...new Set((app.screenshots ?? []).map((s) => s.kind ?? "phone"))];
  const [kindPick, setKind] = useState<"phone" | "tablet">(kinds[0] ?? "phone");
  const kind = kinds.includes(kindPick) ? kindPick : (kinds[0] ?? "phone");
  const shots = (app.screenshots ?? []).filter((s) => (s.kind ?? "phone") === kind);
  const [history, setHistory] = useState(false);
  const [writing, setWriting] = useState(false);
  const [tapRating, setTapRating] = useState(0);
  const [mine, setMine] = useState<StoreReview[]>([]);
  const allReviews = [...mine, ...reviews];
  const versions = app.versions ?? [];
  const latest = versions[0];
  const rank = rankText(app);
  const langs = app.languages ?? [];
  const isGame = app.kind === "game";
  const sec = (k: string) => `${id}-${k}`;
  const getBtn = <GetButton state={getState} progress={progress} appName={app.name} price={app.price} currency={currency} locale={locale} inAppPurchases={app.inAppPurchases} onAction={onGetAction} variant="filled" openLabel={isGame ? "Play" : "Open"} />;

  return (
    <article className={cx("lkm-listing", className)} aria-labelledby={`${id}-name`}>
      <header className="lkm-listing__head">
        <AppIcon app={app} size={118} eager />
        <div className="lkm-listing__id">
          <H id={`${id}-name`} className="lkm-listing__name">{app.name}</H>
          {app.subtitle && <p className="lkm-listing__sub">{app.subtitle}</p>}
          {app.developer && (onDeveloper ? (
            <button type="button" className="lkm-listing__dev" onClick={() => onDeveloper(app.developer!)}>
              {app.developer}<span className="lk-sr-only">, developer: see all their apps</span>
            </button>
          ) : <p className="lkm-listing__dev" data-plain="">{app.developer}</p>)}
          <div className="lkm-listing__acts">
            {getBtn}
            {onShare && (
              <button type="button" className="lkm-iconround" aria-label={`Share ${app.name}`} onClick={() => onShare(app)}>
                <MediaIcon name="share" size={20} />
              </button>
            )}
          </div>
        </div>
      </header>

      <dl className="lkm-info" aria-label={`About ${app.name}`}>
        <div>
          <dt>{app.ratingCount ? `${compactCount(app.ratingCount, locale)} Ratings` : "Ratings"}</dt>
          <dd>
            {app.ratingCount && app.rating != null ? (
              <>
                <strong aria-hidden="true">{ratingText(app.rating, locale)}</strong>
                <Stars value={app.rating} size={11} />
                <span className="lk-sr-only">{ratingText(app.rating, locale)} out of 5 from {fullNumber(app.ratingCount, locale)} ratings</span>
              </>
            ) : (
              <span className="lkm-info__small">Not enough ratings</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Age</dt>
          <dd><strong>{app.age ?? "–"}</strong><span className="lkm-info__small">Years old</span></dd>
        </div>
        {rank && (
          <div>
            <dt>Chart</dt>
            <dd><strong>#{app.rank}</strong><span className="lkm-info__small">{app.category}</span></dd>
          </div>
        )}
        {app.developer && (
          <div>
            <dt>{isGame ? "Studio" : "Developer"}</dt>
            <dd><MediaIcon name="user" size={22} /><span className="lkm-info__small">{app.developer}</span></dd>
          </div>
        )}
        <div>
          <dt>Language</dt>
          <dd>
            <strong>{langs[0]?.slice(0, 2).toUpperCase() ?? "–"}</strong>
            <span className="lkm-info__small">{langs.length > 1 ? `+ ${langs.length - 1} more` : langs[0] ?? "Not listed"}</span>
          </dd>
        </div>
        <div>
          <dt>Size</dt>
          <dd><strong>{app.size != null ? sizeText(app.size, locale).split(/\s/)[0] : "–"}</strong><span className="lkm-info__small">{app.size != null ? sizeText(app.size, locale).split(/\s/).slice(1).join(" ") : "Unknown"}</span></dd>
        </div>
      </dl>

      {app.compatibility?.length ? (
        <ul className="lkm-compat" aria-label="Works on">
          {app.compatibility.map((c) => (
            <li key={c}>
              <MediaIcon name={/tv/i.test(c) ? "tv" : /tablet/i.test(c) ? "tablet" : /laptop|desktop|computer/i.test(c) ? "laptop" : /console|controller/i.test(c) ? "gamepad" : "phone"} size={16} />
              {c}
            </li>
          ))}
        </ul>
      ) : null}

      <section className="lkm-sec" aria-labelledby={sec("shots")}>
        <div className="lkm-sec__row">
          <S id={sec("shots")} className="lkm-sec__h">Preview</S>
          {kinds.length > 1 && <SegmentedControl size="sm" aria-label="Screenshots for" value={kind} onValueChange={setKind} options={kinds.map((k) => ({ value: k, label: k === "phone" ? "Phone" : "Tablet" }))} />}
        </div>
        <ScreenshotGallery shots={shots} appName={app.name} contained={contained} />
      </section>

      {app.description && (
        <section className="lkm-sec" aria-labelledby={sec("desc")}>
          <S id={sec("desc")} className="lk-sr-only">Description</S>
          <ExpandableText text={app.description} lines={3} />
        </section>
      )}

      <section className="lkm-sec" aria-labelledby={sec("new")}>
        <div className="lkm-sec__row">
          <S id={sec("new")} className="lkm-sec__h">What’s New</S>
          {versions.length > 1 && (
            <button type="button" className="lkm-seeall" aria-expanded={history} aria-controls={sec("hist")} onClick={() => setHistory((h) => !h)}>
              {history ? "Hide Version History" : "Version History"}
            </button>
          )}
        </div>
        {latest ? (
          <>
            <p className="lkm-ver__meta"><span>Version {latest.version}</span><span>{longDate(latest.date, locale)}</span></p>
            <ExpandableText text={latest.notes} lines={3} moreLabel="of the release notes" />
          </>
        ) : (
          <p className="lkm-muted">No release notes yet.</p>
        )}
        {history && (
          <ol id={sec("hist")} className="lkm-ver__list" aria-label="Version history">
            {versions.slice(1).map((v) => (
              <li key={v.version}>
                <p className="lkm-ver__meta"><span>{v.version}</span><span>{longDate(v.date, locale)}</span></p>
                <p className="lkm-ver__notes">{v.notes}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="lkm-sec" aria-labelledby={sec("rr")}>
        <div className="lkm-sec__row">
          <S id={sec("rr")} className="lkm-sec__h">Ratings &amp; Reviews</S>
        </div>
        <StoreRatings average={app.rating} count={app.ratingCount} distribution={app.ratingDist} locale={locale} />
        {onSubmitReview && (
          <div className="lkm-tap">
            <span className="lkm-tap__l" aria-hidden="true">Tap to Rate:</span>
            <StarRatingInput
              value={tapRating}
              size={26}
              label={`Tap to rate ${app.name}`}
              onValueChange={(v) => {
                setTapRating(v);
                setWriting(true);
              }}
            />
            <button type="button" className="lkm-seeall" onClick={() => setWriting(true)}>
              <MediaIcon name="pencil" size={16} /> Write a Review
            </button>
          </div>
        )}
        {allReviews.length ? (
          <ul className="lkm-reviews" aria-label={`Reviews of ${app.name}`}>
            {allReviews.map((r) => (
              <li key={r.id}>
                <StoreReviewCard review={r} locale={locale} headingLevel={Math.min(5, headingLevel + 2) as 4} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="lkm-muted">No reviews yet. Be the first to write one.</p>
        )}
        {onSubmitReview && (
          <WriteReviewSheet
            open={writing}
            onOpenChange={setWriting}
            appName={app.name}
            initialRating={tapRating}
            contained={contained}
            onSubmit={(d) => {
              setMine((m) => [{ id: `mine-${m.length}`, rating: d.rating, title: d.title || `${d.rating} ${d.rating === 1 ? "star" : "stars"}`, body: d.body || "(No text.)", author: "You", date: Date.now() }, ...m]);
              onSubmitReview(d);
            }}
          />
        )}
      </section>

      <section className="lkm-sec" aria-labelledby={sec("priv")}>
        <S id={sec("priv")} className="lkm-sec__h">App Privacy</S>
        {app.privacy && (app.privacy.tracking?.length || app.privacy.linked?.length || app.privacy.notLinked?.length) ? (
          <>
            <p className="lkm-muted">The developer indicated that the app’s privacy practices may include handling of data as described below. These labels are provided by the developer and have not been verified.</p>
            <ul className="lkm-priv">
              {PRIVACY.filter((p) => app.privacy?.[p.k]?.length).map((p) => (
                <li key={p.k} className="lkm-priv__card" data-k={p.k}>
                  <MediaIcon name={p.icon} size={28} />
                  <R className="lkm-priv__t">{p.title}</R>
                  <p className="lkm-priv__x">{p.text}</p>
                  <ul className="lkm-priv__list">
                    {app.privacy![p.k]!.map((c) => <li key={c}>{c}</li>)}
                  </ul>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="lkm-muted">The developer has not provided details about its privacy practices yet.</p>
        )}
      </section>

      {app.purchases?.length ? (
        <section className="lkm-sec" aria-labelledby={sec("iap")}>
          <S id={sec("iap")} className="lkm-sec__h">In‑App Purchases</S>
          <ul className="lkm-iap">
            {app.purchases.map((p) => (
              <li key={p.name}><span>{p.name}</span><span>{priceText(p.price, currency, locale)}</span></li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="lkm-sec" aria-labelledby={sec("info")}>
        <S id={sec("info")} className="lkm-sec__h">Information</S>
        <dl className="lkm-facts">
          {app.developer && <div><dt>Provider</dt><dd>{app.developer}</dd></div>}
          <div><dt>Size</dt><dd>{sizeText(app.size, locale)}</dd></div>
          {app.category && <div><dt>Category</dt><dd>{app.category}</dd></div>}
          {app.compatibility?.length ? <div><dt>Compatibility</dt><dd>{app.compatibility.join(", ")}</dd></div> : null}
          {langs.length ? <div><dt>Languages</dt><dd>{langs.join(", ")}</dd></div> : null}
          <div><dt>Age Rating</dt><dd>{app.age ?? "Not rated"}</dd></div>
          <div><dt>Price</dt><dd>{priceText(app.price, currency, locale)}{app.inAppPurchases ? " · offers in‑app purchases" : ""}</dd></div>
          {app.copyright && <div><dt>Copyright</dt><dd>{app.copyright}</dd></div>}
        </dl>
      </section>

      {moreByDeveloper.length > 0 && <AppShelf title={`More by ${app.developer ?? "this developer"}`} apps={moreByDeveloper} onSelect={onSelectApp} renderAction={renderAction} rows={2} headingLevel={Math.min(4, headingLevel + 1) as 3} currency={currency} locale={locale} />}
      {alsoLike.length > 0 && <AppShelf title="You Might Also Like" apps={alsoLike} onSelect={onSelectApp} renderAction={renderAction} rows={2} headingLevel={Math.min(4, headingLevel + 1) as 3} currency={currency} locale={locale} />}
    </article>
  );
}
