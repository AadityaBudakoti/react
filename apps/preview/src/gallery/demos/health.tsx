/** Gallery demos for the health pack (batch 12). People, medicines, tests and numbers are all invented. */
import { useState, type ReactNode } from "react";
import { AbhaField, AccessList, AsNeeded, EmergencyCard, FamilySwitcher, HealthProvider, LabReport, MedicineToday, PatientBanner, Prescription, ReadingEntry, ReadingTrend, RecordTimeline, ShareRecords, VaccineList, ViewingBar, useHealth, type AccessGrant, type Allergy, type Dose, type HealthPerson, type HealthRecord, type HealthText, type LabResult, type PrescribedItem, type Reading, type ShareKind, type Vaccine, type VitalKind } from "@aadi-ui/health";
import { LanguageSwitch } from "@aadi-ui/civic";
import { SegmentedControl, useToast } from "@aadi-ui/react";
import { photoOr } from "@photos";
import type { DemoProps } from "../types";
import "./health.css";

const NOW = Date.parse("2026-12-29T09:10:00+05:30"), H = 36e5, D = 24 * H;
const at = (t: string, day = "2026-12-29") => `${day}T${t}:00+05:30`;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const face = (n: string) => photoOr(`people/${n}`, "") || undefined;
const L = (en: string, hi: string): HealthText => ({ en, hi });

/** Every demo comes in both languages: the switch sits above it. */
function Both({ children, thumb, wide }: { children: ReactNode; thumb?: boolean; wide?: boolean }) {
  const [lang, setLang] = useState("en");
  return <div className="b12" data-wide={wide || undefined}><HealthProvider lang={lang}>{!thumb && <div className="b12__lang"><LanguageSwitch value={lang} onValueChange={setLang} /></div>}{children}</HealthProvider></div>;
}

const PEOPLE: HealthPerson[] = [
  { id: "me", name: "Rohan Bisht", born: "1996-03-14", self: true, photo: face("rohan") },
  { id: "mum", name: "Meera Bisht", relation: L("Mother", "माँ"), born: "1962-08-02", photo: face("meera") },
  { id: "kid", name: "Tara Bisht", relation: L("Daughter", "बेटी"), born: "2025-06-20" },
  { id: "bro", name: "Kabir Bisht", relation: L("Brother", "भाई"), born: "1999-11-05", photo: face("kabir"), access: "view" },
];
const mum = PEOPLE[1]!, kid = PEOPLE[2]!;
const ALLERGY: Allergy[] = [{ what: L("Dust", "धूल"), reaction: L("sneezing", "छींकें") }, { what: "Demoxin", reaction: L("trouble breathing", "साँस लेने में तकलीफ़"), severe: true }];
const CONDITIONS = [L("High blood pressure", "हाई ब्लड प्रेशर")];
const TAB = L("1 tablet", "1 गोली"), tablet = { one: L("tablet", "गोली"), many: L("tablets", "गोलियाँ") };

const DOSES: Dose[] = [
  { id: "a", medicine: { name: "Examplol", strength: "5.0 mg" }, amount: TAB, at: at("07:00"), food: "before", status: "taken", markedAt: at("07:12") },
  { id: "b", medicine: { name: "Placebia", strength: ".5 mg" }, amount: TAB, at: at("07:30"), food: "after" },
  { id: "c", medicine: { name: "Samplivit", strength: "60000 IU" }, amount: L("1 sachet", "1 पुड़िया"), at: at("09:00"), food: "with" },
  { id: "d", medicine: { name: "Placebia", strength: ".5 mg" }, amount: TAB, at: at("14:00"), food: "after" },
  { id: "e", medicine: { name: "Examplol", strength: "5.0 mg" }, amount: TAB, at: at("21:00"), food: "after" },
];
export function MedicinesDemo({ thumb }: DemoProps) {
  const { toast } = useToast(), [first, setFirst] = useState(true);
  return <Both thumb={thumb}><MedicineToday doses={DOSES} now={NOW} onMark={async (id, status) => { await wait(350); if (id === "c" && first) { setFirst(false); throw new Error("offline"); } toast({ title: status ? `Saved: ${status}` : "Mark removed" }); }} /></Both>;
}
export function AsNeededDemo({ thumb }: DemoProps) {
  const [a, setA] = useState([NOW - 5 * H]), [b, setB] = useState([NOW - 2 * H, NOW - 9 * H, NOW - 15 * H, NOW - 30 * H]);
  return <Both thumb={thumb} wide><div className="b12-cols"><AsNeeded medicine={{ name: "Demolgin", strength: "250 mg" }} amount={TAB} reason={L("for headache", "सिरदर्द के लिए")} maxPerDay={4} hoursApart={4} taken={a} now={NOW} onTake={(t) => setA((x) => [...x, t])} />{!thumb && <AsNeeded medicine={{ name: "Placebia Syrup" }} amount={L("5 ml", "5 ml")} reason={L("for cough", "खाँसी के लिए")} maxPerDay={3} hoursApart={6} taken={b} now={NOW} onTake={(t) => setB((x) => [...x, t])} />}</div></Both>;
}
const RX: PrescribedItem[] = [
  { id: "1", medicine: { name: "Examplol", strength: "5.0mg" }, pattern: "1-0-1", form: tablet, food: "after", packDays: 4 },
  { id: "2", medicine: { name: "Demoxin", strength: "500 mg" }, pattern: "½-½-1½", form: tablet, food: "with", from: "2026-12-26", days: 5, note: L("Finish the whole course.", "पूरा कोर्स करें।") },
  { id: "3", medicine: { name: "Placebia", strength: "50 µg" }, pattern: "OD alt days", from: "2026-12-26", days: 30 },
  { id: "4", medicine: { name: "Samplivit", strength: "60000 IU" }, pattern: "once a week", inWords: L("1 sachet every Sunday", "हर रविवार 1 पुड़िया"), days: 56, from: "2027-01-03" },
  { id: "5", medicine: { name: "Trialex", strength: "10 mg" }, pattern: "0-0-1", form: tablet, stoppedOn: "2026-12-27" },
];
export function PrescriptionDemo({ thumb }: DemoProps) {
  return <Both thumb={thumb}><Prescription patient={mum.name} doctor="Dr Leela Thapa" detail={L("Riverbend Clinic", "रिवरबेंड क्लिनिक")} date="2026-12-26" items={thumb ? RX.slice(0, 3) : RX} now={NOW} /></Both>;
}

export function FamilyDemo({ thumb }: DemoProps) {
  const [v, setV] = useState("mum"), { toast } = useToast(), p = PEOPLE.find((x) => x.id === v)!;
  return <Both thumb={thumb} wide><div className="b12-stack"><ViewingBar person={p} onBack={() => setV("me")} /><FamilySwitcher people={PEOPLE} value={v} onValueChange={setV} onAdd={() => toast({ title: "Your add-someone screen opens here" })} now={NOW} /></div></Both>;
}
export function BannerDemo({ thumb }: DemoProps) {
  const [k, setK] = useState("known");
  return <Both thumb={thumb}><div className="b12-stack">{!thumb && <SegmentedControl aria-label="Allergies" value={k} onValueChange={setK} options={[{ value: "known", label: "Has allergies" }, { value: "none", label: "Asked, none" }, { value: "blank", label: "Never asked" }]} />}<PatientBanner person={k === "blank" ? kid : mum} blood={k === "blank" ? undefined : "O+"} allergies={k === "known" ? ALLERGY : k === "none" ? [] : undefined} conditions={k === "blank" ? undefined : CONDITIONS} now={NOW} /></div></Both>;
}
export function EmergencyDemo({ thumb }: DemoProps) {
  return <Both thumb={thumb}><EmergencyCard covered={!thumb} person={mum} blood="O+" allergies={ALLERGY} conditions={CONDITIONS} medicines={["Examplol 5 mg", "Placebia 0.5 mg"]} ambulance="108" contacts={[{ name: "Rohan", relation: L("Son", "बेटा"), phone: "+91 00000 00001" }, { name: "Dr Leela Thapa", relation: L("Doctor", "डॉक्टर"), phone: "0100 255 0110" }]} qr="https://example.org/e/7K2M" checked="2025-10-02" now={NOW} /></Both>;
}

const KINDS: { value: VitalKind; label: string }[] = [{ value: "bp", label: "Pressure" }, { value: "glucose", label: "Sugar" }, { value: "temp", label: "Temperature" }, { value: "weight", label: "Weight" }];
export function EntryDemo({ thumb }: DemoProps) {
  const [k, setK] = useState<VitalKind>("bp"), { toast } = useToast();
  return <Both thumb={thumb}><div className="b12-stack">{!thumb && <SegmentedControl aria-label="Reading" value={k} onValueChange={(v) => setK(v as VitalKind)} options={KINDS} />}<ReadingEntry key={k} kind={k} now={NOW} onSave={async (r) => { await wait(300); toast({ title: `Saved ${r.typed.value}${r.typed.value2 ? `/${r.typed.value2}` : ""} ${r.typed.unit}` }); }} /></div></Both>;
}
const BP: Reading[] = [[62, 148, 94], [58, 146, 92], [55, 150, 95], [51, 143, 91], [48, 141, 90], [27, 139, 88], [23, 136, 87], [20, 138, 86], [16, 133, 85], [12, 134, 84], [9, 129, 82], [5, 131, 83], [2, 128, 81]].map(([d, a, b]) => ({ at: NOW - d! * D - 1.5 * H, value: a!, value2: b! }));
const SUGAR: Reading[] = [[30, 132], [26, 128], [22, 135], [18, 124], [14, 121], [9, 126], [5, 117], [1, 119]].map(([d, a]) => ({ at: NOW - d! * D, value: a!, when: "fasting" as const }));
export function TrendDemo({ thumb }: DemoProps) {
  return <Both thumb={thumb} wide><div className="b12-cols"><ReadingTrend kind="bp" readings={BP} target={{ high: 135, high2: 85, by: "Dr Leela Thapa" }} />{!thumb && <><ReadingTrend kind="glucose" readings={SUGAR} unit="mmol/L" target={{ low: 90, high: 126 }} /><ReadingTrend kind="weight" readings={[{ at: NOW - D, value: 61.4 }]} /><ReadingTrend kind="spo2" readings={[]} /></>}</div></Both>;
}

const LAB: LabResult[] = [
  { id: "hb", name: L("Haemoglobin", "हीमोग्लोबिन"), value: 10.9, unit: "g/dL", low: 12, high: 15, previous: { value: 11.4, at: "2026-09-12" }, about: L("Carries oxygen in the blood.", "ख़ून में ऑक्सीजन पहुँचाता है।") },
  { id: "plt", name: L("Platelets", "प्लेटलेट"), value: 240, unit: "×10³/µL", low: 150, high: 410 },
  { id: "k", name: L("Potassium", "पोटैशियम"), value: 6.4, unit: "mmol/L", low: 3.5, high: 5.1, urgent: true },
  { id: "ldl", name: L("LDL cholesterol", "एलडीएल कोलेस्ट्रॉल"), value: 96, unit: "mg/dL", high: 100 },
  { id: "tr", name: L("Troponin", "ट्रोपोनिन"), value: "<0.01", unit: "ng/mL" },
  { id: "cul", name: L("Urine culture", "यूरिन कल्चर") },
];
const kin = L("Blood test", "ख़ून की जाँच");
export function LabDemo({ thumb }: DemoProps) {
  return <Both thumb={thumb}><LabReport title={kin} patient={mum.name} lab="Northside Lab" collected={at("08:05", "2026-12-27")} status="early" results={thumb ? LAB.slice(0, 3) : LAB} /></Both>;
}

const RECORDS: HealthRecord[] = [
  { id: "r1", kind: "report", title: kin, date: "2026-12-27", from: "Northside Lab", pages: 2, keywords: "haemoglobin potassium khoon" },
  { id: "r2", kind: "prescription", title: L("Blood pressure review", "ब्लड प्रेशर की जाँच"), date: "2026-12-26", from: "Dr Leela Thapa", pages: 1, keywords: "Examplol Demoxin" },
  { id: "r3", kind: "visit", title: L("Clinic visit", "क्लिनिक में मुलाकात"), date: "2026-12-26", from: "Riverbend Clinic" },
  { id: "r4", kind: "document", title: "Private", date: "2026-11-18", private: true, pages: 3 },
  { id: "r5", kind: "discharge", title: L("Knee surgery", "घुटने का ऑपरेशन"), date: "2026-11-04", from: "Lakeside Hospital", pages: 6, keywords: "ghutna operation" },
  { id: "r6", kind: "vaccine", title: L("Example vaccine A", "उदाहरण टीका A"), date: "2025-08-14", from: "Ward 5 Health Centre" },
  { id: "r7", kind: "document", title: L("Old X-ray", "पुराना एक्स-रे"), pages: 1 },
];
export function TimelineDemo({ thumb }: DemoProps) {
  const { toast } = useToast();
  return <Both thumb={thumb}><RecordTimeline records={RECORDS} limit={6} onOpen={(id) => toast({ title: `Opens ${id}` })} /></Both>;
}
const VAX: Vaccine[] = [
  { id: "1", name: L("Example vaccine A", "उदाहरण टीका A"), dose: 1, given: "2025-08-01", place: "Ward 5 Health Centre", batch: "X104" },
  { id: "2", name: L("Example vaccine A", "उदाहरण टीका A"), dose: 2, due: "2026-12-10" },
  { id: "3", name: L("Example vaccine B", "उदाहरण टीका B"), due: "2027-01-20" },
  { id: "4", name: L("Example vaccine C", "उदाहरण टीका C"), due: "2027-06-20" },
  { id: "5", name: L("Example vaccine D", "उदाहरण टीका D"), givenUnknown: true },
  { id: "6", name: L("Example vaccine E", "उदाहरण टीका E") },
];
export function VaccinesDemo({ thumb }: DemoProps) { return <Both thumb={thumb}><VaccineList patient={kid.name} vaccines={VAX} now={NOW} /></Both>; }

const SHARE: ShareKind[] = [{ id: "rx", name: L("Prescriptions", "पर्चे"), count: 8 }, { id: "lab", name: L("Test reports", "जाँच रिपोर्ट"), count: 12 }, { id: "stay", name: L("Hospital stays", "अस्पताल में भर्ती"), count: 1 }, { id: "vax", name: L("Vaccines", "टीके"), count: 5 }, { id: "mind", name: L("Mental health", "मानसिक स्वास्थ्य"), count: 2, sensitive: true }, { id: "repro", name: L("Reproductive health", "प्रजनन स्वास्थ्य"), count: 1, sensitive: true }];
export function ShareDemo({ thumb }: DemoProps) {
  const [n, setN] = useState(0), [known, setKnown] = useState("yes");
  return <Both thumb={thumb}><div className="b12-stack">{!thumb && <SegmentedControl aria-label="Who is asking" value={known} onValueChange={(v) => { setKnown(v); setN(n + 1); }} options={[{ value: "yes", label: "Checked doctor" }, { value: "no", label: "Can’t confirm" }]} />}<ShareRecords key={n} to={{ name: "Dr Leela Thapa", detail: L("Riverbend Clinic", "रिवरबेंड क्लिनिक"), verified: known === "yes" }} purpose={L("To review your blood pressure medicines on Friday", "शुक्रवार को ब्लड प्रेशर की दवाएँ देखने के लिए")} kinds={thumb ? SHARE.slice(0, 4) : SHARE} asked={["rx", "lab"]} now={NOW} onShare={() => wait(400)} onRefuse={() => wait(200)} /></div></Both>;
}
const GRANTS: AccessGrant[] = [
  { id: "1", name: "Dr Leela Thapa", detail: L("Riverbend Clinic", "रिवरबेंड क्लिनिक"), what: L("prescriptions and test reports", "पर्चे और जाँच रिपोर्ट"), until: NOW + 5 * D, lastOpened: NOW - 14 * H },
  { id: "2", name: "Kabir Bisht", detail: L("Brother", "भाई"), what: L("emergency details", "आपातकालीन जानकारी"), until: NOW + 80 * D },
  { id: "3", name: "Lakeside Hospital", what: L("everything from your stay", "भर्ती से जुड़ी सारी जानकारी"), until: NOW - 20 * D, lastOpened: NOW - 40 * D },
];
export function AccessDemo({ thumb }: DemoProps) { return <Both thumb={thumb}><AccessList grants={GRANTS} now={NOW} onStop={() => wait(300)} /></Both>; }
export function AbhaDemo({ thumb }: DemoProps) {
  const [ok, setOk] = useState(false);
  return <Both thumb={thumb}><div className="b12-stack"><AbhaField defaultValue={thumb ? "00000000000000" : ""} onValueChange={(_, c) => setOk(c)} />{!thumb && <button type="button" className="lkh-btn" data-look="filled" disabled={!ok}>Link</button>}</div></Both>;
}

/* A sample app made from the pack. Every person's screen is keyed by their id, so nothing carries over from one to the next. */
function App({ thumb }: { thumb?: boolean }) {
  const { t } = useHealth(), { toast } = useToast(), [who, setWho] = useState("mum"), p = PEOPLE.find((x) => x.id === who)!, isMum = who === "mum";
  return (
    <div className="b12-app">
      <ViewingBar person={p} onBack={() => setWho("me")} />
      <FamilySwitcher people={PEOPLE} value={who} onValueChange={setWho} now={NOW} />
      <div key={who} className="b12-app__grid">
        <div><PatientBanner person={p} blood={isMum ? "O+" : who === "me" ? "B+" : undefined} allergies={isMum ? ALLERGY : who === "me" ? [] : undefined} conditions={isMum ? CONDITIONS : undefined} now={NOW} />
          <MedicineToday title={who === "me" ? undefined : t(L(`${p.name.split(" ")[0]}’s medicines today`, `${p.name.split(" ")[0]} की आज की दवाएँ`))} doses={isMum ? DOSES : []} readOnly={p.access === "view"} now={NOW} onMark={() => wait(200)} /></div>
        <div><ReadingTrend kind="bp" readings={isMum ? BP : []} target={isMum ? { high: 135, high2: 85, by: "Dr Leela Thapa" } : undefined} />
          {!thumb && who === "kid" ? <VaccineList patient={kid.name} vaccines={VAX} now={NOW} /> : <RecordTimeline records={isMum ? RECORDS : []} limit={thumb ? 3 : 4} onOpen={() => toast({ title: "Opens the record" })} />}</div>
      </div>
    </div>
  );
}
export function HealthAppDemo({ thumb }: DemoProps) { return <Both thumb={thumb} wide><App thumb={thumb} /></Both>; }
