import { useId, useMemo, useState, type ReactNode } from "react";
import { cx, useNow } from "@aadi-ui/react";
import { BandageIcon, CheckIcon, DocIcon, HeartPulseIcon, HospitalIcon, LockIcon, PillIcon, SearchIcon, StethoscopeIcon, SyringeIcon, TestTubeIcon, WarningIcon } from "@aadi-ui/icons";
import { useHealth, type HealthText } from "./lang";
import { against, dayIn, daysBetween, toMs, type HealthDate } from "./rules";
import type { HealthKey } from "./strings";
import "./health.css";

/* ---------------------------------------------------------------- lab */
export interface LabResult {
  id: string;
  name: HealthText;
  /** A number, or words as the lab wrote them ("Negative", "<0.01"). Leave out while it's awaited. */
  value?: number | string;
  unit?: string;
  /** This lab's own range for this person. */
  low?: number;
  high?: number;
  /** The lab itself marked it urgent. */
  urgent?: boolean;
  /** The result before this one. Only shown side by side when the unit is the same. */
  previous?: { value: number | string; unit?: string; at: HealthDate };
  /** What the test looks at, in plain words. */
  about?: HealthText;
}
export interface LabReportProps {
  title: HealthText;
  /** Who it's for. Always shown. */
  patient: string;
  lab?: string;
  collected?: HealthDate;
  /** "early" may still change; "corrected" replaces one sent before. */
  status?: "final" | "early" | "corrected";
  results: LabResult[];
  className?: string;
}
/** Test results next to the lab's own ranges. It says where a number falls and leaves what that means to the doctor. */
export function LabReport({ title, patient, lab, collected, status = "final", results, className }: LabReportProps) {
  const { s, t, date, num } = useHealth(), id = useId();
  const n = (v: number | string) => (typeof v === "number" ? num(v, 3) : v), pos = results.map((r) => against(r.value, r.low, r.high)), out = pos.filter((p) => p === "above" || p === "below").length;
  return (
    <section className={cx("lkh-card lkh-lab", className)} aria-labelledby={id}>
      <header><h2 id={id}>{t(title)}</h2><p><b>{s("forWho", { name: patient })}</b></p><p className="lkh-small">{[lab, collected && date(collected) && s("collected", { date: date(collected) })].filter(Boolean).join(" · ")}</p></header>
      {status !== "final" && <p className="lkh-note" data-tone="orange">{s(status === "early" ? "preliminary" : "corrected")}</p>}
      {pos.some(Boolean) && <p className="lkh-lab__sum">{out ? s("outFirst", { n: num(out) }) : pos.every((p, i) => p || results[i]!.value !== undefined) && pos.filter(Boolean).length === results.length ? s("noneOut") : ""}</p>}
      <ul>{results.map((r, i) => {
        const p = pos[i], both = r.low !== undefined && r.high !== undefined && r.high > r.low, v = typeof r.value === "number" ? r.value : null;
        // The range takes the middle half of the bar, so there's room to see how far outside a number is.
        const x = both && v !== null ? Math.max(2, Math.min(98, 25 + ((v - r.low!) / (r.high! - r.low!)) * 50)) : null;
        return (
          <li key={r.id} data-out={p === "above" || p === "below" ? "" : undefined}>
            <div className="lkh-lab__top"><h3>{t(r.name)}</h3><p>{r.value === undefined ? <span className="lkh-quiet">{s("waiting")}</span> : <><b>{n(r.value)}</b>{r.unit && <span> {r.unit}</span>}</>}</p></div>
            {x !== null && <div className="lkh-lab__bar" aria-hidden="true"><i /><b style={{ left: `${x}%` }} /></div>}
            <p className="lkh-small">{[p && s(p === "in" ? "inRange" : p), r.value !== undefined && (r.low !== undefined && r.high !== undefined ? s("labRange", { low: num(r.low, 3), high: num(r.high, 3) }) : r.high !== undefined ? s("labMax", { high: num(r.high, 3) }) : r.low !== undefined ? s("labMin", { low: num(r.low, 3) }) : s("noRange"))].filter(Boolean).map((x2, k) => <span key={k} data-flag={k === 0 && p && p !== "in" ? "" : undefined}>{x2}</span>)}</p>
            {r.previous && (r.previous.unit ?? r.unit) === r.unit && <p className="lkh-small">{s("before2", { value: `${n(r.previous.value)}${r.unit ? ` ${r.unit}` : ""}`, date: date(r.previous.at) })}</p>}
            {r.urgent && <p className="lkh-note" data-tone="red"><WarningIcon size={18} />{s("labUrgent")}</p>}
            {r.about && <p className="lkh-small">{t(r.about)}</p>}
          </li>
        );
      })}</ul>
      {pos.some(Boolean) && <p className="lkh-small lkh-lab__foot">{s("rangeNote")}</p>}
    </section>
  );
}

/* ---------------------------------------------------------------- timeline */
export type RecordKind = "prescription" | "report" | "visit" | "discharge" | "vaccine" | "document" | "wellness";
export const RECORD: Record<RecordKind, { key: HealthKey; icon: ReactNode }> = {
  prescription: { key: "tPrescription", icon: <PillIcon size={20} /> }, report: { key: "tReport", icon: <TestTubeIcon size={20} /> }, visit: { key: "tVisit", icon: <StethoscopeIcon size={20} /> }, discharge: { key: "tDischarge", icon: <HospitalIcon size={20} /> }, vaccine: { key: "tVaccine", icon: <SyringeIcon size={20} /> }, document: { key: "tDocument", icon: <DocIcon size={20} /> }, wellness: { key: "tWellness", icon: <HeartPulseIcon size={20} /> },
};
export interface HealthRecord {
  id: string;
  kind: RecordKind;
  title: HealthText;
  /** Day it's about, not the day it was added. Leave out if unknown. */
  date?: HealthDate;
  /** Hospital, lab or doctor. Leave out for things the person added. */
  from?: string;
  /** Extra words to search ("knee, fall"). */
  keywords?: string;
  pages?: number;
  /** Marked private: the title stays hidden until it's opened. */
  private?: boolean;
}
export interface RecordTimelineProps {
  records: HealthRecord[];
  onOpen: (id: string) => void;
  /** Heading. Default "Records". */
  title?: string;
  /** Records shown before "Show all". Default 20. */
  limit?: number;
  className?: string;
}
/** Every record by date, newest first, with the kinds India's health network uses. Ones without a date are kept, not lost. */
export function RecordTimeline({ records, onOpen, title, limit = 20, className }: RecordTimelineProps) {
  const { s, t, date, num, timeZone } = useHealth(), id = useId();
  const [kind, setKind] = useState<RecordKind | "all">("all"), [q, setQ] = useState(""), [all, setAll] = useState(false);
  const kinds = (Object.keys(RECORD) as RecordKind[]).filter((k) => records.some((r) => r.kind === k));
  const words = q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const hit = useMemo(() => records.filter((r) => (kind === "all" || r.kind === kind) && words.every((w) => `${r.private ? "" : typeof r.title === "string" ? r.title : Object.values(r.title).join(" ")} ${r.from ?? ""} ${r.private ? "" : r.keywords ?? ""} ${s(RECORD[r.kind].key)}`.toLocaleLowerCase().includes(w))).map((r) => ({ r, ms: toMs(r.date) })).sort((a, b) => (b.ms ?? -Infinity) - (a.ms ?? -Infinity)), [records, kind, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = all ? hit : hit.slice(0, limit), groups: { name: string; list: typeof hit }[] = [];
  for (const x of shown) { const name = x.ms === null ? s("undated") : date(dayIn(x.r.date!, timeZone)!, "month"); if (groups[groups.length - 1]?.name !== name) groups.push({ name, list: [] }); groups[groups.length - 1]!.list.push(x); }
  return (
    <section className={cx("lkh-card lkh-records", className)} aria-labelledby={id}>
      <h2 id={id}>{title ?? s("records")}</h2>
      {records.length > 0 && <><label className="lkh-search"><SearchIcon size={18} /><input type="search" aria-label={s("search")} placeholder={s("search")} value={q} onChange={(e) => setQ(e.target.value)} /></label>
        {kinds.length > 1 && <div className="lkh-chips" role="group" aria-label={title ?? s("records")}>{(["all", ...kinds] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{k === "all" ? s("all") : s(RECORD[k].key)}</button>)}</div>}</>}
      {groups.map((g) => <div key={g.name}><h3>{g.name}</h3><ul>{g.list.map(({ r }) => <li key={r.id}><button type="button" onClick={() => onOpen(r.id)}><span className="lkh-records__icon" aria-hidden="true">{r.private ? <LockIcon size={20} /> : RECORD[r.kind].icon}</span><span><b>{r.private ? s("private") : t(r.title)}</b><small>{[r.date && date(r.date, "short"), !r.private && s(RECORD[r.kind].key), r.from ?? s("youAdded"), r.pages && (r.pages === 1 ? s("page") : s("pages", { n: num(r.pages) }))].filter(Boolean).join(" · ")}</small></span></button></li>)}</ul></div>)}
      <p role="status" className="lkh-quiet">{!records.length ? s("noRecords") : !hit.length ? s("noMatch") : ""}</p>
      {hit.length > limit && <button type="button" className="lkh-btn" aria-expanded={all} onClick={() => setAll(!all)}>{all ? s("showLess") : s("showAll", { n: num(hit.length) })}</button>}
    </section>
  );
}

/* ---------------------------------------------------------------- vaccines */
export interface Vaccine {
  id: string;
  name: HealthText;
  /** Which dose in a series. */
  dose?: number;
  /** Day given. */
  given?: string;
  /** It was given, but nobody knows when. */
  givenUnknown?: boolean;
  /** Day it should be given, from your schedule. */
  due?: string;
  place?: string;
  batch?: string;
}
export interface VaccineListProps {
  vaccines: Vaccine[];
  /** Who it's for. Always shown. */
  patient: string;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/** Vaccines given and to come. The schedule is yours to supply: it differs by country, age and year. */
export function VaccineList({ vaccines, patient, now, className }: VaccineListProps) {
  const c = useHealth(), { s, t, date, num } = c, id = useId(), tick = useNow(36e5, now === undefined), at = now ?? tick, today = at === null ? null : dayIn(at, c.timeZone);
  const st = (v: Vaccine) => (v.given || v.givenUnknown ? "given" : !v.due || toMs(v.due) === null ? "unknown" : !today ? "due" : daysBetween(today, v.due) < 0 ? "past" : daysBetween(today, v.due) <= 60 ? "due" : "later");
  const order = { past: 0, due: 1, unknown: 2, later: 3, given: 4 }, list = [...vaccines].sort((a, b) => order[st(a)] - order[st(b)] || (st(a) === "given" ? (b.given ?? "").localeCompare(a.given ?? "") : (a.due ?? "").localeCompare(b.due ?? "")));
  return (
    <section className={cx("lkh-card lkh-vax", className)} aria-labelledby={id}>
      <header><h2 id={id}>{s("vaccines")}</h2><p><b>{s("forWho", { name: patient })}</b></p></header>
      <ul>{list.map((v) => { const k = st(v); return <li key={v.id} data-state={k}><span aria-hidden="true">{k === "given" ? <CheckIcon size={15} weight="bold" /> : k === "past" ? <WarningIcon size={15} /> : null}</span><div><b>{t(v.name)}{v.dose ? `, ${s("dose", { n: num(v.dose) }).toLocaleLowerCase()}` : ""}</b><small>{[k === "given" ? (v.given ? s("vGiven", { date: date(v.given) }) : s("vGivenNoDate")) : k === "unknown" ? s("vUnknown") : s(k === "past" ? "vOverdue" : k === "due" ? "vDue" : "vLater", { date: date(v.due!) }), v.place, v.batch && s("batch", { n: v.batch })].filter(Boolean).join(" · ")}</small></div></li>; })}</ul>
      {list.some((v) => st(v) === "past") && <p className="lkh-note" data-tone="orange"><BandageIcon size={18} />{s("vHelp")}</p>}
    </section>
  );
}
