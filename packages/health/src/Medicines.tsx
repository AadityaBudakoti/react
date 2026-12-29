import { useEffect, useId, useRef, useState } from "react";
import { cx, useNow } from "@aadi-ui/react";
import { CheckIcon, ClockIcon, PillIcon, WarningIcon } from "@aadi-ui/icons";
import { useHealth, type HealthText } from "./lang";
import { amountText, asNeededState, dayIn, daysBetween, minutesIn, parsePattern, partOfDay, safeDose, toMs, type HealthDate } from "./rules";
import "./health.css";

export type Food = "before" | "after" | "with" | "anyFood";
export interface Medicine {
  /** Full name as on the pack. Never shorten it. */
  name: string;
  /** Strength ("500 mg"). Shown the safe way: 0.5, not .5 or 0.50. */
  strength?: string;
}
export const medName = (m: Medicine) => (m.strength ? `${m.name} ${safeDose(m.strength)}` : m.name);

export interface Dose {
  id: string;
  medicine: Medicine;
  /** How much ("1 tablet", "10 units"). */
  amount: HealthText;
  /** When it's meant for, with a time zone. */
  at: HealthDate;
  food?: Food;
  /** Left out until someone says. */
  status?: "taken" | "skipped";
  /** When it was marked. */
  markedAt?: HealthDate;
}
export interface MedicineTodayProps {
  /** Today's doses. Shortly after midnight, include last night's too, so a second one close behind it is questioned. */
  doses: Dose[];
  /** Saves a mark, or its removal (status undefined). Return a promise; a failure puts it back and says so. */
  onMark: (id: string, status: "taken" | "skipped" | undefined, at: number) => void | Promise<void>;
  /** Heading. Default "Medicines today". */
  title?: string;
  /** Someone with view-only access: no buttons. */
  readOnly?: boolean;
  /** Minutes before its time a dose can be marked without being asked. Default 90. */
  earlyBy?: number;
  /** Minutes after its time a dose is called "Not marked". Default 60. */
  lateAfter?: number;
  /** Hours within which marking the same medicine twice is questioned. Default 3. */
  askWithin?: number;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
type Mark = { status?: "taken" | "skipped"; at?: number };
/**
 * Today's doses by time of day. It records what happened and never calls a dose
 * missed: it only knows it wasn't marked. Marking the same medicine twice close
 * together, or long before its time, asks first.
 */
export function MedicineToday({ doses, onMark, title, readOnly, earlyBy = 90, lateAfter = 60, askWithin = 3, now, className }: MedicineTodayProps) {
  const c = useHealth(), { s, t, date, num } = c, id = useId();
  const tick = useNow(30000, now === undefined), at = now ?? tick;
  const [mine, setMine] = useState<Record<string, Mark>>({}), [busy, setBusy] = useState<string | null>(null), [bad, setBad] = useState<string | null>(null), [ask, setAsk] = useState<{ id: string; text: string } | null>(null);
  const lock = useRef(false), list = useRef<HTMLDivElement>(null);
  // What you pass wins as soon as it says the same thing (or something newer).
  const state = (d: Dose): Mark => (d.id in mine ? mine[d.id]! : { status: d.status, at: toMs(d.markedAt) ?? undefined });
  useEffect(() => { setMine((m) => { const left = Object.entries(m).filter(([k, v]) => doses.find((d) => d.id === k)?.status !== v.status); return left.length === Object.keys(m).length ? m : Object.fromEntries(left); }); }, [doses]);
  // The pressed button is swapped for another, so focus goes to the new one once it can take it.
  const back = useRef<string | null>(null);
  useEffect(() => { if (busy || !back.current) return; const el = list.current, b = el?.querySelector<HTMLElement>(`[data-dose="${CSS.escape(back.current)}"] button`); back.current = null; if (b && (document.activeElement === document.body || el!.contains(document.activeElement))) b.focus({ preventScroll: true }); }, [busy]);
  const save = async (d: Dose, status: "taken" | "skipped" | undefined) => {
    if (lock.current) return;
    lock.current = true; back.current = d.id; setAsk(null); setBad(null); setBusy(d.id);
    const when = now ?? Date.now(), before = mine;
    setMine((m) => ({ ...m, [d.id]: { status, at: when } }));
    try { await onMark(d.id, status, when); } catch { setMine(before); setBad(d.id); }
    lock.current = false; setBusy(null);
  };
  const take = (d: Dose) => {
    const when = now ?? Date.now(), due = toMs(d.at);
    const twin = doses.filter((x) => x.id !== d.id && medName(x.medicine) === medName(d.medicine)).map(state).filter((x) => x.status === "taken" && x.at !== undefined && when - x.at < askWithin * 36e5).sort((a, b) => b.at! - a.at!)[0];
    if (twin) return setAsk({ id: d.id, text: s("recentAsk", { name: medName(d.medicine), time: date(twin.at!, "time") }) });
    if (due !== null && due - when > earlyBy * 6e4) return setAsk({ id: d.id, text: s("earlyAsk", { time: date(d.at, "time") }) });
    void save(d, "taken");
  };
  const sorted = [...doses].sort((a, b) => (toMs(a.at) ?? 0) - (toMs(b.at) ?? 0)), done = sorted.filter((d) => state(d).status).length;
  const parts = (["morning", "afternoon", "evening", "night"] as const).map((p) => ({ p, list: sorted.filter((d) => toMs(d.at) !== null && partOfDay(minutesIn(d.at, c.timeZone)) === p) })).filter((x) => x.list.length) as { p: "morning" | "afternoon" | "evening" | "night" | "noTime"; list: Dose[] }[];
  // A medicine must never drop off the list because its time was unreadable.
  const lost = sorted.filter((d) => toMs(d.at) === null);
  if (lost.length) parts.push({ p: "noTime", list: lost });
  // A dose just after midnight belongs to the night before, so it goes last, not first.
  const late = at !== null && sorted.some((d) => !state(d).status && (toMs(d.at) ?? Infinity) + lateAfter * 6e4 < at);
  return (
    <section ref={list} className={cx("lkh-card lkh-meds", className)} aria-labelledby={id}>
      <header><h2 id={id}>{title ?? s("medsToday")}</h2>{sorted.length > 0 && <p role="status">{done === sorted.length ? s("allDone") : s("progress", { n: num(done), total: num(sorted.length) })}</p>}</header>
      {!sorted.length && <p className="lkh-quiet">{s("noneToday")}</p>}
      {parts.map(({ p, list: ds }) => (
        <div key={p}><h3>{s(p)}</h3><ul>{ds.map((d) => {
          const m = state(d), due = toMs(d.at) ?? Infinity, past = at !== null && !m.status && due + lateAfter * 6e4 < at, nowDue = at !== null && !m.status && !past && due - 30 * 6e4 <= at;
          return (
            <li key={d.id} data-dose={d.id} data-status={m.status ?? (past ? "late" : nowDue ? "due" : "later")}>
              <span className="lkh-meds__mark" aria-hidden="true">{m.status === "taken" ? <CheckIcon size={17} weight="bold" /> : m.status === "skipped" ? <i /> : <PillIcon size={18} />}</span>
              <div className="lkh-meds__what"><b translate="no">{medName(d.medicine)}</b><span>{[t(d.amount), d.food && s(d.food)].filter(Boolean).join(" · ")}</span>
                <small>{m.status === "taken" ? s("taken", { time: m.at ? date(m.at, "time") : date(d.at, "time") }) : m.status === "skipped" ? s("skipped") : past ? <><ClockIcon size={14} />{s("notMarked")} · {date(d.at, "time")}</> : nowDue ? s("dueNow") : due === Infinity ? "" : s("atTime", { time: date(d.at, "time") })}</small></div>
              {!readOnly && <div className="lkh-meds__do">{m.status ? <button type="button" className="lkh-btn" data-look="plain" aria-label={`${s("undo")}: ${medName(d.medicine)}`} disabled={busy === d.id} onClick={() => save(d, undefined)}>{s("undo")}</button> : <><button type="button" className="lkh-btn" data-look={nowDue || past ? "filled" : undefined} aria-label={`${s("take")}: ${medName(d.medicine)}, ${date(d.at, "time")}`} onClick={() => take(d)}>{s("take")}</button><button type="button" className="lkh-btn" data-look="plain" aria-label={`${s("skip")}: ${medName(d.medicine)}, ${date(d.at, "time")}`} onClick={() => save(d, "skipped")}>{s("skip")}</button></>}</div>}
              {ask?.id === d.id && <div className="lkh-ask" role="alertdialog" aria-label={ask.text}><p>{ask.text}</p><div><button type="button" className="lkh-btn" autoFocus onClick={() => setAsk(null)}>{s("cancel")}</button><button type="button" className="lkh-btn" data-look="plain" onClick={() => save(d, "taken")}>{s("yesMark")}</button></div></div>}
              <p role="alert" className="lkh-error">{bad === d.id ? s("tryAgain") : ""}</p>
            </li>
          );
        })}</ul></div>
      ))}
      {late && <p className="lkh-note" data-tone="orange"><WarningIcon size={18} />{s("notMarkedHelp")}</p>}
    </section>
  );
}

export interface AsNeededProps {
  medicine: Medicine;
  amount: HealthText;
  /** What it's for ("headache"). */
  reason?: HealthText;
  /** Most in 24 hours, from the prescription. */
  maxPerDay?: number;
  /** Hours to leave between two, from the prescription. */
  hoursApart?: number;
  /** When it was taken. */
  taken: HealthDate[];
  /** Records one taken now. */
  onTake: (at: number) => void | Promise<void>;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/**
 * A medicine taken only when needed. Counts over a rolling 24 hours, not since
 * midnight. At the limit it warns, but still lets someone record one they've
 * already taken: a true record matters more than a tidy one.
 */
export function AsNeeded({ medicine, amount, reason, maxPerDay, hoursApart, taken, onTake, now, className }: AsNeededProps) {
  const c = useHealth(), { s, t, date, num } = c, id = useId(), tick = useNow(30000, now === undefined), at = now ?? tick;
  const [bad, setBad] = useState(false), [busy, setBusy] = useState(false), lock = useRef(false);
  const st = at === null ? null : asNeededState(taken, at, { maxPerDay, hoursApart });
  const mins = st?.last != null && at !== null ? Math.max(0, Math.floor((at - st.last) / 6e4)) : null;
  const ago = mins === null ? "" : mins < 1 ? s("justNow") : mins < 60 ? s("minsAgo", { n: num(mins) }) : mins < 120 ? s("hourAgo") : mins < 1440 ? s("hoursAgo", { n: num(Math.floor(mins / 60)) }) : c.near(st!.last!, at);
  const go = async () => { if (lock.current) return; lock.current = true; setBusy(true); setBad(false); try { await onTake(now ?? Date.now()); } catch { setBad(true); } lock.current = false; setBusy(false); };
  const warn = st?.over || !!st?.until;
  return (
    <section className={cx("lkh-card lkh-needed", className)} aria-labelledby={id}>
      <header><div><h3 id={id} translate="no">{medName(medicine)}</h3><p>{[t(amount), reason && t(reason)].filter(Boolean).join(" · ")}</p></div><small>{s("asNeeded")}</small></header>
      {maxPerDay !== undefined && maxPerDay <= 12 && <div className="lkh-needed__dots" aria-hidden="true">{Array.from({ length: Math.max(maxPerDay, st?.count ?? 0) }, (_, i) => <i key={i} data-on={i < (st?.count ?? 0) || undefined} data-over={i >= maxPerDay || undefined} />)}</div>}
      <p role="status">{!st ? "" : st.count ? <><b>{maxPerDay !== undefined ? s("last24Max", { n: num(st.count), max: num(maxPerDay) }) : s("last24", { n: num(st.count) })}</b> · {s("lastAt", { when: ago })}</> : s("noneYet")}</p>
      {warn && <p className="lkh-note" data-tone={st!.over ? "red" : "orange"}><WarningIcon size={18} />{st!.over ? s("overMax") : s("tooSoon", { time: date(st!.until!, dayIn(st!.until!, c.timeZone) === dayIn(at!, c.timeZone) ? "time" : "both") })}</p>}
      <button type="button" className="lkh-btn" data-look={warn ? "plain" : "filled"} disabled={busy || !st} onClick={go}>{s(warn ? "already" : "tookOne")}</button>
      <p role="alert" className="lkh-error">{bad ? s("tryAgain") : ""}</p>
    </section>
  );
}

export interface PrescribedItem {
  id: string;
  medicine: Medicine;
  /** What to take each time ("tablet"), for patterns like 1-0-1. One and many. */
  form?: { one: HealthText; many: HealthText };
  /** "1-0-1" (morning, afternoon, night) becomes words. Anything unclear is shown as written, not guessed. */
  pattern: string;
  /** Plain words instead of the pattern, when you have them. */
  inWords?: HealthText;
  food?: Food;
  /** First day. */
  from?: string;
  /** Length in days. Leave out for a medicine to keep taking. */
  days?: number;
  /** Stopped early on this day. */
  stoppedOn?: string;
  /** Days of medicine left in the pack. */
  packDays?: number;
  note?: HealthText;
}
export interface PrescriptionProps {
  items: PrescribedItem[];
  /** Who it's for. Always shown. */
  patient: string;
  doctor?: string;
  /** Registration number, clinic. */
  detail?: HealthText;
  date?: string;
  /** Months after which it's called old. Default 6. */
  oldAfter?: number;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/** A prescription in plain words, with what's left of each course. */
export function Prescription({ items, patient, doctor, detail, date: written, oldAfter = 6, now, className }: PrescriptionProps) {
  const c = useHealth(), { s, t, date, days: dd } = c, id = useId(), tick = useNow(6e5, now === undefined), at = now ?? tick, today = at === null ? null : dayIn(at, c.timeZone);
  const old = written && today && toMs(written) !== null ? daysBetween(written, today) > oldAfter * 30.4 : false;
  const words = (x: PrescribedItem) => {
    if (x.inWords) return <p className="lkh-rx__how">{t(x.inWords)}</p>;
    const p = parsePattern(x.pattern);
    if (!p) return <p className="lkh-rx__how">{s("asWritten", { text: x.pattern })}<small>{s("unclear")}</small></p>;
    const keys = p.length === 4 ? (["morning", "afternoon", "evening", "night"] as const) : (["morning", "afternoon", "night"] as const);
    return <ul className="lkh-rx__times">{keys.map((k, i) => <li key={k} data-none={!p[i] || undefined}><small>{s(k)}</small><b>{p[i] ? `${amountText(p[i]!)}${x.form ? ` ${t(p[i]! > 1 ? x.form.many : x.form.one)}` : ""}` : "–"}</b></li>)}</ul>;
  };
  const course = (x: PrescribedItem) => {
    if (x.stoppedOn) return s("stopped", { date: date(x.stoppedOn) });
    if (x.days === undefined) return s("ongoing");
    const len = s("forDays", { n: dd(x.days) });
    if (!today || !x.from || toMs(x.from) === null) return len;
    const gone = daysBetween(x.from, today);
    return gone < 0 ? `${len} · ${s("starts", { date: date(x.from) })}` : gone >= x.days ? s("finished") : `${len} · ${s("daysLeft", { n: dd(x.days - gone) })}`;
  };
  return (
    <section className={cx("lkh-card lkh-rx", className)} aria-labelledby={id}>
      <header><h2 id={id}>{s("prescription")}</h2><p><b>{s("forWho", { name: patient })}</b></p><p className="lkh-small">{[doctor && s("by", { name: doctor }), detail && t(detail), written && s("endedRx", { date: date(written) })].filter(Boolean).join(" · ")}</p></header>
      {old && <p className="lkh-note" data-tone="orange"><WarningIcon size={18} />{s("oldRx", { n: c.num(oldAfter) })}</p>}
      <ul className="lkh-rx__list">{items.map((x) => <li key={x.id} data-off={x.stoppedOn ? "" : undefined}><h3 translate="no">{medName(x.medicine)}</h3>{!x.stoppedOn && words(x)}<p className="lkh-small">{[x.food && s(x.food), course(x)].filter(Boolean).join(" · ")}</p>{x.packDays !== undefined && !x.stoppedOn && <p className="lkh-small">{s("refill", { n: dd(x.packDays) })}</p>}{x.note && <p className="lkh-note"><b>{s("noteFrom")}:</b> {t(x.note)}</p>}</li>)}</ul>
    </section>
  );
}
