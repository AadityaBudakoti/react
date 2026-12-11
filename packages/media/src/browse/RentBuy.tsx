/**
 * RentBuy: rent or buy a title in HD or 4K with locale-aware prices, rental terms and a confirm
 * sheet with a clear summary. No payment entry: the confirm step calls `onConfirm` and the app
 * charges the account's saved method.
 */
import { useId, useState } from "react";
import { BottomSheet, SegmentedControl, cx, useControllableState } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, formatPrice, useAnnouncer, type BrowseTitle } from "./shared";

/** Picture quality on offer. */
export type RentQuality = "HD" | "4K";
/** Rent or buy. */
export type RentKind = "rent" | "buy";
/** Prices in major units ("149" = ₹149) per kind and quality. Leave one out when it isn't offered. */
export interface RentBuyPrices {
  /** Rental prices. */
  rent?: Partial<Record<RentQuality, number>>;
  /** Purchase prices. */
  buy?: Partial<Record<RentQuality, number>>;
}
/** What was confirmed. */
export interface RentBuyChoice {
  /** Rent or buy. */
  kind: RentKind;
  /** Quality. */
  quality: RentQuality;
  /** Price in major units. */
  price: number;
  /** Currency code. */
  currency: string;
}

/** Props for `RentBuy`. */
export interface RentBuyProps {
  /** The title (name and art in the summary). */
  title: BrowseTitle;
  /** Prices. */
  prices: RentBuyPrices;
  /** ISO currency. Default "INR". */
  currency?: string;
  /** Locale for numbers and dates. Default "en-IN". */
  locale?: string;
  /** Quality (controlled). */
  quality?: RentQuality;
  /** Initial quality when uncontrolled. Default "HD". */
  defaultQuality?: RentQuality;
  /** Called with the new quality. */
  onQualityChange?: (q: RentQuality) => void;
  /** Rental terms shown under the options and in the summary. */
  rentalTerms?: string;
  /** Tax line in the summary. Default by currency ("Inclusive of all taxes" for INR, "Incl. VAT" for EUR, "Plus applicable tax" otherwise). */
  taxNote?: string;
  /** Called on Confirm. Return a promise to show "Confirming…" until it settles; reject to show an error. */
  onConfirm?: (choice: RentBuyChoice) => void | Promise<void>;
  /** Already rented or bought: shows that instead of the options. */
  owned?: { kind: RentKind; quality: RentQuality; note?: string } | null;
  /** Put the confirm sheet in the nearest positioned ancestor (phone frames). */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const taxFor = (c: string) => (c === "INR" ? "Inclusive of all taxes" : c === "EUR" ? "Incl. VAT" : "Plus applicable tax");

/**
 * Rent / Buy option buttons with the quality switch (the kit's SegmentedControl) and terms. A
 * missing price shows "Not available in 4K". Confirm opens a sheet (the kit's BottomSheet) with
 * the title, what you get, the price and the total, then Confirm / Cancel.
 */
export function RentBuy({ title, prices, currency = "INR", locale = "en-IN", quality, defaultQuality = "HD", onQualityChange, rentalTerms = "You have 30 days to start watching and 48 hours to finish once you start.", taxNote, onConfirm, owned, contained, className }: RentBuyProps) {
  const [q, setQ] = useControllableState<RentQuality>(quality, defaultQuality, onQualityChange, "RentBuy");
  const [pick, setPick] = useState<RentKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, say] = useAnnouncer();
  const termsId = useId();
  const fmt = (n: number) => formatPrice(n, currency, locale);
  const has4k = prices.rent?.["4K"] != null || prices.buy?.["4K"] != null;
  const kindName = (k: RentKind) => (k === "rent" ? "Rent" : "Buy");

  if (owned) {
    return (
      <div className={cx("lkm-rb", className)} data-owned="">
        <p className="lkm-rb__owned">
          <MediaIcon name="check" size={20} />
          <span>
            {owned.kind === "rent" ? "Rented" : "Purchased"} in {owned.quality}
            {owned.note ? ` · ${owned.note}` : ""}
          </span>
        </p>
        <Announcer message={msg} />
      </div>
    );
  }
  const price = pick ? prices[pick]?.[q] : undefined;
  const confirm = async () => {
    if (!pick || price == null) return;
    setErr("");
    setBusy(true);
    try {
      await onConfirm?.({ kind: pick, quality: q, price, currency });
      setPick(null);
      say(`${pick === "rent" ? "Rented" : "Bought"} ${title.title} in ${q} for ${fmt(price)}`);
    } catch (e) {
      setErr((e as Error)?.message || "Something went wrong. You haven’t been charged.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={cx("lkm-rb", className)}>
      {has4k && (
        <SegmentedControl
          size="sm"
          aria-label="Quality"
          value={q}
          onValueChange={(v) => setQ(v as RentQuality)}
          options={[
            { value: "HD", label: "HD" },
            { value: "4K", label: "4K" },
          ]}
        />
      )}
      <div className="lkm-rb__opts">
        {(["rent", "buy"] as const).map((k) => {
          const p = prices[k]?.[q];
          if (prices[k] == null) return null;
          return (
            <button key={k} type="button" className="lkm-rb__opt" data-kind={k} disabled={p == null} aria-describedby={k === "rent" ? termsId : undefined} onClick={() => setPick(k)}>
              <span className="lkm-rb__k">{kindName(k)}</span>
              <span className="lkm-rb__p">{p != null ? fmt(p) : `Not available in ${q}`}</span>
              <span className="lkm-rb__q">{q}</span>
            </button>
          );
        })}
      </div>
      {prices.rent && (
        <p id={termsId} className="lkm-rb__terms">
          {rentalTerms}
        </p>
      )}
      <BottomSheet contained={contained} open={pick != null} onOpenChange={(o) => !o && !busy && setPick(null)} title={pick ? `${kindName(pick)} ${title.title}` : "Confirm"} detents={[0.62]} className="lkm-rb__sheet">
        {pick && price != null && (
          <div className="lkm-rb__sum">
            <dl className="lkm-rb__dl">
              <dt>Title</dt>
              <dd>{title.title}</dd>
              <dt>{pick === "rent" ? "Rental" : "Purchase"}</dt>
              <dd>{q}{pick === "buy" ? " · yours to keep" : ""}</dd>
              <dt>Price</dt>
              <dd>{fmt(price)}</dd>
              <dt className="lkm-rb__total">Total</dt>
              <dd className="lkm-rb__total" data-testid="rb-total">{fmt(price)}</dd>
            </dl>
            <p className="lkm-rb__fine">{taxNote ?? taxFor(currency)}. Charged to the payment method on your account.</p>
            {pick === "rent" && <p className="lkm-rb__fine">{rentalTerms}</p>}
            {err && (
              <p className="lkm-rb__err" role="alert">
                <MediaIcon name="alert" size={18} /> {err}
              </p>
            )}
            <div className="lkm-rb__btns">
              <button type="button" className="lkm-btn" data-kind="accent" data-autofocus="" disabled={busy} aria-busy={busy || undefined} onClick={() => void confirm()}>
                {busy ? "Confirming…" : `Confirm ${pick === "rent" ? "rental" : "purchase"} · ${fmt(price)}`}
              </button>
              <button type="button" className="lkm-btn" data-kind="plain" disabled={busy} onClick={() => setPick(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
      <Announcer message={msg} />
    </div>
  );
}
