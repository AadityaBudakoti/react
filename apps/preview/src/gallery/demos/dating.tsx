/** Gallery demos: @aadi-ui/dating (batch 6a). People are made up and drawn as illustrations. */
import { useMemo, useRef, useState } from "react";
import { SegmentedControl, useToast } from "@aadi-ui/react";
import {
  ActionRow,
  BoostTimer,
  CompletenessRing,
  CrossingsMap,
  CrossingsTimeline,
  DailyBatch,
  DEFAULT_MOODS,
  IcebreakerSheet,
  LikesYouGrid,
  MatchCelebration,
  MatchesList,
  MoodBadge,
  MoodPicker,
  NearbyGrid,
  PhotoGrid,
  PlanCards,
  PromptEditor,
  RatingFeedback,
  ReportFlow,
  SafetyToolkit,
  SelfieVerification,
  ShareDateSheet,
  TAP_LABEL,
  type Crossing,
  type DatingPhoto,
  type DatingPrompt,
  type LikeReceived,
  type MatchSort,
  type NearbyPerson,
  type VerifyStatus,
  ActiveBadge,
  DEFAULT_FILTERS,
  DatingProfileCard,
  DeckCard,
  DiscoveryFilters,
  InterestChips,
  LifestyleFacts,
  MatchPercent,
  MemberAvatars,
  ModeSwitch,
  PromptCard,
  SwipeDeck,
  VerifiedBadge,
  VoiceIntro,
  profileName,
  profileSpoken,
  type DatingProfile,
  type Decision,
  type DiscoveryFilterValues,
  type SwipeDeckHandle,
} from "@aadi-ui/dating";
import { INTENTS, INTERESTS, ME, MY_INTERESTS, makeCrossings, makeLikes, makeMatches, makeNearby, makeProfiles } from "../../dating-model";
import { thing, voiceClip } from "../../dating-art";
import type { DemoProps } from "../types";


const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 } as const;
const col = { display: "grid", gap: 12 } as const;
const muted = { margin: 0, color: "var(--lk-text-secondary)", fontSize: 14 } as const;
const screen = { position: "absolute", inset: 0, overflowY: "auto", overscrollBehavior: "contain", background: "var(--lk-bg)" } as const;

export function SwipeDeckDemo() {
  const all = useMemo(() => makeProfiles(), []);
  const [decided, setDecided] = useState<{ id: string; d: Decision }[]>([]);
  const [returning, setReturning] = useState<{ id: string; from: Decision; n: number } | null>(null);
  const [supers, setSupers] = useState(2);
  const deck = useRef<SwipeDeckHandle>(null);
  const done = new Set(decided.map((x) => x.id));
  const items = all.filter((p) => !done.has(p.id));
  const undo = () => {
    const last = decided[decided.length - 1];
    if (!last) return;
    setDecided((s) => s.slice(0, -1));
    if (last.d === "super") setSupers((n) => n + 1);
    setReturning({ id: last.id, from: last.d, n: Date.now() });
  };
  return (
    <div style={{ ...screen, display: "grid", gridTemplateRows: "1fr auto", padding: "16px 14px 20px", gap: 14, overflow: "hidden" }}>
      <SwipeDeck
        deckRef={deck}
        items={items}
        returning={returning}
        getLabel={profileSpoken}
        label="Dating profiles"
        onDecision={(p, d) => {
          setDecided((s) => [...s, { id: p.id, d }]);
          setReturning(null);
          if (d === "super") setSupers((n) => n - 1);
        }}
        renderCard={(p, { top }) => <DeckCard profile={p} interactive={top} tagline={p.prompts?.[0]?.answer} />}
        empty={<p style={{ ...muted, textAlign: "center" }}>You’ve seen everyone. <button type="button" onClick={() => setDecided([])}>Start over</button></p>}
      />
      <ActionRow
        actions={[
          { kind: "undo", onPress: undo, disabled: decided.length === 0, disabledReason: "nothing to undo" },
          { kind: "pass", onPress: () => deck.current?.swipe("pass"), disabled: !items.length },
          { kind: "super", onPress: () => deck.current?.swipe("super"), remaining: supers, disabled: !items.length },
          { kind: "like", onPress: () => deck.current?.swipe("like"), disabled: !items.length },
          { kind: "boost", onPress: () => {}, locked: true },
        ]}
      />
    </div>
  );
}

export function ActionRowDemo() {
  const { toast } = useToast();
  const [liked, setLiked] = useState(0);
  return (
    <div style={{ ...col, justifyItems: "center", padding: "40px 20px", borderRadius: 24, backgroundImage: `linear-gradient(rgb(0 0 0 / 0.45), rgb(0 0 0 / 0.05) 60%), url("${thing("mountains")}")`, backgroundSize: "cover", color: "#fff", width: "min(420px, 100%)" }}>
      <ActionRow
        variant="float"
        onLockedPress={() => toast({ title: "Needs a plan" })}
        actions={[
          { kind: "pass", onPress: () => toast({ title: "Pass" }) },
          { kind: "rose", onPress: () => toast({ title: "Rose" }), remaining: 1 },
          { kind: "like", onPress: () => setLiked((n) => n + 1) },
          { kind: "compliment", onPress: () => {}, locked: true },
        ]}
      />
      <p style={{ margin: 0, fontSize: 14 }} aria-live="polite">{liked ? `Liked ${liked} ${liked === 1 ? "time" : "times"}` : "Arrow keys move along the row; one Tab stop."}</p>
    </div>
  );
}

export function ProfileCardDemo() {
  const { toast } = useToast();
  const p = useMemo(() => makeProfiles().find((x) => x.id === "maya")!, []);
  const voice = useMemo(() => voiceClip(14, 3), []);
  const [roses, setRoses] = useState(1);
  return (
    <div style={screen}>
      <DatingProfileCard
        profile={{ ...p, voice: p.voice ? { ...p.voice, src: voice } : undefined }}
        contained
        rosesLeft={roses}
        myInterests={MY_INTERESTS}
        interestLabels={INTERESTS}
        onSendLike={(l) => {
          if (l.rose) setRoses((r) => r - 1);
          toast({ title: `${l.rose ? "Rose" : "Like"} sent to ${profileName(l.profile)}${l.comment ? " with your comment" : ""}` });
        }}
        onPass={() => toast({ title: "Passed" })}
        onHide={() => toast({ title: "Hidden" })}
        onReport={() => toast({ title: "Report" })}
      />
    </div>
  );
}

export function CoupleProfileDemo() {
  const p = useMemo(() => makeProfiles().find((x) => x.id === "robin-sky")!, []);
  return (
    <div style={screen}>
      <DatingProfileCard profile={p} contained rosesLeft={1} myInterests={MY_INTERESTS} interestLabels={INTERESTS} />
    </div>
  );
}

export function PromptCardDemo() {
  return (
    <div style={{ width: "min(380px, 100%)" }}>
      <PromptCard prompt={{ id: "x", question: "I'll fall for you if", answer: "You send me a song before you send me a meme." }} />
    </div>
  );
}

export function VoiceIntroDemo() {
  const voice = useMemo(() => voiceClip(6, 2), []);
  return (
    <div style={{ width: "min(380px, 100%)" }}>
      <VoiceIntro name="Maya" voice={{ src: voice, duration: 6, prompt: "The way to win me over is" }} />
    </div>
  );
}

export function MatchBadgesDemo() {
  const robin = useMemo(() => makeProfiles().find((x) => x.id === "robin-sky")!, []);
  return (
    <div style={col}>
      <div style={row}>
        <MatchPercent value={92} size="lg" />
        <MatchPercent value={64} size="lg" />
        <MatchPercent value={31} size="lg" />
      </div>
      <div style={row}>
        <ActiveBadge active="now" />
        <ActiveBadge active="today" isNew />
        <span style={row}>Maya <VerifiedBadge /></span>
        <MemberAvatars photos={robin.members.map((m) => m.photo!).filter(Boolean)} size={34} />
      </div>
    </div>
  );
}

export function LifestyleFactsDemo() {
  const [units, setUnits] = useState<"km" | "mi">("km");
  return (
    <div style={{ ...col, width: "min(420px, 100%)" }}>
      <LifestyleFacts units={units} facts={[{ kind: "height", value: "172" }, { kind: "work", value: "Teacher" }, { kind: "drinks", value: "Rarely" }, { kind: "pets", value: "Cat" }, { kind: "kids", value: "Want someday" }]} />
      <button type="button" onClick={() => setUnits((u) => (u === "km" ? "mi" : "km"))} style={{ justifySelf: "start" }}>
        Show height in {units === "km" ? "feet and inches" : "centimetres"}
      </button>
    </div>
  );
}

const PICKS = [
  { id: "a", label: "Slow mornings", glyph: "☕" },
  { id: "b", label: "Road trips", glyph: "🚗" },
  { id: "c", label: "Live music", glyph: "🎶" },
  { id: "d", label: "Dancing", glyph: "💃" },
  { id: "e", label: "Museums", glyph: "🖼️" },
  { id: "f", label: "Gaming", glyph: "🎮" },
  { id: "g", label: "Gardening", glyph: "🌱" },
  { id: "h", label: "Stand-up", glyph: "🎤" },
];

export function InterestChipsDemo() {
  const [picked, setPicked] = useState(["a", "c"]);
  return (
    <div style={{ width: "min(440px, 100%)" }}>
      <InterestChips label="Things you enjoy (up to 5)" options={PICKS} value={picked} onValueChange={setPicked} max={5} highlight={["g"]} />
    </div>
  );
}

export function DiscoveryFiltersDemo({ thumb }: DemoProps) {
  const [open, setOpen] = useState(!!thumb);
  const [filters, setFilters] = useState<DiscoveryFilterValues>({ ...DEFAULT_FILTERS, ages: [24, 36] });
  const { toast } = useToast();
  return (
    <div style={{ ...screen, display: "grid", placeItems: "center" }}>
      <button type="button" onClick={() => setOpen(true)}>Dating preferences</button>
      <DiscoveryFilters
        open={open}
        onOpenChange={setOpen}
        value={filters}
        onValueChange={setFilters}
        intentOptions={INTENTS}
        locked={["heightCm", "activeToday"]}
        onLockedPress={() => toast({ title: "That filter is part of Plus" })}
        resultCount={4}
        contained
      />
    </div>
  );
}

export function ModeSwitchDemo() {
  const [mode, setMode] = useState("date");
  return (
    <div style={{ ...col, width: 340 }}>
      <ModeSwitch value={mode} onValueChange={setMode} />
      <p style={muted}>Date, Friends and Network change the accent colour and the deck’s name.</p>
    </div>
  );
}

/* ================================================================ 6b: connecting */
const OPENERS = ["Hi! Your playlist answer made me laugh", "Coffee this week?", "Okay, which hill station is the highest?"];

export function LikesYouDemo({ thumb }: DemoProps) {
  const { toast } = useToast();
  const now = useMemo(() => Date.now(), []);
  const [tier, setTier] = useState<"free" | "plus">(thumb ? "free" : "plus");
  const [likes, setLikes] = useState(() => makeLikes(now));
  const [match, setMatch] = useState<LikeReceived | null>(null);
  return (
    <div style={screen}>
      <div style={{ padding: 16, display: "grid", gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 28 }}>Likes you</h2>
        <SegmentedControl aria-label="Plan" size="sm" value={tier} onValueChange={setTier} options={[{ value: "free", label: "Free" }, { value: "plus", label: "Plus" }]} />
        <LikesYouGrid likes={likes} locked={tier === "free"} onUpgrade={() => toast({ title: "Upgrade" })} onOpen={setMatch} />
      </div>
      {match && (
        <MatchCelebration contained open me={ME} them={match.profile} suggestions={OPENERS} onOpenChange={() => { setLikes((s) => s.filter((x) => x.id !== match.id)); setMatch(null); }} onSend={(t) => toast({ title: `Sent: “${t}”` })} />
      )}
    </div>
  );
}

export function MatchesDemo() {
  const { toast } = useToast();
  const now = useMemo(() => Date.now(), []);
  const [matches, setMatches] = useState(() => makeMatches(now));
  const [sort, setSort] = useState<MatchSort>("recent");
  const picks = useMemo(() => makeProfiles().slice(0, 5), []);
  const [seen, setSeen] = useState<string[]>(["arjun"]);
  const [nextAt] = useState(() => now + 5 * 3600e3);
  return (
    <div style={screen}>
      <div style={{ padding: 16, display: "grid", gap: 16 }}>
        <DailyBatch profiles={picks} seen={seen} nextAt={nextAt} note="hand-picked" onOpen={(p) => setSeen((s) => (s.includes(p.id) ? s : [...s, p.id]))} />
        <MatchesList contained matches={matches} sort={sort} onSortChange={setSort} onOpen={(m) => setMatches((s) => s.map((x) => (x.id === m.id ? { ...x, unread: 0 } : x)))} onUnmatch={(m) => { setMatches((s) => s.filter((x) => x.id !== m.id)); toast({ title: `Unmatched ${profileName(m.profile)}` }); }} />
      </div>
    </div>
  );
}

export function CrossedPathsDemo() {
  const now = useMemo(() => Date.now(), []);
  const [view, setView] = useState<"list" | "map">("list");
  const [cs, setCs] = useState(() => makeCrossings(now));
  const [note, setNote] = useState<Crossing | null>(null);
  const actions = {
    onCharm: (c: Crossing) => setNote(c),
    onPass: (c: Crossing) => setCs((s) => s.filter((x) => x.id !== c.id)),
    onSave: (c: Crossing, on: boolean) => setCs((s) => s.map((x) => (x.id === c.id ? { ...x, saved: on } : x))),
  };
  return (
    <div style={screen}>
      <div style={{ padding: 16, display: "grid", gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 28 }}>Crossed paths</h2>
        <SegmentedControl aria-label="View" size="sm" block value={view} onValueChange={setView} options={[{ value: "list", label: "List" }, { value: "map", label: "Map" }]} />
        {view === "list" ? <CrossingsTimeline crossings={cs} {...actions} /> : <CrossingsMap crossings={cs} area="Dehradun" {...actions} />}
      </div>
      <IcebreakerSheet
        contained
        open={note != null}
        onOpenChange={(o) => !o && setNote(null)}
        profile={note?.profile ?? null}
        kind="Note"
        suggestions={["I think we were at the same café!", "Was that your dog at the park?"]}
        remaining={3}
        onSend={() => note && setCs((s) => s.map((x) => (x.id === note.id ? { ...x, charmed: true } : x)))}
      />
    </div>
  );
}

export function NearbyDemo() {
  const { toast } = useToast();
  const [people, setPeople] = useState<NearbyPerson[]>(() => makeNearby());
  return (
    <div style={screen}>
      <h2 style={{ margin: 0, padding: "16px 16px 8px", fontSize: 28 }}>Nearby</h2>
      <NearbyGrid
        contained
        people={people}
        onFavourite={(p, on) => setPeople((s) => s.map((x) => (x.id === p.id ? { ...x, favourite: on } : x)))}
        onTap={(p, k) => { setPeople((s) => s.map((x) => (x.id === p.id ? { ...x, tapped: k } : x))); toast({ title: `${TAP_LABEL[k].glyph} ${TAP_LABEL[k].label} sent to ${profileName(p.profile)}` }); }}
      />
    </div>
  );
}

/* ================================================================ 6c: profile, safety, plans */
export function ProfileEditorDemo() {
  const base = useMemo(() => makeProfiles().find((p) => p.id === "maya")!, []);
  const [photos, setPhotos] = useState<DatingPhoto[]>(base.photos.slice(0, 3));
  const [prompts, setPrompts] = useState<DatingPrompt[]>(base.prompts!.slice(0, 1));
  const pct = Math.min(100, 40 + photos.length * 8 + prompts.length * 8);
  return (
    <div style={screen}>
      <div style={{ padding: 16, display: "grid", gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 28 }}>Edit profile</h2>
        <CompletenessRing value={pct} next={prompts.length < 3 ? "Answer another prompt" : photos.length < 6 ? "Add more photos" : undefined} />
        <PhotoGrid contained photos={photos} onPhotosChange={setPhotos} onAdd={(f) => setPhotos((s) => [...s, { id: `u${Date.now()}`, src: URL.createObjectURL(f), alt: f.name }])} />
        <PromptEditor contained value={prompts} onValueChange={setPrompts} questions={["My simple pleasures", "We'll get along if", "A fact about me that surprises people", "The way to win me over is"]} />
      </div>
    </div>
  );
}

export function MoodDemo() {
  const [mood, setMood] = useState<string | null>("coffee");
  const m = DEFAULT_MOODS.find((x) => x.id === mood);
  return (
    <div style={{ ...col, width: "min(400px, 100%)" }}>
      <MoodPicker value={mood} onValueChange={setMood} />
      {m && <p style={muted}>Shown on your card as <MoodBadge mood={m} /></p>}
    </div>
  );
}

export function SafetyDemo({ thumb }: DemoProps) {
  const { toast } = useToast();
  const [report, setReport] = useState(!!thumb);
  const [share, setShare] = useState(false);
  return (
    <div style={screen}>
      <div style={{ padding: 16, display: "grid", gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 28 }}>Safety</h2>
        <p style={muted}>For your chat with Arjun.</p>
        <SafetyToolkit name="Arjun" emergency="112" onShareDate={() => setShare(true)} onReport={() => setReport(true)} onBlock={() => toast({ title: "Arjun is blocked" })} onUnmatch={() => toast({ title: "Unmatched Arjun" })} onTips={() => toast({ title: "Meet in public, tell a friend, keep your own ride." })} />
      </div>
      <ReportFlow contained open={report} onOpenChange={setReport} name="Arjun" onSubmit={(r) => toast({ title: `Report sent (${r.reason})` })} />
      <ShareDateSheet contained open={share} onOpenChange={setShare} withName="Arjun" onShare={async (_t, p) => void toast({ title: `Shared with ${p.contact}` })} />
    </div>
  );
}

export function SelfieVerificationDemo() {
  const [status, setStatus] = useState<VerifyStatus>("idle");
  const tries = useRef(0);
  return (
    <div style={screen}>
      <div style={{ padding: 16, display: "grid", gap: 10 }}>
        <SelfieVerification status={status} onStart={() => setStatus("camera")} onCapture={() => { setStatus("checking"); setTimeout(() => setStatus(++tries.current % 2 ? "failed" : "verified"), 1600); }} onRetry={() => setStatus("camera")} onDone={() => setStatus("idle")} />
        <p style={muted}>The first check fails on purpose, the second passes.</p>
      </div>
    </div>
  );
}

export function BoostTimerDemo() {
  const [ends, setEnds] = useState<number | null>(null);
  const [boosts, setBoosts] = useState(1);
  return (
    <div style={{ width: "min(380px, 100%)" }}>
      <BoostTimer endsAt={ends} duration={30e3} remaining={boosts} onStart={() => { setEnds(Date.now() + 30e3); setBoosts((b) => b - 1); }} onUpgrade={() => undefined} />
    </div>
  );
}

export function PlanCardsDemo() {
  const [plan, setPlan] = useState("plus");
  const { toast } = useToast();
  return (
    <div style={{ width: "min(420px, 100%)" }}>
      <PlanCards
        value={plan}
        onValueChange={setPlan}
        locale="en-IN"
        onContinue={(p) => toast({ title: `Checkout for ${p.name}` })}
        plans={[
          { id: "plus", name: "Plus", price: 499, currency: "INR", period: "month", features: ["See who likes you", "Unlimited likes", "Height and activity filters"], badge: "Most popular" },
          { id: "premium", name: "Premium", price: 1199, currency: "INR", period: "3 months", features: ["Everything in Plus", "1 boost a week", "5 roses a week"], saving: "Save 20%" },
        ]}
      />
    </div>
  );
}

export function RatingFeedbackDemo() {
  const { toast } = useToast();
  return (
    <div style={{ width: "min(420px, 100%)" }}>
      <RatingFeedback subject="Arjun's profile" onSubmit={() => toast({ title: "Feedback sent" })} />
    </div>
  );
}
