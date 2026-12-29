import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { QRCode, cx, useNow } from "@aadi-ui/react";
import { EyeIcon, PhoneIcon, PlusIcon, WarningIcon } from "@aadi-ui/icons";
import { initials, useHealth, type HealthContextValue, type HealthText } from "./lang";
import { ageOn, dayIn, daysBetween, type HealthDate } from "./rules";
import "./health.css";

export interface HealthPerson {
  id: string;
  name: string;
  /** How they're related to the person using the app ("Mother"). */
  relation?: HealthText;
  /** Birth date, "1958-04-21". The age is worked out from it, so it never goes out of date. */
  born?: string;
  photo?: string;
  /** The person using the app. */
  self?: boolean;
  /** "manage" can change the records, "view" can only look. Default "manage". */
  access?: "manage" | "view";
}
export function ageText(c: HealthContextValue, born: string | undefined, now: number | null): string {
  if (now === null) return "";
  const a = ageOn(born, dayIn(now, c.timeZone)!);
  return !a ? c.s("ageUnknown") : a.n === 1 ? c.s(a.unit) : c.s(`${a.unit}s` as "days", { n: c.num(a.n) });
}
export function Face({ p, size = 44 }: { p: Pick<HealthPerson, "name" | "photo">; size?: number }) {
  const [bad, setBad] = useState(false);
  return <span className="lkh-face" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">{p.photo && !bad ? <img src={p.photo} alt="" onError={() => setBad(true)} /> : initials(p.name)}</span>;
}

export interface FamilySwitcherProps {
  people: HealthPerson[];
  /** Whose records are open. */
  value: string;
  onValueChange: (id: string) => void;
  /** Shows "Add someone". */
  onAdd?: () => void;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/** Chooses whose records are open. Names are always written out, because two faces can look alike and the wrong record can do harm. */
export function FamilySwitcher({ people, value, onValueChange, onAdd, now, className }: FamilySwitcherProps) {
  const c = useHealth(), { s, t } = c, tick = useNow(36e5, now === undefined), at = now ?? tick, box = useRef<HTMLDivElement>(null);
  // Whose records are open must be in sight, even far along the row.
  useEffect(() => { const el = box.current, b = el?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (!el || !b) return; const r = el.getBoundingClientRect(), x = b.getBoundingClientRect(); if (x.left < r.left) el.scrollLeft -= r.left - x.left + 8; else if (x.right > r.right) el.scrollLeft += x.right - r.right + 8; }, [value]);
  return (
    <div ref={box} className={cx("lkh-family", className)} role="group" aria-label={s("family")}>
      {people.map((p) => <button key={p.id} type="button" aria-pressed={p.id === value} onClick={() => p.id !== value && onValueChange(p.id)}><Face p={p} /><span><b>{p.name}</b><small>{[p.self ? s("me") : p.relation && t(p.relation), p.born && ageText(c, p.born, at)].filter(Boolean).join(", ")}{p.access === "view" && <i><EyeIcon size={13} />{s("viewOnly")}</i>}</small></span></button>)}
      {onAdd && <button type="button" className="lkh-family__add" onClick={onAdd}><span className="lkh-face" aria-hidden="true"><PlusIcon size={20} /></span><span><b>{s("addPerson")}</b></span></button>}
    </div>
  );
}
export interface ViewingBarProps {
  person: HealthPerson;
  /** Back to the user's own records. */
  onBack: () => void;
  className?: string;
}
/** Stays at the top while someone else's records are open. Renders nothing for your own. */
export function ViewingBar({ person, onBack, className }: ViewingBarProps) {
  const { s } = useHealth();
  if (person.self) return null;
  return <div className={cx("lkh-viewing", className)} role="status"><Face p={person} size={30} /><b>{s("viewing", { name: person.name })}</b><button type="button" onClick={onBack}>{s("backToMine")}</button></div>;
}

export interface Allergy { what: HealthText; /** What happens ("rash", "trouble breathing"). */ reaction?: HealthText; /** Shown first and in red. */ severe?: boolean }
export interface PatientBannerProps {
  person: HealthPerson;
  /** Blood group. Leave out if it hasn't been tested or recorded. */
  blood?: string;
  /** A list, `[]` for "No known allergies" (someone asked), or leave out for "Not recorded" (nobody has). These never look the same. */
  allergies?: Allergy[];
  conditions?: HealthText[];
  /** Current time in ms, for tests and previews. */
  now?: number;
  children?: ReactNode;
  className?: string;
}
function AllergyList({ allergies }: { allergies?: Allergy[] }) {
  const { s, t } = useHealth();
  if (!allergies) return <p className="lkh-unknown"><WarningIcon size={16} />{s("notRecorded")}</p>;
  if (!allergies.length) return <p>{s("noAllergies")}</p>;
  return <ul className="lkh-allergy">{[...allergies].sort((a, b) => +!!b.severe - +!!a.severe).map((a, i) => <li key={i} data-severe={a.severe || undefined}>{a.severe && <WarningIcon size={15} />}{a.reaction ? s("reaction", { what: t(a.what), how: t(a.reaction) }) : t(a.what)}</li>)}</ul>;
}
/** Who this is, and what anyone treating them must know first. */
export function PatientBanner({ person, blood, allergies, conditions, now, children, className }: PatientBannerProps) {
  const c = useHealth(), { s, t } = c, tick = useNow(36e5, now === undefined), at = now ?? tick, id = useId();
  return (
    <section className={cx("lkh-card lkh-banner", className)} aria-labelledby={id}>
      <header><Face p={person} size={56} /><div><h2 id={id}>{person.name}</h2><p>{[ageText(c, person.born, at), person.born && c.date(person.born), !person.self && person.relation && t(person.relation)].filter(Boolean).join(" · ")}</p></div></header>
      <dl><div><dt>{s("allergies")}</dt><dd><AllergyList allergies={allergies} /></dd></div><div><dt>{s("blood")}</dt><dd>{blood ? <b className="lkh-blood">{blood}</b> : <span className="lkh-quiet">{s("notRecorded")}</span>}</dd></div><div><dt>{s("conditions")}</dt><dd>{conditions?.length ? conditions.map(t).join(", ") : <span className="lkh-quiet">{s("noConditions")}</span>}</dd></div></dl>
      {children}
    </section>
  );
}

export interface EmergencyCardProps extends Omit<PatientBannerProps, "children"> {
  medicines?: HealthText[];
  contacts: { name: string; relation?: HealthText; phone: string }[];
  /** Ambulance number for your area. None is built in. */
  ambulance?: string;
  /** Text for a QR code, such as an address that opens the full record. Anyone with the card can read it. */
  qr?: string;
  /** Hide everything but the name and calls until asked. Default true: phones get left on tables. */
  covered?: boolean;
  /** When someone last checked these details. Over a year ago, it asks for another look. */
  checked?: HealthDate;
}
/** What a stranger or an ambulance crew needs in the first minute. */
export function EmergencyCard({ person, blood, allergies, conditions, medicines, contacts, ambulance, qr, covered = true, checked, now, className }: EmergencyCardProps) {
  const c = useHealth(), { s, t, date } = c, tick = useNow(36e5, now === undefined), at = now ?? tick, id = useId();
  const [open, setOpen] = useState(!covered);
  const tel = (n: string) => `tel:${n.replace(/(?!^\+)[^\d]/g, "")}`;
  const old = checked && at !== null && dayIn(checked, c.timeZone) ? daysBetween(dayIn(checked, c.timeZone)!, dayIn(at, c.timeZone)!) > 365 : false;
  return (
    <section className={cx("lkh-card lkh-emergency", className)} aria-labelledby={id}>
      <header><h2 id={id}>{s("emergency")}</h2><p><b>{person.name}</b>{at !== null && person.born ? `, ${ageText(c, person.born, at)}` : ""}</p></header>
      <ul className="lkh-calls">{ambulance && <li><a href={tel(ambulance)} data-main=""><PhoneIcon size={20} variant="filled" /><b translate="no">{ambulance}</b></a></li>}{contacts.map((x) => <li key={x.phone}><a href={tel(x.phone)}><PhoneIcon size={18} /><span>{s("call", { name: x.name })}<small>{[x.relation && t(x.relation), x.phone].filter(Boolean).join(" · ")}</small></span></a></li>)}</ul>
      {covered && <button type="button" className="lkh-btn" aria-expanded={open} aria-controls={`${id}-d`} onClick={() => setOpen(!open)}>{s(open ? "hideDetails" : "showDetails")}</button>}
      <div id={`${id}-d`} hidden={!open}>
        <dl><div><dt>{s("blood")}</dt><dd>{blood ? <b className="lkh-blood" data-big="">{blood}</b> : <span className="lkh-quiet">{s("notRecorded")}</span>}</dd></div><div><dt>{s("allergies")}</dt><dd><AllergyList allergies={allergies} /></dd></div><div><dt>{s("conditions")}</dt><dd>{conditions?.length ? conditions.map(t).join(", ") : <span className="lkh-quiet">{s("noConditions")}</span>}</dd></div><div><dt>{s("regularMeds")}</dt><dd>{medicines?.length ? medicines.map(t).join(", ") : <span className="lkh-quiet">{s("noMeds")}</span>}</dd></div></dl>
        {qr && <div className="lkh-qr"><QRCode value={qr} label={s("scanFull")} size={104} /><p>{s("scanFull")}</p></div>}
        {checked && date(checked) && <p className={old ? "lkh-note" : "lkh-small"} data-tone={old ? "orange" : undefined}>{s(old ? "oldCheck" : "updated", { date: date(checked) })}</p>}
      </div>
    </section>
  );
}
