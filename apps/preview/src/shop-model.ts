/** Demo only: made-up products priced per market (not FX-converted, so they look real in each). */
import type { Currency, Money, Product } from "@aadi-ui/commerce";
import { productAlt, productArt } from "./shop-art";

type P3 = [inr: number, usd: number, eur: number];
const pick = (p: P3, c: Currency): Money => ({ amount: Math.round((c === "INR" ? p[0] : c === "USD" ? p[1] : p[2]) * 100), currency: c });

interface Def extends Omit<Product, "price" | "was"> {
  p: P3;
  w?: P3;
  cat: string;
  /** Free-text tags for search. */
  tags?: string;
}

export const DEFS: Def[] = [
  // quick commerce
  { id: "milk", title: "Toned Milk", size: "500 ml", image: productArt("milk"), imageAlt: productAlt("milk"), p: [32, 2.49, 1.19], cat: "dairy", etaMinutes: 9, tags: "dairy milk", maxQty: 6 },
  { id: "bread", title: "Whole Wheat Bread", size: "400 g", image: productArt("bread"), imageAlt: productAlt("bread"), p: [45, 3.49, 2.19], cat: "bakery", etaMinutes: 9, tags: "bakery bread", badges: [{ label: "Fresh", tone: "new" }] },
  { id: "bananas", title: "Robusta Bananas", size: "6 pcs", image: productArt("bananas"), imageAlt: productAlt("bananas"), p: [49, 1.99, 1.79], cat: "fruit", etaMinutes: 11, tags: "fruit banana" },
  { id: "eggs", title: "Farm Eggs", size: "6 pcs", image: productArt("eggs"), imageAlt: productAlt("eggs"), p: [72, 3.99, 2.69], cat: "dairy", etaMinutes: 9, tags: "eggs dairy", stock: 3 },
  { id: "curd", title: "Fresh Curd", size: "400 g", image: productArt("curd"), imageAlt: productAlt("curd"), p: [40, 2.79, 1.49], cat: "dairy", etaMinutes: 9, tags: "curd yogurt dairy" },
  { id: "tomato", title: "Tomatoes (Hybrid)", size: "500 g", image: productArt("tomato"), imageAlt: productAlt("tomato"), p: [28, 2.29, 1.99], w: [35, 2.79, 2.49], cat: "veg", etaMinutes: 12, tags: "vegetables tomato" },
  { id: "chips", title: "Salted Potato Chips", size: "52 g", image: productArt("chips"), imageAlt: productAlt("chips"), p: [20, 1.99, 1.49], cat: "snacks", etaMinutes: 9, tags: "snacks chips" },
  { id: "juice", title: "Orange Juice, No Added Sugar", size: "1 L", image: productArt("juice"), imageAlt: productAlt("juice"), p: [120, 3.99, 2.49], w: [140, 4.49, 2.99], cat: "drinks", etaMinutes: 10, tags: "drinks juice orange", badges: [{ label: "Deal", tone: "deal" }] },
  { id: "apple", title: "Shimla Apples", size: "4 pcs", image: productArt("apple"), imageAlt: productAlt("apple"), p: [160, 4.99, 2.99], cat: "fruit", etaMinutes: 12, tags: "fruit apple", stock: 0 },
  { id: "soap", title: "Gentle Bathing Bar", size: "3 × 100 g", image: productArt("soap"), imageAlt: productAlt("soap"), p: [99, 4.49, 3.29], w: [125, 5.49, 3.99], cat: "care", etaMinutes: 10, tags: "soap personal care" },
  // catalogue
  { id: "sneaker", brand: "Strider", title: "Cloudrun Everyday Running Shoes", image: productArt("sneaker"), imageAlt: productAlt("sneaker"), p: [3499, 89.99, 79.95], w: [5999, 129.99, 119.95], rating: 4.4, ratingCount: 2341, cat: "shoes", tags: "shoes sneakers running", badges: [{ label: "Bestseller", tone: "bestseller" }], delivery: "Free delivery by Thu" },
  { id: "tee", brand: "Basics Co.", title: "Heavyweight Cotton Crew T-shirt", image: productArt("tee"), imageAlt: productAlt("tee"), p: [799, 24.99, 19.95], w: [1299, 34.99, 29.95], rating: 4.1, ratingCount: 18230, cat: "clothing", tags: "tshirt tee clothing cotton", delivery: "Get it by Wed" },
  { id: "dress", brand: "Linea", title: "Pleated Midi Dress with a Very Long Name That Wraps Onto Two Lines", image: productArt("dress"), imageAlt: productAlt("dress"), p: [1899, 59.99, 49.95], w: [2999, 89.99, 79.95], rating: 3.9, ratingCount: 412, cat: "clothing", tags: "dress clothing", badges: [{ label: "New", tone: "new" }] },
  { id: "headphones", brand: "Sonic", title: "Wireless Noise-Cancelling Headphones", image: productArt("headphones"), imageAlt: productAlt("headphones"), p: [8999, 199, 179], w: [12999, 249, 229], rating: 4.6, ratingCount: 9120, cat: "audio", tags: "headphones audio wireless", delivery: "Free delivery tomorrow", sponsored: true },
  { id: "phone", brand: "Nimbus", title: "Nimbus 12 (128 GB)", image: productArt("phone"), imageAlt: productAlt("phone"), p: [69999, 799, 849], rating: 4.5, ratingCount: 3021, cat: "phones", tags: "phone mobile smartphone", stock: 4 },
  { id: "watch", brand: "Pulse", title: "Pulse Fit Smartwatch", image: productArt("watch"), imageAlt: productAlt("watch"), p: [24999, 299, 329], w: [27999, 329, 349], rating: 4.2, ratingCount: 788, cat: "watches", tags: "watch smartwatch fitness" },
  { id: "backpack", brand: "Trailhead", title: "Commuter Backpack 24 L", image: productArt("backpack"), imageAlt: productAlt("backpack"), p: [2199, 69.99, 59.95], rating: 4.3, ratingCount: 1509, cat: "bags", tags: "bag backpack", stock: 0 },
  { id: "serum", brand: "Derma Lab", title: "10% Niacinamide Serum", image: productArt("serum"), imageAlt: productAlt("serum"), p: [599, 19.99, 17.95], rating: 4.0, ratingCount: 25400, cat: "beauty", tags: "serum skincare beauty", size: "30 ml" },
  { id: "lipstick", brand: "Rouge", title: "Satin Matte Lipstick", image: productArt("lipstick"), imageAlt: productAlt("lipstick"), p: [449, 22, 19.95], w: [599, 26, 24.95], rating: 4.2, ratingCount: 3110, cat: "beauty", tags: "lipstick makeup beauty" },
];

export function productsFor(c: Currency, ids?: string[]): Product[] {
  const list = ids ? ids.map((id) => DEFS.find((d) => d.id === id)!).filter(Boolean) : DEFS;
  return list.map(({ p, w, cat: _c, tags: _t, ...rest }) => ({ ...rest, price: pick(p, c), was: w ? pick(w, c) : null }));
}
export const catOf = (id: string) => DEFS.find((d) => d.id === id)?.cat ?? "";
export const tagsOf = (id: string) => `${DEFS.find((d) => d.id === id)?.title ?? ""} ${DEFS.find((d) => d.id === id)?.tags ?? ""}`.toLowerCase();

export const QUICK = ["milk", "bread", "bananas", "eggs", "curd", "tomato", "chips", "juice", "apple", "soap"];
export const CATALOGUE = ["sneaker", "tee", "dress", "headphones", "phone", "watch", "backpack", "serum", "lipstick"];

/** Simple price-range ceilings per currency for filters. */
export const PRICE_MAX: Record<Currency, number> = { INR: 80000, USD: 1000, EUR: 1000 };
export const UNDER: Record<Currency, number> = { INR: 1000, USD: 30, EUR: 30 };
