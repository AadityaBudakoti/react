/** Demo only: batch 5b (cart and checkout). Nothing is charged; addresses and orders are made up. */
import { useMemo, useState } from "react";
import { BottomSheet, useToast } from "@aadi-ui/react";
import {
  AddressForm,
  AddressList,
  CardForm,
  CartLineItem,
  CheckoutSteps,
  CouponInput,
  DeliverySlotPicker,
  FreeDeliveryProgress,
  OrderCard,
  OrderConfirmation,
  OrderSummary,
  OrderTracker,
  PaymentMethodPicker,
  PlaceOrderBar,
  ReturnRequest,
  UpiField,
  cardErrors,
  defaultPaymentMethods,
  money,
  useShop,
  type Address,
  type CardDetails,
  type CartLine,
  type Currency,
  type Market,
  type Money,
  type SummaryLine,
} from "@aadi-ui/commerce";
import { Phone } from "./SocialDemo";
import { Checks, Section } from "./pv-ui";
import { productsFor } from "./shop-model";

const M = (major: number, c: Currency): Money => money(major, c);

const ADDR: Record<Market, Address[]> = {
  IN: [
    { id: "h", name: "Aaditya B.", phone: "98765 43210", line1: "B-42, Green Park Apartments", line2: "Rajpur Road", landmark: "Near City Mall", city: "Dehradun", region: "Uttarakhand", postal: "248001", label: "Home", isDefault: true },
    { id: "w", name: "Aaditya B.", phone: "98765 43210", line1: "Graphic Era Campus, Block C", line2: "Clement Town", city: "Dehradun", region: "Uttarakhand", postal: "248002", label: "Work" },
    { id: "o", name: "Rhea S.", phone: "91234 56780", line1: "12 Hill View", line2: "Mall Road", city: "Mussoorie", region: "Uttarakhand", postal: "248179", label: "Other" },
  ],
  US: [
    { id: "h", name: "Sam Rivera", phone: "(415) 555-0142", line1: "1450 Market St", line2: "Apt 8B", city: "San Francisco", region: "CA", postal: "94103", label: "Home", isDefault: true },
    { id: "w", name: "Sam Rivera", phone: "(415) 555-0142", line1: "500 Howard St", city: "San Francisco", region: "CA", postal: "94105", label: "Work" },
    { id: "o", name: "Jo Kim", phone: "(907) 555-0110", line1: "88 Glacier Ave", city: "Juneau", region: "AK", postal: "99801", label: "Other" },
  ],
  EU: [
    { id: "h", name: "Lena Vogel", phone: "+49 30 1234567", line1: "Torstraße 112", line2: "3. OG", city: "Berlin", postal: "10119", country: "Germany", label: "Home", isDefault: true },
    { id: "w", name: "Lena Vogel", phone: "+49 30 1234567", line1: "Friedrichstraße 68", city: "Berlin", postal: "10117", country: "Germany", label: "Work" },
    { id: "o", name: "Marco Rossi", phone: "+39 06 555 1234", line1: "Via del Corso 21", city: "Roma", postal: "00186", country: "Italy", label: "Other" },
  ],
};
const UNDELIVERABLE: Record<Market, Record<string, string>> = { IN: { o: "Not deliverable to this PIN yet" }, US: { o: "We don’t ship to Alaska yet" }, EU: { o: "We don’t ship to Italy yet" } };

const SLOT_DAYS = [
  { id: "today", label: "Today", date: "10 Dec" },
  { id: "tom", label: "Tomorrow", date: "11 Dec" },
  { id: "thu", label: "Thu", date: "12 Dec" },
];

/* ---------------------------------------------------------------- phone 1: checkout */
function Checkout({ currency }: { currency: Currency }) {
  const { toast } = useToast();
  const shop = useShop();
  const products = useMemo(() => productsFor(currency, ["sneaker", "tee", "serum", "headphones", "lipstick"]), [currency]);
  const [lines, setLines] = useState<CartLine[]>(() => [
    { id: "l1", product: products[0]!, qty: 1, variant: "UK 8 · Cloud White" },
    { id: "l2", product: products[1]!, qty: 2, variant: "M · Slate", priceDrop: M(currency === "INR" ? 100 : 3, currency) },
    { id: "l3", product: products[2]!, qty: 1 },
  ]);
  const [saved, setSaved] = useState<CartLine[]>(() => [{ id: "s1", product: products[4]!, qty: 1, variant: "Shade 04" }]);
  // Re-price lines when the currency changes.
  const priced = (l: CartLine) => ({ ...l, product: products.find((p) => p.id === l.product.id) ?? l.product });
  const ls = lines.map(priced);
  const sv = saved.map(priced);
  const [step, setStep] = useState(0);
  const [coupon, setCoupon] = useState<{ code: string; off: Money } | null>(null);
  const [cstatus, setCstatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [applying, setApplying] = useState(false);
  const addrs = ADDR[shop.market];
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const list = addresses ?? addrs;
  const [addr, setAddr] = useState<string | null>("h");
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [slot, setSlot] = useState<{ day: string; slot: string | null }>({ day: "today", slot: null });
  const [method, setMethod] = useState<string | null>(null);
  const [upi, setUpi] = useState("");
  const [upiName, setUpiName] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [card, setCard] = useState<CardDetails>({ number: "", expiry: "", cvc: "", name: "", save: false });
  const [cardTried, setCardTried] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [done, setDone] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [err, setErr] = useState("");

  const subtotal = ls.reduce((s, l) => s + l.product.price.amount * l.qty, 0);
  const mrp = ls.reduce((s, l) => s + (l.product.was?.amount ?? l.product.price.amount) * l.qty, 0);
  const free = M(currency === "INR" ? 499 : currency === "USD" ? 35 : 50, currency);
  const deliveryFee = subtotal >= free.amount ? 0 : (currency === "INR" ? 40 : 5.99) * 100;
  const slotFee = slot.slot === "x" ? (currency === "INR" ? 50 : 4.99) * 100 : 0;
  const codFee = method === "cod" ? 25 * 100 : 0;
  const couponOff = coupon ? Math.min(coupon.off.amount, subtotal) : 0;
  const total = subtotal - couponOff + deliveryFee + slotFee + codFee;
  const sum = (a: number): Money => ({ amount: a, currency });
  const lines4: SummaryLine[] = [
    { label: shop.market === "IN" ? `MRP (${ls.reduce((n, l) => n + l.qty, 0)} items)` : `Items (${ls.reduce((n, l) => n + l.qty, 0)})`, amount: sum(mrp) },
    ...(mrp > subtotal ? [{ label: "Discount on MRP", amount: sum(mrp - subtotal), tone: "deal" as const }] : []),
    ...(coupon ? [{ label: `Coupon ${coupon.code}`, amount: sum(couponOff), tone: "deal" as const }] : []),
    { label: "Delivery", amount: sum(deliveryFee), tone: deliveryFee ? undefined : ("free" as const), info: deliveryFee ? `Free over ${shop.format(free)}` : undefined },
    ...(slotFee ? [{ label: "Express slot", amount: sum(slotFee) }] : []),
    ...(codFee ? [{ label: "Cash on delivery fee", amount: sum(codFee) }] : []),
    ...(shop.market === "US" ? [{ label: "Estimated tax", amount: sum(Math.round(total * 0.0863)), info: "Calculated for your ZIP" }] : []),
  ];
  const grand = shop.market === "US" ? total + Math.round(total * 0.0863) : total;
  const slots = {
    today: [
      { id: "x", label: "In 30 min", express: true, fee: sum((currency === "INR" ? 50 : 4.99) * 100), note: "Few left" },
      { id: "a", label: "2–4 PM", full: true },
      { id: "b", label: "4–6 PM" },
      { id: "c", label: "6–8 PM" },
    ],
    tom: [
      { id: "a", label: "7–9 AM" },
      { id: "b", label: "9–11 AM" },
      { id: "c", label: "6–8 PM", full: true },
    ],
    thu: [
      { id: "a", label: "7–9 AM", full: true },
      { id: "b", label: "9–11 AM", full: true },
    ],
  };
  const methods = defaultPaymentMethods(shop.market, shop.market === "IN" ? M(25, currency) : undefined).map((m) => (m.kind === "cod" && total > 1000000 ? { ...m, unavailable: "Not available above ₹10,000" } : m));

  const remove = (l: CartLine, from: "cart" | "saved") => {
    const setter = from === "cart" ? setLines : setSaved;
    let idx = 0;
    setter((s) => {
      idx = s.findIndex((x) => x.id === l.id);
      return s.filter((x) => x.id !== l.id);
    });
    toast({ title: `Removed ${l.product.title}`, action: { label: "Undo", onClick: () => setter((s) => [...s.slice(0, idx), l, ...s.slice(idx)]) }, duration: 6000 });
  };
  const next = () => {
    setErr("");
    if (step === 0) return setStep(1);
    if (step === 1) {
      if (!addr) return setErr("Choose a delivery address");
      if (!slot.slot) return setErr("Choose a delivery time");
      return setStep(2);
    }
    if (!method) return setErr("Choose how to pay");
    if (method === "card" && Object.keys(cardErrors(card)).length) {
      setCardTried(true);
      return setErr("Check your card details");
    }
    if (method === "upi" && !upiName) return setErr("Verify your UPI ID, or pick a UPI app");
    setPlacing(true);
    setTimeout(() => {
      setPlacing(false);
      setDone(true);
    }, 1100);
  };

  if (tracking)
    return (
      <div className="sd-app shp-app">
        <div className="sd-scroll shp-scroll shp-padx">
          <h2 className="shp-h shp-h--flush">Order #A1B2C3</h2>
          <OrderTracker
            current={1}
            etaMinutes={slot.slot === "x" ? 24 : undefined}
            rider={slot.slot === "x" ? { name: "Ravi", onCall: () => toast({ title: "Calling Ravi…" }) } : undefined}
            steps={[
              { id: "p", label: "Order placed", time: "Today · 9:41 AM" },
              { id: "k", label: "Packed", time: "Today · 9:52 AM", detail: "Packed at the Rajpur Road store" },
              { id: "s", label: "Shipped" },
              { id: "o", label: "Out for delivery" },
              { id: "d", label: "Delivered" },
            ]}
          />
          <button type="button" className="lkc-link" onClick={() => (setTracking(false), setDone(false), setStep(0))}>
            Back to bag
          </button>
        </div>
      </div>
    );
  if (done)
    return (
      <div className="sd-app shp-app">
        <div className="sd-scroll shp-scroll">
          <OrderConfirmation orderId="A1B2C3" eta={slot.slot === "x" ? "Arriving in about 30 minutes" : "Arriving today, 4–6 PM"} total={sum(grand)} paymentNote={method === "cod" ? "Pay on delivery" : `Paid with ${methods.find((m) => m.id === method)?.label}`} onTrack={() => setTracking(true)} onContinue={() => (setDone(false), setStep(0))} />
        </div>
      </div>
    );
  return (
    <div className="sd-app shp-app">
      <div className="sd-scroll shp-scroll shp-scroll--buybar">
        <div className="shp-stepshead">
          <CheckoutSteps steps={["Bag", "Address", "Payment"]} current={step} onStep={(i) => (setErr(""), setStep(i))} />
        </div>
        {step === 0 && (
          <>
            <h2 className="shp-h">Bag ({ls.reduce((n, l) => n + l.qty, 0)})</h2>
            <div className="shp-padx">
              <FreeDeliveryProgress subtotal={sum(subtotal)} threshold={free} />
            </div>
            <ul className="shp-lines" aria-label="Items in your bag">
              {ls.map((l) => (
                <CartLineItem
                  key={l.id}
                  line={l}
                  onQuantityChange={(q) => setLines((s) => s.map((x) => (x.id === l.id ? { ...x, qty: q } : x)))}
                  onRemove={() => remove(l, "cart")}
                  onSaveForLater={() => {
                    setLines((s) => s.filter((x) => x.id !== l.id));
                    setSaved((s) => [{ ...l, qty: 1 }, ...s]);
                    toast({ title: "Saved for later" });
                  }}
                />
              ))}
            </ul>
            {!ls.length && <p className="shp-emptyline">Your bag is empty.</p>}
            <div className="shp-padx shp-col">
              <CouponInput
                applying={applying}
                status={cstatus}
                onApply={(code) => {
                  setApplying(true);
                  setTimeout(() => {
                    setApplying(false);
                    if (code === "SAVE10") {
                      const off = Math.round(subtotal * 0.1);
                      setCoupon({ code, off: sum(off) });
                      setCstatus({ ok: true, message: `SAVE10 applied: ${shop.format(sum(off))} off` });
                    } else setCstatus({ ok: false, message: `“${code}” isn’t a valid code. Try SAVE10.` });
                  }, 600);
                }}
              />
              <OrderSummary lines={lines4} total={sum(grand)} savings={sum(mrp - subtotal + couponOff)} />
            </div>
            {sv.length > 0 && (
              <>
                <h2 className="shp-h">Saved for later ({sv.length})</h2>
                <ul className="shp-lines" aria-label="Saved for later">
                  {sv.map((l) => (
                    <CartLineItem
                      key={l.id}
                      line={l}
                      saved
                      onRemove={() => remove(l, "saved")}
                      onMoveToCart={() => {
                        setSaved((s) => s.filter((x) => x.id !== l.id));
                        setLines((s) => [...s, l]);
                        toast({ title: "Moved to bag" });
                      }}
                    />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        {step === 1 && (
          <div className="shp-padx shp-col shp-col--lg">
            <AddressList addresses={list} value={addr} onValueChange={setAddr} undeliverable={UNDELIVERABLE[shop.market]} onEdit={(a) => setEditing(a)} onAdd={() => setEditing("new")} />
            <DeliverySlotPicker days={SLOT_DAYS} slots={slots} value={slot} onValueChange={setSlot} />
          </div>
        )}
        {step === 2 && (
          <div className="shp-padx shp-col shp-col--lg">
            <PaymentMethodPicker
              methods={methods}
              value={method}
              onValueChange={(m) => (setMethod(m), setErr(""))}
              renderDetails={(m) =>
                m.kind === "upi" ? (
                  <UpiField
                    value={upi}
                    onValueChange={(v) => (setUpi(v), setUpiName(""))}
                    verifying={verifying}
                    verifiedName={upiName}
                    apps={["PhonePe", "Google Pay", "Paytm", "BHIM"]}
                    onApp={(a) => (setUpiName(`via ${a}`), toast({ title: `Opening ${a}…` }))}
                    onVerify={() => {
                      setVerifying(true);
                      setTimeout(() => (setVerifying(false), setUpiName("Aaditya B.")), 700);
                    }}
                  />
                ) : m.kind === "card" ? (
                  <CardForm value={card} onValueChange={setCard} showErrors={cardTried} />
                ) : m.kind === "cod" ? (
                  <p className="shp-note">Keep exact change ready, or pay by UPI to the delivery partner. A {shop.format(M(25, currency))} fee applies.</p>
                ) : m.kind === "netbanking" ? (
                  <p className="shp-note">You’ll pick your bank on the next screen.</p>
                ) : (
                  <p className="shp-note">You’ll confirm on the next screen.</p>
                )
              }
            />
            <OrderSummary lines={lines4} total={sum(grand)} />
          </div>
        )}
        {err && (
          <p className="shp-err" role="alert">
            {err}
          </p>
        )}
      </div>
      <div className="shp-buybar">
        <PlaceOrderBar total={sum(grand)} cod={method === "cod"} label={step < 2 ? "Continue" : undefined} placing={placing} disabled={step === 0 && !ls.length} onPlace={next} note={shop.text.taxNote} />
      </div>
      <BottomSheet open={editing != null} onOpenChange={(o) => !o && setEditing(null)} title={editing === "new" ? "New address" : "Edit address"} contained detents={[0.92]}>
        <div className="shp-sheetpad">
          <AddressForm
            initial={editing && editing !== "new" ? editing : {}}
            onCancel={() => setEditing(null)}
            onLocate={() => toast({ title: "Using your location: fill from GPS here." })}
            onPostalLookup={async (pin) => {
              await new Promise((r) => setTimeout(r, 400));
              return pin.startsWith("248") ? { city: "Dehradun", region: "Uttarakhand" } : pin.startsWith("110") ? { city: "New Delhi", region: "Delhi" } : null;
            }}
            onSubmit={(a) => {
              setAddresses((s) => {
                const base = s ?? addrs;
                return base.some((x) => x.id === a.id) ? base.map((x) => (x.id === a.id ? a : a.isDefault ? { ...x, isDefault: false } : x)) : [...base.map((x) => (a.isDefault ? { ...x, isDefault: false } : x)), a];
              });
              setAddr(a.id);
              setEditing(null);
              toast({ title: "Address saved" });
            }}
          />
        </div>
      </BottomSheet>
    </div>
  );
}

/* ---------------------------------------------------------------- phone 2: orders */
function Orders({ currency, status }: { currency: Currency; status: "ok" | "delayed" | "cancelled" }) {
  const { toast } = useToast();
  const ps = productsFor(currency);
  const by = (ids: string[]) => ids.map((id) => ps.find((p) => p.id === id)!);
  const sum = (ids: string[]) => ({ amount: by(ids).reduce((s, p) => s + p.price.amount, 0), currency });
  return (
    <div className="sd-app shp-app">
      <div className="sd-scroll shp-scroll shp-padx shp-col">
        <h2 className="shp-h shp-h--flush">Your orders</h2>
        <OrderTracker
          status={status}
          statusText={status === "delayed" ? "Running about 10 minutes late: heavy rain" : status === "cancelled" ? "Cancelled: the store ran out of eggs. Refund started." : undefined}
          current={status === "cancelled" ? 1 : 2}
          etaMinutes={status === "delayed" ? 18 : 6}
          rider={{ name: "Ravi", onCall: () => toast({ title: "Calling Ravi…" }) }}
          steps={[
            { id: "p", label: "Order placed", time: "9:41 AM" },
            { id: "k", label: "Packed", time: "9:44 AM" },
            { id: "o", label: "On the way", time: "9:46 AM", detail: "Ravi is 1.2 km away" },
            { id: "d", label: "Delivered" },
          ]}
        />
        <OrderCard id="Q-7781" status="out" when="Arriving in 6 min" items={by(["milk", "bread", "eggs", "bananas", "curd", "chips"])} total={sum(["milk", "bread", "eggs", "bananas", "curd", "chips"])} onOpen={() => toast({ title: "Order details" })} onTrack={() => toast({ title: "Tracking above" })} />
        <OrderCard id="A-1120" status="delivered" when="Delivered on 4 Dec" items={by(["sneaker"])} total={sum(["sneaker"])} onOpen={() => toast({ title: "Order details" })} onReturn={() => toast({ title: "Return flow: see the third phone" })} onReorder={() => toast({ title: "Added to bag" })} />
        <OrderCard id="A-1093" status="cancelled" when="Cancelled on 28 Nov" items={by(["watch", "headphones"])} total={sum(["watch", "headphones"])} onOpen={() => toast({ title: "Order details" })} onReorder={() => toast({ title: "Added to bag" })} />
        <OrderCard id="A-1001" status="return-requested" when="Pickup tomorrow" items={by(["dress"])} total={sum(["dress"])} onOpen={() => toast({ title: "Order details" })} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- phone 3: return */
function Returns({ currency }: { currency: Currency }) {
  const ps = productsFor(currency, ["tee", "sneaker", "serum"]);
  const [done, setDone] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const shop = useShop();
  return (
    <div className="sd-app shp-app">
      <div className="sd-scroll shp-scroll shp-padx">
        <h2 className="shp-h shp-h--flush">Return items</h2>
        {done ? (
          <div className="shp-col">
            <OrderConfirmation orderId="R-5521" eta={done} onContinue={() => setDone(null)} />
          </div>
        ) : (
          <ReturnRequest
            submitting={submitting}
            items={[
              { id: "tee", title: ps[0]!.title, image: ps[0]!.image, qty: 2, price: ps[0]!.price },
              { id: "sneaker", title: ps[1]!.title, image: ps[1]!.image, qty: 1, price: ps[1]!.price },
              { id: "serum", title: ps[2]!.title, image: ps[2]!.image, qty: 1, price: ps[2]!.price, locked: "Opened beauty items can’t be returned" },
            ]}
            reasons={["Too small", "Too big", "Not as described", "Arrived damaged", "Changed my mind", "Other"]}
            refundOptions={[
              { id: "orig", label: "Original payment method", detail: "5–7 working days" },
              { id: "wallet", label: "Store wallet", detail: shop.market === "IN" ? "Instant · use on your next order" : "Instant store credit" },
              ...(shop.market === "IN" ? [{ id: "bank", label: "Bank account (for cash on delivery)", detail: "2–3 working days" }] : []),
            ]}
            pickupOptions={[
              { id: "t", label: "Tomorrow, 9 AM – 1 PM" },
              { id: "t2", label: "Tomorrow, 2 – 6 PM" },
              { id: "d", label: "Drop off at a store or locker" },
            ]}
            onSubmit={() => {
              setSubmitting(true);
              setTimeout(() => (setSubmitting(false), setDone("Pickup booked for tomorrow")), 900);
            }}
          />
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- gallery */
function Forms() {
  const [card, setCard] = useState<CardDetails>({ number: "4242424242424241", expiry: "13/2", cvc: "1", name: "", save: true });
  return (
    <div className="sd-gallery">
      <div className="sd-card shp-span2">
        <h3>Address form (follows the currency’s market)</h3>
        <p>India: mobile, PIN fills city + state (try 248001), flat / area / landmark. US: street, apt, state, ZIP. EU: street, postcode, city, country. Submit empty to see the error list.</p>
        <AddressForm onSubmit={() => undefined} onPostalLookup={async (p) => (p.startsWith("248") ? { city: "Dehradun", region: "Uttarakhand" } : null)} />
      </div>
      <div className="sd-card">
        <h3>Card form</h3>
        <p>Grouped number, brand, Luhn, MM/YY, CVV length by brand, cc-* autofill. Pre-filled with mistakes.</p>
        <CardForm value={card} onValueChange={setCard} showErrors />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- section */
export function Shop5b({ currency }: { currency: Currency }) {
  const [status, setStatus] = useState<"ok" | "delayed" | "cancelled">("ok");
  return (
    <>
      <Section id="shp-5b" title="Cart and checkout" badge="5b" note="First phone: the whole checkout (swipe a bag row left; try coupon SAVE10; pick an address and slot; pay with UPI, card or cash). Second: orders and live tracking. Third: a return.">
        <div className="cd-sims">
          <fieldset>
            <legend>Phone 2</legend>
            <label>
              Delivery
              <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                <option value="ok">on time</option>
                <option value="delayed">running late</option>
                <option value="cancelled">cancelled</option>
              </select>
            </label>
          </fieldset>
        </div>
        <div className="sd-stage">
          <Phone label="Bag and checkout">
            <Checkout key={currency} currency={currency} />
          </Phone>
          <Phone label="Orders and tracking">
            <Orders currency={currency} status={status} />
          </Phone>
          <Phone label="Return items">
            <Returns key={currency} currency={currency} />
          </Phone>
        </div>
        <Checks
          items={[
            "Bag rows: swipe left to reveal Save / Delete, swipe all the way to delete; every swipe action is also a visible button",
            "Remove shows a toast with Undo that puts the item back in the same place",
            "Quantity uses the same stepper; going to zero removes (with Undo)",
            "Price-drop and unavailable notes on rows; line totals with per-item price when qty > 1",
            "Free-delivery progress is a labelled progressbar with the amount left in words",
            "Coupon code upper-cases as you type; success is a status, failure an alert tied to the field",
            "Price details: MRP and discount (IN), items + estimated tax (US), VAT included (EU); “You save …”",
            "Steps: Bag → Address → Payment; done steps are ticked and clickable to go back; current is aria-current=step",
            "Addresses are radio cards (arrow keys); undeliverable ones stay listed, disabled, with the reason",
            "Address form by market with autocomplete tokens, tel/numeric keyboards, PIN → city/state lookup, error summary that links to fields",
            "Delivery slots: day and time radios; booked slots struck and disabled; express slot shows its fee and “Few left”",
            "Payment methods by market (UPI, card, net banking, COD · card, Apple Pay, PayPal, Pay in 4 · card, SEPA, iDEAL, PayPal, Pay later)",
            "UPI: ID format check, Verify shows the account name; or one-tap app buttons",
            "Card: grouped number (Amex 4-6-5), brand label, Luhn, expiry in the past rejected, CVV/CID length, cc-* autofill",
            "Cash on delivery adds its fee to the summary and the button becomes “Place order”",
            "Pay button keeps its width with a spinner and blocks double taps; the confirmation check draws itself and takes focus",
            "Tracker: done / current (pulsing, still with Reduced Motion) / later; delay and cancel spelled out; quick-commerce ETA ring and rider call",
            "Order cards show only the actions that fit: Track, Return or replace, Buy again",
            "Returns: 5 short steps that validate before moving on, focus to each step's heading (“Step 2 of 5”), locked items explained, refund total live",
          ]}
        />
      </Section>
      <Section id="shp-5b-forms" title="Checkout forms on their own" badge="5b" note="Switch the currency to see the address form change shape.">
        <Forms />
      </Section>
    </>
  );
}
