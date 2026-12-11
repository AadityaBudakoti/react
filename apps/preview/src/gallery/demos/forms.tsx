/** Gallery demos for batch 2.1. Each demo is an exported function; its entry goes in ../meta/forms.ts. */
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Button,
  Calendar,
  Checkbox,
  CheckboxGroup,
  Combobox,
  CopyButton,
  DatePicker,
  DateRangePicker,
  ErrorSummary,
  Field,
  FileUpload,
  InputGroup,
  MultiSelect,
  NativeSelect,
  OTPInput,
  PasswordStrength,
  PhoneInput,
  RadioGroup,
  ResendCode,
  SearchInput,
  SegmentedControl,
  Select,
  TagInput,
  TextInput,
  Textarea,
  TimePicker,
  addDays,
  todayISO,
  type DateRange,
  type FormError,
  type ListOption,
  type UploadItem,
} from "@aadi-ui/react";
import type { DemoProps } from "../types";
export type { DemoProps };

const col = { display: "grid", gap: 18, width: "min(100%, 380px)" } as const;
const wide = { display: "grid", gap: 18, width: "min(100%, 560px)" } as const;
const row = { display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start" } as const;

/** Shows the current value under a demo (also read by the tests). */
function Out({ children, label = "Value" }: { children: ReactNode; label?: string }) {
  return (
    <p data-out style={{ margin: 0, font: "12.5px var(--lk-font)", color: "var(--lk-text-secondary)", overflowWrap: "anywhere" }}>
      {label}: <code style={{ color: "var(--lk-text)", fontVariantNumeric: "tabular-nums" }}>{children}</code>
    </p>
  );
}

const Ico = {
  mail: <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="2.5" y="4.5" width="15" height="11" rx="2.5" /><path d="m3.5 6 6.5 5 6.5-5" /></svg>,
  user: <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10" cy="7" r="3.3" /><path d="M3.8 17c.8-3.2 3.3-5 6.2-5s5.4 1.8 6.2 5" /></svg>,
  at: <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10" cy="10" r="3" /><path d="M13 10v1.3a2.2 2.2 0 0 0 4.4 0V10A7.4 7.4 0 1 0 14 16" /></svg>,
  clinic: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M4 20V9l8-5 8 5v11z" /><path d="M12 10v6M9 13h6" strokeLinecap="round" /></svg>,
  video: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3" y="6" width="13" height="12" rx="2.5" /><path d="m16 11 5-3v8l-5-3z" /></svg>,
  home: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" /></svg>,
};

// ---------------------------------------------------------------- Field
export function FieldDemo({ thumb }: DemoProps) {
  const [bio, setBio] = useState("Product designer in Pune. Tea over coffee.");
  const [user, setUser] = useState("riya.k");
  const taken = ["admin", "riya", "support"];
  const userError = !user ? "Choose a username." : taken.includes(user.toLowerCase()) ? `“${user}” is taken. Try ${user}.design or ${user}27.` : !/^[a-z0-9._]+$/i.test(user) ? "Use letters, numbers, dots and underscores only." : undefined;
  return (
    <div style={col}>
      <Field label="Username" required hint="This is how people find you." error={userError}>
        <TextInput value={user} onValueChange={setUser} leadingIcon={Ico.at} autoComplete="username" spellCheck={false} />
      </Field>
      {!thumb && (
        <>
          <Field label="Bio" optional maxLength={80} hint="Shown on your profile.">
            <Textarea value={bio} onValueChange={setBio} minRows={2} maxRows={5} />
          </Field>
          <Field label="Password" labelAction={<a href="#forgot" onClick={(e) => e.preventDefault()}>Forgot password?</a>}>
            <TextInput type="password" defaultValue="correct horse" autoComplete="current-password" />
          </Field>
          <Field label="Any native control works too" hint="Pass a function and spread its argument onto the input.">
            {(p) => <input {...p} type="range" min={0} max={10} defaultValue={4} style={{ width: "100%" }} />}
          </Field>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- TextInput
export function TextInputDemo({ thumb }: DemoProps) {
  const [q, setQ] = useState("Dehradun");
  const [checking, setChecking] = useState(false);
  return (
    <div style={col}>
      <Field label="Email">
        <TextInput type="email" leadingIcon={Ico.mail} placeholder="you@example.com" autoComplete="email" inputMode="email" clearable defaultValue="asha.verma@example.com" />
      </Field>
      <Field label="Password">
        <TextInput type="password" autoComplete="new-password" defaultValue="hunter2!" />
      </Field>
      {!thumb && (
        <>
          <Field label="City" hint="Clearable, with a loading state.">
            <TextInput
              value={q}
              onValueChange={(v) => {
                setQ(v);
                setChecking(true);
                window.setTimeout(() => setChecking(false), 700);
              }}
              clearable
              loading={checking}
            />
          </Field>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, alignItems: "center" }}>
            <TextInput size="sm" aria-label="Small" placeholder="Small" />
            <TextInput size="md" aria-label="Medium" placeholder="Medium" />
            <TextInput size="lg" aria-label="Large" placeholder="Large" />
          </div>
          <Field label="PAN" error="Enter 10 characters, like ABCDE1234F.">
            <TextInput defaultValue="ABCD123" autoCapitalize="characters" />
          </Field>
          <Field label="Member ID" hint="Read-only: can be selected and copied.">
            <TextInput readOnly defaultValue="LK-2026-004812" />
          </Field>
          <Field label="Referral code" disabled>
            <TextInput defaultValue="Not available" />
          </Field>
          <Field label="A very long label that wraps onto a second line on narrow screens without pushing the field around">
            <TextInput defaultValue="And a very long value that keeps going well past the edge of the box so it has to scroll" />
          </Field>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Textarea
export function TextareaDemo() {
  const [v, setV] = useState("");
  return (
    <div style={col}>
      <Field label="Delivery instructions" optional maxLength={140} hint="Grows as you type, up to 6 lines.">
        <Textarea value={v} onValueChange={setV} minRows={2} maxRows={6} placeholder="Gate code, landmark, when to call…" />
      </Field>
      <Field label="Feedback" hint="Resizable by dragging the corner.">
        <Textarea resize="vertical" minRows={3} defaultValue={"Loved the new layout.\nThe search could be faster on 3G."} />
      </Field>
    </div>
  );
}

// ---------------------------------------------------------------- InputGroup
export function InputGroupDemo() {
  const [amt, setAmt] = useState("2,500");
  return (
    <div style={col}>
      <Field label="Amount" hint="Including GST.">
        <InputGroup prefix="₹" suffix="/month" variant="inline">
          <TextInput value={amt} onValueChange={(v) => setAmt(v.replace(/[^\d,]/g, ""))} inputMode="numeric" />
        </InputGroup>
      </Field>
      <Field label="Website">
        <InputGroup prefix="https://" suffix=".com">
          <TextInput defaultValue="riya-designs" autoCapitalize="off" spellCheck={false} />
        </InputGroup>
      </Field>
      <Field label="Weight">
        <InputGroup suffix="kg">
          <TextInput defaultValue="62.5" inputMode="decimal" />
        </InputGroup>
      </Field>
      <Field label="Invite link">
        <InputGroup suffix={<CopyButton value="https://example.com/join/8F3K-2QX" />}>
          <TextInput readOnly defaultValue="https://example.com/join/8F3K-2QX" />
        </InputGroup>
      </Field>
    </div>
  );
}

// ---------------------------------------------------------------- Select
const STATES: ListOption[] = [
  { value: "UK", label: "Uttarakhand", group: "North" },
  { value: "HP", label: "Himachal Pradesh", group: "North" },
  { value: "PB", label: "Punjab", group: "North" },
  { value: "DL", label: "Delhi", group: "North", description: "Union territory" },
  { value: "MH", label: "Maharashtra", group: "West" },
  { value: "GJ", label: "Gujarat", group: "West" },
  { value: "GA", label: "Goa", group: "West" },
  { value: "RJ", label: "Rajasthan", group: "West" },
  { value: "KA", label: "Karnataka", group: "South" },
  { value: "KL", label: "Kerala", group: "South" },
  { value: "TN", label: "Tamil Nadu", group: "South" },
  { value: "TG", label: "Telangana", group: "South" },
  { value: "AP", label: "Andhra Pradesh", group: "South" },
  { value: "LD", label: "Lakshadweep", group: "South", disabled: true, description: "No delivery yet" },
  { value: "WB", label: "West Bengal", group: "East" },
  { value: "OD", label: "Odisha", group: "East" },
  { value: "AS", label: "Assam", group: "East" },
  { value: "BR", label: "Bihar", group: "East" },
];

export function SelectDemo({ thumb }: DemoProps) {
  const [st, setSt] = useState<string | null>("MH");
  const [plan, setPlan] = useState<string | null>(null);
  return (
    <div style={col}>
      <Field label="State" hint="Type to jump: “ke” → Kerala.">
        <Select options={STATES} value={st} onValueChange={setSt} name="state" sheetTitle="State" />
      </Field>
      {!thumb && (
        <>
          <Out>{st ?? "none"}</Out>
          <Field label="Plan" error={plan ? undefined : "Choose a plan."} required>
            <Select
              value={plan}
              onValueChange={setPlan}
              placeholder="Choose a plan"
              options={[
                { value: "free", label: "Free", description: "1 project, community support", aside: "₹0" },
                { value: "pro", label: "Pro", description: "Unlimited projects, priority support", aside: "₹499" },
                { value: "team", label: "Team", description: "Everything in Pro, for 5 people", aside: "₹1,999" },
              ]}
            />
          </Field>
          <div style={row}>
            <Select size="sm" aria-label="Sort" defaultValue="new" options={[{ value: "new", label: "Newest" }, { value: "price", label: "Price" }, { value: "rating", label: "Rating" }]} />
            <Select size="lg" aria-label="Disabled select" disabled defaultValue="a" options={[{ value: "a", label: "Disabled" }]} />
          </div>
        </>
      )}
    </div>
  );
}

export function NativeSelectDemo() {
  const [v, setV] = useState("");
  return (
    <div style={col}>
      <Field label="Year of study" required>
        <NativeSelect value={v} onValueChange={setV} placeholder="Choose…" required options={[{ value: "1", label: "First year" }, { value: "2", label: "Second year" }, { value: "3", label: "Third year" }, { value: "4", label: "Final year" }]} name="year" />
      </Field>
      <Field label="Branch">
        <NativeSelect defaultValue="cse" options={[{ value: "cse", label: "Computer Science", group: "Engineering" }, { value: "ece", label: "Electronics", group: "Engineering" }, { value: "me", label: "Mechanical", group: "Engineering" }, { value: "bba", label: "BBA", group: "Management" }]} />
      </Field>
      <Out>{v || "none"}</Out>
    </div>
  );
}

// ---------------------------------------------------------------- Combobox
const CITIES: ListOption[] = [
  "Ahmedabad", "Bengaluru", "Bhopal", "Bhubaneswar", "Chandigarh", "Chennai", "Coimbatore", "Dehradun", "Delhi", "Guwahati", "Hyderabad", "Indore", "Jaipur", "Kanpur", "Kochi", "Kolkata", "Lucknow", "Ludhiana", "Madurai", "Mumbai", "Mysuru", "Nagpur", "Nashik", "Patna", "Puducherry", "Pune", "Raipur", "Rishikesh", "Shimla", "Srinagar", "Surat", "Thiruvananthapuram", "Udaipur", "Vadodara", "Varanasi", "Visakhapatnam",
].map((c) => ({ value: c.toLowerCase(), label: c, keywords: c === "Bengaluru" ? ["Bangalore"] : c === "Mumbai" ? ["Bombay"] : c === "Chennai" ? ["Madras"] : c === "Kolkata" ? ["Calcutta"] : c === "Mysuru" ? ["Mysore"] : c === "Thiruvananthapuram" ? ["Trivandrum"] : undefined }));

export function ComboboxDemo({ thumb }: DemoProps) {
  const [city, setCity] = useState<string | null>("dehradun");
  const [tags, setTags] = useState<ListOption[]>([{ value: "bug", label: "Bug" }, { value: "design", label: "Design" }, { value: "perf", label: "Performance" }]);
  const [tag, setTag] = useState<string | null>(null);
  return (
    <div style={col}>
      <Field label="City" hint="Old names work too: try “Bangalore” or “Madras”.">
        <Combobox options={CITIES} value={city} onValueChange={setCity} name="city" placeholder="Search cities" />
      </Field>
      {!thumb && (
        <>
          <Out>{city ?? "none"}</Out>
          <Field label="Label" hint="Type a new one to create it.">
            <Combobox
              options={tags}
              value={tag}
              onValueChange={setTag}
              onCreate={(t) => {
                const v = t.toLowerCase().replace(/\s+/g, "-");
                setTags((x) => [...x, { value: v, label: t }]);
                return v;
              }}
              placeholder="Choose or create"
            />
          </Field>
          <Out label="Label">{tag ?? "none"}</Out>
          <AsyncCombobox />
        </>
      )}
    </div>
  );
}

function AsyncCombobox() {
  const [text, setText] = useState("");
  const [results, setResults] = useState<ListOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [v, setV] = useState<string | null>(null);
  const seq = useRef(0);
  useEffect(() => {
    const n = ++seq.current;
    if (!text.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    // Pretend network: 600 ms, and only the latest answer counts.
    const t = window.setTimeout(() => {
      if (n !== seq.current) return;
      setResults(CITIES.filter((c) => c.label.toLowerCase().includes(text.trim().toLowerCase()) || c.keywords?.some((k) => k.toLowerCase().includes(text.trim().toLowerCase()))).map((c) => ({ ...c, aside: `${(c.label.length * 7) % 40 + 3} stores` })));
      setLoading(false);
    }, 600);
    return () => window.clearTimeout(t);
  }, [text]);
  return (
    <Field label="Store finder (async)" hint="Results arrive after a 600 ms pretend request.">
      <Combobox options={results} filter={false} loading={loading} inputValue={text} onInputChange={setText} value={v} onValueChange={setV} placeholder="Start typing a city" emptyMessage={text ? "No stores in that city yet" : "Type to search"} />
    </Field>
  );
}

// ---------------------------------------------------------------- MultiSelect / TagInput
const LANGS: ListOption[] = ["Hindi", "English", "Bengali", "Marathi", "Telugu", "Tamil", "Gujarati", "Urdu", "Kannada", "Odia", "Malayalam", "Punjabi", "Assamese", "Garhwali"].map((l) => ({ value: l.toLowerCase(), label: l }));

export function MultiSelectDemo({ thumb }: DemoProps) {
  const [langs, setLangs] = useState<string[]>(["hindi", "english"]);
  return (
    <div style={col}>
      <Field label="Languages you speak" hint="Up to 3. Backspace removes the last one.">
        <MultiSelect options={LANGS} value={langs} onValueChange={setLangs} max={3} name="languages" placeholder="Search languages" />
      </Field>
      {!thumb && <Out>{langs.join(", ") || "none"}</Out>}
    </div>
  );
}

export function TagInputDemo() {
  const [emails, setEmails] = useState<string[]>(["asha@example.com"]);
  return (
    <div style={col}>
      <Field label="Invite people" hint="Enter or comma adds one. Paste a list to add many.">
        <TagInput value={emails} onValueChange={setEmails} inputMode="email" placeholder="name@example.com" max={5} name="invite" validate={(t) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? null : `“${t}” isn’t an email address.`)} />
      </Field>
      <Out>{emails.join(", ") || "none"}</Out>
    </div>
  );
}

// ---------------------------------------------------------------- RadioGroup
export function RadioGroupDemo({ thumb }: DemoProps) {
  const [ship, setShip] = useState<string | null>("standard");
  const [plan, setPlan] = useState<string | null>("monthly");
  return (
    <div style={wide}>
      <RadioGroup
        label="Delivery"
        variant="cards"
        orientation="horizontal"
        value={ship}
        onValueChange={setShip}
        name="delivery"
        options={[
          { value: "standard", label: "Standard", description: "3–5 days", aside: "Free", icon: Ico.home },
          { value: "express", label: "Express", description: "Tomorrow by 9 pm", aside: "₹99", icon: Ico.clinic },
          { value: "pickup", label: "Store pickup", description: "Unavailable for this item", aside: "Free", disabled: true, icon: Ico.video },
        ]}
      />
      {!thumb && (
        <>
          <Out>{ship}</Out>
          <RadioGroup label="Billing" orientation="horizontal" value={plan} onValueChange={setPlan} options={[{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly", description: "2 months free" }]} />
          <RadioGroup label="Notify me" hint="You can change this later." error="Choose how we should reach you." options={[{ value: "sms", label: "SMS" }, { value: "wa", label: "WhatsApp" }, { value: "none", label: "Don’t notify me" }]} />
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- CheckboxGroup
export function CheckboxGroupDemo({ thumb }: DemoProps) {
  const [v, setV] = useState<string[]>(["veg"]);
  const [t, setT] = useState<string[]>([]);
  return (
    <div style={col}>
      <CheckboxGroup
        label="Toppings"
        selectAll
        value={v}
        onValueChange={setV}
        name="toppings"
        options={[{ value: "veg", label: "Veggies", description: "Onion, capsicum, tomato" }, { value: "paneer", label: "Paneer tikka" }, { value: "corn", label: "Sweet corn" }, { value: "jalapeno", label: "Jalapeño", disabled: true, description: "Out of stock" }]}
      />
      {!thumb && (
        <>
          <Out>{v.join(", ") || "none"}</Out>
          <CheckboxGroup label="Interests" min={1} max={2} value={t} onValueChange={setT} orientation="horizontal" options={[{ value: "music", label: "Music" }, { value: "travel", label: "Travel" }, { value: "food", label: "Food" }, { value: "sport", label: "Sport" }]} />
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Calendar / pickers
const isSunday = (d: string) => new Date(d + "T00:00:00Z").getUTCDay() === 0;

export function CalendarDemo({ thumb }: DemoProps) {
  const today = todayISO();
  const [d, setD] = useState<string | null>(addDays(today, 2));
  const [locale, setLocale] = useState("en-IN");
  return (
    <div style={{ display: "grid", gap: 14, justifyItems: "center" }}>
      {!thumb && <SegmentedControl size="sm" aria-label="Locale" value={locale} onValueChange={setLocale} options={[{ value: "en-IN", label: "English (India)" }, { value: "en-US", label: "English (US)" }, { value: "de-DE", label: "Deutsch" }, { value: "hi-IN", label: "हिन्दी" }]} />}
      <Calendar value={d} onValueChange={setD} locale={locale} min={today} max={addDays(today, 120)} isDateUnavailable={isSunday} aria-label="Delivery date" />
      {!thumb && <Out>{d ?? "none"}</Out>}
    </div>
  );
}

export function DatePickerDemo({ thumb }: DemoProps) {
  const today = todayISO();
  const [d, setD] = useState<string | null>(null);
  const [dob, setDob] = useState<string | null>("2004-08-15");
  const [err, setErr] = useState<string | null>(null);
  return (
    <div style={col}>
      <Field label="Appointment date" hint="No Sundays. Type it (DD/MM/YYYY) or pick it.">
        <DatePicker value={d} onValueChange={setD} locale="en-IN" min={today} max={addDays(today, 90)} isDateUnavailable={isSunday} name="date" onInputError={setErr} />
      </Field>
      {!thumb && (
        <>
          <Out>{d ?? "none"}{err ? " (typing error shown)" : ""}</Out>
          <Field label="Date of birth (US format)" hint="MM/DD/YYYY. Tap the month title to jump years.">
            <DatePicker value={dob} onValueChange={setDob} locale="en-US" max={today} />
          </Field>
          <Field label="Geburtsdatum" hint="German: TT.MM.JJJJ, weeks start on Monday.">
            <DatePicker defaultValue="1999-12-31" locale="de-DE" placeholder="TT.MM.JJJJ" />
          </Field>
        </>
      )}
    </div>
  );
}

export function DateRangePickerDemo({ thumb }: DemoProps) {
  const today = todayISO();
  const [r, setR] = useState<DateRange>({ start: addDays(today, 7), end: addDays(today, 10) });
  return (
    <div style={col}>
      <Field label="Stay" hint="Hover to preview the range. Presets on the side.">
        <DateRangePicker value={r} onValueChange={setR} locale="en-IN" min={addDays(today, -365)} startName="checkin" endName="checkout" />
      </Field>
      {!thumb && <Out>{r.start ?? "…"} → {r.end ?? "…"}</Out>}
    </div>
  );
}

export function TimePickerDemo({ thumb }: DemoProps) {
  const [t, setT] = useState<string | null>("10:30");
  return (
    <div style={col}>
      <Field label="Pickup time" hint="Between 9 am and 6 pm. Try typing “430p”.">
        <TimePicker value={t} onValueChange={setT} locale="en-IN" min="09:00" max="18:00" step={15} name="time" />
      </Field>
      {!thumb && (
        <>
          <Out>{t ?? "none"}</Out>
          <Field label="Abfahrt" hint="24-hour clock from the locale (de-DE).">
            <TimePicker defaultValue="21:45" locale="de-DE" step={30} />
          </Field>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- OTP
export function OTPInputDemo({ thumb }: DemoProps) {
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "wrong" | "ok">("idle");
  const [tries, setTries] = useState(0);
  return (
    <div style={{ ...col, justifyItems: "start" }}>
      <Field label="Verification code" hint="Sent to +91 98765 •••10. Hint: 246810 is right." error={state === "wrong" ? "That code didn’t match. Check the SMS and try again." : undefined}>
        <OTPInput
          value={code}
          onValueChange={(c) => {
            setCode(c);
            if (state === "wrong") setState("idle");
          }}
          name="otp"
          errorKey={tries}
          onComplete={(c) => {
            setState("checking");
            window.setTimeout(() => {
              if (c === "246810") setState("ok");
              else {
                setState("wrong");
                setTries((n) => n + 1);
              }
            }, 400);
          }}
        />
      </Field>
      {!thumb && (
        <>
          <ResendCode seconds={30} onResend={() => new Promise((r) => window.setTimeout(r, 300))} />
          <Out label="Status">{state}</Out>
          <Field label="Recovery key (masked, letters and digits)">
            <OTPInput length={4} type="alphanumeric" masked size="sm" />
          </Field>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Phone
export function PhoneInputDemo({ thumb }: DemoProps) {
  const [v, setV] = useState("+919876543210");
  const [valid, setValid] = useState(true);
  const [touched, setTouched] = useState(false);
  return (
    <div style={col}>
      <Field label="Mobile number" hint="Paste a number with +1, +44… to switch country." error={touched && !valid ? "Enter a complete mobile number." : undefined}>
        <PhoneInput
          value={v}
          onValueChange={(e, d) => {
            setV(e);
            setValid(d.valid);
          }}
          locale="en-IN"
          name="phone"
        />
      </Field>
      {!thumb && (
        <>
          <button type="button" className="lk-sr-only" onFocus={() => setTouched(true)}>Done</button>
          <Out label="E.164">{v || "empty"}</Out>
          <Field label="Work phone" optional>
            <PhoneInput defaultCountry="GB" locale="en-GB" onValueChange={() => setTouched(true)} />
          </Field>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- File upload
/** Pretend upload: ~1.2 s with progress; files with "fail" in the name fail once. */
const failedOnce = new Set<string>();
function fakeUpload(file: File, { onProgress, signal }: { onProgress: (p: number) => void; signal: AbortSignal }) {
  return new Promise<void>((resolve, reject) => {
    let p = 0;
    const t = window.setInterval(() => {
      p += 0.09;
      onProgress(Math.min(1, p));
      if (file.name.includes("fail") && p > 0.4 && !failedOnce.has(file.name)) {
        failedOnce.add(file.name);
        window.clearInterval(t);
        reject(new Error("Connection lost. Retry to try again."));
      } else if (p >= 1) {
        window.clearInterval(t);
        resolve();
      }
    }, 110);
    signal.addEventListener("abort", () => window.clearInterval(t));
  });
}

function makeImage(): File {
  // A tiny generated PNG (no external photos): an 8×8 gradient.
  const b64 = "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAg0lEQVR4nAXBIQEAIAwAQZKsxmpQgwboGRpgpmmwBmjM9Js14a7JRCd9MiY28UlM3qTJQhd9MRa28EUs3qLJRjd9Mza28U1s3qbJQQ/9MA528EMc3qFJoEEPRmCBBxG8oMlFL/0yLnbxS1zepUmiSU9GYoknkbykSaFFL0ZhhRdRvOIDaUl/gdEjc6MAAAAASUVORK5CYII=";
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new File([arr], "pan-card-scan.png", { type: "image/png" });
}

export function FileUploadDemo({ thumb }: DemoProps) {
  const initial = useMemo<UploadItem[]>(() => (thumb ? [] : [{ id: "seed", file: makeImage(), status: "done", progress: 1 }]), [thumb]);
  const [items, setItems] = useState<UploadItem[]>(initial);
  return (
    <div style={wide}>
      <Field label="Documents" hint="Name a file with “fail” to see a failed upload and retry.">
        <FileUpload value={items} onValueChange={setItems} accept=".pdf,image/png,image/jpeg" typesLabel="PDF, PNG or JPG" maxSize={5_000_000} maxFiles={3} upload={fakeUpload} name="documents" locale="en-IN" />
      </Field>
      {!thumb && <Out label="Files">{items.map((i) => `${i.file.name} (${i.status})`).join(", ") || "none"}</Out>}
    </div>
  );
}

// ---------------------------------------------------------------- Password strength
export function PasswordStrengthDemo() {
  const [pw, setPw] = useState("monsoon");
  return (
    <div style={col}>
      <Field label="New password">
        {(p) => (
          <>
            <TextInput {...p} aria-describedby={[p["aria-describedby"], "pw-rules"].filter(Boolean).join(" ")} type="password" autoComplete="new-password" value={pw} onValueChange={setPw} />
            <PasswordStrength password={pw} id="pw-rules" />
          </>
        )}
      </Field>
    </div>
  );
}

// ---------------------------------------------------------------- Search
export function SearchInputDemo() {
  const [q, setQ] = useState("");
  const [searched, setSearched] = useState("");
  return (
    <div style={col}>
      <SearchInput aria-label="Search orders" placeholder="Search orders" value={q} onValueChange={setQ} onSearch={setSearched} />
      <SearchInput aria-label="Search (small)" size="sm" shortcut={null} placeholder="Filter…" />
      <Out label="Searched">{searched || "nothing yet"}</Out>
    </div>
  );
}

// ---------------------------------------------------------------- Error summary
export function ErrorSummaryDemo() {
  const [n, setN] = useState(0);
  const errors: FormError[] = n ? [{ id: "es-name", message: "Enter your full name" }, { id: "es-pin", message: "PIN code must be 6 digits" }] : [];
  return (
    <form
      style={col}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setN((x) => x + 1);
      }}
    >
      <ErrorSummary errors={errors} focusKey={n} />
      <Field label="Full name" id="es-name" error={n ? "Enter your full name" : undefined}>
        <TextInput autoComplete="name" />
      </Field>
      <Field label="PIN code" id="es-pin" error={n ? "PIN code must be 6 digits" : undefined}>
        <TextInput defaultValue="2480" inputMode="numeric" autoComplete="postal-code" />
      </Field>
      <div><Button type="submit">Save address</Button></div>
    </form>
  );
}

// ---------------------------------------------------------------- Form example
type Booking = { name: string; email: string; phone: string; phoneValid: boolean; service: string | null; clinic: string | null; date: string | null; time: string | null; reminders: string[]; notes: string; files: UploadItem[]; consent: boolean };
const EMPTY: Booking = { name: "", email: "", phone: "", phoneValid: false, service: null, clinic: null, date: null, time: null, reminders: ["sms"], notes: "", files: [], consent: false };

const SERVICES: ListOption[] = [
  { value: "gp", label: "General consultation", group: "Doctor", description: "20 min" },
  { value: "derm", label: "Skin and hair", group: "Doctor", description: "20 min" },
  { value: "dental", label: "Dental check-up", group: "Dentist", description: "30 min" },
  { value: "clean", label: "Cleaning and polish", group: "Dentist", description: "45 min" },
  { value: "eye", label: "Eye test", group: "Other", description: "30 min" },
  { value: "physio", label: "Physiotherapy", group: "Other", description: "Unavailable this month", disabled: true },
];

function validateBooking(b: Booking): Record<string, string> {
  const e: Record<string, string> = {};
  if (!b.name.trim()) e["bk-name"] = "Enter your full name";
  if (!b.email.trim()) e["bk-email"] = "Enter your email address";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim())) e["bk-email"] = "Enter an email address like name@example.com";
  if (!b.phone) e["bk-phone"] = "Enter your mobile number";
  else if (!b.phoneValid) e["bk-phone"] = "Enter a complete mobile number";
  if (!b.service) e["bk-service"] = "Choose a service";
  if (!b.clinic) e["bk-clinic"] = "Choose where you’d like to be seen";
  if (!b.date) e["bk-date"] = "Choose a date";
  if (!b.time) e["bk-time"] = "Choose a time";
  if (!b.reminders.length) e["bk-reminders"] = "Choose at least one way to remind you";
  if (b.notes.length > 300) e["bk-notes"] = "Notes must be 300 characters or fewer";
  if (!b.consent) e["bk-consent"] = "Agree to the clinic’s terms to book";
  return e;
}

export function FormExampleDemo({ thumb }: DemoProps) {
  const today = todayISO();
  const [locale, setLocale] = useState("en-IN");
  const [b, setB] = useState<Booking>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState<Array<[string, string]> | null>(null);
  const [typingErr, setTypingErr] = useState<Record<string, string | null>>({});
  const latest = useRef(b);
  latest.current = b;
  // After the first submit an error clears the moment its field is fixed (new errors still wait for blur),
  // so nothing collapses under the pointer while someone heads for the Book button.
  useEffect(() => {
    if (!tries) return;
    const now = validateBooking(b);
    setErrors((prev) => {
      const kept = Object.fromEntries(Object.entries(prev).filter(([k]) => k in now).map(([k]) => [k, now[k]!]));
      return Object.keys(kept).length === Object.keys(prev).length && Object.entries(kept).every(([k, v]) => prev[k] === v) ? prev : kept;
    });
  }, [b, tries]);
  const set = <K extends keyof Booking>(k: K, v: Booking[K]) => setB((x) => ({ ...x, [k]: v }));
  const fee = (b.clinic === "video" ? 400 : b.clinic === "rajpur" ? 600 : 500) * 100;
  const money = (paise: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
  const err = (id: string) => (tries ? errors[id] : undefined);
  const list: FormError[] = Object.entries(errors).map(([id, message]) => ({ id, message }));

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validateBooking(b);
    setErrors(found);
    setTries((n) => n + 1);
    if (Object.keys(found).length) return;
    const fd = new FormData(e.currentTarget);
    setDone(Array.from(fd.entries()).map(([k, v]) => [k, typeof v === "string" ? v : (v as File).name]));
  };

  if (done)
    return (
      <div style={wide} role="status" className="fd-done">
        <h2 style={{ margin: 0, font: "600 20px var(--lk-font)" }}>Booked. See you soon, {b.name.split(" ")[0]}.</h2>
        <p style={{ margin: 0, color: "var(--lk-text-secondary)", font: "14px var(--lk-font)" }}>This is what the form submitted:</p>
        <dl data-submitted style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "4px 14px", margin: 0, font: "13px var(--lk-font)" }}>
          {done.map(([k, v], i) => (
            <div key={i} style={{ display: "contents" }}>
              <dt style={{ color: "var(--lk-text-secondary)" }}>{k}</dt>
              <dd style={{ margin: 0, fontVariantNumeric: "tabular-nums" }} data-key={k}>{v}</dd>
            </div>
          ))}
        </dl>
        <div><Button variant="tinted" onClick={() => { setDone(null); setB(EMPTY); setTries(0); setErrors({}); }}>Book another</Button></div>
      </div>
    );

  return (
    <form
      noValidate
      aria-labelledby="bk-title"
      style={{ ...wide, width: "min(100%, 620px)" }}
      onSubmit={onSubmit}
      onReset={() => {
        setB(EMPTY);
        setErrors({});
        setTries(0);
      }}
      // After the first submit, re-check on leaving each field.
      onBlurCapture={() => tries && window.setTimeout(() => setErrors(validateBooking(latest.current)), 0)}
    >
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <h2 id="bk-title" style={{ margin: 0, font: "650 22px var(--lk-font)", letterSpacing: "-0.02em" }}>Book an appointment</h2>
        {!thumb && <SegmentedControl size="sm" aria-label="Format" value={locale} onValueChange={setLocale} options={[{ value: "en-IN", label: "India" }, { value: "en-US", label: "US" }, { value: "de-DE", label: "Deutsch" }]} />}
      </div>
      <ErrorSummary errors={tries ? list : []} focusKey={tries} resolved={tries ? "Everything’s filled in. You can book now." : undefined} />
      <div className="fd-grid">
        <Field label="Full name" id="bk-name" required error={err("bk-name")}>
          <TextInput name="name" autoComplete="name" leadingIcon={Ico.user} value={b.name} onValueChange={(v) => set("name", v)} />
        </Field>
        <Field label="Email" id="bk-email" required error={err("bk-email")} hint="For the receipt.">
          <TextInput name="email" type="email" inputMode="email" autoComplete="email" value={b.email} onValueChange={(v) => set("email", v)} />
        </Field>
      </div>
      <Field label="Mobile number" id="bk-phone" required error={err("bk-phone")} hint="We’ll text a confirmation.">
        <PhoneInput name="phone" locale={locale} value={b.phone} onValueChange={(v, d) => setB((x) => ({ ...x, phone: v, phoneValid: d.valid }))} />
      </Field>
      {!thumb && (
        <>
          <Field label="Service" id="bk-service" required error={err("bk-service")}>
            <Select name="service" options={SERVICES} value={b.service} onValueChange={(v) => set("service", v)} placeholder="Choose a service" sheetTitle="Service" />
          </Field>
          <RadioGroup
            id="bk-clinic"
            label="Where"
            variant="cards"
            orientation="horizontal"
            name="clinic"
            required
            error={err("bk-clinic")}
            value={b.clinic}
            onValueChange={(v) => set("clinic", v)}
            options={[
              { value: "rajpur", label: "Rajpur Road", description: "Ground floor, lift", icon: Ico.clinic, aside: money(60000) },
              { value: "clement", label: "Clement Town", description: "Parking available", icon: Ico.clinic, aside: money(50000) },
              { value: "video", label: "Video call", description: "Link by SMS", icon: Ico.video, aside: money(40000) },
            ]}
          />
          <div className="fd-grid">
            <Field label="Date" id="bk-date" required error={err("bk-date") ?? typingErr.date ?? undefined} hint="Closed on Sundays.">
              <DatePicker name="date" locale={locale} value={b.date} onValueChange={(v) => set("date", v)} min={today} max={addDays(today, 60)} isDateUnavailable={isSunday} onInputError={(m) => setTypingErr((x) => ({ ...x, date: m }))} />
            </Field>
            <Field label="Time" id="bk-time" required error={err("bk-time")} hint="9 am to 6 pm.">
              <TimePicker name="time" locale={locale} value={b.time} onValueChange={(v) => set("time", v)} min="09:00" max="18:00" step={15} />
            </Field>
          </div>
          <CheckboxGroup id="bk-reminders" label="Remind me by" name="reminders" orientation="horizontal" min={1} error={err("bk-reminders")} value={b.reminders} onValueChange={(v) => set("reminders", v)} options={[{ value: "sms", label: "SMS" }, { value: "whatsapp", label: "WhatsApp" }, { value: "email", label: "Email" }]} />
          <Field label="Anything we should know?" id="bk-notes" optional maxLength={300} error={err("bk-notes")}>
            <Textarea name="notes" value={b.notes} onValueChange={(v) => set("notes", v)} minRows={2} maxRows={6} placeholder="Symptoms, allergies, access needs…" />
          </Field>
          <Field label="Previous reports" optional hint="Optional. PDF or photos.">
            <FileUpload accept=".pdf,image/*" typesLabel="PDF or images" maxSize={5_000_000} maxFiles={3} upload={fakeUpload} value={b.files} onValueChange={(v) => set("files", v)} locale={locale} />
          </Field>
          <div>
            <Checkbox id="bk-consent" name="consent" value="yes" checked={b.consent} onCheckedChange={(c) => set("consent", c)} aria-invalid={err("bk-consent") ? true : undefined} aria-describedby={err("bk-consent") ? "bk-consent-err" : undefined}>
              I agree to the clinic’s terms and cancellation policy
            </Checkbox>
            {err("bk-consent") && <p id="bk-consent-err" className="lk-field__error" style={{ marginTop: 6 }}>{err("bk-consent")}</p>}
          </div>
        </>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        <Button type="submit">Book for {money(fee)}</Button>
        <Button type="reset" variant="plain">Clear form</Button>
      </div>
      <style>{`.fd-grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}`}</style>
    </form>
  );
}
