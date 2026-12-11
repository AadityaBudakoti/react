/** Demo only: batch 5c (loyalty, lists, compare, stores, scan, reviews, quotes, 3D). Everything is made up. */
import { useEffect, useMemo, useState } from "react";
import { Button, useReducedMotion, useToast } from "@aadi-ui/react";
import {
  AppointmentPicker,
  BuyAgainShelf,
  CoinBalance,
  CompareTable,
  ProductCard,
  QuoteCard,
  RatingSummary,
  ReviewCard,
  SaveToListSheet,
  ScanButton,
  Scanner,
  StorePicker,
  WalletCard,
  WishlistCollections,
  money,
  useShop,
  type CompareAttribute,
  type Currency,
  type Market,
  type Money,
  type Product,
  type Review,
  type Store,
  type WishList,
} from "@aadi-ui/commerce";
import { CartDrop3D, GlassCard3D, ProductSpin3D } from "@aadi-ui/react-three";
import { Phone } from "./SocialDemo";
import { Checks, Section } from "./pv-ui";
import { productsFor } from "./shop-model";
import { boxFaces } from "./shop-art";

const M = (major: number, c: Currency): Money => money(major, c);
const BY: Record<Currency, number> = { INR: 1, USD: 0.012, EUR: 0.011 };
/** Demo amounts: a round number in each currency (not a real FX conversion). */
const amt = (inr: number, c: Currency) => M(c === "INR" ? inr : Math.max(1, Math.round(inr * BY[c])), c);

/* ---------------------------------------------------------------- phone 1: rewards and lists */
function Rewards({ currency }: { currency: Currency }) {
  const { toast } = useToast();
  const shop = useShop();
  const ps = useMemo(() => productsFor(currency), [currency]);
  const again = useMemo(() => ps.filter((p) => ["milk", "bread", "eggs", "curd", "juice", "apple"].includes(p.id)), [ps]);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [lists, setLists] = useState<WishList[]>(() => [
    { id: "w1", name: "Birthday ideas", items: ps.filter((p) => ["headphones", "watch", "lipstick"].includes(p.id)) },
    { id: "w2", name: "Running", items: ps.filter((p) => ["sneaker", "tee"].includes(p.id)), shared: true },
    { id: "w3", name: "Later", items: [] },
  ]);
  const [saving, setSaving] = useState<Product | null>(null);
  const [coins, setCoins] = useState(1240);
  const [checkedIn, setCheckedIn] = useState(false);
  const coinWorth = amt(Math.floor(coins / 10), currency);
  const create = (name: string) => {
    const l = { id: `w${Date.now()}`, name, items: [] };
    setLists((s) => [...s, l]);
    return l;
  };
  const serum = ps.find((p) => p.id === "serum")!;
  return (
    <div className="sd-app shp-app">
      <div className="sd-scroll shp-scroll">
        <div className="shp-row">
          <h2 className="shp-h">Rewards</h2>
          <span className="shp-coinpad">
            <CoinBalance
              count={coins}
              size="sm"
              worth={coinWorth}
              onClick={() => {
                if (checkedIn) return toast({ title: "Already checked in today. 10 coins = " + shop.format(amt(1, currency)) });
                setCheckedIn(true);
                setCoins((c) => c + 40);
                toast({ title: "Daily check-in: +40 coins" });
              }}
            />
          </span>
        </div>
        <div className="shp-padx shp-col">
          <WalletCard
            balance={amt(350, currency)}
            coins={{ count: coins, worth: coinWorth }}
            expiring={{ amount: amt(50, currency), date: "31 Dec" }}
            history={[
              { id: "1", label: "Refund for order A-1093", date: "28 Nov", amount: amt(400, currency) },
              { id: "2", label: "Paid for order Q-7781", date: "9 Dec", amount: { ...amt(150, currency), amount: -amt(150, currency).amount } },
              { id: "3", label: "Cashback", date: "2 Dec", amount: amt(100, currency) },
            ]}
            onAddMoney={() => toast({ title: "Add money: UI only" })}
            onRedeem={() => {
              if (coins < 500) return toast({ title: "You need 500 coins to redeem" });
              setCoins((c) => c - 500);
              toast({ title: "500 coins will be applied at checkout" });
            }}
          />
        </div>
        <BuyAgainShelf
          products={again}
          quantities={qty}
          note={(p) => (p.id === "milk" ? "Every 3 days" : p.id === "bread" ? "Last: 2 days ago" : undefined)}
          onQuantityChange={(q, p) => setQty((s) => ({ ...s, [p.id]: q }))}
          onSeeAll={() => toast({ title: "All past items" })}
        />
        <div className="shp-padx shp-col">
          <WishlistCollections lists={lists} onOpen={(l) => toast({ title: `${l.name}: ${l.items.length} items` })} onCreate={(n) => (create(n), toast({ title: `Made “${n}”` }))} onShare={(l) => toast({ title: `Share link for “${l.name}” copied` })} />
          <h3 className="shp-h3">Save for later</h3>
          <ProductCard product={serum} variant="row" onSavedChange={() => setSaving(serum)} saved={lists.some((l) => l.items.some((i) => i.id === serum.id))} />
        </div>
      </div>
      <SaveToListSheet
        open={saving != null}
        onOpenChange={(o) => !o && setSaving(null)}
        product={saving}
        lists={lists}
        inLists={saving ? lists.filter((l) => l.items.some((i) => i.id === saving.id)).map((l) => l.id) : []}
        onToggle={(id, on) => setLists((s) => s.map((l) => (l.id !== id || !saving ? l : { ...l, items: on ? [...l.items, saving] : l.items.filter((i) => i.id !== saving.id) })))}
        onCreate={(n) => {
          const l = create(n);
          if (saving) setLists((s) => s.map((x) => (x.id === l.id ? { ...x, items: [saving] } : x)));
        }}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- phone 2: compare and reviews */
const REVIEWS: Review[] = [
  { id: "r1", author: "Priya M.", rating: 5, title: "Quiet flights at last", body: "The noise cancelling is excellent on planes and in the metro. Comfortable for 4–5 hours; the case is compact.", date: "2 Dec 2026", verified: true, variant: "Black", helpful: 214 },
  { id: "r2", author: "Daniel K.", rating: 3, title: "Great sound, tight fit", body: "Sound is warm and detailed, but they clamp a bit on a big head. Loosened up after a week. Call quality is only okay outdoors.", date: "18 Nov 2026", verified: true, variant: "Silver", helpful: 41 },
  { id: "r3", author: "Anonymous", rating: 1, body: "Left cup stopped charging after a month. Replacement came quickly though.", date: "3 Nov 2026", helpful: 7 },
];

function Compare({ currency }: { currency: Currency }) {
  const { toast } = useToast();
  const shop = useShop();
  const all = useMemo(() => productsFor(currency, ["headphones", "watch", "phone"]), [currency]);
  const [ids, setIds] = useState(["headphones", "watch", "phone"]);
  const ps = all.filter((p) => ids.includes(p.id));
  const [helpful, setHelpful] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<number | null>(null);
  const attrs: CompareAttribute[] = [
    { id: "price", label: "Price", values: Object.fromEntries(all.map((p) => [p.id, shop.format(p.price)])), best: all.reduce((a, b) => (a.price.amount < b.price.amount ? a : b)).id },
    { id: "rating", label: "Rating", values: { headphones: "4.6 ★", watch: "4.2 ★", phone: "4.5 ★" }, best: "headphones" },
    { id: "battery", label: "Battery", values: { headphones: "40 h", watch: "2 days", phone: "1 day" }, best: "headphones" },
    { id: "water", label: "Water resistance", values: { headphones: "IPX4", watch: "5 ATM", phone: "IP68" } },
    { id: "wireless", label: "Wireless charging", values: { headphones: "No", watch: "Yes", phone: "Yes" } },
    { id: "warranty", label: "Warranty", values: { headphones: "1 year", watch: "1 year", phone: "1 year" } },
  ];
  return (
    <div className="sd-app shp-app">
      <div className="sd-scroll shp-scroll">
        <h2 className="shp-h">Compare</h2>
        {ps.length ? (
          <div className="shp-padx">
  <CompareTable products={ps} attributes={attrs} onRemove={(p) => (setIds((s) => s.filter((x) => x !== p.id)), toast({ title: `Removed ${p.title}` }))} />
          </div>
        ) : (
          <p className="shp-emptyline">
            Nothing to compare. <button type="button" className="lkc-textbtn" onClick={() => setIds(["headphones", "watch", "phone"])}>Put them back</button>
          </p>
        )}
        <h2 className="shp-h">Reviews</h2>
        <div className="shp-padx shp-col">
          <RatingSummary average={4.6} counts={[6102, 1840, 610, 238, 330]} onFilter={(s) => setFilter((f) => (f === s ? null : s))} active={filter} />
          {filter != null && (
            <p className="shp-note" role="status">
              Showing {filter}-star reviews.{" "}
              <button type="button" className="lkc-textbtn" onClick={() => setFilter(null)}>
                Show all
              </button>
            </p>
          )}
          {REVIEWS.filter((r) => filter == null || r.rating === filter).map((r) => (
            <ReviewCard key={r.id} review={r} helpful={helpful[r.id]} onHelpful={(on) => setHelpful((s) => ({ ...s, [r.id]: on }))} onReport={() => toast({ title: "Thanks. We’ll take a look." })} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- phone 3: store, scan, service */
const STORES: Record<Market, Store[]> = {
  IN: [
    { id: "a", name: "Rajpur Road", address: "88 Rajpur Road, Dehradun", distanceKm: 1.2, open: true, hours: "Open until 10 PM", stock: "in" },
    { id: "b", name: "Pacific Mall", address: "Jakhan, Dehradun", distanceKm: 4.8, open: true, hours: "Open until 9:30 PM", stock: "low" },
    { id: "c", name: "Clement Town", address: "Near ISBT, Dehradun", distanceKm: 7.1, open: false, hours: "Opens 10 AM", stock: "out" },
  ],
  US: [
    { id: "a", name: "Union Square", address: "170 O’Farrell St, San Francisco", distanceKm: 1.3, open: true, hours: "Open until 9 PM", stock: "in" },
    { id: "b", name: "Stonestown", address: "3251 20th Ave, San Francisco", distanceKm: 9.6, open: true, hours: "Open until 8 PM", stock: "low" },
    { id: "c", name: "Daly City", address: "1 Serramonte Center, Daly City", distanceKm: 14.2, open: false, hours: "Opens 10 AM", stock: "out" },
  ],
  EU: [
    { id: "a", name: "Mitte", address: "Rosenthaler Str. 40, Berlin", distanceKm: 0.9, open: true, hours: "Open until 20:00", stock: "in" },
    { id: "b", name: "Alexa", address: "Grunerstraße 20, Berlin", distanceKm: 2.6, open: true, hours: "Open until 21:00", stock: "low" },
    { id: "c", name: "Steglitz", address: "Schloßstraße 1, Berlin", distanceKm: 9.4, open: false, hours: "Opens 10:00", stock: "out" },
  ],
};
const DAYS = [
  { id: "d1", label: "Tomorrow", date: "10 Dec" },
  { id: "d2", label: "Thu", date: "11 Dec" },
  { id: "d3", label: "Fri", date: "12 Dec" },
];
const SLOTS = {
  d1: [
    { id: "10", label: "10:00" },
    { id: "11", label: "11:30", full: true },
    { id: "14", label: "14:00" },
    { id: "16", label: "16:30" },
  ],
  d2: [
    { id: "10", label: "10:00" },
    { id: "12", label: "12:00" },
  ],
  d3: [{ id: "17", label: "17:00", full: true }],
};

function InStore({ currency }: { currency: Currency }) {
  const { toast } = useToast();
  const reduced = useReducedMotion();
  const shop = useShop();
  const [store, setStore] = useState<string | null>("a");
  const [scan, setScan] = useState(false);
  const [found, setFound] = useState<Product | null | undefined>(undefined);
  const [appt, setAppt] = useState<{ service: string | null; day: string; slot: string | null }>({ service: null, day: "d1", slot: null });
  const ps = useMemo(() => productsFor(currency), [currency]);
  const lookup = (code: string) => setFound(code.endsWith("0") ? ps.find((p) => p.id === "juice")! : null);
  // Demo: pretend the camera finds a barcode after a moment.
  useEffect(() => {
    if (!scan || found !== undefined) return;
    const t = setTimeout(() => lookup("8901234567890"), reduced ? 1200 : 2400);
    return () => clearTimeout(t);
  }, [scan, found, reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="sd-app shp-app">
      <div className="sd-scroll shp-scroll">
        <div className="shp-row">
          <h2 className="shp-h">In store</h2>
          <span className="shp-coinpad">
            <ScanButton size={44} onClick={() => (setFound(undefined), setScan(true))} />
          </span>
        </div>
        <div className="shp-padx shp-col shp-col--lg">
          <StorePicker stores={STORES[shop.market]} value={store} onValueChange={setStore} legend="Pick up from" />
          <AppointmentPicker
            services={[
              { id: "fit", label: "Shoe fitting", duration: "20 min" },
              { id: "repair", label: "Device repair check", duration: "30 min" },
              { id: "style", label: "Personal styling", duration: "45 min" },
            ]}
            days={DAYS}
            slots={SLOTS}
            value={appt}
            onValueChange={setAppt}
          />
          <Button variant="filled" size="lg" disabled={!appt.service || !appt.slot} onClick={() => toast({ title: "Booked. See you there." })}>
            Book appointment
          </Button>
        </div>
      </div>
      <Scanner
        open={scan}
        onOpenChange={() => setScan(false)}
        onCode={lookup}
        result={
          found === undefined ? undefined : found ? (
            <div className="shp-scanres">
              <img src={found.image} alt="" width={48} height={48} />
              <span>
                <strong>{found.title}</strong>
                <br />
                {shop.format(found.price)} · in stock at this store
              </span>
            </div>
          ) : (
            <span>No match for that code. Try typing it in.</span>
          )
        }
      />
    </div>
  );
}

/* ---------------------------------------------------------------- 3D gallery */
function Pieces3D({ currency }: { currency: Currency }) {
  const { toast } = useToast();
  const shop = useShop();
  const [count, setCount] = useState(2);
  const [drop, setDrop] = useState<{ id: number; image: string } | null>(null);
  const ps = useMemo(() => productsFor(currency, ["sneaker", "headphones", "watch", "lipstick"]), [currency]);
  const [quoteAt] = useState(() => Date.now() + 24 * 3600 * 1000 - 1000 * 60 * 47);
  return (
    <div className="sd-gallery shp-gallery3d">
      <div className="sd-card">
        <h3>ProductSpin3D</h3>
        <p>Drag (it keeps spinning a little, then settles on a side), use ← →, or the buttons. Says which side you’re seeing.</p>
        <ProductSpin3D faces={boxFaces} label="Sonic headphones box" height={360} />
      </div>
      <div className="sd-card">
        <h3>GlassCard3D + QuoteCard</h3>
        <p>A real glass slab behind a DOM quote (sell-your-phone). Tilts toward the mouse. Text and buttons stay DOM.</p>
        <GlassCard3D>
          <QuoteCard
            title="Your Nimbus 11, 128 GB"
            amount={amt(18500, currency)}
            range={`${shop.format(amt(16000, currency))} – ${shop.format(amt(21000, currency))}`}
            factors={[
              { label: "Screen: no scratches", impact: "up", amount: "+" + shop.format(amt(1500, currency)) },
              { label: "Battery health 84%", impact: "down", amount: "−" + shop.format(amt(900, currency)) },
              { label: "Box and charger included", impact: "neutral" },
            ]}
            expiresAt={quoteAt}
            onAccept={() => toast({ title: "Pickup scheduled (demo)" })}
            onRecalculate={() => toast({ title: "Answer a few questions again" })}
          />
        </GlassCard3D>
      </div>
      <div className="sd-card">
        <h3>CartDrop3D</h3>
        <p>Add something: it falls into the bag, the bag squashes once and the count pops. One button: “Bag, n items”.</p>
        <div className="shp-dropstage">
          <CartDrop3D count={count} drop={drop} onClick={() => toast({ title: `Bag: ${count} items` })} size={180} />
          <div className="shp-wrap">
            {ps.map((p) => (
              <button
                key={p.id}
                type="button"
                className="shp-dropbtn"
                onClick={() => {
                  setCount((c) => c + 1);
                  setDrop({ id: Date.now(), image: p.image });
                }}
              >
                <img src={p.image} alt="" width={36} height={36} />
                Add {p.brand}
              </button>
            ))}
            <button type="button" className="lkc-textbtn" onClick={() => setCount(0)}>
              Empty bag
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- section */
export function Shop5c({ currency }: { currency: Currency }) {
  return (
    <>
      <Section id="shp-5c" title="Loyalty, lists, compare and stores" badge="5c" note="First phone: wallet, coins, buy again and wishlists (tap the heart on the serum to save it to lists). Second: compare and reviews. Third: store pickup, appointments and the barcode scanner (top-right; it ‘finds’ a code after a moment).">
        <div className="sd-stage">
          <Phone label="Rewards and lists">
            <Rewards key={currency} currency={currency} />
          </Phone>
          <Phone label="Compare and reviews">
            <Compare key={currency} currency={currency} />
          </Phone>
          <Phone label="In store">
            <InStore key={currency} currency={currency} />
          </Phone>
        </div>
        <Checks
          items={[
            "Coin balance: tap it to check in (+40). The digits roll like an odometer, the coin turns once and a +40 chip floats off; Redeem in the wallet takes 500 off. Screen readers get just the new number. Reduced Motion: it simply changes",
            "Wallet: balance, expiring amount with date, history with signed amounts (− for spends) read as words",
            "Buy again: the same Add ⇄ stepper as 5a, with a small ‘Every 3 days’ note; a horizontal list with a See all link",
            "Wishlists: collage covers, item counts, Shared marker; New list opens a sheet with a labelled field; an empty or duplicate name gets an inline error tied to the field",
            "Save to lists: checkboxes (several lists at once), with a New list row; the heart fills when it’s in any list",
            "Compare: a real table with row headers, sticky first column, Only differences switch, ‘Best’ is text plus an icon, Remove per column, empty state",
            "Reviews: average + bars are buttons that filter (pressed state), verified badge, variant, Helpful toggle with count, Report",
            "Stores: radio cards with distance (miles in the US), open/closed, stock text; closed or out-of-stock stores stay selectable but say so",
            "Appointments: service radios, then day and time (booked times struck and disabled); Book stays disabled until both are picked",
            "Scanner: a modal dialog with focus trap, Esc to close, focus returns; the beam stops with Reduced Motion; Enter code manually checks 8–14 digits; result is announced",
          ]}
        />
      </Section>
      <Section id="shp-5c-3d" title="Commerce showpieces (3D)" badge="5c" note="Each one is still usable without WebGL, with Reduce Motion and with Reduce Transparency: you get photos with buttons, a CSS glass card, and a flat bag with a count.">
        <Pieces3D currency={currency} />
        <Checks
          items={[
            "Renders only on demand (springs ask for frames while moving, then stop) and pauses off-screen",
            "Lost WebGL context falls back to the flat version without a reload",
            "ProductSpin3D: one focusable group with a roledescription; arrows turn by a side (flipped in RTL); side change is announced politely",
            "GlassCard3D: the card is plain DOM; the canvas is aria-hidden and ignores the pointer; Reduce Transparency gives a solid card",
            "CartDrop3D: one button with the count in its name; Reduced Motion skips the fall and the pop",
          ]}
        />
      </Section>
    </>
  );
}
