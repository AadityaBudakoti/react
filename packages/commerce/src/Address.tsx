import { useEffect, useId, useRef, useState } from "react";
import { Button, Checkbox, cx } from "@aadi-ui/react";
import { useShop } from "./money";
import type { Market, Money } from "./money";
import { ShopIcon } from "./icons";
import type { ShopIconName } from "./icons";
import "./address.css";

/* ================================================================== model */

export type AddressLabel = "Home" | "Work" | "Other";

export interface Address {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  /** State / region. */
  region?: string;
  postal: string;
  /** ISO country (EU). */
  country?: string;
  label?: AddressLabel;
  isDefault?: boolean;
}

/** One-line rendering in the market's order (IN: …, City, State PIN · US: City, ST ZIP · EU: PostCode City). */
export function formatAddress(a: Address, market: Market): string {
  const street = [a.line1, a.line2, a.landmark].filter(Boolean).join(", ");
  if (market === "EU") return `${street}, ${a.postal} ${a.city}${a.country ? `, ${a.country}` : ""}`;
  if (market === "US") return `${street}, ${a.city}, ${a.region ?? ""} ${a.postal}`.replace(/\s+/g, " ");
  return `${street}, ${a.city}, ${a.region ?? ""} ${a.postal}`.replace(/\s+/g, " ");
}

const LABEL_ICON: Record<AddressLabel, ShopIconName> = { Home: "home", Work: "briefcase", Other: "location" };

/* ================================================================== list */

export interface AddressListProps {
  /** Saved addresses. */
  addresses: Address[];
  /** Id of the chosen address, or null. */
  value: string | null;
  /** Called with the id of the address the user picks. */
  onValueChange?: (id: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (id: string) => void;
  /** Shows Edit on each address and is called by it. */
  onEdit?: (a: Address) => void;
  /** Shows Add new address and is called by it. */
  onAdd?: () => void;
  /** Address ids that can't be delivered to, with reasons. */
  undeliverable?: Record<string, string>;
  /** Group name. Default "Delivery address". */
  legend?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Saved addresses as radio cards (arrow keys move between them), with Edit and "Add a new address". */
export function AddressList({ addresses, value, onValueChange, onChange: onChangeDeprecated, onEdit, onAdd, undeliverable = {}, legend = "Delivery address", className }: AddressListProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const shop = useShop();
  const name = useId();
  return (
    <fieldset className={cx("lkc-addrs", className)}>
      <legend className="lkc-addrs__legend">{legend}</legend>
      {addresses.map((a) => {
        const blocked = undeliverable[a.id];
        const descId = `${name}-${a.id}-d`;
        return (
          <div key={a.id} className="lkc-addr" data-checked={value === a.id || undefined} data-blocked={blocked ? "" : undefined}>
            <label className="lkc-addr__main">
              <input type="radio" name={name} value={a.id} checked={value === a.id} onChange={() => onChange(a.id)} disabled={!!blocked} aria-describedby={descId} className="lkc-addr__radio" />
              <span className="lkc-addr__text">
                <span className="lkc-addr__head">
                  <span className="lkc-addr__name">{a.name}</span>
                  {a.label && (
                    <span className="lkc-addr__tag">
                      <ShopIcon name={LABEL_ICON[a.label]} size={12} strokeWidth={2.2} />
                      {a.label}
                    </span>
                  )}
                  {a.isDefault && <span className="lkc-addr__tag" data-tone="default">Default</span>}
                </span>
                <span className="lkc-addr__lines" id={descId}>
                  {formatAddress(a, shop.market)}
                  <span className="lkc-addr__phone"> · {a.phone}</span>
                  {blocked && <span className="lkc-addr__blocked"> · {blocked}</span>}
                </span>
              </span>
            </label>
            {onEdit && (
              <button type="button" className="lkc-textbtn" onClick={() => onEdit(a)} aria-label={`Edit address: ${a.name}, ${a.label ?? a.line1}`}>
                Edit
              </button>
            )}
          </div>
        );
      })}
      {onAdd && (
        <button type="button" className="lkc-addrs__add" onClick={onAdd}>
          <ShopIcon name="plus" size={18} strokeWidth={2.2} /> Add a new address
        </button>
      )}
    </fieldset>
  );
}

/* ================================================================== form */

const IN_STATES = ["Andhra Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal"];
const US_STATES = ["AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"];
const EU_COUNTRIES = ["Austria", "Belgium", "Croatia", "Cyprus", "Estonia", "Finland", "France", "Germany", "Greece", "Ireland", "Italy", "Latvia", "Lithuania", "Luxembourg", "Malta", "Netherlands", "Portugal", "Slovakia", "Slovenia", "Spain"];

type FieldKey = "name" | "phone" | "postal" | "line1" | "line2" | "landmark" | "city" | "region" | "country";
interface FieldDef {
  key: FieldKey;
  label: string;
  autoComplete: string;
  required?: boolean;
  inputMode?: "numeric" | "tel" | "text";
  options?: string[];
  hint?: string;
  validate?: (v: string) => string | null;
  half?: boolean;
}

function fieldsFor(market: Market): FieldDef[] {
  const name: FieldDef = { key: "name", label: "Full name", autoComplete: "name", required: true };
  if (market === "IN")
    return [
      name,
      { key: "phone", label: "Mobile number", autoComplete: "tel-national", required: true, inputMode: "tel", hint: "10 digits, for delivery updates", validate: (v) => (/^[6-9]\d{9}$/.test(v.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "")) ? null : "Enter a 10-digit mobile number") },
      { key: "postal", label: "PIN code", autoComplete: "postal-code", required: true, inputMode: "numeric", validate: (v) => (/^[1-9]\d{5}$/.test(v) ? null : "Enter a 6-digit PIN code"), half: true },
      { key: "city", label: "City", autoComplete: "address-level2", required: true, half: true },
      { key: "line1", label: "Flat, house no., building", autoComplete: "address-line1", required: true },
      { key: "line2", label: "Area, street, sector", autoComplete: "address-line2", required: true },
      { key: "landmark", label: "Landmark (optional)", autoComplete: "off" },
      { key: "region", label: "State", autoComplete: "address-level1", required: true, options: IN_STATES },
    ];
  if (market === "US")
    return [
      name,
      { key: "phone", label: "Phone", autoComplete: "tel", required: true, inputMode: "tel", validate: (v) => (v.replace(/\D/g, "").length >= 10 ? null : "Enter a 10-digit phone number") },
      { key: "line1", label: "Street address", autoComplete: "address-line1", required: true },
      { key: "line2", label: "Apt, suite, unit (optional)", autoComplete: "address-line2" },
      { key: "city", label: "City", autoComplete: "address-level2", required: true },
      { key: "region", label: "State", autoComplete: "address-level1", required: true, options: US_STATES, half: true },
      { key: "postal", label: "ZIP code", autoComplete: "postal-code", required: true, inputMode: "numeric", validate: (v) => (/^\d{5}(-\d{4})?$/.test(v) ? null : "Enter a 5-digit ZIP code"), half: true },
    ];
  return [
    name,
    { key: "phone", label: "Phone", autoComplete: "tel", required: true, inputMode: "tel", hint: "Include the country code, e.g. +49", validate: (v) => (v.replace(/\D/g, "").length >= 8 ? null : "Enter a phone number") },
    { key: "line1", label: "Street and house number", autoComplete: "address-line1", required: true },
    { key: "line2", label: "Address line 2 (optional)", autoComplete: "address-line2" },
    { key: "postal", label: "Postcode", autoComplete: "postal-code", required: true, validate: (v) => (/^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/.test(v.trim()) ? null : "Enter a postcode"), half: true },
    { key: "city", label: "City", autoComplete: "address-level2", required: true, half: true },
    { key: "country", label: "Country", autoComplete: "country-name", required: true, options: EU_COUNTRIES },
  ];
}

export interface AddressFormProps {
  /** Values to start with (editing an address). */
  initial?: Partial<Address>;
  /** Called with the complete address once it passes validation. */
  onSubmit: (a: Address) => void;
  /** Called when the user cancels. */
  onCancel?: () => void;
  /** Look up city/region from a postal code (IN PIN → city + state). */
  onPostalLookup?: (postal: string) => Promise<{ city?: string; region?: string } | null>;
  /** "Use my current location". */
  onLocate?: () => void;
  /** Submit button text. Default "Save address". */
  submitLabel?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Address form shaped by the market: India (mobile, PIN that fills city/state,
 * flat/area/landmark, state), US (street, apt, city, state, ZIP), EU (street,
 * postcode, city, country). Real autocomplete tokens and keyboards; errors listed
 * and focus moves to the first one.
 */
export function AddressForm({ initial = {}, onSubmit, onCancel, onPostalLookup, onLocate, submitLabel = "Save address", className }: AddressFormProps) {
  const shop = useShop();
  const fields = fieldsFor(shop.market);
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [v, setV] = useState<Record<FieldKey, string>>(() => ({
    name: initial.name ?? "",
    phone: initial.phone ?? "",
    postal: initial.postal ?? "",
    line1: initial.line1 ?? "",
    line2: initial.line2 ?? "",
    landmark: initial.landmark ?? "",
    city: initial.city ?? "",
    region: initial.region ?? "",
    country: initial.country ?? "",
  }));
  const [label, setLabel] = useState<AddressLabel>(initial.label ?? "Home");
  const [isDefault, setDefault] = useState(!!initial.isDefault);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [looking, setLooking] = useState(false);
  const [lookupNote, setLookupNote] = useState("");
  const set = (k: FieldKey, val: string) => {
    setV((s) => ({ ...s, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  // PIN lookup fills city and state (India-style) once six digits are in.
  useEffect(() => {
    if (!onPostalLookup || shop.market !== "IN" || !/^[1-9]\d{5}$/.test(v.postal)) return;
    let live = true;
    setLooking(true);
    onPostalLookup(v.postal).then((r) => {
      if (!live) return;
      setLooking(false);
      if (r) {
        setV((s) => ({ ...s, city: r.city ?? s.city, region: r.region ?? s.region }));
        setLookupNote(`Filled in ${[r.city, r.region].filter(Boolean).join(", ")}`);
      }
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.postal, shop.market]);
  const validate = () => {
    const e: Partial<Record<FieldKey, string>> = {};
    for (const f of fields) {
      const val = v[f.key].trim();
      if (f.required && !val) e[f.key] = `${f.label.replace(/ \(optional\)$/, "")} is required`;
      else if (val && f.validate) {
        const m = f.validate(val);
        if (m) e[f.key] = m;
      }
    }
    return e;
  };
  const errorList = fields.filter((f) => errors[f.key]);
  return (
    <form
      ref={form}
      className={cx("lkc-aform", className)}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const errs = validate();
        setErrors(errs);
        const first = fields.find((f) => errs[f.key]);
        if (first) {
          requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[name="${first.key}"]`)?.focus());
          return;
        }
        onSubmit({
          id: initial.id ?? `a${Date.now()}`,
          name: v.name.trim(),
          phone: v.phone.trim(),
          line1: v.line1.trim(),
          line2: v.line2.trim() || undefined,
          landmark: v.landmark.trim() || undefined,
          city: v.city.trim(),
          region: v.region || undefined,
          postal: v.postal.trim(),
          country: v.country || undefined,
          label,
          isDefault,
        });
      }}
    >
      {onLocate && (
        <button type="button" className="lkc-aform__locate" onClick={onLocate}>
          <ShopIcon name="location" size={18} strokeWidth={2.2} /> Use my current location
        </button>
      )}
      {errorList.length > 1 && (
        <div className="lkc-aform__errors" role="alert">
          <p>Please fix {errorList.length} fields:</p>
          <ul>
            {errorList.map((f) => (
              <li key={f.key}>
                <a href={`#${id}-${f.key}`} onClick={(e) => (e.preventDefault(), form.current?.querySelector<HTMLElement>(`[name="${f.key}"]`)?.focus())}>
                  {errors[f.key]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="lkc-aform__grid">
        {fields.map((f) => {
          const fid = `${id}-${f.key}`;
          const err = errors[f.key];
          const desc = [f.hint && `${fid}-h`, err && `${fid}-e`, f.key === "postal" && lookupNote && `${fid}-l`].filter(Boolean).join(" ") || undefined;
          return (
            <div key={f.key} className="lkc-field" data-half={f.half || undefined} data-error={err ? "" : undefined}>
              <label htmlFor={fid} className="lkc-field__label">
                {f.label}
              </label>
              {f.options ? (
                <select id={fid} name={f.key} className="lkc-field__input" value={v[f.key]} onChange={(e) => set(f.key, e.target.value)} autoComplete={f.autoComplete} required={f.required} aria-invalid={err ? true : undefined} aria-describedby={desc}>
                  <option value="">Select</option>
                  {f.options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={fid}
                  name={f.key}
                  className="lkc-field__input"
                  value={v[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  autoComplete={f.autoComplete}
                  inputMode={f.inputMode}
                  type={f.inputMode === "tel" ? "tel" : "text"}
                  required={f.required}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={desc}
                />
              )}
              {f.hint && !err && (
                <span id={`${fid}-h`} className="lkc-field__hint">
                  {f.hint}
                </span>
              )}
              {f.key === "postal" && (looking || lookupNote) && !err && (
                <span id={`${fid}-l`} className="lkc-field__hint" aria-live="polite">
                  {looking ? "Looking up…" : lookupNote}
                </span>
              )}
              {err && (
                <span id={`${fid}-e`} className="lkc-field__error">
                  <ShopIcon name="alert" size={13} strokeWidth={2.4} /> {err}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <fieldset className="lkc-aform__labels">
        <legend className="lkc-field__label">Save as</legend>
        <div className="lkc-aform__chips">
          {(["Home", "Work", "Other"] as AddressLabel[]).map((l) => (
            <label key={l} className="lkc-pillradio">
              <input type="radio" name={`${id}-label`} checked={label === l} onChange={() => setLabel(l)} />
              <span>
                <ShopIcon name={LABEL_ICON[l]} size={14} strokeWidth={2.2} /> {l}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Checkbox checked={isDefault} onCheckedChange={setDefault}>
        Make this my default address
      </Checkbox>
      <div className="lkc-aform__actions">
        {onCancel && (
          <Button type="button" variant="plain" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="filled" size="lg">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/* ================================================================== delivery slots */

export interface DeliveryDay {
  id: string;
  /** "Today", "Tomorrow", "Thu". */
  label: string;
  /** "12 Dec". */
  date?: string;
}

export interface DeliverySlot {
  id: string;
  /** "7–9 AM". */
  label: string;
  fee?: Money;
  /** Fully booked. */
  full?: boolean;
  /** "Express · 30 min". */
  express?: boolean;
  /** "Few left". */
  note?: string;
}

export interface DeliverySlotPickerProps {
  /** Days to offer. */
  days: DeliveryDay[];
  /** Time slots per day id; booked ones are struck through. */
  slots: Record<string, DeliverySlot[]>;
  /** Chosen `{ day, slot }` (controlled). */
  value: { day: string; slot: string | null };
  /** Called with the new `{ day, slot }` when the user picks a day or a slot. */
  onValueChange?: (v: { day: string; slot: string | null }) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (v: { day: string; slot: string | null }) => void;
  /** Name of the day group. Default "Delivery day". */
  dayLegend?: string;
  /** Name of the time group. Default "Time". */
  timeLegend?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Day chips then time slots, both as native radio groups. Booked slots are disabled and say so; fees are shown. */
export function DeliverySlotPicker({ days, slots, value, onValueChange, onChange: onChangeDeprecated, dayLegend = "Delivery day", timeLegend = "Time", className }: DeliverySlotPickerProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const shop = useShop();
  const id = useId();
  const list = slots[value.day] ?? [];
  return (
    <div className={cx("lkc-slots", className)}>
      <fieldset className="lkc-slots__days">
        <legend className="lkc-field__label">{dayLegend}</legend>
        <div className="lkc-slots__dayrow">
          {days.map((d) => {
            const open = (slots[d.id] ?? []).some((s) => !s.full);
            return (
              <label key={d.id} className="lkc-day" data-closed={!open || undefined}>
                <input type="radio" name={`${id}-d`} checked={value.day === d.id} onChange={() => onChange({ day: d.id, slot: null })} />
                <span className="lkc-day__chip">
                  <span className="lkc-day__label">{d.label}</span>
                  {d.date && <span className="lkc-day__date">{d.date}</span>}
                  {!open && <span className="lkc-day__date">Full</span>}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="lkc-slots__times">
        <legend className="lkc-field__label">{timeLegend}</legend>
        <div className="lkc-slots__grid">
          {list.map((s) => (
            <label key={s.id} className="lkc-slot" data-full={s.full || undefined} data-express={s.express || undefined}>
              <input type="radio" name={`${id}-t`} checked={value.slot === s.id} disabled={s.full} onChange={() => onChange({ day: value.day, slot: s.id })} />
              <span className="lkc-slot__chip">
                <span className="lkc-slot__label">
                  {s.express && <ShopIcon name="bolt" size={13} filled />}
                  {s.label}
                </span>
                <span className="lkc-slot__fee">{s.full ? "Booked" : s.fee && s.fee.amount > 0 ? shop.format(s.fee) : "Free"}</span>
                {s.note && !s.full && <span className="lkc-slot__note">{s.note}</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
