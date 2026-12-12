import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { prefersReducedMotion } from "@aadi-ui/core";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx, useReducedMotion } from "@aadi-ui/react";
import { Pressable, haptic } from "@aadi-ui/social";
import { useShop } from "./money";
import type { Money } from "./money";
import { ShopIcon } from "./icons";
import type { ShopIconName } from "./icons";
import { Price, ProductBadge, RatingStars, StockNote } from "./Price";
import type { BadgeTone } from "./Price";
import "./product.css";

/* ================================================================== model */

export interface Product {
  id: string;
  title: string;
  brand?: string;
  /** Image URL. */
  image: string;
  /** Describe the photo if it shows more than the title says; default is decorative. */
  imageAlt?: string;
  price: Money;
  /** Compare-at (MRP / list / was). */
  was?: Money | null;
  rating?: number;
  ratingCount?: number;
  badges?: Array<{ label: string; tone?: BadgeTone; icon?: ShopIconName }>;
  /** Units left; 0 = out of stock. */
  stock?: number;
  /** Pack size for groceries: "500 g", "1 L", "6 pcs". */
  size?: string;
  /** Per-unit suffix for the price: "/kg". */
  unit?: string;
  /** "Get it by Thu, 12 Dec", "Free delivery". */
  delivery?: string;
  /** Quick-commerce ETA in minutes: shows a "⚡ 10 min" badge. */
  etaMinutes?: number;
  sponsored?: boolean;
  /** Max per order. */
  maxQty?: number;
}

/* ================================================================== wishlist */

export interface WishlistButtonProps {
  /** Whether the item is in your wishlist. */
  saved: boolean;
  /** Called with the new saved state. */
  onSavedChange: (saved: boolean) => void;
  /** Product name for the accessible label ("Save Linen shirt"). */
  name: string;
  /** Button size in px. Default 36. */
  size?: number;
  /** "float" sits on an image (white disc); "plain" is just the heart. */
  variant?: "float" | "plain";
  /** Extra class on the root element. */
  className?: string;
}

/** Heart toggle: fills with a soft pop. aria-pressed, labelled with the product. */
export function WishlistButton({ saved, onSavedChange, name, size = 36, variant = "float", className }: WishlistButtonProps) {
  const reduced = useReducedMotion();
  const [pop, setPop] = useState(0);
  return (
    <Pressable
      className={cx("lkc-wish", className)}
      data-variant={variant}
      data-saved={saved || undefined}
      aria-pressed={saved}
      aria-label={`Save ${name} to wishlist`}
      style={{ width: size, height: size }}
      hapticKind={saved ? "light" : "success"}
      pressScale={0.86}
      onClick={(e) => {
        e.stopPropagation();
        if (!saved) setPop((n) => n + 1);
        onSavedChange(!saved);
      }}
    >
      <motion.span
        key={pop}
        className="lkc-wish__icon"
        initial={reduced || !pop ? false : { scale: 0.6 }}
        animate={{ scale: [0.6, 1.18, 1] }}
        transition={{ duration: 0.38, times: [0, 0.55, 1], ease: "easeOut" }}
      >
        <ShopIcon name="heart" filled={saved} size={Math.round(size * 0.55)} strokeWidth={2} />
      </motion.span>
    </Pressable>
  );
}

/* ================================================================== add / stepper */

export interface AddButtonProps {
  /** Quantity in the cart; 0 shows the Add button, more shows the − n + stepper. */
  value?: number;
  /** Called with the new quantity (0 removes it). */
  onValueChange?: (q: number) => void;
  /**
   * Old name for `value`; still works.
   * @deprecated Use `value`.
   */
  quantity?: number;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onQuantityChange?: (q: number) => void;
  /** Product name for labels. */
  name: string;
  /** Upper limit (stock or per-order cap). */
  max?: number;
  /** Text on the button at 0. */
  label?: string;
  /** "sm" in compact cards, "md" elsewhere. Default "md". */
  size?: "sm" | "md";
  /** "outline" (quick-commerce green outline) or "filled". */
  variant?: "outline" | "filled";
  /** Disables the control: not focusable or clickable, shown dimmed. */
  disabled?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * "+ Add" that becomes "− 1 +" in place. Focus stays inside as it morphs (to "+"
 * after adding, back to "Add" after the last one goes). Counts are announced.
 */
export const AddButton = forwardRef<HTMLButtonElement, AddButtonProps>(function AddButton(
  { value, onValueChange, quantity: quantityDeprecated, onQuantityChange: onQuantityChangeDeprecated, name, max = 99, label = "Add", size = "md", variant = "outline", disabled, className },
  ref,
) {
  const quantity = value ?? quantityDeprecated ?? 0;
  const onQuantityChange = onValueChange ?? onQuantityChangeDeprecated ?? (() => {});
  const reduced = useReducedMotion();
  const plus = useRef<HTMLButtonElement>(null);
  const add = useRef<HTMLButtonElement | null>(null);
  const prev = useRef(quantity);
  const hadFocus = useRef(false);
  const [say, setSay] = useState("");
  const atMax = quantity >= max;
  useEffect(() => {
    const was = prev.current;
    prev.current = quantity;
    if (was === quantity) return;
    if (hadFocus.current) {
      if (was === 0 && quantity > 0) requestAnimationFrame(() => plus.current?.focus({ preventScroll: true }));
      if (was > 0 && quantity === 0) requestAnimationFrame(() => add.current?.focus({ preventScroll: true }));
    }
    setSay(quantity === 0 ? `${name} removed` : `${quantity} in cart`);
  }, [quantity, name]);
  const track = { onFocus: () => (hadFocus.current = true), onBlur: () => (hadFocus.current = false) };
  return (
    <span className={cx("lkc-add", className)} data-size={size} data-variant={variant} data-qty={quantity > 0 || undefined}>
      <AnimatePresence initial={false} mode="popLayout">
        {quantity === 0 ? (
          <motion.span key="add" className="lkc-add__slot" initial={reduced ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }} transition={{ duration: 0.16 }}>
            <Pressable
              ref={(el) => {
                add.current = el;
                if (typeof ref === "function") ref(el);
                else if (ref) ref.current = el;
              }}
              className="lkc-add__btn"
              aria-label={`${label} ${name}`}
              disabled={disabled}
              hapticKind="medium"
              pressScale={0.94}
              magnetic={false}
              {...track}
              onClick={(e) => {
                e.stopPropagation();
                onQuantityChange(1);
              }}
            >
              <span aria-hidden="true">{label}</span>
              <ShopIcon name="plus" size={size === "sm" ? 14 : 16} strokeWidth={2.4} />
            </Pressable>
          </motion.span>
        ) : (
          <motion.span
            key="step"
            className="lkc-add__slot lkc-add__step"
            role="group"
            aria-label={`${name} quantity`}
            initial={reduced ? false : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 520, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            <Pressable className="lkc-add__q" aria-label={quantity === 1 ? `Remove ${name}` : `Remove one ${name}`} hapticKind="light" pressScale={0.86} magnetic={false} {...track} onClick={() => onQuantityChange(quantity - 1)}>
              <ShopIcon name={quantity === 1 ? "trash" : "minus"} size={size === "sm" ? 14 : 16} strokeWidth={2.4} />
            </Pressable>
            <motion.span key={quantity} className="lkc-add__n" initial={reduced ? false : { y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.14 }} aria-hidden="true">
              {quantity}
            </motion.span>
            <Pressable
              ref={plus}
              className="lkc-add__q"
              aria-label={atMax ? `Add one more ${name}, limit reached (${max})` : `Add one more ${name}`}
              aria-disabled={atMax || undefined}
              hapticKind={atMax ? "warning" : "light"}
              pressScale={0.86}
              magnetic={false}
              {...track}
              onClick={() => (atMax ? haptic("warning") : onQuantityChange(quantity + 1))}
            >
              <ShopIcon name="plus" size={size === "sm" ? 14 : 16} strokeWidth={2.4} />
            </Pressable>
          </motion.span>
        )}
      </AnimatePresence>
      <span className="lk-sr-only" aria-live="polite">
        {say}
      </span>
    </span>
  );
});

/* ================================================================== product card */

export interface ProductCardProps {
  /** The product: title, images, prices, rating, stock. */
  product: Product;
  /** "grid" (catalogue), "compact" (quick-commerce tile), "row" (list / search results). */
  variant?: "grid" | "compact" | "row";
  /** Opens the product. Makes the whole card clickable; the title is the real link/button. */
  onOpen?: (p: Product) => void;
  /** Link for the title (the card's one link); otherwise `onOpen` is used. */
  href?: string;
  /** Enables the "+ Add" stepper. */
  quantity?: number;
  /** Shows the Add ⇄ stepper; called with the quantity, the product and the image (for fly-to-cart). */
  onQuantityChange?: (q: number, p: Product, from: HTMLElement | null) => void;
  /** Whether it is in your wishlist (heart filled). */
  saved?: boolean;
  /** Shows the heart; called with the new saved state. */
  onSavedChange?: (saved: boolean, p: Product) => void;
  /** Out of stock: shows Notify me and is called by it. */
  onNotify?: (p: Product) => void;
  /** Out of stock and already asked: shows "We'll let you know". */
  notified?: boolean;
  /** Show the rating row. Default true when there is one. */
  showRating?: boolean;
  /** Heading level for the title, to fit the page outline. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A product in a grid, list or quick-commerce shelf. The title is the one link, and
 * its hit area covers the card; heart and "+ Add" sit above it as their own buttons.
 */
export function ProductCard({ product: p, variant = "grid", onOpen, href, quantity, onQuantityChange, saved, onSavedChange, onNotify, notified, showRating = true, headingLevel = 3, className }: ProductCardProps) {
  const img = useRef<HTMLImageElement>(null);
  const out = p.stock === 0;
  const H = `h${headingLevel}` as "h3";
  const titleInner = (
    <>
      {p.brand && <span className="lkc-card__brand">{p.brand} </span>}
      <span className="lkc-card__name">{p.title}</span>
    </>
  );
  const delivery = p.etaMinutes != null ? null : p.delivery;
  return (
    <article className={cx("lkc-card", className)} data-variant={variant} data-out={out || undefined}>
      <div className="lkc-card__media">
        <img ref={img} src={p.image} alt={p.imageAlt ?? ""} loading="lazy" decoding="async" draggable={false} />
        {(p.badges?.length || p.etaMinutes != null) && (
          <span className="lkc-card__badges">
            {p.etaMinutes != null && (
              <ProductBadge tone="express" icon="bolt">
                <span className="lk-sr-only">Delivery in </span>
                {p.etaMinutes} min
              </ProductBadge>
            )}
            {p.badges?.slice(0, variant === "compact" ? 1 : 2).map((b) => (
              <ProductBadge key={b.label} tone={b.tone} icon={b.icon}>
                {b.label}
              </ProductBadge>
            ))}
          </span>
        )}
        {onSavedChange && variant !== "row" && <WishlistButton className="lkc-card__wish" saved={!!saved} onSavedChange={(v) => onSavedChange(v, p)} name={p.title} size={variant === "compact" ? 30 : 36} />}
        {out && <span className="lkc-card__outlabel">Out of stock</span>}
      </div>
      <div className="lkc-card__body">
        {p.sponsored && <ProductBadge tone="sponsored">Sponsored</ProductBadge>}
        {variant === "compact" && p.size && <span className="lkc-card__size">{p.size}</span>}
        <H className="lkc-card__title">
          {href ? (
            <a className="lkc-card__link" href={href}>
              {titleInner}
            </a>
          ) : onOpen ? (
            <button type="button" className="lkc-card__link" onClick={() => onOpen(p)}>
              {titleInner}
            </button>
          ) : (
            titleInner
          )}
        </H>
        {variant !== "compact" && p.size && <span className="lkc-card__size">{p.size}</span>}
        {showRating && p.rating != null && variant !== "compact" && <RatingStars value={p.rating} count={p.ratingCount} size={12} />}
        <Price price={p.price} was={p.was} unit={p.unit} size={variant === "grid" ? "md" : "sm"} layout={variant === "compact" ? "stacked" : "inline"} />
        {delivery && <span className="lkc-card__delivery">{delivery}</span>}
        <StockNote stock={p.stock} onNotify={onNotify ? () => onNotify(p) : undefined} notified={notified} />
        {variant !== "compact" && onQuantityChange && !out && (
          <span className="lkc-card__actions">
            <AddButton value={quantity ?? 0} onValueChange={(q) => onQuantityChange(q, p, img.current)} name={p.title} max={Math.min(p.maxQty ?? 99, p.stock ?? 99)} />
          </span>
        )}
        {variant === "compact" && onQuantityChange && !out && (
          // After the title and price in reading order; placed over the photo's corner by CSS.
          <span className="lkc-card__addfloat">
            <AddButton size="sm" value={quantity ?? 0} onValueChange={(q) => onQuantityChange(q, p, img.current)} name={p.title} max={Math.min(p.maxQty ?? 99, p.stock ?? 99)} />
          </span>
        )}
        {variant === "row" && onSavedChange && <WishlistButton className="lkc-card__wishrow" variant="plain" saved={!!saved} onSavedChange={(v) => onSavedChange(v, p)} name={p.title} size={36} />}
      </div>
    </article>
  );
}

/* ================================================================== variant pickers */

export interface SwatchOption {
  id: string;
  name: string;
  /** CSS colour (or gradient) for the dot. */
  color: string;
  soldOut?: boolean;
}

export interface SwatchPickerProps {
  /** Colours: id, name, CSS colour or image, and stock. */
  options: SwatchOption[];
  /** Id of the chosen swatch, or null. */
  value: string | null;
  /** Called with the id of the swatch the user picks. */
  onValueChange?: (id: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (id: string) => void;
  /** Group name and visible heading. Default "Colour". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Colour choice: native radios (arrow keys for free), the chosen name shown beside the label. */
export function SwatchPicker({ options, value, onValueChange, onChange: onChangeDeprecated, label = "Colour", className }: SwatchPickerProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const name = useId();
  const current = options.find((o) => o.id === value);
  return (
    <fieldset className={cx("lkc-pick lkc-swatches", className)}>
      <legend className="lkc-pick__legend">
        {label}
        {current && <span className="lkc-pick__current">: {current.name}</span>}
      </legend>
      <div className="lkc-pick__opts">
        {options.map((o) => (
          <label key={o.id} className="lkc-swatch" data-soldout={o.soldOut || undefined} title={o.name}>
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} disabled={o.soldOut} className="lkc-pick__input" />
            <span className="lkc-swatch__dot" style={{ background: o.color }} aria-hidden="true" />
            <span className="lk-sr-only">
              {o.name}
              {o.soldOut ? ", sold out" : ""}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export interface SizeOption {
  id: string;
  label: string;
  soldOut?: boolean;
  /** Units left; shows "Only N left" for the chosen size. */
  left?: number;
}

export interface SizePickerProps {
  /** Sizes: id, label, stock left. */
  options: SizeOption[];
  /** Id of the chosen size, or null. */
  value: string | null;
  /** Called with the id of the size the user picks. */
  onValueChange?: (id: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (id: string) => void;
  /** Group name and visible heading. Default "Size". */
  label?: string;
  /** Shows a Size guide link and is called by it. */
  onSizeGuide?: () => void;
  /** Error to show (e.g. "Select a size" after Add without one). */
  error?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Size chips as native radios. Sold-out sizes are struck and skipped; the guide link sits with the legend. */
export function SizePicker({ options, value, onValueChange, onChange: onChangeDeprecated, label = "Size", onSizeGuide, error, className }: SizePickerProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const name = useId();
  const errId = useId();
  const reduced = useReducedMotion();
  const current = options.find((o) => o.id === value);
  return (
    <fieldset className={cx("lkc-pick lkc-sizes", className)} aria-describedby={error ? errId : undefined} data-error={error ? "" : undefined}>
      <div className="lkc-pick__head">
        <legend className="lkc-pick__legend">
          {label}
          {current && <span className="lkc-pick__current">: {current.label}</span>}
        </legend>
        {onSizeGuide && (
          <button type="button" className="lkc-link lkc-pick__guide" onClick={onSizeGuide}>
            <ShopIcon name="ruler" size={16} /> Size guide
          </button>
        )}
      </div>
      <motion.div className="lkc-pick__opts" animate={error && !reduced ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }} transition={{ duration: 0.35 }} key={error ? "err" : "ok"}>
        {options.map((o) => (
          <label key={o.id} className="lkc-size" data-soldout={o.soldOut || undefined}>
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} disabled={o.soldOut} className="lkc-pick__input" />
            <span className="lkc-size__chip">
              {o.label}
              {o.soldOut && <span className="lk-sr-only">, sold out</span>}
            </span>
          </label>
        ))}
      </motion.div>
      {error ? (
        <p className="lkc-pick__error" id={errId} role="alert">
          <ShopIcon name="alert" size={14} strokeWidth={2.2} /> {error}
        </p>
      ) : current?.left != null && current.left <= 5 ? (
        <p className="lkc-pick__note">Only {current.left} left in {current.label}</p>
      ) : null}
    </fieldset>
  );
}

/* ================================================================== cart button + flight */

export interface CartButtonProps {
  /** Items in the cart (badge, capped at 99+). */
  count: number;
  /** Called when pressed. */
  onClick?: () => void;
  /** "bag" (fashion) or "cart" (grocery / general). */
  icon?: "bag" | "cart";
  /** Accessible name before the count. Default "Bag" or "Cart". */
  label?: string;
  /** Button size in px. Default 44. */
  size?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** Bag / cart with a count badge that pops (and glows briefly) when the count goes up. */
export const CartButton = forwardRef<HTMLButtonElement, CartButtonProps>(function CartButton({ count, onClick, icon = "bag", label, size = 44, className }, ref) {
  const reduced = useReducedMotion();
  const prev = useRef(count);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    if (count > prev.current) setBump((b) => b + 1);
    prev.current = count;
  }, [count]);
  const name = label ?? (icon === "bag" ? "Bag" : "Cart");
  return (
    <Pressable ref={ref} className={cx("lkc-cartbtn", className)} style={{ width: size, height: size }} aria-label={`${name}, ${count} ${count === 1 ? "item" : "items"}`} onClick={onClick} data-cart-target="">
      <ShopIcon name={icon} size={Math.round(size * 0.56)} />
      <AnimatePresence>
        {count > 0 && (
          <motion.span
            key={`b${bump}`}
            className="lkc-cartbtn__badge"
            data-glow={bump > 0 && !reduced ? "" : undefined}
            initial={reduced ? false : bump ? { scale: 0.6 } : { scale: 0 }}
            animate={{ scale: [bump && !reduced ? 1.35 : 1, 1] }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 600, damping: 18 }}
            aria-hidden="true"
          >
            {count > 99 ? "99+" : count}
          </motion.span>
        )}
      </AnimatePresence>
    </Pressable>
  );
});

/**
 * Drop a product into the cart: a copy of its image arcs into the cart button,
 * shrinking like an object falling into a bag; the cart then gives one soft bounce.
 * Transform and opacity only. Reduced motion: just the bounce. No-op on the server.
 */
export function flyToCart(from: Element | null | undefined, to: Element | null | undefined, opts: { duration?: number; /** Pass useReducedMotion() so the app setting is honoured, not just the OS one. */ reduced?: boolean } = {}) {
  if (typeof window === "undefined" || !from || !to) return;
  const reduced = opts.reduced ?? prefersReducedMotion();
  const bounce = () =>
    (to as HTMLElement).animate?.([{ transform: "scale(1)" }, { transform: "scale(0.86)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 380, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" });
  if (reduced || typeof (from as HTMLElement).animate !== "function") {
    bounce();
    return;
  }
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const size = Math.min(72, Math.max(36, Math.min(a.width, a.height) * 0.6));
  const ghost = document.createElement("div");
  ghost.setAttribute("aria-hidden", "true");
  const src = from instanceof HTMLImageElement ? from.currentSrc || from.src : null;
  ghost.style.cssText = `position:fixed;left:0;top:0;width:${size}px;height:${size}px;z-index:2147483000;pointer-events:none;border-radius:${size * 0.22}px;overflow:hidden;box-shadow:0 8px 24px rgb(0 0 0 / 0.22);background:#fff center/cover no-repeat;will-change:transform,opacity;${src ? `background-image:url("${src.replace(/"/g, "%22")}")` : ""}`;
  document.body.appendChild(ghost);
  const sx = a.left + a.width / 2 - size / 2;
  const sy = a.top + a.height / 2 - size / 2;
  const ex = b.left + b.width / 2 - size / 2;
  const ey = b.top + b.height / 2 - size / 2;
  const cx = (sx + ex) / 2;
  const cy = Math.min(sy, ey) - Math.max(60, Math.abs(ex - sx) * 0.3);
  const frames: Keyframe[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * sx + 2 * u * t * cx + t * t * ex;
    const y = u * u * sy + 2 * u * t * cy + t * t * ey;
    // Lift a touch, then fall in and shrink into the opening.
    const s = t < 0.2 ? 1 + t * 0.4 : 1.08 - (t - 0.2) * 1.05;
    frames.push({ transform: `translate(${x}px, ${y}px) scale(${Math.max(0.2, s)})`, opacity: t > 0.9 ? (1 - t) * 10 : 1, offset: t });
  }
  const anim = ghost.animate(frames, { duration: opts.duration ?? 560, easing: "cubic-bezier(0.5, 0, 0.3, 1)", fill: "both" });
  anim.onfinish = anim.oncancel = () => {
    ghost.remove();
    bounce();
  };
}

/* ================================================================== mini cart bar */

export interface MiniCartBarProps {
  /** Items in the cart; the bar hides at 0. */
  count: number;
  /** Cart total. */
  total: Money;
  /** Called by the bar's button. */
  onView: () => void;
  /** Delivery promise ("Delivery in 9 min"). */
  eta?: string;
  /** Last few product images. */
  thumbs?: string[];
  /** Button text. Default "View cart". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Sticky bar that slides up after the first add: items + total on the left, "View cart" on the right. */
export function MiniCartBar({ count, total, onView, eta, thumbs = [], label = "View cart", className }: MiniCartBarProps) {
  const reduced = useReducedMotion();
  const shop = useShop(total.currency);
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          className={cx("lkc-minicart", className)}
          initial={reduced ? { opacity: 0 } : { y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { y: 90, opacity: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
        >
          <button type="button" className="lkc-minicart__btn" onClick={onView}>
            {thumbs.length > 0 && (
              <span className="lkc-minicart__thumbs" aria-hidden="true">
                {thumbs.slice(-3).map((t, i) => (
                  <img key={`${t}-${i}`} src={t} alt="" decoding="async" />
                ))}
              </span>
            )}
            <span className="lkc-minicart__info">
              <span className="lkc-minicart__count">
                {count} {count === 1 ? "item" : "items"} · <span className="lkc-minicart__total">{shop.format(total)}</span>
              </span>
              {eta && (
                <span className="lkc-minicart__eta">
                  <ShopIcon name="bolt" size={12} filled /> {eta}
                </span>
              )}
            </span>
            <span className="lkc-minicart__cta">
              {label}
              <ShopIcon name="chevronRight" size={18} strokeWidth={2.4} />
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ================================================================== buy bar */

export interface BuyBarProps {
  /** Price shown on the left. */
  price: Money;
  /** Earlier price (struck through), or null. */
  was?: Money | null;
  /** Called by Add to bag. */
  onAdd: () => void;
  /** Shows Buy now and is called by it. */
  onBuy?: () => void;
  /** Shows "Added" with a link to the bag. */
  added?: boolean;
  /** After adding, the button becomes Go to bag and calls this. */
  onGoToBag?: () => void;
  /** Shows progress on the Add button. */
  adding?: boolean;
  /** Add button text. Default "Add to bag". */
  addLabel?: string;
  /** Buy button text. Default "Buy now". */
  buyLabel?: string;
  /** Disables the control: not focusable or clickable, shown dimmed. */
  disabled?: boolean;
  /** Extra line above the buttons ("Get it by Thu"). */
  note?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Product page CTA bar: price, then "Add to Bag" and "Buy Now" far enough apart
 * that thumbs don't hit the wrong one. After adding: "Added · Go to Bag".
 */
export function BuyBar({ price, was, onAdd, onBuy, added, onGoToBag, adding, addLabel = "Add to Bag", buyLabel = "Buy Now", disabled, note, className }: BuyBarProps) {
  return (
    <div className={cx("lkc-buybar", className)}>
      <div className="lkc-buybar__price">
        <Price price={price} was={was} size="md" layout="stacked" />
        {note && <span className="lkc-buybar__note">{note}</span>}
      </div>
      <div className="lkc-buybar__actions">
        {added ? (
          <Button variant="tinted" size="lg" onClick={onGoToBag} className="lkc-buybar__btn">
            <ShopIcon name="check" size={18} strokeWidth={2.4} /> Go to Bag
          </Button>
        ) : (
          <Button variant={onBuy ? "tinted" : "filled"} size="lg" onClick={onAdd} loading={adding} loadingLabel="Adding to bag" disabled={disabled} className="lkc-buybar__btn">
            {addLabel}
          </Button>
        )}
        {onBuy && (
          <Button variant="filled" size="lg" onClick={onBuy} disabled={disabled} className="lkc-buybar__btn">
            {buyLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
