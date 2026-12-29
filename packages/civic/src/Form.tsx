import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, Checkbox, QRCode, cx, useControllableState, useReducedMotion } from "@aadi-ui/react";
import { CheckIcon, ChevronRightIcon, ExternalIcon, LockIcon, OfflineIcon, PhoneIcon, PlusIcon, SearchIcon, WarningIcon } from "@aadi-ui/icons";
import { useCivic, type CivicDate } from "./lang";
import { EMPTY_PLACE, LocationField, hasPin, type LocationFieldProps } from "./Location";
import { EvidencePhotos } from "./Photos";
import { ComplaintStatusBadge, CopyButton, peopleText } from "./Status";
import type { ComplaintCategory, ComplaintDraft, PhotoItem, SimilarReport } from "./types";
import { findAadhaar, findWard, indianMobile, telHref, uid } from "./utils";
import "./civic.css";

export interface EmergencyNoteProps {
  /** Number to call. */
  number: string;
  className?: string;
}
/** "Is anyone in danger?" with a number to call, shown before a form for anything urgent. */
export function EmergencyNote({ number, className }: EmergencyNoteProps) {
  const { s } = useCivic();
  return <div className={cx("lkv-danger", className)} role="note"><WarningIcon size={22} /><div><b>{s("danger")}</b><p>{s("dangerText", { number })}</p><a href={telHref(number)}><PhoneIcon size={16} variant="filled" />{s("call", { number })}</a></div></div>;
}

export interface SimilarReportsProps {
  reports: SimilarReport[];
  /** Adds the person's voice. Return a promise; if it fails the button goes back and says so. */
  onSupport: (id: string) => void | Promise<void>;
  /** Called when none of them match. */
  onNone?: () => void;
  /** Open one to read it. */
  onOpen?: (id: string) => void;
  /** Hide the title when it's already on the page (it still names the section). */
  hideTitle?: boolean;
  className?: string;
}
/** Open complaints near the pin, so ten people report one pothole once and count as ten. */
export function SimilarReports({ reports, onSupport, onNone, onOpen, hideTitle, className }: SimilarReportsProps) {
  const cv = useCivic(), { s, t, num } = cv;
  const [added, setAdded] = useState<Record<string, "busy" | "on" | "fail">>({});
  const id = useId();
  const add = async (r: SimilarReport) => {
    if (added[r.id] === "busy" || added[r.id] === "on" || r.supported) return;
    setAdded((a) => ({ ...a, [r.id]: "busy" }));
    try { await onSupport(r.id); setAdded((a) => ({ ...a, [r.id]: "on" })); } catch { setAdded((a) => ({ ...a, [r.id]: "fail" })); }
  };
  const far = (m: number) => (m < 1000 ? s("away", { n: num(Math.max(10, Math.round(m / 10) * 10)) }) : s("awayKm", { n: num(m / 1000, { maximumFractionDigits: 1 }) }));
  return (
    <section className={cx("lkv-similar", className)} aria-labelledby={id}>
      <h3 id={id} hidden={hideTitle}>{s("similarTitle")}</h3>
      <p className="lkv-hint">{s("similarText")}</p>
      <ul>
        {reports.map((r) => {
          const st = added[r.id], on = r.supported || st === "on" || st === "busy";
          return (
            <li key={r.id}>
              {r.photo && <img src={r.photo.src} alt={r.photo.alt} loading="lazy" />}
              <div>
                {onOpen ? <button type="button" className="lkv-link" onClick={() => onOpen(r.id)}>{t(r.title)}</button> : <b>{t(r.title)}</b>}
                <span className="lkv-meta">{[r.distance !== undefined && Number.isFinite(r.distance) && far(r.distance), r.place && t(r.place)].filter(Boolean).join(" · ")}</span>
                <span className="lkv-similar__row"><ComplaintStatusBadge status={r.status} /><span className="lkv-meta">{peopleText(cv, (r.supporters ?? 0) + (st === "on" || st === "busy" ? 1 : 0))}</span></span>
                <Button size="sm" magnetic={false} variant={on ? "filled" : "tinted"} tone={on ? "green" : "blue"} aria-pressed={on} aria-busy={st === "busy" || undefined} leadingIcon={on ? <CheckIcon size={15} weight="bold" /> : <PlusIcon size={15} weight="bold" />} onClick={() => add(r)}>{s(on ? "meTooOn" : "meToo")}</Button>
                <span role="status" className={st === "fail" ? "lkv-error" : "lkv-hint"}>{st === "fail" ? s("supportFail") : st === "on" ? s("mergedInto", { id: r.id }) : ""}</span>
              </div>
            </li>
          );
        })}
      </ul>
      {onNone && <Button variant="tinted" tone="gray" block onClick={onNone}>{s("notThese")}</Button>}
    </section>
  );
}

export interface CategoryPickerProps {
  categories: ComplaintCategory[];
  /** Chosen category id (controlled). */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string) => void;
  /** Accessible name. Default "What's the problem?". */
  label?: string;
  /** Show a search box from this many categories. Default 9. */
  searchFrom?: number;
}
/** Kinds of problem as big targets with icons, searchable by everyday words in either language. */
export function CategoryPicker({ categories, value, defaultValue = null, onValueChange, label, searchFrom = 9 }: CategoryPickerProps) {
  const { s, t } = useCivic(), name = useId();
  const [v, setV] = useControllableState<string | null>(value, defaultValue, onValueChange as (x: string | null) => void, "CategoryPicker");
  const [q, setQ] = useState("");
  const words = q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const hit = categories.filter((c) => { const all = `${typeof c.name === "string" ? c.name : Object.values(c.name).join(" ")} ${c.keywords ?? ""}`.toLocaleLowerCase(); return words.every((w) => all.includes(w)); });
  const groups = [...new Set(hit.map((c) => (c.group ? t(c.group) : "")))];
  return (
    <div className="lkv-cats" role="radiogroup" aria-label={label ?? s("fWhat")}>
      {categories.length >= searchFrom && <label className="lkv-search"><SearchIcon size={18} /><input type="search" aria-label={s("searchCat")} placeholder={s("searchCat")} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} /></label>}
      {groups.map((g) => (
        <div key={g}>
          {g && <h4>{g}</h4>}
          <div className="lkv-cats__grid">
            {hit.filter((c) => (c.group ? t(c.group) : "") === g).map((c) => (
              <label key={c.id} className="lkv-cat" data-on={v === c.id || undefined}><input type="radio" name={name} value={c.id} checked={v === c.id} onChange={() => setV(c.id)} /><span className="lkv-cat__icon" aria-hidden="true">{c.icon}</span><span>{t(c.name)}</span></label>
            ))}
          </div>
        </div>
      ))}
      <p role="status" className="lkv-hint">{hit.length ? "" : s("noCat")}</p>
    </div>
  );
}

export interface ComplaintResult {
  /** Number to follow the complaint with. */
  id: string;
  /** Date it should be fixed by. */
  dueBy?: CivicDate | null;
}
export interface ComplaintReceiptProps extends ComplaintResult {
  /** Address to follow it: adds a QR code to save or print. */
  trackUrl?: string;
  /** Sent without a name, so the number is the only way back. */
  anonymous?: boolean;
  onTrack?: () => void;
  onAnother?: () => void;
  className?: string;
}
/** What a person needs after filing: the number, the promised date, and what happens now. */
export function ComplaintReceipt({ id, dueBy, trackUrl, anonymous, onTrack, onAnother, className }: ComplaintReceiptProps) {
  const { s, date } = useCivic();
  const by = dueBy ? date(dueBy, "full") : "";
  return (
    <section className={cx("lkv-receipt", className)} aria-label={s("receiptTitle")}>
      <span className="lkv-receipt__tick" aria-hidden="true"><CheckIcon size={30} weight="bold" /></span>
      <h2>{s("receiptTitle")}</h2>
      <p>{by ? s("dueLine", { date: by }) : s("dueNone")}</p>
      <div className="lkv-receipt__no"><span><small>{s("complaintNo")}</small><b translate="no">{id}</b></span><CopyButton text={id} label={s("complaintNo")} />{trackUrl && <QRCode value={trackUrl} label={s("qrTrack")} size={92} />}</div>
      {anonymous && <p className="lkv-note" data-tone="orange"><LockIcon size={18} />{s("saveNo")}</p>}
      <h3>{s("nextTitle")}</h3>
      <ol>{(["next1", "next2", "next3"] as const).map((k) => <li key={k}>{s(k)}</li>)}</ol>
      {(onTrack || onAnother) && <div className="lkv-actions">{onTrack && <Button block onClick={onTrack}>{s("track")}</Button>}{onAnother && <Button block variant="tinted" tone="gray" onClick={onAnother}>{s("another")}</Button>}</div>}
    </section>
  );
}

/** A step's heading. Takes focus as it appears, which with a slide between steps is later than the step change. */
function StepHead({ focus, children }: { focus: boolean; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (focus) ref.current?.focus({ preventScroll: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <h2 ref={ref} tabIndex={-1}>{children}</h2>;
}

const useOnline = () => { const [on, set] = useState(true); useEffect(() => { const f = () => set(navigator.onLine !== false); f(); addEventListener("online", f); addEventListener("offline", f); return () => { removeEventListener("online", f); removeEventListener("offline", f); }; }, []); return on; };
const blank = (): ComplaintDraft => ({ clientId: "", category: null, place: EMPTY_PLACE, description: "", anonymous: false, name: "", mobile: "" });
type StepId = "what" | "where" | "similar" | "details" | "you" | "check";

export interface ComplaintFormProps extends Pick<LocationFieldProps, "wards" | "renderMap" | "lookUp"> {
  categories: ComplaintCategory[];
  /** Files the complaint and returns its number. Throw to show "It wasn't sent"; the next try carries the same `clientId`. */
  onSubmit: (complaint: ComplaintDraft & { photos: PhotoItem[] }) => Promise<ComplaintResult>;
  /** Open complaints like this one nearby. A failure or no answer in 6 seconds is skipped quietly. */
  findSimilar?: (draft: ComplaintDraft) => Promise<SimilarReport[]>;
  /** Adds the person's voice to an existing complaint. */
  onSupport?: SimilarReportsProps["onSupport"];
  /** Start from a stored draft. Photos aren't part of it. */
  defaultDraft?: Partial<ComplaintDraft>;
  /** Called as the person types, so you can store the draft. Called with null once it's sent. */
  onDraftChange?: (draft: ComplaintDraft | null) => void;
  /** Allow complaints without a name. Default true. */
  allowAnonymous?: boolean;
  /** Number shown for urgent categories, e.g. "112". */
  emergencyNumber?: string;
  /** Don't allow places outside `wards`. Default false: it only warns. */
  outsideBlocks?: boolean;
  /** Longest description. Default 1000. */
  maxLength?: number;
  /** Most photos. Default 3. */
  maxPhotos?: number;
  /** Makes the address for the receipt's QR code. */
  trackUrl?: (id: string) => string;
  onTrack?: (id: string) => void;
  /** Starting step, for previews. */
  defaultStep?: "what" | "where" | "details" | "you" | "check";
  className?: string;
}

/**
 * Reporting a problem, one question at a time: what, where, details, who, check.
 * Works offline, keeps everything when sending fails, and never files twice for
 * one complaint.
 */
export function ComplaintForm({ categories, wards, renderMap, lookUp, onSubmit, findSimilar, onSupport, defaultDraft, onDraftChange, allowAnonymous = true, emergencyNumber, outsideBlocks, maxLength = 1000, maxPhotos = 3, trackUrl, onTrack, defaultStep = "what", className }: ComplaintFormProps) {
  const { s, t, num } = useCivic(), id = useId(), reduced = useReducedMotion(), online = useOnline();
  const [draft, setDraft] = useState<ComplaintDraft>(() => ({ ...blank(), ...defaultDraft }));
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [step, setStep] = useState<StepId>(defaultStep);
  const [dir, setDir] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [similar, setSimilar] = useState<SimilarReport[] | "busy" | null>(null);
  const [send, setSend] = useState<"idle" | "busy" | "fail">("idle");
  const [result, setResult] = useState<ComplaintResult | null>(null);
  const [joined, setJoined] = useState(false), [wasOff, setWasOff] = useState(false), [fromCheck, setFromCheck] = useState(false);
  const busy = useRef(false), root = useRef<HTMLDivElement>(null), moved = useRef(false), look = useRef(0), key = useRef(draft.clientId);
  const cat = categories.find((c) => c.id === draft.category) ?? null;
  const steps = useMemo<StepId[]>(() => ["what", ...(cat?.noPlace ? [] : ["where" as const]), "details", "you", "check"], [cat]);
  const dirty = !result && !joined && !!(draft.category || draft.description || draft.place.address || photos.length);
  const at = step === "similar" ? steps.indexOf("where") : steps.indexOf(step);

  const change = (p: Partial<ComplaintDraft>) => {
    if (!key.current) key.current = uid();
    const next = { ...draft, ...p, clientId: key.current };
    setDraft(next); onDraftChange?.(next); setSend((x) => (x === "fail" ? "idle" : x));
    setErrors((e) => { const n = { ...e }; for (const k of Object.keys(p)) delete n[k]; return n; });
  };
  useEffect(() => { if (!online) setWasOff(true); }, [online]);
  useEffect(() => {
    if (!dirty) return;
    const f = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    addEventListener("beforeunload", f);
    return () => removeEventListener("beforeunload", f);
  }, [dirty]);
  useEffect(() => { if (result) root.current?.focus({ preventScroll: true }); if (moved.current) root.current?.scrollIntoView?.({ block: "nearest" }); }, [step, result]);
  useEffect(() => () => { look.current++; }, []);

  const go = (to: StepId, d: number) => { moved.current = true; setDir(d); setErrors({}); setStep(to); };
  const outside = !!wards && hasPin(draft.place) && !findWard(wards, draft.place.lng, draft.place.lat);
  const size = [...draft.description].length;
  const problems = (st: StepId): Record<string, string> => {
    const e: Record<string, string> = {};
    if (st === "what" && !cat) e.category = s("needCat");
    if (st === "where") { if (!draft.place.address.trim() && !hasPin(draft.place)) e.place = s("needPlace"); else if (outside && outsideBlocks) e.place = s("outside"); }
    if (st === "details") { if (!draft.description.trim()) e.description = s("needDesc"); else if (size > maxLength) e.description = s("longDesc", { n: num(size - maxLength) }); if (photos.some((p) => p.status === "preparing")) e.photos = s("waitPhotos"); }
    if (st === "you" && !draft.anonymous) { if (!draft.name.trim()) e.name = s("needName"); if (!indianMobile(draft.mobile)) e.mobile = s("needMobile"); }
    return e;
  };
  const show = (e: Record<string, string>) => { setErrors(e); requestAnimationFrame(() => (root.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid] input'))?.focus()); };
  const forward = async () => {
    const e = problems(step);
    if (Object.keys(e).length) return show(e);
    if (step === "where" && findSimilar && !cat?.sensitive && !fromCheck) {
      const mine = ++look.current;
      go("similar", 1); setSimilar("busy");
      let found: SimilarReport[] = [];
      try { found = await Promise.race([findSimilar(draft), new Promise<SimilarReport[]>((ok) => setTimeout(() => ok([]), 6000))]); } catch { /* not worth stopping for */ }
      if (mine !== look.current) return;
      setSimilar(found);
      if (!found.length) go("details", 1);
      return;
    }
    if (fromCheck) { setFromCheck(false); return go("check", 1); }
    go(steps[at + 1] ?? "check", 1);
  };
  const back = () => { look.current++; if (step === "similar") return go("where", -1); if (fromCheck) { setFromCheck(false); return go("check", 1); } go(steps[at - 1] ?? "what", -1); };
  const submit = async () => {
    if (busy.current) return;
    for (const st of steps) { const e = problems(st); if (Object.keys(e).length) { setFromCheck(true); go(st, -1); setTimeout(() => show(e), 60); return; } }
    busy.current = true; setSend("busy");
    if (!key.current) key.current = uid();
    try {
      const r = await onSubmit({ ...draft, clientId: key.current, name: draft.anonymous ? "" : draft.name.trim(), mobile: draft.anonymous ? "" : indianMobile(draft.mobile)!, description: draft.description.trim(), photos });
      setResult(r); setSend("idle"); setWasOff(false); onDraftChange?.(null);
    } catch { setSend("fail"); } finally { busy.current = false; }
  };
  const restart = () => { key.current = ""; setDraft(blank()); setPhotos([]); setResult(null); setSimilar(null); setFromCheck(false); setDir(1); setStep("what"); };

  if (result) return <div ref={root} tabIndex={-1} role="group" aria-label={s("receiptTitle")} className={cx("lkv-form", className)}><ComplaintReceipt {...result} anonymous={draft.anonymous} trackUrl={trackUrl?.(result.id)} onTrack={onTrack && (() => onTrack(result.id))} onAnother={restart} /></div>;

  const aadhaar = findAadhaar(draft.description);
  const titles: Record<StepId, string> = { what: s("fWhat"), where: s("where"), similar: s("similarTitle"), details: s("fDetails"), you: s("fYou"), check: s("fCheck") };
  const blocked = step === "what" && !!cat?.elsewhere;
  const row = (label: string, value: ReactNode, to: StepId) => <div className="lkv-check__row"><dt>{label}</dt><dd>{value}</dd><dd><button type="button" className="lkv-link" aria-label={`${s("edit")}: ${label}`} onClick={() => { setFromCheck(true); go(to, -1); }}>{s("edit")}</button></dd></div>;
  const field = (k: "name" | "mobile", label: string, props: object, hint?: string) => <div className="lkv-field"><label className="lkv-label" htmlFor={`${id}-${k}`}>{label}</label><input id={`${id}-${k}`} className="lkv-input" value={draft[k]} aria-invalid={!!errors[k] || undefined} aria-describedby={errors[k] ? `${id}-${k}-e` : hint ? `${id}-${k}-h` : undefined} onChange={(e) => change({ [k]: e.target.value })} {...props} />{errors[k] ? <p className="lkv-error" id={`${id}-${k}-e`}>{errors[k]}</p> : hint && <p className="lkv-hint" id={`${id}-${k}-h`}>{hint}</p>}</div>;

  return (
    <div ref={root} className={cx("lkv-form", className)}>
      <form noValidate aria-label={s("fTitle")} onSubmit={(e) => { e.preventDefault(); if (step === "check") void submit(); else if (!blocked && step !== "similar") void forward(); }}>
        <header>
          <span className="lkv-form__bar" aria-hidden="true">{steps.map((x, i) => <i key={x} data-on={i <= at || undefined} />)}</span>
          <p className="lkv-hint">{s("fStep", { n: num(at + 1), total: num(steps.length) })}</p>
        </header>
        <div role="status">{!online ? <p className="lkv-note" data-tone="orange"><OfflineIcon size={18} />{s("offline")}</p> : wasOff && step === "check" ? <p className="lkv-note" data-tone="green"><CheckIcon size={18} />{s("backOnline")}</p> : null}</div>
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div key={step} className="lkv-form__step" initial={reduced ? false : { opacity: 0, x: 26 * dir }} animate={{ opacity: 1, x: 0 }} exit={reduced ? undefined : { opacity: 0, x: -18 * dir, transition: { duration: 0.12 } }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 }}>
            <StepHead focus={moved.current}>{titles[step]}</StepHead>
            {step === "what" && <>
              {cat?.urgent && emergencyNumber && <EmergencyNote number={emergencyNumber} />}
              {cat?.elsewhere && <div className="lkv-note" data-tone="blue"><div><p>{s("elsewhereText", { name: t(cat.elsewhere.name) })}</p><a className="lkv-link" href={cat.elsewhere.href} target="_blank" rel="noopener noreferrer">{s("goTo", { name: t(cat.elsewhere.name) })}<ExternalIcon size={14} /><span className="lk-sr-only">{s("newTab")}</span></a></div></div>}
              {cat?.sensitive && <p className="lkv-note"><LockIcon size={18} />{s("sensitiveNote")}</p>}
              {cat?.note && <p className="lkv-note">{t(cat.note)}</p>}
              <div data-invalid={errors.category ? "" : undefined}><CategoryPicker categories={categories} value={draft.category} onValueChange={(category) => change({ category })} /></div>
              {errors.category && <p className="lkv-error" role="alert">{errors.category}</p>}
            </>}
            {step === "where" && <LocationField value={draft.place} onValueChange={(place) => change({ place })} wards={wards} renderMap={renderMap} lookUp={lookUp} error={errors.place} />}
            {step === "similar" && (Array.isArray(similar) ? <SimilarReports hideTitle reports={similar} onSupport={async (x) => { await onSupport?.(x); setJoined(true); onDraftChange?.(null); }} onNone={() => { setJoined(false); go("details", 1); }} /> : <p className="lkv-hint" role="status">{s("similarChecking")}…</p>)}
            {step === "details" && <>
              <div className="lkv-field"><label className="lkv-label" htmlFor={`${id}-d`}>{s("describe")}</label>
                <textarea id={`${id}-d`} className="lkv-input" rows={4} placeholder={s("describePh")} value={draft.description} aria-invalid={!!errors.description || undefined} aria-describedby={`${id}-de`} onChange={(e) => change({ description: e.target.value })} />
                <div className="lkv-field__foot"><p className="lkv-error" id={`${id}-de`}>{errors.description}</p>{size > maxLength * 0.8 && <span className="lkv-hint" data-over={size > maxLength || undefined}>{num(size)}/{num(maxLength)}</span>}</div></div>
              <div role="status">{aadhaar.length > 0 && <div className="lkv-note" data-tone="orange"><WarningIcon size={18} /><div><p>{s("aadhaarWarn")}</p><button type="button" className="lkv-link" onClick={() => { let d = draft.description; for (const a of aadhaar) d = d.split(a).join(""); change({ description: d.replace(/ {2,}/g, " ").trim() }); document.getElementById(`${id}-d`)?.focus(); }}>{s("aadhaarFix")}</button></div></div>}</div>
              <EvidencePhotos value={photos} onValueChange={setPhotos} max={maxPhotos} />
              {errors.photos && <p className="lkv-error" role="alert">{errors.photos}</p>}
            </>}
            {step === "you" && <>
              {!draft.anonymous && <>{field("name", s("name"), { autoComplete: "name" })}{field("mobile", s("mobile"), { type: "tel", inputMode: "tel", autoComplete: "tel" }, s("mobileHint"))}</>}
              {allowAnonymous && <Checkbox checked={draft.anonymous} onCheckedChange={(anonymous) => change({ anonymous })} description={s("anonymousHint")}>{s("anonymous")}</Checkbox>}
            </>}
            {step === "check" && <>
              <dl className="lkv-check">
                {row(s("rProblem"), cat ? t(cat.name) : "–", "what")}
                {!cat?.noPlace && row(s("rWhere"), <>{[draft.place.address.trim(), draft.place.landmark.trim()].filter(Boolean).join(", ") || s("pinSet")}{outside && <small className="lkv-error">{s("outside")}</small>}</>, "where")}
                {row(s("rDetails"), <span className="lkv-check__text">{draft.description.trim() || "–"}</span>, "details")}
                {row(s("rPhotos"), photos.length ? <span className="lkv-check__pics">{photos.map((p, i) => p.src && <img key={p.id} src={p.src} alt={s("photoN", { n: num(i + 1) })} />)}</span> : s("noPhotos"), "details")}
                {row(s("rYou"), draft.anonymous ? s("unnamed") : <>{draft.name.trim() || "–"}<br />{indianMobile(draft.mobile) ?? draft.mobile}</>, "you")}
              </dl>
              {cat?.sensitive && <p className="lkv-note"><LockIcon size={18} />{s("sensitiveNote")}</p>}
              <div role="alert">{send === "fail" && <p className="lkv-note" data-tone="red"><WarningIcon size={18} />{s("sendFail")}</p>}</div>
            </>}
          </motion.div>
        </AnimatePresence>
        {step !== "similar" || !Array.isArray(similar) ? (
          <footer className="lkv-form__foot">
            {(at > 0 || step === "similar") && <Button type="button" variant="tinted" tone="gray" disabled={send === "busy"} onClick={back}>{s("back")}</Button>}
            {step === "check" ? <Button type="submit" block loading={send === "busy"} loadingLabel={s("sending")} disabled={!online}>{s(send === "fail" ? "tryAgain" : "send")}</Button> : step !== "similar" && !blocked && <Button type="submit" block trailingIcon={<ChevronRightIcon size={16} weight="bold" />}>{s("next")}</Button>}
          </footer>
        ) : <footer className="lkv-form__foot"><Button type="button" variant="plain" tone="blue" onClick={back}>{s("back")}</Button></footer>}
      </form>
    </div>
  );
}
