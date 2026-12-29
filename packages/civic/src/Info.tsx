import { useId, useState, type ReactNode } from "react";
import { Button, QRCode, cx, useControllableState, useNow } from "@aadi-ui/react";
import { ChevronRightIcon, ClockIcon, DocIcon, DownloadIcon, ExternalIcon, MailIcon, PhoneIcon, LocationIcon, UserIcon, WarningIcon } from "@aadi-ui/icons";
import { clockOptions, useCivic, type CivicContextValue, type CivicDate, type LocalText } from "./lang";
import { CopyButton } from "./Status";
import { telHref } from "./utils";
import "./civic.css";

/* ------------------------------------------------------------------ officer */
export interface OfficeHours {
  /** Days open: 0 Sunday to 6 Saturday. */
  days: number[];
  /** 24-hour "10:00". */
  from: string;
  /** 24-hour "17:00". Earlier than `from` means past midnight. */
  to: string;
}
/** First letter of the first and last word, keeping vowel signs with their letter (कविता → क, not a bare consonant in another script). */
const initials = (n: string) => { const w = n.trim().split(/\s+/).filter(Boolean), f = (x?: string) => x?.match(/^\P{M}\p{M}*/u)?.[0]?.toLocaleUpperCase() ?? ""; return f(w[0]) + (w.length > 1 ? f(w[w.length - 1]) : ""); };
const mins = (v: string) => { const [h = 0, m = 0] = v.split(":").map(Number); return h * 60 + m; };
/** Whether an office is open at an instant, worked out in `timeZone`, and when that changes. */
export function officeState(h: OfficeHours, now: number, timeZone: string): { open: boolean; day: number; inDays: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday ?? ""), m = +(p.hour ?? 0) * 60 + +(p.minute ?? 0), a = mins(h.from), b = mins(h.to), night = b <= a;
  const on = (d: number) => h.days.includes((d + 7) % 7);
  const open = night ? (on(day) && m >= a) || (on(day - 1) && m < b) : on(day) && m >= a && m < b;
  let inDays = 0;
  if (!open && h.days.length) while (inDays < 8 && !(on(day + inDays) && (inDays > 0 || m < a))) inDays++;
  return { open, day, inDays };
}
// 4 January 2026 was a Sunday.
const dayName = (c: CivicContextValue, d: number, w: "short" | "long") => new Intl.DateTimeFormat(c.locale, { weekday: w, timeZone: "UTC" }).format(Date.UTC(2026, 0, 4 + (d % 7), 12));
const clock = (c: CivicContextValue, v: string) => new Intl.DateTimeFormat(c.locale, { ...clockOptions(c.locale), timeZone: "UTC" }).format(Date.UTC(2026, 0, 4, 0, mins(v)));
/** "Monday – Friday, Sunday" from day numbers. */
function dayRange(c: CivicContextValue, days: number[]) {
  const d = [...new Set(days)].map((x) => (x + 6) % 7).sort((a, b) => a - b), out: string[] = [];
  for (let i = 0; i < d.length; ) { let j = i; while (d[j + 1] === d[j]! + 1) j++; const n = (k: number) => dayName(c, (d[k]! + 1) % 7, "short"); out.push(j - i > 1 ? `${n(i)} – ${n(j)}` : j > i ? `${n(i)}, ${n(j)}` : n(i)); i = j + 1; }
  return out.join(", ");
}

export interface OfficerRef {
  name: LocalText;
  href?: string;
}
export interface OfficerCardProps {
  /** Leave out for an empty post. */
  name?: LocalText;
  /** The post ("Ward Officer"). */
  post: LocalText;
  office?: LocalText;
  /** Portrait. Without one, initials. */
  photo?: string;
  /** "leave" and "vacant" show who to contact instead. Default "present" (or "vacant" without a name). */
  state?: "present" | "leave" | "vacant";
  /** Last day of leave. */
  leaveUntil?: CivicDate;
  /** Looks after this post on top of their own. */
  additionalCharge?: boolean;
  /** Who stands in during leave, or while the post is empty. */
  cover?: OfficerRef;
  /** What they're responsible for ("Roads, streetlights, drains"). */
  duties?: LocalText;
  /** In this post since. */
  since?: CivicDate;
  /** Office number. Don't put personal mobiles here. */
  phone?: string;
  /** Office email. */
  email?: string;
  hours?: OfficeHours;
  /** Closed today although it's a working day (a holiday). */
  closedToday?: boolean;
  /** Where to go when there's no answer. */
  senior?: OfficerRef;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/** The person responsible, how to reach their office, and who to turn to when the post is empty or no one answers. */
export function OfficerCard({ name, post, office, photo, state, leaveUntil, additionalCharge, cover, duties, since, phone, email, hours, closedToday, senior, now, className }: OfficerCardProps) {
  const c = useCivic(), { s, t, date } = c, tick = useNow(60000, now === undefined), at = now ?? tick, id = useId();
  const st = !name ? "vacant" : state ?? "present", vacant = st === "vacant";
  const [broken, setBroken] = useState(false);
  const os = hours && hours.days.length && at !== null ? officeState(closedToday ? { ...hours, days: hours.days } : hours, at, c.timeZone) : null, open = os?.open && !closedToday;
  const ref = (r: OfficerRef, key: "covering" | "coveringVacant" | "goAbove") => { const text = s(key, { name: t(r.name) }); return r.href ? <a className="lkv-link" href={r.href}>{text}</a> : <span>{text}</span>; };
  const next = os && !open && !closedToday ? s("opens", { when: `${os.inDays === 0 ? s("today") : dayName(c, os.day + os.inDays, "long")}, ${clock(c, hours!.from)}` }) : "";
  return (
    <article className={cx("lkv-officer", className)} data-state={st} aria-labelledby={id}>
      <header>
        <span className="lkv-officer__pic" aria-hidden="true">{vacant ? <UserIcon size={26} /> : photo && !broken ? <img src={photo} alt="" onError={() => setBroken(true)} /> : initials(t(name!))}</span>
        <div><h3 id={id}>{vacant ? s("vacant") : t(name!)}</h3><p>{t(post)}</p>{office && <p className="lkv-meta">{t(office)}</p>}</div>
      </header>
      {st === "leave" && <div className="lkv-note" data-tone="orange"><div><b>{s("onLeave")}{leaveUntil && date(leaveUntil) ? `, ${s("untilDate", { date: date(leaveUntil) })}` : ""}</b>{cover && <p>{ref(cover, "covering")}</p>}</div></div>}
      {vacant && <div className="lkv-note"><div><p>{s("vacantText")}</p>{cover && <p>{ref(cover, "coveringVacant")}</p>}</div></div>}
      {additionalCharge && !vacant && <p><span className="lkv-badge" data-tone="blue">{s("additional")}</span></p>}
      <dl>
        {duties && <div><dt>{s("looksAfter")}</dt><dd>{t(duties)}</dd></div>}
        {hours && hours.days.length > 0 && <div><dt>{s("officeHours")}</dt><dd>{dayRange(c, hours.days)}, {clock(c, hours.from)} – {clock(c, hours.to)}{(os || closedToday) && at !== null && <span className="lkv-officer__open" data-open={open || undefined}>{s(open ? "openNow" : "closedNow")}{open ? "" : next && ` · ${next}`}</span>}</dd></div>}
        {since && !vacant && date(since) && <div><dt className="lk-sr-only">{s("since", { date: "" })}</dt><dd className="lkv-hint">{s("since", { date: date(since) })}</dd></div>}
      </dl>
      <div className="lkv-officer__reach">
        {phone ? <a className="lkv-act" href={telHref(phone)}><PhoneIcon size={18} /><span>{s("callOffice")}<small translate="no">{phone}</small></span></a> : <p className="lkv-hint">{s("noPhone")}</p>}
        {email && <a className="lkv-act" href={`mailto:${email}`}><MailIcon size={18} /><span>{s("email")}<small translate="no">{email}</small></span></a>}
      </div>
      {senior && <p className="lkv-officer__up">{s("notHeard")} {ref(senior, "goAbove")}</p>}
    </article>
  );
}

/* ------------------------------------------------------------------ notice */
export interface NoticeFile {
  label: LocalText;
  href: string;
  /** "PDF", "DOCX"… */
  type?: string;
  /** Size in bytes. */
  bytes?: number;
  /** Language name, in its own script. */
  language?: string;
}
export interface PublicNoticeProps {
  title: LocalText;
  /** Kind of notice ("Water supply", "Tender"). */
  kind?: LocalText;
  children?: ReactNode;
  /** Official number. */
  number?: string;
  office?: LocalText;
  issued?: CivicDate;
  /** First day it applies. */
  from?: CivicDate;
  /** Last day it applies. */
  to?: CivicDate;
  urgent?: boolean;
  /** No longer applies. */
  withdrawn?: boolean;
  /** A newer notice that replaces this one. */
  replacedBy?: { href: string };
  /** Places it affects. */
  areas?: LocalText[];
  files?: NoticeFile[];
  /** Language of the text when it isn't the page's: adds a line saying so. */
  textLang?: { code: string; name: string };
  /** Official address of the original: adds a QR code and link to check it's real. */
  verifyUrl?: string;
  /** Fold text longer than about eight lines. Default true. */
  fold?: boolean;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
const fileSize = (c: CivicContextValue, b: number) => (b >= 1e6 ? `${c.num(b / 1e6, { maximumFractionDigits: 1 })} MB` : `${c.num(Math.max(1, Math.round(b / 1e3)))} KB`);

/** An official notice that says whether it still applies, before anything else. */
export function PublicNotice({ title, kind, children, number, office, issued, from, to, urgent, withdrawn, replacedBy, areas = [], files = [], textLang, verifyUrl, fold = true, now, className }: PublicNoticeProps) {
  const c = useCivic(), { s, t, num, date, daysUntil } = c, id = useId();
  const tick = useNow(60000, now === undefined), at = now ?? tick;
  const [open, setOpen] = useState(false), [every, setEvery] = useState(false), [check, setCheck] = useState(false);
  const a = from && at !== null ? daysUntil(from, at) : null, b = to && at !== null ? daysUntil(to, at) : null;
  const state = replacedBy ? "replaced" : withdrawn ? "withdrawn" : b !== null && b < 0 ? "over" : a !== null && a > 0 ? "soon" : b === 0 ? "today" : "active";
  const badge: Record<string, [string, string]> = { replaced: [s("nReplaced"), "gray"], withdrawn: [s("nWithdrawn"), "red"], over: [s("nOver", { date: to ? date(to, "short") : "" }), "gray"], soon: [s("nSoon", { date: from ? date(from, "short") : "" }), "blue"], today: [s("nEndsToday"), "orange"], active: [s("nActive"), "green"] };
  const [text, tone] = badge[state]!, dead = state === "replaced" || state === "withdrawn" || state === "over";
  const span = from && to ? s("valid", { from: date(from, "short"), to: date(to) }) : from ? s("validFrom", { date: date(from) }) : to ? s("validTo", { date: date(to) }) : "";
  const long = fold && typeof children === "string" && children.length > 420, shown = every ? areas : areas.slice(0, 6);
  return (
    <article className={cx("lkv-notice", className)} data-state={state} data-urgent={(urgent && !dead) || undefined} aria-labelledby={`${id}-t`}>
      <div className="lkv-notice__top">{(from || to || dead) && (at !== null || state === "replaced" || state === "withdrawn") && <span className="lkv-badge" data-tone={tone}>{text}</span>}{urgent && !dead && <span className="lkv-badge" data-tone="red"><WarningIcon size={13} />{s("urgent")}</span>}{kind && <span className="lkv-meta">{t(kind)}</span>}</div>
      <h3 id={`${id}-t`} lang={textLang?.code ?? c.tLang(title)}>{t(title)}</h3>
      {(state === "replaced" || state === "withdrawn") && <div className="lkv-note" data-tone={state === "withdrawn" ? "red" : "blue"}><div><p>{s(state === "replaced" ? "nReplacedText" : "nWithdrawnText")}</p>{replacedBy && <a className="lkv-link" href={replacedBy.href}>{s("seeNew")}<ChevronRightIcon size={14} weight="bold" /></a>}</div></div>}
      {span && <p className="lkv-notice__when"><ClockIcon size={16} />{span}</p>}
      {textLang && textLang.code !== c.lang && <p className="lkv-hint">{s("onlyIn", { lang: textLang.name })}</p>}
      {children && <div className="lkv-notice__text" lang={textLang?.code} id={`${id}-b`} data-fold={(long && !open) || undefined}>{typeof children === "string" ? children.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>) : children}</div>}
      {long && <button type="button" className="lkv-link" aria-expanded={open} aria-controls={`${id}-b`} onClick={() => setOpen(!open)}>{s(open ? "readLess" : "readMore")}</button>}
      {areas.length > 0 && <div className="lkv-notice__areas"><h4>{s("areas")}</h4><ul>{shown.map((x, i) => <li key={i}>{t(x)}</li>)}{areas.length > 6 && !every && <li><button type="button" onClick={() => setEvery(true)}>{s("moreAreas", { n: num(areas.length - 6) })}</button></li>}</ul></div>}
      {files.length > 0 && <div className="lkv-notice__files"><h4>{s("files")}</h4><ul>{files.map((f) => <li key={f.href + (f.language ?? "")}><a className="lkv-act" href={f.href} target="_blank" rel="noopener noreferrer"><DocIcon size={20} /><span>{t(f.label)}<small>{[f.type, f.bytes && fileSize(c, f.bytes), f.language].filter(Boolean).join(" · ")}</small></span><DownloadIcon size={17} /><span className="lk-sr-only">{s("newTab")}</span></a></li>)}</ul></div>}
      <footer>
        <p className="lkv-meta">{[office && t(office), issued && date(issued) && s("issued", { date: date(issued) })].filter(Boolean).join(" · ")}</p>
        {number && <p className="lkv-meta">{s("noticeNo")}: <span translate="no">{number}</span></p>}
        {verifyUrl && <><button type="button" className="lkv-link" aria-expanded={check} aria-controls={`${id}-v`} onClick={() => setCheck(!check)}>{s("verify")}</button>{check && <div id={`${id}-v`} className="lkv-notice__verify"><QRCode value={verifyUrl} label={s("verify")} size={104} /><div><p>{s("verifyText")}</p><a className="lkv-link" href={verifyUrl} target="_blank" rel="noopener noreferrer"><span translate="no">{verifyUrl.replace(/^https?:\/\//, "")}</span><ExternalIcon size={14} /></a></div></div>}</>}
      </footer>
    </article>
  );
}

/* ------------------------------------------------------------------ services */
export interface ServiceDocument {
  id: string;
  name: LocalText;
  /** Any one of these will do ("Ration card", "Electricity bill"). */
  anyOf?: LocalText[];
  /** Only some people need it; say when. */
  when?: LocalText;
  /** Photocopies needed. */
  copies?: number;
}
export interface ServiceGuideProps {
  name: LocalText;
  summary?: LocalText;
  /** Rupees. 0 reads "Free"; leaving it out reads "Ask the office". */
  fee?: number | null;
  /** Time promised, in days. 0 reads "Same day". */
  days?: number | null;
  who?: LocalText;
  where?: LocalText;
  documents?: ServiceDocument[];
  /** Ticked document ids (controlled). */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (ids: string[]) => void;
  /** Online application. Without it, it says to apply in person. */
  applyHref?: string;
  /** Currency code. Default "INR". */
  currency?: string;
  className?: string;
}
/** A public service in one card: cost, time and a tick list of what to bring, so nobody is sent home for one paper. */
export function ServiceGuide({ name, summary, fee, days, who, where, documents = [], value, defaultValue = [], onValueChange, applyHref, currency = "INR", className }: ServiceGuideProps) {
  const { s, t, num } = useCivic(), id = useId();
  const [have, setHave] = useControllableState(value, defaultValue, onValueChange, "ServiceGuide");
  const must = documents.filter((d) => !d.when), got = must.filter((d) => have.includes(d.id)).length;
  const known = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);
  const fact = (label: string, v: ReactNode) => <div><dt>{label}</dt><dd>{v}</dd></div>;
  return (
    <article className={cx("lkv-service", className)} aria-labelledby={id}>
      <h3 id={id}>{t(name)}</h3>
      {summary && <p>{t(summary)}</p>}
      <dl className="lkv-service__facts">
        {fact(s("fee"), known(fee) ? (fee === 0 ? s("free") : num(fee, { style: "currency", currency, maximumFractionDigits: fee % 1 ? 2 : 0 })) : s("askOffice"))}
        {fact(s("takes"), known(days) ? (days === 0 ? s("sameDay") : days === 1 ? s("day") : s("days", { n: num(days) })) : s("askOffice"))}
      </dl>
      {(who || where) && <dl className="lkv-service__more">{who && fact(s("whoCan"), t(who))}{where && fact(s("whereTo"), <><LocationIcon size={15} /> {t(where)}</>)}</dl>}
      <h4>{s("documents")}</h4>
      {documents.length ? <>
        <ul className="lkv-docs">{documents.map((d) => <li key={d.id}><label><input type="checkbox" checked={have.includes(d.id)} onChange={(e) => setHave(e.target.checked ? [...have, d.id] : have.filter((x) => x !== d.id))} /><span><b>{t(d.name)}</b>{d.when && <small>{s("ifApplies")}: {t(d.when)}</small>}{!!d.anyOf?.length && <small>{s("anyOne")}: {d.anyOf.map(t).join(", ")}</small>}{!!d.copies && <small>{d.copies === 1 ? s("copy1") : s("copies", { n: num(d.copies) })}</small>}</span></label></li>)}</ul>
        {must.length > 0 && <p role="status" className="lkv-docs__sum" data-all={got === must.length || undefined}>{got === must.length ? s("allReady") : s("ready", { n: num(got), total: num(must.length) })}</p>}
      </> : <p className="lkv-hint">{s("docsNone")}</p>}
      {applyHref ? <a className="lkv-cta" href={applyHref}>{s("apply")}<ChevronRightIcon size={16} weight="bold" /></a> : <p className="lkv-hint">{s("offlineOnly")}</p>}
    </article>
  );
}

/* ------------------------------------------------------------------ helplines */
export interface Helpline {
  number: string;
  name: LocalText;
  /** Leave out for day and night. */
  hours?: LocalText;
  tollFree?: boolean;
  icon?: ReactNode;
  /** Shown first and larger. */
  emergency?: boolean;
}
export interface HelplineListProps {
  /** Numbers for your area. None are built in, so check each before you publish. */
  lines: Helpline[];
  /** Heading. Default "Helplines". */
  title?: string;
  className?: string;
}
/** Numbers to call, readable enough to dial from another phone, with copy for desktops that can't call. */
export function HelplineList({ lines, title, className }: HelplineListProps) {
  const { s, t } = useCivic(), id = useId();
  return (
    <section className={cx("lkv-lines", className)} aria-labelledby={id}>
      <h3 id={id}>{title ?? s("helplines")}</h3>
      <ul>
        {[...lines].sort((a, b) => +!!b.emergency - +!!a.emergency).map((l) => (
          <li key={l.number + t(l.name)} data-emergency={l.emergency || undefined}>
            <a href={telHref(l.number)}><span className="lkv-lines__icon" aria-hidden="true">{l.icon ?? <PhoneIcon size={20} />}</span><span><b>{t(l.name)}</b><small>{[l.hours ? t(l.hours) : s("allDay"), l.tollFree && s("tollFree")].filter(Boolean).join(" · ")}</small></span><strong translate="no">{l.number}</strong></a>
            <CopyButton text={l.number} label={l.number} />
          </li>
        ))}
      </ul>
    </section>
  );
}
