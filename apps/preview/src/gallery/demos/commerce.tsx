/** Gallery demos: @aadi-ui/commerce (batches 5a–5c). Products, prices and stores are made up. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, useReducedMotion, useToast } from "@aadi-ui/react";
import {
  AddButton,
  AddressForm,
  AddressList,
  AppointmentPicker,
  BuyAgainShelf,
  BuyBar,
  CardForm,
  CartButton,
  CartLineItem,
  CategoryGrid,
  CheckoutSteps,
  CoinBalance,
  CompareTable,
  Countdown,
  CouponChip,
  CouponInput,
  DeliveryEstimate,
  DeliveryHeader,
  DeliverySlotPicker,
  EtaBadge,
  FilterBar,
  FilterSheet,
  FreeDeliveryProgress,
  MiniCartBar,
  OrderCard,
  OrderConfirmation,
  OrderSummary,
  OrderTracker,
  PaymentMethodPicker,
  PlaceOrderBar,
  Price,
  ProductBadge,
  ProductCard,
  QuoteCard,
  RatingStars,
  RatingSummary,
  ReturnRequest,
  ReviewCard,
  SaveToListSheet,
  ScanButton,
  Scanner,
  ShopProvider,
  ShopSearch,
  SizePicker,
  StockNote,
  StorePicker,
  SwatchPicker,
  TrustChips,
  UpiField,
  WalletCard,
  WishlistButton,
  WishlistCollections,
  countFilters,
  defaultPaymentMethods,
  flyToCart,
  money,
  type CardDetails,
  type CartLine,
  type CompareAttribute,
  type Currency,
  type DeliveryCheckResult,
  type FilterSection,
  type FilterValues,
  type Product,
  type Review,
  type WishList,
} from "@aadi-ui/commerce";
import { productsFor } from "../../shop-model";
import { catArt } from "../../shop-art";
import type { DemoProps } from "../types";


const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 } as const;
const col = { display: "grid", gap: 12 } as const;
const muted = { margin: 0, color: "var(--lk-text-secondary)", fontSize: 14 } as const;
const screen = { position: "absolute", inset: 0, overflowY: "auto", overscrollBehavior: "contain", background: "var(--lk-bg)" } as const;
const pad = { padding: 16, display: "grid", gap: 14 } as const;
const inr = (n: number) => money(n, "INR");

/* ================================================================ 5a: browse */
export function PriceDemo() {
  const markets: [Currency, number, number][] = [["INR", 123456, 149999], ["USD", 1499, 1799], ["EUR", 1399, 1699]];
  return (
    <div style={col}>
      {markets.map(([c, now, was]) => (
        <ShopProvider key={c} currency={c}>
          <Price price={money(now, c)} was={money(was, c)} showTaxNote />
        </ShopProvider>
      ))}
      <Price price={inr(32)} unit="500 ml" size="sm" />
      <p style={muted}>Integer minor units, each market’s own wording (MRP, Was, List price) and grouping.</p>
    </div>
  );
}

export function RatingBadgesDemo() {
  const [notified, setNotified] = useState(false);
  return (
    <div style={col}>
      <RatingStars value={4.4} count={2341} />
      <RatingStars value={2.5} count={1} />
      <div style={row}>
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
  );
}

export function EtaCountdownDemo() {
  const [now] = useState(() => Date.now());
  return (
    <div style={{ ...col, justifyItems: "start" }}>
      <EtaBadge minutes={9} />
      <EtaBadge minutes={22} state="busy" />
      <EtaBadge state="closed" closedText="Opens 6 AM" />
      <Countdown endsAt={now + 47 * 60e3} label="Ends in" />
      <Countdown endsAt={now + 26 * 3600e3} label="Sale ends in" variant="plain" />
    </div>
  );
}

export function AddButtonDemo() {
  const [q, setQ] = useState(0);
  const [saved, setSaved] = useState(true);
  const [count, setCount] = useState(2);
  return (
    <div style={{ ...col, justifyItems: "start" }}>
      <div style={row}>
        <AddButton value={q} onValueChange={setQ} name="Toned Milk" max={3} />
        <AddButton value={q} onValueChange={setQ} name="Toned Milk (filled)" max={3} variant="filled" />
      </div>
      <div style={row}>
        <WishlistButton saved={saved} onSavedChange={setSaved} name="Cloudrun shoes" />
        <WishlistButton saved={!saved} onSavedChange={(v) => setSaved(!v)} name="Crew T-shirt" variant="plain" />
        <CartButton count={count} onClick={() => setCount((c) => c + 1)} label="Bag (tap to add one)" />
      </div>
      <p style={muted}>Add turns into − 1 + in place; this one stops at 3 and says so.</p>
    </div>
  );
}

export function ProductCardDemo() {
  const ps = useMemo(() => productsFor("INR", ["headphones", "dress", "backpack"]), []);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [notified, setNotified] = useState<Record<string, boolean>>({});
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 200px))", gap: 14, justifyContent: "center", width: "100%" }}>
      {ps.map((p) => (
        <ProductCard
          key={p.id}
          product={p}
          onOpen={() => undefined}
          saved={saved[p.id]}
          onSavedChange={(v) => setSaved((s) => ({ ...s, [p.id]: v }))}
          quantity={qty[p.id] ?? 0}
          onQuantityChange={(n) => setQty((s) => ({ ...s, [p.id]: n }))}
          onNotify={() => setNotified((s) => ({ ...s, [p.id]: true }))}
          notified={notified[p.id]}
        />
      ))}
    </div>
  );
}

export function QuickHomeDemo() {
  const reduced = useReducedMotion();
  const products = useMemo(() => productsFor("INR", ["milk", "bread", "bananas", "eggs", "juice", "apple"]), []);
  const [qty, setQty] = useState<Record<string, number>>({});
  const cart = useRef<HTMLButtonElement>(null);
  const count = Object.values(qty).reduce((a, b) => a + b, 0);
  const total = inr(products.reduce((s, p) => s + (qty[p.id] ?? 0) * p.price.amount, 0) / 100);
  return (
    <div style={screen}>
      <DeliveryHeader addressLabel="Home" address="B-42, Rajpur Road, Dehradun 248001" eta={{ minutes: 9 }} end={<CartButton ref={cart} count={count} icon="cart" />} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, padding: 12, paddingBottom: 100 }}>
        {products.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            variant="compact"
            quantity={qty[p.id] ?? 0}
            onQuantityChange={(n, prod, img) => {
              if (n > (qty[prod.id] ?? 0)) flyToCart(img, cart.current, { reduced });
              setQty((s) => ({ ...s, [prod.id]: n }));
            }}
            headingLevel={3}
          />
        ))}
      </div>
      <div style={{ position: "absolute", insetInline: 0, bottom: 0, padding: 12 }}>
        <MiniCartBar count={count} total={total} thumbs={products.filter((p) => (qty[p.id] ?? 0) > 0).map((p) => p.image)} eta="Delivery in 9 min" onView={() => undefined} />
      </div>
    </div>
  );
}

export function PickersDemo() {
  const [colour, setColour] = useState<string | null>("white");
  const [size, setSize] = useState<string | null>(null);
  return (
    <div style={{ ...col, width: "min(380px, 100%)" }}>
      <SwatchPicker
        value={colour}
        onValueChange={setColour}
        options={[
          { id: "white", name: "Cloud White", color: "linear-gradient(135deg,#f8fafc,#cbd5e1)" },
          { id: "blue", name: "Lagoon", color: "linear-gradient(135deg,#38bdf8,#0369a1)" },
          { id: "black", name: "Graphite", color: "linear-gradient(135deg,#475569,#0f172a)" },
          { id: "red", name: "Ember", color: "linear-gradient(135deg,#fb7185,#be123c)", soldOut: true },
        ]}
      />
      <SizePicker
        value={size}
        onValueChange={setSize}
        onSizeGuide={() => undefined}
        error={size ? undefined : "Select a size"}
        options={[{ id: "6", label: "UK 6" }, { id: "7", label: "UK 7", left: 2 }, { id: "8", label: "UK 8" }, { id: "9", label: "UK 9", soldOut: true }, { id: "10", label: "UK 10" }]}
      />
    </div>
  );
}

export function ShopSearchDemo() {
  const [q, setQ] = useState("");
  const [done, setDone] = useState("");
  return (
    <div style={{ ...col, width: "min(400px, 100%)", alignSelf: "start", marginTop: 20 }}>
      <ShopSearch
        value={q}
        onValueChange={setQ}
        onSubmit={setDone}
        hints={["milk", "bread", "curd", "eggs"]}
        suggestions={q ? [{ id: "1", label: `${q} (fresh)`, kind: "product" }, { id: "2", label: `${q} 1 L`, kind: "product" }] : [{ id: "r1", label: "running shoes", kind: "recent" }, { id: "t1", label: "wireless earbuds", kind: "trending" }]}
        onSelectSuggestion={(s) => setDone(s.label)}
        onVoice={() => undefined}
        onScan={() => undefined}
      />
      <p style={muted}>{done ? `Searched “${done}”` : "Hints rotate until you focus; suggestions are a real combobox."}</p>
    </div>
  );
}

export function CategoryGridDemo() {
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
    <div style={{ width: "min(380px, 100%)" }}>
      <CategoryGrid items={cats} onSelect={() => undefined} />
    </div>
  );
}

export function FiltersDemo({ thumb }: DemoProps) {
  const [open, setOpen] = useState(!!thumb);
  const sections: FilterSection[] = [
    { kind: "sort", id: "sort", label: "Sort by", options: [{ id: "relevance", label: "Relevance" }, { id: "price-asc", label: "Price: low to high" }, { id: "rating", label: "Customer rating" }] },
    { kind: "range", id: "price", label: "Price", min: 0, max: 80000, step: 500 },
    { kind: "multi", id: "brand", label: "Brand", searchable: true, options: [{ id: "a", label: "Strider", count: 12 }, { id: "b", label: "Sonic", count: 4 }, { id: "c", label: "Linea", count: 9 }] },
    { kind: "rating", id: "rating", label: "Customer rating" },
    { kind: "toggle", id: "instock", label: "In stock only", description: "Hide items you can’t buy right now." },
  ];
  const [values, setValues] = useState<FilterValues>({ sort: "relevance" });
  return (
    <div style={screen}>
      <div style={{ paddingTop: 12 }}>
        <FilterBar
          applied={countFilters(sections, values)}
          onOpenFilters={() => setOpen(true)}
          sortLabel="Relevance"
          onOpenSort={() => setOpen(true)}
          chips={[{ id: "r4", label: "4★ & above", active: values.rating === 4 }, { id: "stock", label: "In stock", active: !!values.instock }]}
          onToggleChip={(id) => setValues((v) => (id === "r4" ? { ...v, rating: v.rating === 4 ? 0 : 4 } : { ...v, instock: !v.instock }))}
        />
      </div>
      <FilterSheet open={open} onOpenChange={setOpen} sections={sections} value={values} onValueChange={setValues} resultCount={42} contained />
    </div>
  );
}

export function CouponsDemo() {
  const [applied, setApplied] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [now] = useState(() => Date.now());
  return (
    <div style={{ ...col, width: "min(400px, 100%)" }}>
      <CouponChip code="STRIDE200" title="Flat ₹200 off" detail="On orders above ₹2,999" state={applied ? "applied" : "available"} saving={inr(200)} onApply={() => setApplied(true)} onRemove={() => setApplied(false)} expiresAt={now + 20 * 3600e3} />
      <CouponChip code="FIRSTBUY" title="Extra 10% off your first order" detail="For new customers" state="ineligible" reason="You’ve ordered before" />
      <CouponInput status={status} onApply={(code) => setStatus(code === "SAVE10" ? { ok: true, message: "SAVE10 applied: ₹120 off" } : { ok: false, message: `“${code}” isn’t a valid code. Try SAVE10.` })} />
    </div>
  );
}

export function DeliveryEstimateDemo() {
  const [pin, setPin] = useState<string | undefined>();
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<DeliveryCheckResult | null>(null);
  return (
    <div style={{ ...col, width: "min(400px, 100%)" }}>
      <DeliveryEstimate
        code={pin}
        checking={checking}
        result={result}
        onCheck={(c) => {
          setPin(c);
          setChecking(true);
          setTimeout(() => {
            setChecking(false);
            setResult(c.startsWith("9") ? { ok: false, text: "We don’t deliver here yet" } : { ok: true, text: "Get it by Thu, 12 Dec", detail: "Free delivery · Cash on delivery available" });
          }, 700);
        }}
      />
      <TrustChips layout="grid" />
    </div>
  );
}

export function BuyBarDemo() {
  const p = useMemo(() => productsFor("INR", ["sneaker"])[0]!, []);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  return (
    <div style={{ ...screen, display: "grid", alignContent: "end" }}>
      <div style={{ padding: 20, ...muted }}>A sticky buy bar for product pages. Add shows progress, then becomes Go to bag.</div>
      <BuyBar price={p.price} was={p.was} adding={adding} added={added} onGoToBag={() => setAdded(false)} onAdd={() => { setAdding(true); setTimeout(() => { setAdding(false); setAdded(true); }, 650); }} onBuy={() => undefined} />
    </div>
  );
}

/* ================================================================ 5b: cart + checkout */
export function CartDemo() {
  const ps = useMemo(() => productsFor("INR", ["sneaker", "tee", "serum"]), []);
  const [lines, setLines] = useState<CartLine[]>([
    { id: "l1", product: ps[0]!, qty: 1, variant: "UK 8 · Cloud White" },
    { id: "l2", product: ps[1]!, qty: 2, variant: "M · Slate", priceDrop: inr(100) },
    { id: "l3", product: ps[2]!, qty: 1 },
  ]);
  const sub = lines.reduce((s, l) => s + l.product.price.amount * l.qty, 0);
  const mrp = lines.reduce((s, l) => s + (l.product.was?.amount ?? l.product.price.amount) * l.qty, 0);
  const m = (a: number) => ({ amount: a, currency: "INR" as const });
  return (
    <div style={screen}>
      <div style={pad}>
        <FreeDeliveryProgress subtotal={m(sub)} threshold={inr(9999)} />
      </div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }} aria-label="Items in your bag">
        {lines.map((l) => (
          <CartLineItem key={l.id} line={l} onQuantityChange={(q) => setLines((s) => s.map((x) => (x.id === l.id ? { ...x, qty: q } : x)))} onRemove={() => setLines((s) => s.filter((x) => x.id !== l.id))} onSaveForLater={() => setLines((s) => s.filter((x) => x.id !== l.id))} />
        ))}
      </ul>
      <div style={pad}>
        <OrderSummary lines={[{ label: `MRP (${lines.reduce((n, l) => n + l.qty, 0)} items)`, amount: m(mrp) }, { label: "Discount on MRP", amount: m(mrp - sub), tone: "deal" }, { label: "Delivery", amount: m(0), tone: "free" }]} total={m(sub)} savings={m(mrp - sub)} />
      </div>
    </div>
  );
}

export function CheckoutStepsDemo() {
  const [step, setStep] = useState(1);
  const [placing, setPlacing] = useState(false);
  return (
    <div style={{ ...screen, display: "grid", gridTemplateRows: "auto 1fr auto" }}>
      <div style={{ padding: "14px 0" }}>
        <CheckoutSteps steps={["Bag", "Address", "Payment"]} current={step} onStep={setStep} />
      </div>
      <p style={{ ...muted, padding: 20 }}>Done steps are ticked and clickable to go back. The pay button keeps its width with a spinner and blocks double taps.</p>
      <PlaceOrderBar total={inr(4823)} label={step < 2 ? "Continue" : undefined} placing={placing} onPlace={() => (step < 2 ? setStep(step + 1) : (setPlacing(true), setTimeout(() => { setPlacing(false); setStep(0); }, 1200)))} note="Inclusive of all taxes" />
    </div>
  );
}

export function AddressDemo() {
  const [addr, setAddr] = useState<string | null>("h");
  return (
    <div style={screen}>
      <div style={pad}>
        <AddressList
          value={addr}
          onValueChange={setAddr}
          undeliverable={{ o: "Not deliverable to this PIN yet" }}
          onEdit={() => undefined}
          onAdd={() => undefined}
          addresses={[
            { id: "h", name: "Aaditya B.", phone: "98765 43210", line1: "B-42, Green Park Apartments", line2: "Rajpur Road", landmark: "Near City Mall", city: "Dehradun", region: "Uttarakhand", postal: "248001", label: "Home", isDefault: true },
            { id: "w", name: "Aaditya B.", phone: "98765 43210", line1: "Graphic Era Campus, Block C", line2: "Clement Town", city: "Dehradun", region: "Uttarakhand", postal: "248002", label: "Work" },
            { id: "o", name: "Rhea S.", phone: "91234 56780", line1: "12 Hill View", line2: "Mall Road", city: "Mussoorie", region: "Uttarakhand", postal: "248179", label: "Other" },
          ]}
        />
      </div>
    </div>
  );
}

export function AddressFormDemo() {
  return (
    <div style={{ width: "min(520px, 100%)" }}>
      <AddressForm onSubmit={() => undefined} onPostalLookup={async (pin) => (pin.startsWith("248") ? { city: "Dehradun", region: "Uttarakhand" } : null)} />
    </div>
  );
}

export function DeliverySlotsDemo() {
  const [slot, setSlot] = useState<{ day: string; slot: string | null }>({ day: "today", slot: null });
  return (
    <div style={{ width: "min(420px, 100%)" }}>
      <DeliverySlotPicker
        days={[{ id: "today", label: "Today", date: "10 Dec" }, { id: "tom", label: "Tomorrow", date: "11 Dec" }, { id: "thu", label: "Thu", date: "12 Dec" }]}
        slots={{
          today: [{ id: "x", label: "In 30 min", express: true, fee: inr(50), note: "Few left" }, { id: "a", label: "2–4 PM", full: true }, { id: "b", label: "4–6 PM" }, { id: "c", label: "6–8 PM" }],
          tom: [{ id: "a", label: "7–9 AM" }, { id: "b", label: "9–11 AM" }],
          thu: [{ id: "a", label: "7–9 AM", full: true }],
        }}
        value={slot}
        onValueChange={setSlot}
      />
    </div>
  );
}

export function PaymentDemo() {
  const [method, setMethod] = useState<string | null>("upi");
  const [upi, setUpi] = useState("");
  const [name, setName] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [card, setCard] = useState<CardDetails>({ number: "", expiry: "", cvc: "", name: "", save: false });
  return (
    <div style={screen}>
      <div style={pad}>
        <PaymentMethodPicker
          methods={defaultPaymentMethods("IN", inr(25))}
          value={method}
          onValueChange={setMethod}
          renderDetails={(m) =>
            m.kind === "upi" ? (
              <UpiField value={upi} onValueChange={(v) => { setUpi(v); setName(""); }} verifying={verifying} verifiedName={name} apps={["PhonePe", "Google Pay", "Paytm", "BHIM"]} onApp={(a) => setName(`via ${a}`)} onVerify={() => { setVerifying(true); setTimeout(() => { setVerifying(false); setName("Aaditya B."); }, 700); }} />
            ) : m.kind === "card" ? (
              <CardForm value={card} onValueChange={setCard} />
            ) : null
          }
        />
      </div>
    </div>
  );
}

export function CardFormDemo() {
  const [card, setCard] = useState<CardDetails>({ number: "4242424242424241", expiry: "13/2", cvc: "1", name: "", save: true });
  return (
    <div style={{ width: "min(420px, 100%)" }}>
      <CardForm value={card} onValueChange={setCard} showErrors />
    </div>
  );
}

export function OrderTrackingDemo() {
  const [status, setStatus] = useState<"ok" | "delayed" | "cancelled">("ok");
  return (
    <div style={screen}>
      <div style={pad}>
        <div style={row}>
          {(["ok", "delayed", "cancelled"] as const).map((s) => <Button key={s} size="sm" variant={status === s ? "filled" : "tinted"} tone="gray" magnetic={false} onClick={() => setStatus(s)}>{s === "ok" ? "On time" : s === "delayed" ? "Late" : "Cancelled"}</Button>)}
        </div>
        <OrderTracker
          status={status}
          statusText={status === "delayed" ? "Running about 10 minutes late: heavy rain" : status === "cancelled" ? "Cancelled: the store ran out of eggs. Refund started." : undefined}
          current={status === "cancelled" ? 1 : 2}
          etaMinutes={status === "delayed" ? 18 : 6}
          rider={{ name: "Ravi", onCall: () => undefined }}
          steps={[{ id: "p", label: "Order placed", time: "9:41 AM" }, { id: "k", label: "Packed", time: "9:44 AM" }, { id: "o", label: "On the way", time: "9:46 AM", detail: "Ravi is 1.2 km away" }, { id: "d", label: "Delivered" }]}
        />
      </div>
    </div>
  );
}

export function OrderConfirmationDemo() {
  const [n, setN] = useState(0);
  return (
    <div style={screen}>
      <OrderConfirmation key={n} orderId="A1B2C3" eta="Arriving today, 4–6 PM" total={inr(4823)} paymentNote="Paid with UPI" onTrack={() => undefined} onContinue={() => setN((x) => x + 1)} />
    </div>
  );
}

export function OrderCardDemo() {
  const ps = useMemo(() => productsFor("INR"), []);
  const by = (ids: string[]) => ids.map((id) => ps.find((p) => p.id === id)!);
  const sum = (ids: string[]) => ({ amount: by(ids).reduce((s, p) => s + p.price.amount, 0), currency: "INR" as const });
  return (
    <div style={screen}>
      <div style={pad}>
        <OrderCard id="Q-7781" status="out" when="Arriving in 6 min" items={by(["milk", "bread", "eggs", "bananas", "curd", "chips"])} total={sum(["milk", "bread", "eggs", "bananas", "curd", "chips"])} onOpen={() => undefined} onTrack={() => undefined} />
        <OrderCard id="A-1120" status="delivered" when="Delivered on 4 Dec" items={by(["sneaker"])} total={sum(["sneaker"])} onOpen={() => undefined} onReturn={() => undefined} onReorder={() => undefined} />
        <OrderCard id="A-1093" status="cancelled" when="Cancelled on 28 Nov" items={by(["watch", "headphones"])} total={sum(["watch", "headphones"])} onOpen={() => undefined} onReorder={() => undefined} />
      </div>
    </div>
  );
}

export function ReturnRequestDemo() {
  const ps = useMemo(() => productsFor("INR", ["tee", "sneaker", "serum"]), []);
  const [done, setDone] = useState(false);
  return (
    <div style={screen}>
      <div style={pad}>
        {done ? (
          <OrderConfirmation orderId="R-5521" eta="Pickup booked for tomorrow" onContinue={() => setDone(false)} />
        ) : (
          <ReturnRequest
            items={[
              { id: "tee", title: ps[0]!.title, image: ps[0]!.image, qty: 2, price: ps[0]!.price },
              { id: "sneaker", title: ps[1]!.title, image: ps[1]!.image, qty: 1, price: ps[1]!.price },
              { id: "serum", title: ps[2]!.title, image: ps[2]!.image, qty: 1, price: ps[2]!.price, locked: "Opened beauty items can’t be returned" },
            ]}
            reasons={["Too small", "Too big", "Not as described", "Arrived damaged", "Changed my mind", "Other"]}
            refundOptions={[{ id: "orig", label: "Original payment method", detail: "5–7 working days" }, { id: "wallet", label: "Store wallet", detail: "Instant" }]}
            pickupOptions={[{ id: "t", label: "Tomorrow, 9 AM – 1 PM" }, { id: "d", label: "Drop off at a store or locker" }]}
            onSubmit={() => setDone(true)}
          />
        )}
      </div>
    </div>
  );
}

/* ================================================================ 5c: loyalty, lists, stores */
export function WalletDemo() {
  const [coins, setCoins] = useState(1240);
  return (
    <div style={screen}>
      <div style={pad}>
        <div style={{ ...row, justifyContent: "space-between" }}>
          <strong style={{ fontSize: 22 }}>Rewards</strong>
          <CoinBalance count={coins} size="sm" worth={inr(Math.floor(coins / 10))} onClick={() => setCoins((c) => c + 40)} />
        </div>
        <WalletCard
          balance={inr(350)}
          coins={{ count: coins, worth: inr(Math.floor(coins / 10)) }}
          expiring={{ amount: inr(50), date: "31 Dec" }}
          history={[
            { id: "1", label: "Refund for order A-1093", date: "28 Nov", amount: inr(400) },
            { id: "2", label: "Paid for order Q-7781", date: "9 Dec", amount: { amount: -15000, currency: "INR" } },
            { id: "3", label: "Cashback", date: "2 Dec", amount: inr(100) },
          ]}
          onAddMoney={() => undefined}
          onRedeem={() => setCoins((c) => Math.max(0, c - 500))}
        />
        <p style={muted}>Tap the coins to check in (+40): the digits roll like an odometer.</p>
      </div>
    </div>
  );
}

export function BuyAgainDemo() {
  const again = useMemo(() => productsFor("INR", ["milk", "bread", "eggs", "curd", "juice", "apple"]), []);
  const [qty, setQty] = useState<Record<string, number>>({});
  return (
    <div style={{ width: "min(420px, 100%)" }}>
      <BuyAgainShelf products={again} quantities={qty} note={(p) => (p.id === "milk" ? "Every 3 days" : p.id === "bread" ? "Last: 2 days ago" : undefined)} onQuantityChange={(q, p) => setQty((s) => ({ ...s, [p.id]: q }))} onSeeAll={() => undefined} />
    </div>
  );
}

export function WishlistsDemo() {
  const ps = useMemo(() => productsFor("INR"), []);
  const [lists, setLists] = useState<WishList[]>(() => [
    { id: "w1", name: "Birthday ideas", items: ps.filter((p) => ["headphones", "watch", "lipstick"].includes(p.id)) },
    { id: "w2", name: "Running", items: ps.filter((p) => ["sneaker", "tee"].includes(p.id)), shared: true },
    { id: "w3", name: "Later", items: [] },
  ]);
  const [saving, setSaving] = useState<Product | null>(null);
  const serum = ps.find((p) => p.id === "serum")!;
  const create = (name: string) => {
    const l: WishList = { id: `w${Date.now()}`, name, items: [] };
    setLists((s) => [...s, l]);
    return l;
  };
  return (
    <div style={screen}>
      <div style={pad}>
        <WishlistCollections lists={lists} onOpen={() => undefined} onCreate={create} onShare={() => undefined} />
        <ProductCard product={serum} variant="row" onSavedChange={() => setSaving(serum)} saved={lists.some((l) => l.items.some((i) => i.id === serum.id))} />
      </div>
      <SaveToListSheet
        open={saving != null}
        onOpenChange={(o) => !o && setSaving(null)}
        product={saving}
        lists={lists}
        inLists={saving ? lists.filter((l) => l.items.some((i) => i.id === saving.id)).map((l) => l.id) : []}
        onToggle={(id, on) => setLists((s) => s.map((l) => (l.id !== id || !saving ? l : { ...l, items: on ? [...l.items, saving] : l.items.filter((i) => i.id !== saving.id) })))}
        onCreate={create}
      />
    </div>
  );
}

export function CompareDemo() {
  const all = useMemo(() => productsFor("INR", ["headphones", "watch", "phone"]), []);
  const [ids, setIds] = useState(["headphones", "watch", "phone"]);
  const attrs: CompareAttribute[] = [
    { id: "rating", label: "Rating", values: { headphones: "4.6 ★", watch: "4.2 ★", phone: "4.5 ★" }, best: "headphones" },
    { id: "battery", label: "Battery", values: { headphones: "40 h", watch: "2 days", phone: "1 day" }, best: "headphones" },
    { id: "water", label: "Water resistance", values: { headphones: "IPX4", watch: "5 ATM", phone: "IP68" } },
    { id: "wireless", label: "Wireless charging", values: { headphones: "No", watch: "Yes", phone: "Yes" } },
    { id: "warranty", label: "Warranty", values: { headphones: "1 year", watch: "1 year", phone: "1 year" } },
  ];
  return (
    <div style={{ width: "100%" }}>
      <CompareTable products={all.filter((p) => ids.includes(p.id))} attributes={attrs} onRemove={(p) => setIds((s) => (s.length > 1 ? s.filter((x) => x !== p.id) : ["headphones", "watch", "phone"]))} />
    </div>
  );
}

export function StoresDemo() {
  const [store, setStore] = useState<string | null>("a");
  const [appt, setAppt] = useState<{ service: string | null; day: string; slot: string | null }>({ service: null, day: "d1", slot: null });
  return (
    <div style={screen}>
      <div style={pad}>
        <StorePicker
          legend="Pick up from"
          value={store}
          onValueChange={setStore}
          stores={[
            { id: "a", name: "Rajpur Road", address: "88 Rajpur Road, Dehradun", distanceKm: 1.2, open: true, hours: "Open until 10 PM", stock: "in" },
            { id: "b", name: "Pacific Mall", address: "Jakhan, Dehradun", distanceKm: 4.8, open: true, hours: "Open until 9:30 PM", stock: "low" },
            { id: "c", name: "Clement Town", address: "Near ISBT, Dehradun", distanceKm: 7.1, open: false, hours: "Opens 10 AM", stock: "out" },
          ]}
        />
        <AppointmentPicker
          services={[{ id: "fit", label: "Shoe fitting", duration: "20 min" }, { id: "repair", label: "Device repair check", duration: "30 min" }]}
          days={[{ id: "d1", label: "Tomorrow", date: "10 Dec" }, { id: "d2", label: "Thu", date: "11 Dec" }]}
          slots={{ d1: [{ id: "10", label: "10:00" }, { id: "11", label: "11:30", full: true }, { id: "14", label: "14:00" }], d2: [{ id: "10", label: "10:00" }] }}
          value={appt}
          onValueChange={setAppt}
        />
        <Button size="lg" disabled={!appt.service || !appt.slot}>Book appointment</Button>
      </div>
    </div>
  );
}

export function ScannerDemo() {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<string | null>(null);
  useEffect(() => {
    if (!open || found) return;
    const t = setTimeout(() => setFound("8901234567890"), reduced ? 1200 : 2400);
    return () => clearTimeout(t);
  }, [open, found, reduced]);
  return (
    <div style={{ ...col, justifyItems: "center" }}>
      <ScanButton size={52} onClick={() => { setFound(null); setOpen(true); }} />
      <p style={muted}>Opens the scanner; it “finds” a code after a moment. Or type one in.</p>
      <Scanner open={open} onOpenChange={setOpen} onCode={setFound} result={found ? <span><strong>Orange Juice, No Added Sugar</strong><br />₹120 · in stock at this store</span> : undefined} />
    </div>
  );
}

export function ReviewsDemo() {
  const [filter, setFilter] = useState<number | null>(null);
  const [helpful, setHelpful] = useState<Record<string, boolean>>({});
  const reviews: Review[] = [
    { id: "r1", author: "Priya M.", rating: 5, title: "Quiet flights at last", body: "The noise cancelling is excellent on planes and in the metro. Comfortable for 4–5 hours.", date: "2 Dec 2026", verified: true, variant: "Black", helpful: 214 },
    { id: "r2", author: "Daniel K.", rating: 3, title: "Great sound, tight fit", body: "Sound is warm and detailed, but they clamp a bit. Loosened up after a week.", date: "18 Nov 2026", verified: true, variant: "Silver", helpful: 41 },
  ];
  return (
    <div style={screen}>
      <div style={pad}>
        <RatingSummary average={4.6} counts={[6102, 1840, 610, 238, 330]} onFilter={(s) => setFilter((f) => (f === s ? null : s))} active={filter} />
        {reviews.filter((r) => filter == null || r.rating === filter).map((r) => <ReviewCard key={r.id} review={r} helpful={helpful[r.id]} onHelpful={(on) => setHelpful((s) => ({ ...s, [r.id]: on }))} onReport={() => undefined} />)}
      </div>
    </div>
  );
}

export function QuoteCardDemo() {
  const [at] = useState(() => Date.now() + 23 * 3600e3);
  return (
    <div style={{ width: "min(400px, 100%)" }}>
      <QuoteCard
        title="Your Nimbus 11, 128 GB"
        amount={inr(18500)}
        range="₹16,000 – ₹21,000"
        factors={[{ label: "Screen: no scratches", impact: "up", amount: "+₹1,500" }, { label: "Battery health 84%", impact: "down", amount: "−₹900" }, { label: "Box and charger included", impact: "neutral" }]}
        expiresAt={at}
        onAccept={() => undefined}
        onRecalculate={() => undefined}
      />
    </div>
  );
}
