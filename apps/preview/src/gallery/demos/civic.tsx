/** Gallery demos for the civic pack (batch 9). */
import { useState, type ReactNode } from "react";
import { CivicProvider, ComplaintCard, ComplaintForm, ComplaintReceipt, ComplaintTracker, EvidencePhotos, HelplineList, LanguageSwitch, LocationField, OfficerCard, PublicNotice, ResolutionReview, ServiceGuide, SimilarReports, WardMap, useCivic, type ComplaintCategory, type Helpline, type LocalText, type ServiceDocument, type WardArea } from "@aadi-ui/civic";
import { SegmentedControl, useToast } from "@aadi-ui/react";
import { AmbulanceIcon, CashIcon, DropletIcon, FireIcon, PawIcon, PlantIcon, ReceiptIcon, RoadIcon, SirenIcon, SmokeIcon, StreetlightIcon, TrashIcon, WarningIcon, WaterTapIcon } from "@aadi-ui/icons";
import type { DemoProps } from "../types";
import { ART, COMPLAINTS, COUNTS, LAMP, NOW, SIMILAR, WARDS } from "./civic-data";
import "./civic.css";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Every demo comes in both languages: the switch sits above it. */
function Both({ children, thumb, wide }: { children: ReactNode | ((lang: string) => ReactNode); thumb?: boolean; wide?: boolean }) {
  const [lang, setLang] = useState("en");
  return (
    <div className="b9" data-wide={wide || undefined}>
      <CivicProvider lang={lang}>
        {!thumb && <div className="b9__lang"><LanguageSwitch value={lang} onValueChange={setLang} /></div>}
        {typeof children === "function" ? children(lang) : children}
      </CivicProvider>
    </div>
  );
}

const KINDS: ComplaintCategory[] = [
  { id: "light", name: { en: "Streetlight", hi: "स्ट्रीटलाइट" }, icon: <StreetlightIcon size={24} />, keywords: "bulb lamp dark andhera batti बत्ती अँधेरा", group: { en: "Roads and streets", hi: "सड़क और गली" } },
  { id: "road", name: { en: "Pothole or road", hi: "गड्ढा या सड़क" }, icon: <RoadIcon size={24} />, keywords: "gaddha sadak footpath सड़क", group: { en: "Roads and streets", hi: "सड़क और गली" } },
  { id: "wire", name: { en: "Fallen wire or tree", hi: "गिरा तार या पेड़" }, icon: <WarningIcon size={24} />, keywords: "bijli electric current बिजली", urgent: true, group: { en: "Roads and streets", hi: "सड़क और गली" } },
  { id: "bin", name: { en: "Garbage", hi: "कूड़ा" }, icon: <TrashIcon size={24} />, keywords: "kachra dustbin smell कचरा", group: { en: "Water and cleaning", hi: "पानी और सफ़ाई" } },
  { id: "water", name: { en: "No water", hi: "पानी नहीं आ रहा" }, icon: <WaterTapIcon size={24} />, keywords: "supply nal paani नल", group: { en: "Water and cleaning", hi: "पानी और सफ़ाई" } },
  { id: "leak", name: { en: "Leaking pipe", hi: "टूटी पाइप" }, icon: <DropletIcon size={24} />, keywords: "sewer drain naali नाली", group: { en: "Water and cleaning", hi: "पानी और सफ़ाई" } },
  { id: "animal", name: { en: "Stray animals", hi: "आवारा पशु" }, icon: <PawIcon size={24} />, keywords: "dog cow cattle gaay kutta गाय कुत्ता", group: { en: "Something else", hi: "कुछ और" } },
  { id: "smoke", name: { en: "Burning waste", hi: "कूड़ा जलाना" }, icon: <SmokeIcon size={24} />, keywords: "dhuan pollution धुआँ", group: { en: "Something else", hi: "कुछ और" } },
  { id: "bill", name: { en: "Wrong bill", hi: "ग़लत बिल" }, icon: <ReceiptIcon size={24} />, keywords: "tax house tax payment", noPlace: true, group: { en: "Something else", hi: "कुछ और" } },
  { id: "bribe", name: { en: "Asked for a bribe", hi: "रिश्वत माँगी गई" }, icon: <CashIcon size={24} />, keywords: "corruption money rishwat", sensitive: true, group: { en: "Something else", hi: "कुछ और" } },
  { id: "forest", name: { en: "Trees cut in a forest", hi: "जंगल में पेड़ कटे" }, icon: <PlantIcon size={24} />, keywords: "forest jungle", elsewhere: { name: { en: "the forest office", hi: "वन कार्यालय" }, href: "https://example.org/forest" }, group: { en: "Something else", hi: "कुछ और" } },
];

function Form({ step }: { step?: "what" | "where" | "details" }) {
  const [tries, setTries] = useState(0);
  return (
    <ComplaintForm categories={KINDS} wards={WARDS} emergencyNumber="112" defaultStep={step}
      findSimilar={async (d) => { await wait(700); return d.category === "light" ? SIMILAR : []; }} onSupport={() => wait(500)}
      onSubmit={async () => { await wait(1100); setTries(tries + 1); if (tries === 0) throw new Error("The first try fails here on purpose"); return { id: "DEV-2026-004219", dueBy: "2027-01-08" }; }}
      trackUrl={(id) => `https://example.org/track/${id}`} />
  );
}
export function ComplaintFormDemo({ thumb }: DemoProps) {
  return <Both thumb={thumb}><div className="b9-phone"><Form /></div></Both>;
}

export function LanguageDemo({ thumb }: DemoProps) {
  const [lang, setLang] = useState("hi");
  return (
    <CivicProvider lang={lang}>
      <div className="b9-lang">
        <LanguageSwitch value={lang} onValueChange={setLang} />
        <LangText />
        {!thumb && <LanguageSwitch languages={[{ code: "en", name: "English" }, { code: "hi", name: "हिन्दी" }, { code: "bn", name: "বাংলা", disabled: true }, { code: "ta", name: "தமிழ்", disabled: true }]} value={lang} onValueChange={setLang} />}
      </div>
    </CivicProvider>
  );
}
function LangText() {
  const { s, t, date } = useCivic();
  return <div><b>{t({ en: "The ward office is open today", hi: "वार्ड कार्यालय आज खुला है" })}</b><p>{date("2026-12-29", "full")}</p><p>{s("dueIn", { n: 3 })}</p></div>;
}

export function PhotosDemo({ thumb }: DemoProps) {
  const some = [{ id: "a", name: "a.jpg", src: ART.pothole, status: "ready" as const }, { id: "b", name: "b.jpg", src: ART.bin, status: "ready" as const }];
  return <Both thumb={thumb}><div className="b9-narrow"><EvidencePhotos defaultValue={some} max={4} /></div></Both>;
}

export function LocationDemo({ thumb }: DemoProps) {
  const w5 = WARDS[4]!.shape.coordinates[0] as number[][], c = w5.reduce((a, p) => [a[0]! + p[0]! / w5.length, a[1]! + p[1]! / w5.length], [0, 0]);
  return <Both thumb={thumb}><div className="b9-narrow"><LocationField wards={WARDS} defaultValue={{ address: "", landmark: "", lng: c[0], lat: c[1], accuracy: 140, ward: "w5" }} lookUp={async () => { await wait(500); return "Mill Road, near the school"; }} /></div></Both>;
}

export function SimilarDemo({ thumb }: DemoProps) {
  const [n, setN] = useState(0);
  const { toast } = useToast();
  return <Both thumb={thumb}><div className="b9-narrow"><SimilarReports reports={SIMILAR} onSupport={async () => { await wait(600); setN(n + 1); }} onNone={() => toast({ title: "Carry on with a new complaint" })} /></div></Both>;
}

export function ReceiptDemo({ thumb }: DemoProps) {
  const { toast } = useToast();
  return <Both thumb={thumb}><ComplaintReceipt id="DEV-2026-004219" dueBy="2027-01-08" trackUrl="https://example.org/track/DEV-2026-004219" anonymous={!thumb} onTrack={() => toast({ title: "Opens the complaint" })} onAnother={() => toast({ title: "Starts a new one" })} /></Both>;
}

export function TrackerDemo({ thumb }: DemoProps) {
  const [i, setI] = useState("0");
  const { toast } = useToast();
  return (
    <Both thumb={thumb}>
      {!thumb && <div className="b9__lang"><SegmentedControl aria-label="Example" value={i} onValueChange={setI} options={[{ value: "0", label: "Working on it" }, { value: "1", label: "Needs a reply" }, { value: "2", label: "Late" }, { value: "3", label: "Not accepted" }]} /></div>}
      <ComplaintTracker complaint={COMPLAINTS[+i]!} now={NOW} onReply={() => toast({ title: "Opens a reply box" })} limit={thumb ? 2 : 5} />
    </Both>
  );
}

export function ReviewDemo({ thumb }: DemoProps) {
  const [w, setW] = useState("open");
  const { toast } = useToast();
  return (
    <Both thumb={thumb}>
      {!thumb && <div className="b9__lang"><SegmentedControl aria-label="Example" value={w} onValueChange={setW} options={[{ value: "open", label: "Just fixed" }, { value: "none", label: "No photo sent" }, { value: "over", label: "Too late to reopen" }]} /></div>}
      <ResolutionReview key={w} now={NOW} before={{ src: ART.dark, alt: "The streetlight is off and the road is dark" }} after={w === "none" ? undefined : { src: ART.lit, alt: "The streetlight is on and lights up the road" }} reopenUntil={w === "over" ? "2026-12-24" : "2027-01-05"} onAnswer={() => wait(700)} onAppeal={() => toast({ title: "Opens the appeal" })} />
    </Both>
  );
}

export function CardsDemo({ thumb }: DemoProps) {
  const { toast } = useToast();
  return <Both thumb={thumb}><div className="b9-list">{COMPLAINTS.slice(0, thumb ? 2 : 4).map((c) => <ComplaintCard key={c.id} complaint={c} now={NOW} onSelect={(id) => toast({ title: `Opens ${id}` })} />)}</div></Both>;
}

const open = (lang: string) => (n: number) => (lang === "hi" ? `${n} खुली शिकायतें` : n === 1 ? "1 open complaint" : `${n} open complaints`);
export function WardMapDemo({ thumb }: DemoProps) {
  return <Both thumb={thumb} wide>{(lang) => <WardMap wards={WARDS} title={lang === "hi" ? "वार्ड के हिसाब से खुली शिकायतें" : "Open complaints by ward"} values={COUNTS} formatValue={open(lang)} defaultValue="w8" />}</Both>;
}

const HOURS = { days: [1, 2, 3, 4, 5, 6], from: "10:00", to: "17:00" };
export function OfficerDemo({ thumb }: DemoProps) {
  const post = { en: "Ward Officer", hi: "वार्ड अधिकारी" }, duties = { en: "Roads, streetlights, drains and cleaning", hi: "सड़क, स्ट्रीटलाइट, नाली और सफ़ाई" }, senior = { name: { en: "the City Officer", hi: "नगर अधिकारी" }, href: "#/c/officer-card" };
  return (
    <Both thumb={thumb} wide>
      <div className="b9-cols">
        <OfficerCard name={{ en: "Kavita Rautela", hi: "कविता रौतेला" }} post={post} office={{ en: "Ward 5, Mill Road", hi: "वार्ड 5, मिल रोड" }} duties={duties} since="2025-06-12" hours={HOURS} phone="0100 255 0105" email="ward5@example.org" senior={senior} now={NOW} />
        {!thumb && <OfficerCard name={{ en: "Imran Qureshi", hi: "इमरान क़ुरैशी" }} post={post} office={{ en: "Ward 8, Banyan Chowk", hi: "वार्ड 8, बरगद चौक" }} state="leave" leaveUntil="2027-01-04" additionalCharge cover={{ name: { en: "Kavita Rautela", hi: "कविता रौतेला" }, href: "#/c/officer-card" }} hours={HOURS} phone="0100 255 0108" now={new Date("2026-12-29T19:30:00+05:30").getTime()} />}
        {!thumb && <OfficerCard post={post} office={{ en: "Ward 11, Potter’s Lane", hi: "वार्ड 11, कुम्हार गली" }} cover={{ name: { en: "the City Officer", hi: "नगर अधिकारी" }, href: "#/c/officer-card" }} hours={HOURS} now={NOW} />}
      </div>
    </Both>
  );
}

const WATER = { en: "No water until Thursday", hi: "गुरुवार तक पानी नहीं आएगा" }, TEAM = { en: "Water team", hi: "जल टीम" };
export function NoticeDemo({ thumb }: DemoProps) {
  return (
    <Both thumb={thumb} wide>
      {(lang) => (
        <div className="b9-cols" data-two="">
          <PublicNotice urgent title={WATER} kind={{ en: "Water supply", hi: "जल आपूर्ति" }} from="2026-12-29" to="2026-12-31" issued="2026-12-27" number="W/2026/118" office={TEAM} now={NOW} verifyUrl="https://example.org/n/W-2026-118"
            areas={WARDS.slice(0, 9).map((w) => w.name)} files={[{ label: { en: "Tanker timings", hi: "टैंकर का समय" }, href: "https://example.org/tankers.pdf", type: "PDF", bytes: 182000, language: "हिन्दी" }]}>
            {lang === "hi" ? "मुख्य पाइप की मरम्मत होगी। हर इलाके में सुबह 7 से 10 बजे तक पानी का टैंकर आएगा। दो दिन का पानी पहले से भर लें।" : "The main pipe is being repaired. A water tanker will come to each area between 7 and 10 in the morning. Please store enough water for two days."}
          </PublicNotice>
          {!thumb && <div className="b9-list">
            <PublicNotice title={{ en: "Night market moves to the fairground", hi: "रात का बाज़ार मेला मैदान में लगेगा" }} kind={{ en: "Markets", hi: "बाज़ार" }} from="2026-12-05" issued="2026-12-01" number="M/2026/041" replacedBy={{ href: "#/c/public-notice" }} now={NOW} />
            <PublicNotice title={{ en: "Parking fee on Mill Road", hi: "मिल रोड पर पार्किंग शुल्क" }} withdrawn from="2026-12-20" issued="2026-12-15" number="R/2026/207" now={NOW} />
            <PublicNotice title="कूड़ा उठाने के समय में बदलाव" textLang={{ code: "hi", name: "हिन्दी" }} from="2027-01-02" issued="2026-12-28" now={NOW}>2 जनवरी से गाड़ी सुबह 6:30 बजे आएगी।</PublicNotice>
          </div>}
        </div>
      )}
    </Both>
  );
}

const DOCS: ServiceDocument[] = [
  { id: "id", name: { en: "Photo ID", hi: "फ़ोटो पहचान पत्र" }, anyOf: [{ en: "Voter card", hi: "वोटर कार्ड" }, { en: "Driving licence", hi: "ड्राइविंग लाइसेंस" }, { en: "Passport", hi: "पासपोर्ट" }], copies: 1 },
  { id: "home", name: { en: "Proof of address", hi: "पते का सबूत" }, anyOf: [{ en: "Electricity bill", hi: "बिजली का बिल" }, { en: "Rent agreement", hi: "किरायानामा" }], copies: 1 },
  { id: "shop", name: { en: "Photo of the shop front", hi: "दुकान के सामने की फ़ोटो" } },
  { id: "noc", name: { en: "Owner’s permission", hi: "मालिक की अनुमति" }, when: { en: "the shop is rented", hi: "दुकान किराए की हो" } },
];
export function ServiceDemo({ thumb }: DemoProps) {
  return (
    <Both thumb={thumb} wide>
      <div className="b9-cols" data-two="">
        <ServiceGuide name={{ en: "Shop licence", hi: "दुकान का लाइसेंस" }} summary={{ en: "For any new shop inside the town.", hi: "शहर में खुलने वाली हर नई दुकान के लिए।" }} fee={500} days={7} who={{ en: "Anyone over 18 with a shop here", hi: "18 साल से ऊपर का कोई भी व्यक्ति जिसकी दुकान यहाँ हो" }} documents={DOCS} defaultValue={["id"]} applyHref="https://example.org/shop-licence" />
        {!thumb && <ServiceGuide name={{ en: "Free tree sapling", hi: "मुफ़्त पौधा" }} summary={{ en: "Two saplings for every home, until March.", hi: "मार्च तक हर घर को दो पौधे।" }} fee={0} days={0} where={{ en: "Town nursery, Tea Garden", hi: "नगर नर्सरी, चाय बाग" }} documents={[]} />}
      </div>
    </Both>
  );
}

const LINES: Helpline[] = [
  { number: "112", name: { en: "Emergency", hi: "आपातकाल" }, emergency: true, icon: <SirenIcon size={22} />, tollFree: true },
  { number: "0100 255 0101", name: { en: "Fire station", hi: "दमकल केंद्र" }, icon: <FireIcon size={20} /> },
  { number: "0100 255 0102", name: { en: "Town hospital", hi: "नगर अस्पताल" }, icon: <AmbulanceIcon size={20} /> },
  { number: "0100 255 0103", name: { en: "Water complaints", hi: "पानी की शिकायत" }, icon: <DropletIcon size={20} />, hours: { en: "8 am to 8 pm", hi: "सुबह 8 से रात 8 बजे तक" } },
];
export function HelplinesDemo({ thumb }: DemoProps) {
  return <Both thumb={thumb}><div className="b9-narrow"><HelplineList lines={LINES} /></div></Both>;
}

/* A whole page made from the pack. */
function Portal({ thumb }: { thumb?: boolean }) {
  const { t, lang } = useCivic();
  const [ward, setWard] = useState("w5");
  const w = WARDS.find((x) => x.id === ward) as WardArea, T = (en: string, hi: string) => t({ en, hi } as LocalText);
  const n = COUNTS[ward];
  return (
    <div className="b9-portal">
      <section className="b9-portal__hero">
        <div><h2>{T("Your ward, in plain words", "आपका वार्ड, आसान शब्दों में")}</h2><p>{T("See what’s being fixed, who is responsible, and tell us what isn’t working.", "देखें क्या ठीक हो रहा है, कौन ज़िम्मेदार है, और बताएँ कि क्या ठीक नहीं है।")}</p>
          <div className="b9-portal__go"><a className="lkv-cta" href="#/c/complaint-form">{T("Report a problem", "समस्या बताएँ")}</a><a className="lkv-link" href="#/c/complaint-tracker">{T("Follow a complaint", "शिकायत देखें")}</a></div></div>
        <WardMap wards={WARDS} title={T("Open complaints by ward", "वार्ड के हिसाब से खुली शिकायतें")} hideTitle listView={false} values={COUNTS} formatValue={open(lang)} value={ward} onValueChange={setWard} />
      </section>
      <section>
        <h2>{T(`Ward ${w.number}, `, `वार्ड ${w.number}, `)}{t(w.name)}</h2>
        <p className="b9-portal__n">{typeof n === "number" ? open(lang)(n) : T("No numbers for this ward yet", "इस वार्ड की संख्या अभी नहीं है")}</p>
        <div className="b9-cols" data-two="">
          <OfficerCard key={ward} name={ward === "w11" ? undefined : { en: "Kavita Rautela", hi: "कविता रौतेला" }} post={{ en: "Ward Officer", hi: "वार्ड अधिकारी" }} office={{ en: `Ward ${w.number}`, hi: `वार्ड ${w.number}` }} hours={HOURS} phone="0100 255 0105" now={NOW} senior={{ name: { en: "the City Officer", hi: "नगर अधिकारी" }, href: "#/c/officer-card" }} />
          <div className="b9-list"><h3>{T("Latest across town", "शहर की नई शिकायतें")}</h3>{COMPLAINTS.slice(0, 3).map((c) => <ComplaintCard key={c.id} complaint={c} now={NOW} href="#/c/complaint-tracker" />)}</div>
        </div>
      </section>
      {!thumb && <section className="b9-cols" data-two=""><PublicNotice urgent title={WATER} from="2026-12-29" to="2026-12-31" issued="2026-12-27" office={TEAM} now={NOW} areas={WARDS.slice(0, 5).map((x) => x.name)} /><HelplineList lines={LINES} /></section>}
    </div>
  );
}
export function PortalDemo({ thumb }: DemoProps) {
  return <Both thumb={thumb} wide><Portal thumb={thumb} /></Both>;
}
