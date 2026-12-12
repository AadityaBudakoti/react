/** Demo only: batch 5a (browse and buy). Products, prices and stores are made up. */
import { useMemo, useRef, useState } from "react";
import { BottomSheet, useReducedMotion, useToast } from "@aadi-ui/react";
import { Pressable } from "@aadi-ui/social";
import {
  AddButton,
  BuyBar,
  CartButton,
  CategoryGrid,
  Countdown,
  CouponChip,
  DeliveryEstimate,
  DeliveryHeader,
  EtaBadge,
  FilterBar,
  FilterSheet,
  MiniCartBar,
  Price,
  ProductBadge,
  ProductCard,
  RatingStars,
  ShopIcon,
  ShopProvider,
  ShopSearch,
  SizePicker,
  StockNote,
  SwatchPicker,
  TrustChips,
  WishlistButton,
  countFilters,
  flyToCart,
  money,
  useShop,
  type Currency,
  type DeliveryCheckResult,
  type EtaState,
  type FilterSection,
  type FilterValues,
  type Product,
  type SearchSuggestion,
} from "@aadi-ui/commerce";
import { Phone } from "./SocialDemo";
import { Checks, Section } from "./pv-ui";
import { CATALOGUE, PRICE_MAX, QUICK, UNDER, productsFor, tagsOf } from "./shop-model";
import { art, catArt, productArt } from "./shop-art";
import { PHOTOS_ON } from "@photos";

/* ---------------------------------------------------------------- shared cart */
export function useCart() {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const set = (id: string, q: number) => setQty((s) => ({ ...s, [id]: Math.max(0, q) }));
  return { qty, set, saved, setSaved: (id: string, v: boolean) => setSaved((s) => ({ ...s, [id]: v })) };
}

/* ---------------------------------------------------------------- phone A: quick commerce home */
function QuickHome({ currency, eta }: { currency: Currency; eta: EtaState }) {
  const reduced = useReducedMotion();
  const { toast } = useToast();
  const products = useMemo(() => productsFor(currency, QUICK), [currency]);
  const cart = useCart();
  const cartBtn = useRef<HTMLButtonElement>(null);
  const [q, setQ] = useState("");
  const [notified, setNotified] = useState<Record<string, boolean>>({});
  const count = Object.values(cart.qty).reduce((a, b) => a + b, 0);
  const total = money(products.reduce((s, p) => s + (cart.qty[p.id] ?? 0) * p.price.amount, 0) / 100, currency);
  const thumbs = products.filter((p) => (cart.qty[p.id] ?? 0) > 0).map((p) => p.image);
  const etaProps = eta === "closed" ? { state: eta, closedText: "Opens 6 AM" } : { state: eta, minutes: eta === "busy" ? 22 : 9 };
  const cats = [
    { id: "dairy", label: "Dairy, Bread & Eggs", image: catArt.dairy, tint: "#dbeafe" },
    { id: "fruit", label: "Fruits", image: catArt.fruit, tint: "#fef3c7" },
    { id: "veg", label: "Vegetables", image: catArt.veg, tint: "#fee2e2" },
    { id: "snacks", label: "Snacks", image: catArt.snacks, tint: "#ede9fe" },
    { id: "drinks", label: "Cold Drinks & Juices", image: catArt.drinks, tint: "#ffedd5" },
    { id: "bakery", label: "Bakery", image: catArt.bakery, tint: "#fde7c8" },
    { id: "care", label: "Personal Care", image: catArt.care, tint: "#cffafe" },
    { id: "beauty", label: "Beauty", image: catArt.beauty, tint: "#fef9c3" },
  ];
  return (
    <div className="sd-app shp-app">
      <div className="sd-scroll shp-scroll">
        <DeliveryHeader
          addressLabel="Home"
          address="B-42, Rajpur Road, Dehradun 248001"
          onChangeAddress={() => toast({ title: "Address picker opens here (5b)." })}
          eta={etaProps}
          end={<CartButton ref={cartBtn} count={count} icon="cart" onClick={() => toast({ title: `${count} items in cart` })} />}
        />
        <div className="shp-pad">
          <ShopSearch value={q} onValueChange={setQ} onSubmit={(v) => toast({ title: `Search: ${v || "(empty)"}` })} hints={["milk", "bread", "curd", "eggs", "bananas"]} onVoice={() => toast({ title: "Listening…" })} onScan={() => toast({ title: "Scanner opens here (5c)." })} />
        </div>
        <div className="shp-pad">
          <TrustChips />
        </div>
        <h2 className="shp-h">Shop by category</h2>
        <div className="shp-pad">
          <CategoryGrid items={cats} onSelect={(c) => toast({ title: c.label })} />
        </div>
        <div className="shp-row">
          <h2 className="shp-h">Lightning deals</h2>
          <Countdown endsAt={Date.now() + 47 * 60e3 + 12e3} label="Ends in" />
        </div>
        <div className="shp-grid3">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              variant="compact"
              quantity={cart.qty[p.id] ?? 0}
              onQuantityChange={(n, prod, img) => {
                if (n > (cart.qty[prod.id] ?? 0)) flyToCart(img, cartBtn.current, { reduced });
                cart.set(prod.id, n);
              }}
              onOpen={(prod) => toast({ title: prod.title })}
              onNotify={(prod) => setNotified((s) => ({ ...s, [prod.id]: true }))}
              notified={notified[p.id]}
              headingLevel={3}
            />
          ))}
        </div>
      </div>
      <div className="shp-bottom">
        <MiniCartBar count={count} total={total} thumbs={thumbs} eta={eta === "closed" ? undefined : `Delivery in ${eta === "busy" ? 22 : 9} min`} onView={() => toast({ title: "Cart opens here (5b)." })} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- phone B: search + filters */
const SORTS = [
  { id: "relevance", label: "Relevance" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "rating", label: "Customer rating" },
  { id: "discount", label: "Biggest discount" },
];
function SearchResults({ currency }: { currency: Currency }) {
  const reduced = useReducedMotion();
  const { toast } = useToast();
  const all = useMemo(() => productsFor(currency, CATALOGUE), [currency]);
  const cart = useCart();
  const shop = useShop();
  const cartBtn = useRef<HTMLButtonElement>(null);
  const [q, setQ] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [open, setOpen] = useState(false);
  const [sec, setSec] = useState<string | undefined>();
  const [recent, setRecent] = useState(["running shoes", "headphones"]);
  const sections: FilterSection[] = useMemo(
    () => [
      { kind: "sort", id: "sort", label: "Sort by", options: SORTS },
      { kind: "range", id: "price", label: "Price", min: 0, max: PRICE_MAX[currency], step: currency === "INR" ? 500 : 5 },
      { kind: "multi", id: "brand", label: "Brand", searchable: true, options: [...new Set(all.map((p) => p.brand!))].map((b) => ({ id: b, label: b, count: all.filter((p) => p.brand === b).length })) },
      { kind: "rating", id: "rating", label: "Customer rating" },
      { kind: "toggle", id: "instock", label: "In stock only", description: "Hide items you can’t buy right now." },
      { kind: "toggle", id: "deals", label: "On sale", description: "Only items with a discount." },
    ],
    [all, currency],
  );
  const [values, setValues] = useState<FilterValues>({ sort: "relevance" });
  const under = UNDER[currency];
  const results = useMemo(() => {
    const term = submitted.trim().toLowerCase();
    let r = all.filter((p) => !term || tagsOf(p.id).includes(term));
    const [lo, hi] = (values.price as [number, number]) ?? [0, PRICE_MAX[currency]];
    r = r.filter((p) => p.price.amount / 100 >= lo && (hi >= PRICE_MAX[currency] || p.price.amount / 100 <= hi));
    const brands = (values.brand as string[]) ?? [];
    if (brands.length) r = r.filter((p) => brands.includes(p.brand!));
    if (values.rating) r = r.filter((p) => (p.rating ?? 0) >= (values.rating as number));
    if (values.instock) r = r.filter((p) => p.stock !== 0);
    if (values.deals) r = r.filter((p) => p.was && p.was.amount > p.price.amount);
    const s = values.sort;
    const off = (p: Product) => (p.was ? 1 - p.price.amount / p.was.amount : 0);
    if (s === "price-asc") r = [...r].sort((a, b) => a.price.amount - b.price.amount);
    if (s === "price-desc") r = [...r].sort((a, b) => b.price.amount - a.price.amount);
    if (s === "rating") r = [...r].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    if (s === "discount") r = [...r].sort((a, b) => off(b) - off(a));
    return r;
  }, [all, submitted, values, currency]);
  const suggestions: SearchSuggestion[] = q
    ? all
        .filter((p) => tagsOf(p.id).includes(q.toLowerCase()))
        .slice(0, 4)
        .map((p) => ({ id: p.id, label: p.title, kind: "product" as const, image: p.image, detail: p.brand ? `by ${p.brand}` : undefined }))
    : [...recent.map((r) => ({ id: `r-${r}`, label: r, kind: "recent" as const })), { id: "t1", label: "wireless earbuds", kind: "trending" as const }, { id: "t2", label: "linen shirts", kind: "trending" as const }];
  const quick = [
    { id: "under", label: `Under ${shop.format(money(under, currency))}`, active: ((values.price as [number, number] | undefined)?.[1] ?? Infinity) <= under },
    { id: "r4", label: "4★ & above", active: values.rating === 4 },
    { id: "deals", label: "On sale", active: !!values.deals },
  ];
  const sortLabel = SORTS.find((s) => s.id === values.sort)?.label ?? "Sort";
  const count = Object.values(cart.qty).reduce((a, b) => a + b, 0);
  return (
    <div className="sd-app shp-app">
      <div className="sd-scroll shp-scroll">
        <div className="shp-searchhead">
          <ShopSearch
            value={q}
            onValueChange={setQ}
            onSubmit={(v) => {
              setSubmitted(v);
              if (v && !recent.includes(v)) setRecent((r) => [v, ...r].slice(0, 4));
            }}
            placeholder="Search shoes, phones, beauty…"
            label="Search the catalogue"
            suggestions={suggestions}
            onSelectSuggestion={(s) => {
              const v = s.kind === "product" ? s.label : s.label;
              setQ(v);
              setSubmitted(s.kind === "product" ? tagsOf(s.id).split(" ").slice(-1)[0]! : v);
            }}
            onImage={() => toast({ title: "Photo search: pick or take a photo." })}
          />
          <CartButton ref={cartBtn} count={count} />
        </div>
        <FilterBar
          applied={countFilters(sections, values)}
          onOpenFilters={() => {
            setSec("price");
            setOpen(true);
          }}
          sortLabel={sortLabel}
          onOpenSort={() => {
            setSec("sort");
            setOpen(true);
          }}
          chips={quick}
          onToggleChip={(id) => {
            if (id === "under") setValues((v) => ({ ...v, price: quick[0]!.active ? undefined : [0, under] }));
            if (id === "r4") setValues((v) => ({ ...v, rating: v.rating === 4 ? 0 : 4 }));
            if (id === "deals") setValues((v) => ({ ...v, deals: !v.deals }));
          }}
        />
        <p className="shp-count" role="status">
          {results.length} {results.length === 1 ? "result" : "results"}
          {submitted ? ` for “${submitted}”` : ""}
        </p>
        <div className="shp-list">
          {results.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              variant="row"
              onOpen={(prod) => toast({ title: prod.title })}
              quantity={cart.qty[p.id] ?? 0}
              onQuantityChange={(n, prod, img) => {
                if (n > (cart.qty[prod.id] ?? 0)) flyToCart(img, cartBtn.current, { reduced });
                cart.set(prod.id, n);
              }}
              saved={cart.saved[p.id]}
              onSavedChange={(v, prod) => cart.setSaved(prod.id, v)}
            />
          ))}
          {!results.length && (
            <div className="shp-empty">
              <ShopIcon name="search" size={34} />
              <p>No matches. Try fewer filters.</p>
              <button type="button" className="lkc-link" onClick={() => setValues({ sort: values.sort })}>
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>
      <FilterSheet open={open} onOpenChange={setOpen} sections={sections} value={values} onValueChange={setValues} resultCount={results.length} initialSection={sec} contained />
    </div>
  );
}

/* ---------------------------------------------------------------- phone C: product page */
const SIZES = [
  { id: "6", label: "UK 6" },
  { id: "7", label: "UK 7", left: 2 },
  { id: "8", label: "UK 8" },
  { id: "9", label: "UK 9", soldOut: true },
  { id: "10", label: "UK 10" },
  { id: "11", label: "UK 11" },
];
const COLOURS = [
  { id: "white", name: "Cloud White", color: "linear-gradient(135deg,#f8fafc,#cbd5e1)" },
  { id: "blue", name: "Lagoon", color: "linear-gradient(135deg,#38bdf8,#0369a1)" },
  { id: "black", name: "Graphite", color: "linear-gradient(135deg,#475569,#0f172a)" },
  { id: "red", name: "Ember", color: "linear-gradient(135deg,#fb7185,#be123c)", soldOut: true },
];
function ProductPage({ currency }: { currency: Currency }) {
  const reduced = useReducedMotion();
  const { toast } = useToast();
  const shop = useShop();
  const p = useMemo(() => productsFor(currency, ["sneaker"])[0]!, [currency]);
  const [colour, setColour] = useState<string | null>("white");
  const [size, setSize] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [guide, setGuide] = useState(false);
  const [pin, setPin] = useState<string | undefined>();
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<DeliveryCheckResult | null>(null);
  const [coupon, setCoupon] = useState<string | null>(null);
  const [slide, setSlide] = useState(0);
  const cartBtn = useRef<HTMLButtonElement>(null);
  const img = useRef<HTMLDivElement>(null);
  const hue = colour === "blue" ? 180 : colour === "black" ? 200 : 0;
  const filt = colour === "black" ? "brightness(.55) saturate(.4)" : colour === "blue" ? `hue-rotate(${hue}deg) saturate(1.6)` : "none";
  // The photo is a white pair: tint the whole shot for the other colours (demo only).
  const photoFilt = colour === "black" ? "brightness(.62) saturate(.5) contrast(1.1)" : colour === "blue" ? "sepia(.55) hue-rotate(170deg) saturate(2.4)" : "none";
  const promo = currency === "INR" ? { code: "STRIDE200", title: "Flat ₹200 off", detail: "On orders above ₹2,999", save: 200 } : currency === "USD" ? { code: "STRIDE10", title: "$10 off", detail: "On orders over $75", save: 10 } : { code: "STRIDE10", title: "€10 off", detail: "On orders over €70", save: 10 };
  return (
    <div className="sd-app shp-app">
      <div className="sd-scroll shp-scroll shp-scroll--buybar">
        <div className="shp-pdphead">
          <Pressable aria-label="Back" className="shp-iconbtn" onClick={() => toast({ title: "Back" })}>
            <ShopIcon name="chevronLeft" size={22} />
          </Pressable>
          <span />
          <CartButton ref={cartBtn} count={added ? 1 : 0} />
        </div>
        <div className="shp-gallery" ref={img}>
          <div
            className="shp-gallery__track"
            tabIndex={0}
            role="region"
            aria-label="Product photos, 3"
            onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          >
            {[0, 1, 2].map((i) => (
              <div key={i} className="shp-gallery__slide" aria-hidden={slide !== i || undefined}>
                {PHOTOS_ON ? (
                  // One studio photo: the pair, then two close crops of it (laces, heel).
                  <img
                    src={productArt("sneaker")}
                    alt={i === 0 ? `${p.title}, pair on a colourful background` : i === 1 ? "Laces and zigzag stitching, close up" : "Heel and sole, close up"}
                    width={800}
                    height={800}
                    loading={i === 0 ? "eager" : "lazy"}
                    decoding="async"
                    className="shp-gallery__photo"
                    style={{ filter: photoFilt, transform: i === 1 ? "scale(1.9)" : i === 2 ? "scale(2.2)" : undefined, transformOrigin: i === 1 ? "58% 38%" : i === 2 ? "94% 70%" : undefined }}
                  />
                ) : (
                  <img src={art.sneaker} alt={i === 0 ? `${p.title}, side view` : i === 1 ? "Sole detail" : "Pair from above"} style={{ filter: filt, transform: i === 1 ? "scaleX(-1) rotate(-8deg)" : i === 2 ? "rotate(12deg) scale(.9)" : undefined }} />
                )}
              </div>
            ))}
          </div>
          <span className="shp-gallery__dots" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <i key={i} data-on={slide === i || undefined} />
            ))}
          </span>
          <WishlistButton className="shp-gallery__wish" saved={saved} onSavedChange={setSaved} name={p.title} />
          <span className="shp-gallery__badges">
            <ProductBadge tone="bestseller">Bestseller</ProductBadge>
          </span>
        </div>
        <div className="shp-pdp">
          <p className="shp-brand">{p.brand}</p>
          <h2 className="shp-title">{p.title}</h2>
          <RatingStars value={p.rating!} count={p.ratingCount} />
          <div className="shp-pricebox">
            <Price price={p.price} was={p.was} size="lg" showTaxNote />
            <Countdown endsAt={Date.now() + 26 * 3600e3 + 125e3} label="Sale ends in" variant="plain" />
          </div>
          <SwatchPicker options={COLOURS} value={colour} onValueChange={setColour} />
          <SizePicker
            options={SIZES}
            value={size}
            onValueChange={(s) => {
              setSize(s);
              setErr("");
            }}
            onSizeGuide={() => setGuide(true)}
            error={err}
          />
          <DeliveryEstimate
            code={pin}
            checking={checking}
            result={result}
            onCheck={(c) => {
              setPin(c);
              setChecking(true);
              setTimeout(() => {
                setChecking(false);
                const bad = c.startsWith("9") || c === "00000";
                setResult(bad ? { ok: false, text: "We don’t deliver here yet" } : { ok: true, text: "Get it by Thu, 12 Dec", detail: shop.market === "IN" ? "Free delivery · Cash on delivery available" : "Free delivery · Free returns" });
              }, 700);
            }}
          />
          <h3 className="shp-h3">Offers</h3>
          <div className="shp-col">
            <CouponChip
              code={promo.code}
              title={promo.title}
              detail={promo.detail}
              state={coupon === promo.code ? "applied" : "available"}
              saving={money(promo.save, currency)}
              onApply={() => setCoupon(promo.code)}
              onRemove={() => setCoupon(null)}
              expiresAt={Date.now() + 20 * 3600e3}
            />
            <CouponChip code="FIRSTBUY" title="Extra 10% off your first order" detail="For new customers" state="ineligible" reason="You’ve ordered before" />
          </div>
          <TrustChips layout="grid" />
        </div>
      </div>
      <BottomSheet open={guide} onOpenChange={setGuide} title="Size guide" contained detents={[0.6]}>
        <table className="shp-table">
          <caption className="lk-sr-only">Shoe sizes</caption>
          <thead>
            <tr>
              <th scope="col">UK</th>
              <th scope="col">EU</th>
              <th scope="col">US</th>
              <th scope="col">Foot (cm)</th>
            </tr>
          </thead>
          <tbody>
            {[6, 7, 8, 9, 10, 11].map((u) => (
              <tr key={u}>
                <th scope="row">{u}</th>
                <td>{u + 33}</td>
                <td>{u + 1}</td>
                <td>{(22.5 + (u - 6) * 0.85).toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </BottomSheet>
      <div className="shp-buybar">
        <BuyBar
          price={p.price}
          was={p.was}
          adding={adding}
          added={added}
          onGoToBag={() => toast({ title: "Bag opens here (5b)." })}
          onAdd={() => {
            if (!size) {
              setErr("Select a size");
              return;
            }
            setAdding(true);
            setTimeout(() => {
              setAdding(false);
              setAdded(true);
              flyToCart(img.current?.querySelector("img"), cartBtn.current, { reduced });
            }, 650);
          }}
          onBuy={() => (size ? toast({ title: "Checkout opens here (5b)." }) : setErr("Select a size"))}
        />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- gallery */
function Pieces() {
  const [q, setQ] = useState(0);
  const [saved, setSaved] = useState(true);
  const [notified, setNotified] = useState(false);
  const [count, setCount] = useState(2);
  const both = (inr: number, usd: number, eur: number, w?: [number, number, number]) =>
    (["INR", "USD", "EUR"] as Currency[]).map((c, i) => (
      <ShopProvider key={c} currency={c}>
        <Price price={money([inr, usd, eur][i]!, c)} was={w ? money(w[i]!, c) : undefined} />
      </ShopProvider>
    ));
  return (
    <div className="sd-gallery">
      <div className="sd-card">
        <h3>Price in each market</h3>
        <p>Integer minor units. ₹ uses Indian grouping and MRP; € uses its locale; $ says “List price”.</p>
        <div className="sd-col">
          {both(123456, 1499, 1399, [149999, 1799, 1699])}
          {both(32, 2.49, 1.19)}
        </div>
      </div>
      <div className="sd-card">
        <h3>Ratings, badges, stock</h3>
        <p>Value and count are text; stars echo them. Stock is in words, not just colour.</p>
        <div className="sd-col">
          <RatingStars value={4.4} count={2341} />
          <RatingStars value={2.5} count={1} />
          <div className="shp-wrap">
            <ProductBadge tone="bestseller">Bestseller</ProductBadge>
            <ProductBadge tone="deal">Deal</ProductBadge>
            <ProductBadge tone="new">New</ProductBadge>
            <ProductBadge tone="urgent">Few left</ProductBadge>
            <ProductBadge tone="express" icon="bolt">10 min</ProductBadge>
            <ProductBadge tone="sponsored">Sponsored</ProductBadge>
          </div>
          <StockNote stock={2} />
          <StockNote stock={0} onNotify={() => setNotified(true)} notified={notified} />
        </div>
      </div>
      <div className="sd-card">
        <h3>Delivery promise</h3>
        <p>Breathing dot, the only looping motion. Busy and closed say so in words.</p>
        <div className="sd-col shp-start">
          <EtaBadge minutes={9} />
          <EtaBadge minutes={22} state="busy" />
          <EtaBadge state="closed" closedText="Opens 6 AM" />
          <Countdown endsAt={Date.now() + 14 * 60e3} />
          <Countdown endsAt={Date.now() + 3 * 86400e3} />
        </div>
      </div>
      <div className="sd-card">
        <h3>Add, heart, cart</h3>
        <p>Add becomes − 1 + in place; the limit here is 3. The badge pops when the count rises.</p>
        <div className="sd-col shp-start">
          <AddButton value={q} onValueChange={setQ} name="Toned Milk" max={3} />
          <AddButton value={q} onValueChange={setQ} name="Toned Milk (filled)" max={3} variant="filled" />
          <div className="shp-wrap">
            <WishlistButton saved={saved} onSavedChange={setSaved} name="Cloudrun shoes" />
            <WishlistButton saved={!saved} onSavedChange={(v) => setSaved(!v)} name="Crew T-shirt" variant="plain" />
            <CartButton count={count} onClick={() => setCount((c) => c + 1)} label="Bag (tap to add one)" />
          </div>
        </div>
      </div>
      <div className="sd-card shp-span2">
        <h3>Product cards</h3>
        <p>Grid card: the title is the one link, its hit area covers the card; heart and Add are separate buttons on top.</p>
        <PiecesGrid />
      </div>
    </div>
  );
}
function PiecesGrid() {
  const { currency } = useShop();
  const ps = productsFor(currency, ["headphones", "dress", "backpack"]);
  const cart = useCart();
  const [notified, setNotified] = useState<Record<string, boolean>>({});
  return (
    <div className="shp-grid2">
      {ps.map((p) => (
        <ProductCard
          key={p.id}
          product={p}
          onOpen={() => undefined}
          saved={cart.saved[p.id]}
          onSavedChange={(v) => cart.setSaved(p.id, v)}
          quantity={cart.qty[p.id] ?? 0}
          onQuantityChange={(n) => cart.set(p.id, n)}
          onNotify={() => setNotified((s) => ({ ...s, [p.id]: true }))}
          notified={notified[p.id]}
        />
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- page section */
export function Shop5a({ currency }: { currency: Currency }) {
  const [eta, setEta] = useState<EtaState>("normal");
  return (
    <>
      <Section id="shp-5a" title="Browse and buy" badge="5a" note="Quick-commerce home (add with “+”, watch it drop into the cart), search with filters, and a product page. Switch the currency at the top of this page.">
        <div className="cd-sims">
          <fieldset>
            <legend>Phone 1</legend>
            <label>
              Delivery
              <select value={eta} onChange={(e) => setEta(e.target.value as EtaState)}>
                <option value="normal">normal (9 min)</option>
                <option value="busy">high demand</option>
                <option value="closed">closed</option>
              </select>
            </label>
          </fieldset>
        </div>
        <div className="sd-stage">
          <Phone label="Quick-commerce home">
            <QuickHome currency={currency} eta={eta} />
          </Phone>
          <Phone label="Search results with filters">
            <SearchResults currency={currency} />
          </Phone>
          <Phone label="Product page">
            <ProductPage currency={currency} />
          </Phone>
        </div>
        <Checks
          items={[
            "Money is integer minor units (paise/cents); totals never drift. INR hides .00, EUR/USD keep cents",
            "Each currency formats in its own locale: ₹1,23,456 · 1.399,00 € · $1,499.00 (override with ShopProvider locale)",
            "Market wording follows the currency: MRP + “Inclusive of all taxes” (IN), “Was” + “Incl. VAT” (EU), “List price” + “Tax at checkout” (US)",
            "Prices read as one sentence (“Price ₹3,499. MRP ₹5,999. 41% off”); discount rounds down, never overstates",
            "“+ Add” → “− 1 +” in place; focus moves to “+” and back to “Add” after the last one; counts announced; limit says so",
            "Adding drops the product image into the cart (arc, lift, fall in), then the cart bounces; Reduced Motion: only the bounce",
            "Mini cart bar slides up after the first add with items, total and ETA",
            "Out of stock: dimmed image, “Out of stock” label, Notify me instead of Add",
            "Whole card opens the product (one link with a stretched hit area); heart and Add stay separate targets",
            "Search: rotating hints stop while typing / focused / reduced motion; suggestions are a real combobox (↑↓ Enter Esc); recent + trending",
            "Filters: two-pane sheet with applied dots, price range (two native sliders), brand search, rating, toggles, Clear all, live “Show N results”",
            "Quick chips (Under ₹1,000, 4★ & above, On sale) are toggle buttons; Filters chip shows the applied count",
            "Product page: colour and size are native radios (arrow keys); Add without a size shakes the picker and says “Select a size”",
            "Sold-out sizes/colours are struck and skipped; “Only 2 left in UK 7” for the chosen size",
            "PIN / ZIP / postcode check with the market's label, keyboard and pattern; errors announced",
            "Coupon tickets: available, applied (saving), ineligible (reason), expired; expiry within 48 h shown",
            "Trust chips default per market (COD + 7-day returns in India; free returns elsewhere)",
            "Delivery promise: normal / high demand / closed, announced politely; breathing dot stops with Reduced Motion",
            "Sale countdown turns red in the last hour, silent timer for screen readers, “Sale ended” after",
          ]}
        />
      </Section>
      <Section id="shp-5a-pieces" title="Browse pieces on their own" badge="5a" note="Building blocks for custom screens.">
        <Pieces />
      </Section>
    </>
  );
}

