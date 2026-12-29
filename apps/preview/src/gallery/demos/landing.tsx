/** Gallery demos for the landing page pack (batch 11). Every business, person and number here is invented. */
import { useRef, useState, type ReactNode } from "react";
import { BeforeAfter, CallToAction, Countdown, FeatureRows, FeatureTabs, Hero, HowItWorks, LandingHeader, LogoStrip, PlanCompare, PriceEstimator, SectionHeading, SignupForm, SiteFooter, StatBand, StickyCta, TeamGrid, Testimonials, VideoEmbed, type LandingImage, type PriceTier, type Testimonial } from "@aadi-ui/landing";
import { Accordion, AccordionItem, SegmentedControl } from "@aadi-ui/react";
import { CheckIcon, MailIcon, PhoneIcon } from "@aadi-ui/icons";
import { photoAltOf, photoOr } from "@photos";
import type { DemoProps } from "../types";
import "./landing.css";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const hills = (a: string, b: string, c: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice"><rect width="800" height="600" fill="${a}"/><circle cx="600" cy="150" r="46" fill="#fff" opacity=".85"/><path d="M0 370Q200 210 420 350T800 290V600H0Z" fill="${b}"/><path d="M0 480Q240 360 500 470T800 420V600H0Z" fill="${c}"/></svg>`)}`;
const shot = (id: string, alt: string, a = "#c4d3dc", b = "#7f98a8", c = "#3c5566"): LandingImage => ({ src: photoOr(id, hills(a, b, c)), alt: photoAltOf(id) ?? alt });
const PEAK = shot("grid-golden-peak", "Evening light on a mountain", "#f5a36b", "#a8566a", "#4b2a4a"), MIST = shot("grid-misty", "Hills in morning mist"), CHAI = shot("grid-chai-tray", "Glasses of tea on a tray", "#f0d2a8", "#b9805a", "#6d4030"), THALI = shot("grid-thali", "A thali with several dishes", "#f2d9a0", "#c98b3c", "#7a4a1c"), TEA = shot("grid-tea-garden", "Green hills", "#a6d8c2", "#4f9a78", "#1f5a43"), SNOW = shot("grid-peaks", "Snow on high peaks", "#dfe8f2", "#93a9c2", "#46607c"), LAKE = shot("story-lake-dawn", "A lake at dawn", "#d9c7e0", "#8a86b8", "#3f4b7a");
const face = (n: string) => { const u = photoOr(`people/${n}`, ""); return u || undefined; };
const Pad = ({ children }: { children: ReactNode }) => <div className="b11">{children}</div>;

/* ---------------------------------------------------------------- a small live register, the product in the sample page */
const CLASS = ["Aarav Bisht", "Diya Rawat", "Ishaan Joshi", "Kavya Negi", "Rehan Ali", "Tara Pant"];
function Register() {
  const [here, setHere] = useState<Record<string, boolean>>({ "Aarav Bisht": true, "Kavya Negi": true }), n = CLASS.filter((c) => here[c]).length;
  return (
    <div className="b11-reg" role="group" aria-label="Class 10 maths, today">
      <header><b>Class 10, maths</b><span role="status">{n} of {CLASS.length} here</span></header>
      {CLASS.map((c) => <button key={c} type="button" aria-pressed={!!here[c]} onClick={() => setHere((h) => ({ ...h, [c]: !h[c] }))}><i aria-hidden="true">{here[c] && <CheckIcon size={16} weight="bold" />}</i>{c}</button>)}
      <p>{n === CLASS.length ? "Everyone’s here. No messages to send." : `At 5:15, ${CLASS.length - n === 1 ? "1 parent gets" : `${CLASS.length - n} parents get`} a message.`}</p>
    </div>
  );
}

const TIERS: PriceTier[] = [{ upTo: 30, each: 0 }, { upTo: 100, each: 12 }, { upTo: 500, each: 9 }];
const QUOTES: Testimonial[] = [
  { id: "1", name: "Meena Rawat", role: "Runs a coaching class in Haldwani", photo: face("meera"), quote: "I used to spend the first ten minutes calling names. Now it’s done before the fan starts." },
  { id: "2", name: "Rohan Pant", role: "Teaches physics", photo: face("rohan"), quote: "Two parents told me they found out about a missed class the same evening, not at the end of the month. That alone was worth it.", source: { label: "From his letter to us", href: "#/c/testimonials" } },
  { id: "3", name: "नूर अली", role: "Music teacher, Almora", lang: "hi", quote: "मेरे यहाँ नेटवर्क अक्सर चला जाता है। हाज़िरी फिर भी लग जाती है, और नेटवर्क आते ही अपने-आप चली जाती है।" },
  { id: "4", name: "Ravi Joshi", role: "Three centres, 240 students", photo: face("ravi"), quote: "We tried two other apps before this one. Both wanted every student’s photo, address and school before we could mark a single day. Here I typed names from my old register in one evening and started the next morning. Six months on, my centres in Ranikhet and Dwarahat use it without calling me. The only thing I still do on paper is the fees book, and I’m told that’s coming. If it does, I’ll have one less notebook to lose in the rain." },
  { id: "5", name: "Asha Mehta", role: "Parent", photo: face("asha"), quote: "Short messages, at the right time. That’s all I wanted." },
];
const FAQ = [["Does it work without internet?", "Yes. Attendance is saved on the phone and sent when there’s a signal."], ["Do students need a phone?", "No. Only the teacher does. Parents get an ordinary text message."], ["Can I take my records with me?", "Any time, as a spreadsheet. There’s no charge and you don’t have to ask us."], ["What happens after 30 students?", "You only pay for the students above 30, so the first 30 stay free."]];

function HazriPage() {
  return (
    <div className="b11-page b11-hazri" id="hazri">
      <LandingHeader brand="Hazri" brandHref="#/c/landing-product" links={[{ label: "How it works", href: "#/c/how-it-works" }, { label: "Prices", href: "#/c/price-estimator" }, { label: "Questions", href: "#/c/faq" }]} action={{ label: "Start free", href: "#/c/signup-form" }} />
      <main>
        <Hero level={2} title="Attendance, done before the bell stops" text="Tap who’s here. Hazri tells the parents of anyone who isn’t. Made for coaching classes, music rooms and small schools." actions={[{ label: "Start free", href: "#/c/signup-form" }, { label: "See prices", href: "#/c/price-estimator" }]} note="Free for up to 30 students, for as long as you like." media={<Register />} />
        <LogoStrip title="In use every day at" logos={["Shikhar Classes", "Pahadi Sangeet", "Newton Room", "Little Oaks", "Vidya Point"].map((name) => ({ name }))} />
        <section className="b11-sec"><SectionHeading title="Three taps, then teach" /><HowItWorks steps={[{ title: "Type your list once", text: "Or photograph your old register and check the names." }, { title: "Tap who’s here", text: "Everyone starts absent, so a forgotten tap gets noticed." }, { title: "Parents hear the same day", text: "One short message at the time you choose. You can stop any of them first." }]} /></section>
        <FeatureTabs label="What you get" tabs={[{ id: "a", title: "Works offline", text: "The whole list lives on your phone. Mark a class in a basement room; it’s sent when you’re back upstairs.", image: MIST }, { id: "b", title: "In your language", text: "Hindi and English for you, and each parent can have their own.", image: TEA }, { id: "c", title: "Yours to keep", text: "Download every record as a spreadsheet, whenever you want.", image: CHAI }]} />
        <StatBand stats={[{ value: "41 s", label: "to mark a class of 40", source: "Median of our own logs, November 2026" }, { value: "1,860", label: "classes marked last week" }, { value: "₹0", label: "for your first 30 students" }]} />
        <section className="b11-sec"><SectionHeading title="From the people who use it" /><Testimonials items={QUOTES} /></section>
        <section className="b11-sec b11-two"><SectionHeading title="Pay for the students above 30" text="No setup fee, no yearly lock-in. Stop in any month." /><PriceEstimator label="How many students?" tiers={TIERS} unit={{ one: "student", many: "students" }} per="a month" defaultValue={80} note="18% GST is added on the bill." beyond={{ text: "Above 500? Let’s talk.", action: { label: "Write to us", href: "#/c/signup-form" } }} /></section>
        <section className="b11-sec"><SectionHeading title="Questions people ask first" /><Accordion variant="faq">{FAQ.map(([q, a]) => <AccordionItem key={q} value={q!} title={q}>{a}</AccordionItem>)}</Accordion></section>
        <CallToAction title="Mark tomorrow’s first class with it" text="Leave your email and we’ll send a link to set up. It takes one evening."><SignupForm button="Send the link" onSubmit={() => wait(700)} note="Two emails at most. Nothing after that unless you write back." /></CallToAction>
      </main>
      <SiteFooter brand="Hazri" text="Built by three teachers’ children in Haldwani." columns={[{ title: "Product", links: [{ label: "How it works", href: "#/c/how-it-works" }, { label: "Prices", href: "#/c/price-estimator" }] }, { title: "Help", links: [{ label: "Questions", href: "#/c/faq" }, { label: "Write to us", href: "#/c/signup-form" }] }]} legal="© 2026 Hazri. A made-up product for this gallery." legalLinks={[{ label: "Privacy", href: "#/c/site-footer" }, { label: "Terms", href: "#/c/site-footer" }]} />
    </div>
  );
}
export const ProductPageDemo = () => <HazriPage />;

export function HomestayPageDemo() {
  const top = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null);
  return (
    <div className="b11-page b11-stay">
      <LandingHeader over brand="Deodar House" brandHref="#/c/landing-homestay" links={[{ label: "Rooms", href: "#/c/feature-rows" }, { label: "Food", href: "#/c/feature-rows" }, { label: "Getting here", href: "#/c/how-it-works" }]} action={{ label: "Ask for dates", href: "#/c/signup-form" }} />
      <main>
        <div ref={top}><Hero level={2} layout="cover" image={{ ...PEAK, alt: "" }} focus="50% 60%" title="Four rooms, one long view" text="A family house above the last village on the road. We cook, you walk, and nobody has a schedule." actions={[{ label: "Ask for dates", href: "#/c/signup-form" }, { label: "See the rooms", href: "#/c/feature-rows" }]} note="From ₹3,200 a night for two, with breakfast and dinner." /></div>
        <div className="b11-in">
          <FeatureRows rows={[{ title: "Wake up above the cloud", text: "Every room faces east. On most mornings from October to March the valley fills with mist and you look down on it.", image: MIST, points: ["Two rooms with a balcony", "Quilts, heaters and hot water all day", "No television"] }, { title: "Eat what’s growing", text: "Dinner is whatever the garden and the neighbours have: mandua rotis, greens, dal, and a sweet if it’s your birthday.", image: THALI }, { title: "Walk from the door", text: "An hour through the oaks to a temple, half a day to the ridge. Our son Kabir goes with you the first time if you like.", image: TEA }]} />
          <section className="b11-sec"><SectionHeading title="How to get here" text="The last nine kilometres are slow and beautiful. Come before dark." /><HowItWorks steps={[{ title: "Train to Kathgodam", text: "The overnight one arrives at seven." }, { title: "Shared taxi to the bazaar", text: "Three hours. Sit on the left." }, { title: "We pick you up", text: "Call when you pass the bridge and we’ll start down." }]} /></section>
          <Testimonials items={[{ id: "a", name: "Elena Costa", role: "Stayed nine nights in February", photo: face("elena"), quote: "We came for two nights and changed our train three times." }]} />
          <section className="b11-sec"><SectionHeading title="Pick your season" text="Snow closes the road for a few days most Februaries. October is dry, clear and full." /><BeforeAfter label="The view from the terrace, winter and autumn" labels={{ before: "February", after: "October" }} before={SNOW} after={PEAK} ratio={1.9} /></section>
        </div>
      </main>
      <div ref={end} className="b11-in" data-end=""><SiteFooter brand="Deodar House" text={<>Write or call; Sunita answers between ten and six.<br />stay@example.org</>} columns={[{ title: "The house", links: [{ label: "Rooms", href: "#/c/feature-rows" }, { label: "Food", href: "#/c/feature-rows" }] }, { title: "Before you come", links: [{ label: "Getting here", href: "#/c/how-it-works" }, { label: "What to pack", href: "#/c/how-it-works" }] }]} social={[{ label: "Call Deodar House", href: "tel:01002550144", icon: <PhoneIcon size={20} /> }, { label: "Email Deodar House", href: "mailto:stay@example.org", icon: <MailIcon size={20} /> }]} legal="A made-up homestay for this gallery." /></div>
      <StickyCta after={top} until={end} text="From ₹3,200 a night" action={{ label: "Ask for dates", href: "#/c/signup-form" }} />
    </div>
  );
}

/* ---------------------------------------------------------------- one by one */
export function HeroDemo({ thumb }: DemoProps) {
  const [w, setW] = useState("cover"), acts = [{ label: "Plan a visit", href: "#/c/hero" }, { label: "See the map", href: "#/c/hero" }];
  return (
    <div className="b11-page">
      {!thumb && <div className="b11-pick"><SegmentedControl aria-label="Layout" value={w} onValueChange={setW} options={[{ value: "cover", label: "Cover" }, { value: "split", label: "Split" }, { value: "stack", label: "Stack" }, { value: "hi", label: "Hindi" }, { value: "long", label: "Very long" }]} /></div>}
      {w === "cover" && <Hero level={2} layout="cover" image={{ ...LAKE, alt: "" }} title="The lake opens at six" text="Boats, breakfast and a path all the way round." actions={acts} />}
      <div className="b11">{w === "split" && <Hero level={2} image={TEA} title="The lake opens at six" text="Boats, breakfast and a path all the way round." actions={acts} note="Free on weekdays." />}
      {w === "stack" && <Hero level={2} layout="stack" image={{ ...LAKE, width: 1600, height: 900 }} title="The lake opens at six" text="Boats, breakfast and a path all the way round." actions={acts} />}
      {w === "hi" && <div lang="hi"><Hero level={2} image={TEA} title="झील सुबह छह बजे खुलती है" text="नाव, नाश्ता और झील के चारों ओर टहलने का रास्ता।" actions={[{ label: "आने की योजना बनाएँ", href: "#/c/hero" }]} /></div>}
      {w === "long" && <Hero level={2} image={TEA} title="The District Office for Lakes, Wetlands and Public Gardens welcomes visitors every day of the week" text="Long official titles step down in size, so the button stays on the first screen." actions={acts} />}</div>
    </div>
  );
}
export const HeadingDemo = () => <Pad><SectionHeading title="Everything in one notebook" text="Orders, stock and who still owes you, without a single formula." actions={[{ label: "Try it", href: "#/c/section-heading" }]} /></Pad>;
export function LogosDemo({ thumb }: DemoProps) {
  const l = ["Shikhar Classes", "Pahadi Sangeet", "Newton Room", "Little Oaks", "Vidya Point", "Kumaon Crafts"].map((name) => ({ name }));
  return <Pad><LogoStrip title="In use every day at" logos={l.slice(0, 5)} />{!thumb && <><div style={{ height: 56 }} /><LogoStrip moving title="The same row, moving" logos={l} /></>}</Pad>;
}
export const RowsDemo = () => <Pad><FeatureRows rows={[{ title: "Wake up above the cloud", text: "Every room faces east. On most mornings the valley fills with mist and you look down on it.", image: MIST, points: ["Two rooms with a balcony", "Hot water all day"] }, { title: "Eat what’s growing", text: "Dinner is whatever the garden and the neighbours have.", image: THALI, action: { label: "See a week of dinners", href: "#/c/feature-rows" } }, { title: "A row without a picture", text: "It simply takes the width it needs." }]} /></Pad>;
export const TabsDemo = () => <Pad><FeatureTabs label="What you get" tabs={[{ id: "a", title: "Works offline", text: "The whole list lives on your phone. It’s sent when you’re back in range.", image: MIST }, { id: "b", title: "In your language", text: "Hindi and English for you, and each parent can have their own.", image: TEA }, { id: "c", title: "Yours to keep", text: "Download every record as a spreadsheet, whenever you want.", image: CHAI }]} /></Pad>;
export const HowDemo = () => <Pad><HowItWorks steps={[{ title: "Train to Kathgodam", text: "The overnight one arrives at seven." }, { title: "Shared taxi to the bazaar", text: "Three hours. Sit on the left." }, { title: "We pick you up", text: "Call when you pass the bridge." }]} /></Pad>;
export const BeforeAfterDemo = () => <Pad><BeforeAfter label="The same ridge in February and October" labels={{ before: "February", after: "October" }} before={SNOW} after={PEAK} /></Pad>;
export const VideoDemo = () => <Pad><VideoEmbed title="A walk round the lake" poster={LAKE} youtube="aqz-KE-bpKQ" length="10 min" /></Pad>;
export const StatsDemo = () => <Pad><StatBand stats={[{ value: "41 s", label: "to mark a class of 40", source: "Median of our own logs, November 2026" }, { value: "1,860", label: "classes marked last week" }, { value: "₹0", label: "for your first 30 students" }]} /></Pad>;
export function QuotesDemo({ thumb }: DemoProps) {
  const [w, setW] = useState("wall");
  return <Pad>{!thumb && <div className="b11-pick"><SegmentedControl aria-label="Layout" value={w} onValueChange={setW} options={[{ value: "wall", label: "Wall" }, { value: "row", label: "Row" }, { value: "one", label: "Just one" }]} /></div>}<Testimonials key={w} layout={w === "row" ? "row" : "wall"} items={w === "one" ? QUOTES.slice(0, 1) : QUOTES} /></Pad>;
}
export const TeamDemo = () => <Pad><TeamGrid people={[{ name: "Meera Bisht", role: "Runs the kitchen", photo: face("meera") ? { src: face("meera")!, alt: "" } : undefined }, { name: "Kabir Bisht", role: "Walks and repairs", photo: face("kabir") ? { src: face("kabir")!, alt: "" } : undefined }, { name: "सुनीता बिष्ट", role: "Bookings" }, { name: "Theo", role: "Helps in spring", photo: face("theo") ? { src: face("theo")!, alt: "" } : undefined }]} /></Pad>;
export const CompareDemo = () => <Pad><PlanCompare label="Compare plans" defaultPlan="team" plans={[{ id: "free", name: "Free", price: "₹0", action: { label: "Start", href: "#/c/plan-compare" } }, { id: "team", name: "Centre", price: "₹499 a month", action: { label: "Choose Centre", href: "#/c/plan-compare" } }, { id: "org", name: "School", price: "₹1,999 a month", action: { label: "Choose School", href: "#/c/plan-compare" } }]} groups={[{ name: "Classes", rows: [{ label: "Students", values: { free: "30", team: "200", org: "No limit" } }, { label: "Works offline", values: { free: true, team: true, org: true } }, { label: "Substitute teachers", hint: "Lend a class to someone for a day", values: { team: true, org: true } }] }, { name: "Parents", rows: [{ label: "Messages in Hindi", values: { free: true, team: true, org: true } }, { label: "Monthly report", values: { team: true, org: true } }, { label: "Your own sender name", values: { org: true } }] }]} /></Pad>;
export const EstimatorDemo = () => <Pad><div className="b11-mid"><PriceEstimator label="How many students?" tiers={TIERS} unit={{ one: "student", many: "students" }} per="a month" defaultValue={120} note="18% GST is added on the bill." beyond={{ text: "Above 500? Let’s talk.", action: { label: "Write to us", href: "#/c/price-estimator" } }} action={{ label: "Start free", href: "#/c/price-estimator" }} /></div></Pad>;
export function SignupDemo({ thumb }: DemoProps) {
  const [n, setN] = useState(0);
  return <Pad><div className="b11-mid"><SignupForm key={n} button="Tell me" showLabel consent="Send me one email when it opens" note={thumb ? undefined : "Try asha@gmial.com for a typing slip, old@example.com for someone already on the list, or fail@example.com for a failed send."} onSubmit={async (e) => { await wait(700); if (e.startsWith("fail")) throw new Error("demo"); return e.startsWith("old") ? "already" : undefined; }} />{!thumb && <button type="button" className="lkl-btn" data-look="plain" onClick={() => setN(n + 1)}>Start again</button>}</div></Pad>;
}
export function CountdownDemo({ thumb }: DemoProps) {
  const [w, setW] = useState("soon");
  return <Pad>{!thumb && <div className="b11-pick"><SegmentedControl aria-label="Example" value={w} onValueChange={setW} options={[{ value: "soon", label: "Coming up" }, { value: "sec", label: "With seconds" }, { value: "over", label: "It’s time" }]} /></div>}<Countdown to={w === "over" ? "2026-01-26T10:00:00+05:30" : "2027-04-14T10:00:00+05:30"} seconds={w === "sec"} label="Summer bookings open"><p>Summer bookings are open. <a href="#/c/countdown">Choose dates</a></p></Countdown></Pad>;
}
export const CtaDemo = () => <Pad><div style={{ display: "grid", gap: 20 }}><CallToAction title="Come before the snow does" text="Two rooms are free in the last week of November." image={{ ...SNOW, alt: "" }} actions={[{ label: "Ask for dates", href: "#/c/call-to-action" }, { label: "Call us", href: "tel:01002550144" }]} /><CallToAction title="Mark tomorrow’s first class with it" actions={[{ label: "Start free", href: "#/c/call-to-action" }]} /></div></Pad>;
export const HeaderDemo = () => <div className="b11-page"><LandingHeader sticky={false} brand="Deodar House" links={[{ label: "Rooms", href: "#/c/landing-header", current: true }, { label: "Food", href: "#/c/landing-header" }, { label: "Getting here", href: "#/c/landing-header" }]} action={{ label: "Ask for dates", href: "#/c/landing-header" }} /><div style={{ height: 240 }} /></div>;
export const FooterDemo = () => <Pad><SiteFooter brand="Deodar House" text="A family house above the last village on the road." columns={[{ title: "The house", links: [{ label: "Rooms", href: "#/c/site-footer" }, { label: "Food", href: "#/c/site-footer" }, { label: "Prices", href: "#/c/site-footer" }] }, { title: "Before you come", links: [{ label: "Getting here", href: "#/c/site-footer" }, { label: "What to pack", href: "#/c/site-footer" }] }]} social={[{ label: "Call us", href: "tel:01002550144", icon: <PhoneIcon size={20} /> }, { label: "Email us", href: "mailto:stay@example.org", icon: <MailIcon size={20} /> }]} legal="© 2026 Deodar House" legalLinks={[{ label: "Privacy", href: "#/c/site-footer" }, { label: "Cancellations", href: "#/c/site-footer" }]} /></Pad>;
