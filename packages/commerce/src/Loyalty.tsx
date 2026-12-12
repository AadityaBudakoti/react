import { useEffect, useId, useRef, useState } from "react";
import { BottomSheet, Button, Checkbox, cx, useReducedMotion } from "@aadi-ui/react";
import { Pressable } from "@aadi-ui/social";
import { useShop } from "./money";
import type { Money } from "./money";
import { ShopIcon } from "./icons";
import { ProductCard } from "./Product";
import type { Product } from "./Product";
import "./loyalty.css";

/* ================================================================== coins */

export interface CoinBalanceProps {
  /** Coin balance; digits roll when it changes. */
  count: number;
  /** "coins", "points", "credits". */
  unit?: string;
  /** Worth in money (shown as "= ₹120"). */
  worth?: Money;
  /** Chip size. Default "md". */
  size?: "sm" | "md";
  /** Makes the chip a button and is called by it. */
  onClick?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Rolling digits: each digit is a 0–9 column that slides to its value, so a balance
 * change reads like an odometer. Visual only (aria-hidden); the caller supplies the
 * spoken text. Columns are keyed from the right so 999 → 1,000 rolls naturally.
 */
function RollingNumber({ text, still }: { text: string; still: boolean }) {
  const chars = [...text];
  return (
    <span className="lkc-roll" aria-hidden="true" data-still={still || undefined}>
      {chars.map((c, i) => {
        const key = chars.length - i;
        const d = c >= "0" && c <= "9" ? +c : -1;
        return d < 0 ? (
          <span key={`s${key}`} className="lkc-roll__sep">
            {c}
          </span>
        ) : (
          <span key={`d${key}`} className="lkc-roll__col">
            {/* The 0–9 strip is drawn by CSS so it never ends up in copied or found text. */}
            <span className="lkc-roll__strip" style={{ ["--d" as string]: d }} />
          </span>
        );
      })}
    </span>
  );
}

/**
 * A brass coin token with the balance beside it on a small frosted plate. When the
 * count changes the digits roll, the coin turns over once, and a "+40" / "−500" chip
 * floats off. Reduced Motion: the number just changes.
 */
export function CoinBalance({ count, unit = "coins", worth, size = "md", onClick, className }: CoinBalanceProps) {
  const shop = useShop(worth?.currency);
  const reduced = useReducedMotion();
  const prev = useRef(count);
  const [delta, setDelta] = useState<{ n: number; key: number } | null>(null);
  // Last turn of the coin; kept after the chip fades so the token isn't remounted again.
  const [turn, setTurn] = useState<{ dir: "up" | "down"; key: number } | null>(null);
  useEffect(() => {
    const d = count - prev.current;
    prev.current = count;
    if (d === 0 || reduced) return;
    const key = Date.now();
    setDelta({ n: d, key });
    setTurn({ dir: d > 0 ? "up" : "down", key });
    const t = setTimeout(() => setDelta(null), 1100);
    return () => clearTimeout(t);
  }, [count, reduced]);
  const n = shop.number(count);
  const inner = (
    <>
      <span key={`t${turn?.key ?? 0}`} className="lkc-coin__token" data-turn={turn?.dir} aria-hidden="true">
        <ShopIcon name="coin" size={size === "sm" ? 12 : 15} strokeWidth={2.2} />
      </span>
      <span className="lkc-coin__n">
        <RollingNumber text={n} still={reduced} />
        <span className="lk-sr-only">{n}</span>
      </span>
      <span className="lkc-coin__unit">{unit}</span>
      {worth && <span className="lkc-coin__worth">= {shop.format(worth)}</span>}
      {delta && (
        <span key={`d${delta.key}`} className="lkc-coin__delta" data-dir={delta.n > 0 ? "up" : "down"} aria-hidden="true">
          {delta.n > 0 ? "+" : "−"}
          {shop.number(Math.abs(delta.n))}
        </span>
      )}
    </>
  );
  return onClick ? (
    <button type="button" className={cx("lkc-coin", className)} data-size={size} onClick={onClick}>
      {inner}
    </button>
  ) : (
    <span className={cx("lkc-coin", className)} data-size={size}>
      {inner}
    </span>
  );
}

/* ================================================================== wallet */

export interface WalletEntry {
  id: string;
  label: string;
  /** "Today", "3 Dec". */
  date: string;
  /** Positive = money in, negative = money out. */
  amount: Money;
}

export interface WalletCardProps {
  /** "Store wallet", "Gift card balance". */
  title?: string;
  /** Wallet balance. */
  balance: Money;
  /** Coins to show alongside: count, unit and what they are worth. */
  coins?: { count: number; unit?: string; worth?: Money };
  /** "₹50 expires on 31 Dec". */
  expiring?: { amount: Money; date: string };
  /** Recent transactions. */
  history?: WalletEntry[];
  /** Shows Add money and is called by it. */
  onAddMoney?: () => void;
  /** Shows Redeem and is called by it. */
  onRedeem?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Wallet: balance up front (tabular, large), coins, what expires soon, and recent activity with signed amounts. */
export function WalletCard({ title = "Wallet", balance, coins, expiring, history = [], onAddMoney, onRedeem, className }: WalletCardProps) {
  const shop = useShop(balance.currency);
  const id = useId();
  return (
    <section className={cx("lkc-wallet", className)} aria-labelledby={id}>
      <div className="lkc-wallet__card">
        <p className="lkc-wallet__title" id={id}>
          <ShopIcon name="wallet" size={16} strokeWidth={2.2} /> {title}
        </p>
        <p className="lkc-wallet__balance">
          <span className="lk-sr-only">Balance </span>
          {shop.format(balance)}
        </p>
        {coins && <CoinBalance count={coins.count} unit={coins.unit} worth={coins.worth} size="sm" />}
        {expiring && (
          <p className="lkc-wallet__exp">
            <ShopIcon name="clock" size={13} strokeWidth={2.2} /> {shop.format(expiring.amount)} expires on {expiring.date}
          </p>
        )}
        {(onAddMoney || onRedeem) && (
          <div className="lkc-wallet__actions">
            {onAddMoney && (
              <Button variant="glass" size="sm" onClick={onAddMoney}>
                Add money
              </Button>
            )}
            {onRedeem && (
              <Button variant="glass" size="sm" onClick={onRedeem}>
                Redeem coins
              </Button>
            )}
          </div>
        )}
      </div>
      {history.length > 0 && (
        <ul className="lkc-wallet__history" aria-label="Recent activity">
          {history.map((h) => {
            const inn = h.amount.amount >= 0;
            return (
              <li key={h.id} className="lkc-wallet__row">
                <span className="lkc-wallet__icon" data-in={inn || undefined} aria-hidden="true">
                  <ShopIcon name={inn ? "arrowUp" : "bag"} size={14} strokeWidth={2.2} style={inn ? { transform: "rotate(180deg)" } : undefined} />
                </span>
                <span className="lkc-wallet__label">
                  {h.label}
                  <span className="lkc-wallet__date">{h.date}</span>
                </span>
                <span className="lkc-wallet__amt" data-in={inn || undefined}>
                  <span className="lk-sr-only">{inn ? "Added " : "Spent "}</span>
                  {shop.format({ ...h.amount, amount: Math.abs(h.amount.amount) }, { signed: false }).replace(/^/, inn ? "+" : "−")}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ================================================================== buy again */

export interface BuyAgainShelfProps {
  /** Products bought before. */
  products: Product[];
  /** Quantity in the cart per product id. */
  quantities: Record<string, number>;
  /** Called with the new quantity, the product and the image (for fly-to-cart). */
  onQuantityChange: (q: number, p: Product, from: HTMLElement | null) => void;
  /** Heading. Default "Buy again". */
  title?: string;
  /** "Ordered 3 times". */
  note?: (p: Product) => string | undefined;
  /** Shows See all and is called by it. */
  onSeeAll?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** One-tap reorder row: a scrollable shelf of compact tiles with "+ Add", scroll buttons for pointer users. */
export function BuyAgainShelf({ products, quantities, onQuantityChange, title = "Buy again", note, onSeeAll, className }: BuyAgainShelfProps) {
  const rail = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();
  const id = useId();
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = () => {
    const r = rail.current;
    if (!r) return;
    const x = Math.abs(r.scrollLeft);
    setEdge({ start: x < 4, end: x + r.clientWidth >= r.scrollWidth - 4 });
  };
  useEffect(update, [products.length]);
  const scrollBy = (dir: 1 | -1) => {
    const r = rail.current;
    if (!r) return;
    const rtl = getComputedStyle(r).direction === "rtl";
    r.scrollBy({ left: dir * (rtl ? -1 : 1) * r.clientWidth * 0.8, behavior: reduced ? "auto" : "smooth" });
  };
  return (
    <section className={cx("lkc-shelf", className)} aria-labelledby={id}>
      <div className="lkc-shelf__head">
        <h3 className="lkc-shelf__title" id={id}>
          <ShopIcon name="refresh" size={18} strokeWidth={2.2} /> {title}
        </h3>
        <span className="lkc-shelf__nav">
          <Pressable className="lkc-shelf__arrow" aria-label="Scroll back" disabled={edge.start} onClick={() => scrollBy(-1)}>
            <ShopIcon name="chevronLeft" size={18} strokeWidth={2.4} />
          </Pressable>
          <Pressable className="lkc-shelf__arrow" aria-label="Scroll forward" disabled={edge.end} onClick={() => scrollBy(1)}>
            <ShopIcon name="chevronRight" size={18} strokeWidth={2.4} />
          </Pressable>
          {onSeeAll && (
            <button type="button" className="lkc-textbtn" onClick={onSeeAll}>
              See all
            </button>
          )}
        </span>
      </div>
      <ul ref={rail} className="lkc-shelf__rail" onScroll={update} aria-labelledby={id}>
        {products.map((p) => (
          <li key={p.id} className="lkc-shelf__item">
            <ProductCard product={p} variant="compact" quantity={quantities[p.id] ?? 0} onQuantityChange={onQuantityChange} headingLevel={4} />
            {note?.(p) && <span className="lkc-shelf__note">{note(p)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ================================================================== wishlists */

export interface WishList {
  id: string;
  name: string;
  items: Product[];
  shared?: boolean;
}

export interface WishlistCollectionsProps {
  /** The wishlists (collage covers from their items). */
  lists: WishList[];
  /** Called when a list is opened. */
  onOpen: (l: WishList) => void;
  /** Called with the name of a new list. */
  onCreate: (name: string) => void;
  /** Shows Share on each list and is called by it. */
  onShare?: (l: WishList) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Named wishlists as 2×2 photo collages, with "New list" (named in a sheet) and Share. */
export function WishlistCollections({ lists, onOpen, onCreate, onShare, className }: WishlistCollectionsProps) {
  const [creating, setCreating] = useState(false);
  return (
    <div className={cx("lkc-lists", className)}>
      <ul className="lkc-lists__grid" aria-label="Wishlists">
        {lists.map((l) => (
          <li key={l.id} className="lkc-list">
            <button type="button" className="lkc-list__open" onClick={() => onOpen(l)}>
              <span className="lkc-list__collage" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (l.items[i] ? <img key={i} src={l.items[i]!.image} alt="" loading="lazy" decoding="async" /> : <span key={i} className="lkc-list__empty" />))}
              </span>
              <span className="lkc-list__name">{l.name}</span>
              <span className="lkc-list__count">
                {l.items.length} {l.items.length === 1 ? "item" : "items"}
                {l.shared ? " · Shared" : ""}
              </span>
            </button>
            {onShare && (
              <Pressable className="lkc-list__share" aria-label={`Share ${l.name}`} onClick={() => onShare(l)}>
                <ShopIcon name="share" size={16} strokeWidth={2.2} />
              </Pressable>
            )}
          </li>
        ))}
        <li className="lkc-list">
          <button type="button" className="lkc-list__new" onClick={() => setCreating(true)}>
            <span className="lkc-list__plus" aria-hidden="true">
              <ShopIcon name="plus" size={26} strokeWidth={2} />
            </span>
            New list
          </button>
        </li>
      </ul>
      <NewListSheet open={creating} onOpenChange={setCreating} onCreate={onCreate} existing={lists.map((l) => l.name)} />
    </div>
  );
}

function NewListSheet({ open, onOpenChange, onCreate, existing }: { open: boolean; onOpenChange: (o: boolean) => void; onCreate: (name: string) => void; existing: string[] }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const id = useId();
  useEffect(() => {
    if (open) (setName(""), setErr(""));
  }, [open]);
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="New list" detents={[0.4]} contained>
      <form
        className="lkc-newlist"
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (!n) return setErr("Give the list a name");
          if (existing.some((x) => x.toLowerCase() === n.toLowerCase())) return setErr("You already have a list with that name");
          onCreate(n);
          onOpenChange(false);
        }}
      >
        <div className="lkc-field" data-error={err ? "" : undefined}>
          <label htmlFor={id} className="lkc-field__label">
            List name
          </label>
          <input id={id} className="lkc-field__input" value={name} onChange={(e) => (setName(e.target.value), setErr(""))} maxLength={40} placeholder="e.g. Diwali gifts" data-autofocus="" aria-invalid={err ? true : undefined} aria-describedby={err ? `${id}-e` : undefined} />
          {err && (
            <span id={`${id}-e`} className="lkc-field__error" role="alert">
              {err}
            </span>
          )}
        </div>
        <Button type="submit" variant="filled" size="lg">
          Create list
        </Button>
      </form>
    </BottomSheet>
  );
}

export interface SaveToListSheetProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (o: boolean) => void;
  /** The product being saved. */
  product: Product | null;
  /** Your lists, each a checkbox. */
  lists: WishList[];
  /** Which lists contain the product. */
  inLists: string[];
  /** Called when the product is added to (true) or removed from (false) a list. */
  onToggle: (listId: string, on: boolean) => void;
  /** Called with the name of a new list. */
  onCreate: (name: string) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** "Save to…" after tapping the heart: tick one or more lists, or start a new one. */
export function SaveToListSheet({ open, onOpenChange, product, lists, inLists, onToggle, onCreate, className }: SaveToListSheetProps) {
  const [creating, setCreating] = useState(false);
  return (
    <>
      <BottomSheet className={className} open={open && !creating} onOpenChange={onOpenChange} title="Save to list" detents={[0.5]} contained>
        <div className="lkc-savelist">
          {product && (
            <p className="lkc-savelist__product">
              <img src={product.image} alt="" loading="lazy" decoding="async" /> {product.title}
            </p>
          )}
          {lists.map((l) => (
            <Checkbox key={l.id} checked={inLists.includes(l.id)} onCheckedChange={(c) => onToggle(l.id, c)} description={`${l.items.length} items`}>
              {l.name}
            </Checkbox>
          ))}
          <button type="button" className="lkc-addrs__add" onClick={() => setCreating(true)}>
            <ShopIcon name="plus" size={18} strokeWidth={2.2} /> New list
          </button>
        </div>
      </BottomSheet>
      <NewListSheet open={creating} onOpenChange={setCreating} onCreate={onCreate} existing={lists.map((l) => l.name)} />
    </>
  );
}

