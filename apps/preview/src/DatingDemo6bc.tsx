/** Demo only: batches 6b and 6c (dating). People are made up and drawn as illustrations. */
import { useMemo, useRef, useState } from "react";
import { SegmentedControl, useToast } from "@aadi-ui/react";
import { ActionSheet } from "@aadi-ui/social";
import {
  ActionRow,
  BoostTimer,
  CompletenessRing,
  CrossingsMap,
  CrossingsTimeline,
  DailyBatch,
  DeckCard,
  IcebreakerSheet,
  LikesYouGrid,
  MatchCelebration,
  MatchesList,
  MoodBadge,
  MoodPicker,
  DEFAULT_MOODS,
  NearbyGrid,
  PhotoGrid,
  PlanCards,
  PromptEditor,
  RatingFeedback,
  ReportFlow,
  SafetyToolkit,
  SelfieVerification,
  ShareDateSheet,
  SwipeDeck,
  TAP_LABEL,
  profileName,
  profileSpoken,
  type Crossing,
  type DatingPhoto,
  type DatingProfile,
  type DatingPrompt,
  type Decision,
  type DistanceUnit,
  type LikeReceived,
  type MatchItem,
  type MatchSort,
  type NearbyPerson,
  type SwipeDeckHandle,
  type VerifyStatus,
} from "@aadi-ui/dating";
import { ActionDiscs3D, MatchBurst3D } from "@aadi-ui/react-three";
import { Phone } from "./SocialDemo";
import { Checks, Section } from "./pv-ui";
import { ME, makeCrossings, makeLikes, makeMatches, makeNearby, makeProfiles } from "./dating-model";
import { portrait, thing } from "./dating-art";

const OPENERS = ["Hi! Your playlist answer made me laugh", "Coffee this week?", "Okay, which hill station is the highest?"];

/* ================================================================ 6b */

function LikesPhone() {
  const { toast } = useToast();
  const now = useMemo(() => Date.now(), []);
  const [tier, setTier] = useState<"free" | "plus">("plus");
  const [likes, setLikes] = useState(() => makeLikes(now));
  const [match, setMatch] = useState<LikeReceived | null>(null);
  const [n, setN] = useState(0);
  return (
    <div className="sd-app dt-app">
      <div className="sd-scroll dt-scroll dt-pad">
        <h2 className="dt-h">Likes you</h2>
        <SegmentedControl aria-label="Plan (demo)" size="sm" value={tier} onValueChange={(v) => setTier(v as "free" | "plus")} options={[{ value: "free", label: "Free" }, { value: "plus", label: "Plus" }]} />
        <LikesYouGrid
          likes={likes}
          locked={tier === "free"}
          onUpgrade={() => toast({ title: "Plans are in 6c (below)" })}
          onOpen={(l) => {
            setMatch(l);
            setN((x) => x + 1);
          }}
        />
        {tier === "plus" && <p className="dt-note">Tap someone to like them back.</p>}
      </div>
      {match && (
        <MatchCelebration
          contained
          open
          me={ME}
          them={match.profile}
          suggestions={OPENERS}
          visual={<MatchBurst3D a={ME.photo} b={match.profile.photos[0]!.src} trigger={n} size={260} />}
          onOpenChange={() => {
            setLikes((s) => s.filter((x) => x.id !== match.id));
            setMatch(null);
          }}
          onSend={(t) => toast({ title: `Sent to ${profileName(match.profile)}: “${t}”` })}
        />
      )}
    </div>
  );
}

function MatchesPhone() {
  const { toast } = useToast();
  const now = useMemo(() => Date.now(), []);
  const [matches, setMatches] = useState(() => makeMatches(now));
  const [sort, setSort] = useState<MatchSort>("recent");
  const picks = useMemo(() => makeProfiles().slice(0, 5), []);
  const [seen, setSeen] = useState<string[]>(["arjun"]);
  const [nextAt] = useState(() => {
    const d = new Date();
    d.setHours(17, 0, 0, 0);
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    return d.getTime();
  });
  return (
    <div className="sd-app dt-app">
      <div className="sd-scroll dt-scroll dt-pad">
        <DailyBatch profiles={picks} seen={seen} nextAt={nextAt} note="hand-picked" onOpen={(p) => (setSeen((s) => (s.includes(p.id) ? s : [...s, p.id])), toast({ title: `Opened ${profileName(p)}` }))} />
        <MatchesList contained matches={matches} sort={sort} onSortChange={setSort} onOpen={(m) => (setMatches((s) => s.map((x) => (x.id === m.id ? { ...x, unread: 0 } : x))), toast({ title: `Chat with ${profileName(m.profile)}` }))} onUnmatch={(m) => (setMatches((s) => s.filter((x) => x.id !== m.id)), toast({ title: `Unmatched ${profileName(m.profile)}` }))} />
      </div>
    </div>
  );
}

function CrossedPhone({ units: _u }: { units: DistanceUnit }) {
  const { toast } = useToast();
  const now = useMemo(() => Date.now(), []);
  const [view, setView] = useState<"list" | "map">("list");
  const [cs, setCs] = useState(() => makeCrossings(now));
  const [note, setNote] = useState<Crossing | null>(null);
  const charm = (c: Crossing, text?: string) => {
    setCs((s) => s.map((x) => (x.id === c.id ? { ...x, charmed: true } : x)));
    toast({ title: `Charm sent to ${c.profile.members[0]!.name}${text ? " with your note" : ""}` });
  };
  const actions = {
    onCharm: (c: Crossing) => setNote(c),
    onPass: (c: Crossing) => (setCs((s) => s.filter((x) => x.id !== c.id)), toast({ title: `Removed ${profileName(c.profile)}` })),
    onSave: (c: Crossing, on: boolean) => setCs((s) => s.map((x) => (x.id === c.id ? { ...x, saved: on } : x))),
    onOpen: (c: Crossing) => toast({ title: `Open ${profileName(c.profile)}` }),
  };
  return (
    <div className="sd-app dt-app">
      <div className="sd-scroll dt-scroll dt-pad">
        <div className="dt-top">
          <h2 className="dt-h">Crossed paths</h2>
        </div>
        <SegmentedControl aria-label="View" size="sm" value={view} onValueChange={(v) => setView(v as "list" | "map")} options={[{ value: "list", label: "List" }, { value: "map", label: "Map" }]} block />
        {view === "list" ? <CrossingsTimeline crossings={cs} {...actions} /> : <CrossingsMap crossings={cs} area="Dehradun" className="dt-map" {...actions} />}
      </div>
      <IcebreakerSheet
        contained
        open={note != null}
        onOpenChange={(o) => {
          if (!o) setNote(null);
        }}
        profile={note?.profile ?? null}
        kind="Note"
        suggestions={["I think we were at the same café!", "Was that your dog at the park?"]}
        remaining={3}
        onSend={(t) => note && charm(note, t)}
      />
    </div>
  );
}

function NearbyPhone({ units }: { units: DistanceUnit }) {
  const { toast } = useToast();
  const [people, setPeople] = useState<NearbyPerson[]>(() => makeNearby());
  return (
    <div className="sd-app dt-app">
      <div className="sd-scroll dt-scroll">
        <h2 className="dt-h dt-pad-x">Nearby</h2>
        <NearbyGrid
          contained
          people={people}
          units={units}
          onOpen={(p) => toast({ title: `Open ${profileName(p.profile)}` })}
          onFavourite={(p, on) => setPeople((s) => s.map((x) => (x.id === p.id ? { ...x, favourite: on } : x)))}
          onTap={(p, k) => (setPeople((s) => s.map((x) => (x.id === p.id ? { ...x, tapped: k } : x))), toast({ title: `${TAP_LABEL[k].glyph} ${TAP_LABEL[k].label} tap sent to ${profileName(p.profile)}` }))}
        />
      </div>
    </div>
  );
}

export function Dating6b({ units }: { units: DistanceUnit }) {
  return (
    <Section id="dt-6b" title="Connecting: likes, matches, paths crossed, nearby" badge="6b" note="First phone: switch Free/Plus to see the locked grid; tap a like to match (the celebration uses the 3D burst). Second: today's picks with a countdown, new matches with expiry rings, conversations with sort and Unmatch. Third: crossed paths as a timeline or a map; the heart sends a charm with an optional note. Fourth: nearby grid; long-press or the hand button to send a tap.">
      <div className="sd-stage">
        <Phone label="Likes you">
          <LikesPhone />
        </Phone>
        <Phone label="Matches">
          <MatchesPhone />
        </Phone>
        <Phone label="Crossed paths">
          <CrossedPhone units={units} />
        </Phone>
        <Phone label="Nearby">
          <NearbyPhone units={units} />
        </Phone>
      </div>
      <Checks
        items={[
          "Likes you: roses first; each tile says who, what they liked, their comment and when; locked tiles are blurred, not focusable, and the count is said once with one upgrade button",
          "Match: a modal dialog; focus goes to the message, one-tap openers fill it, Esc or Keep browsing closes and focus returns",
          "Expiry: rings run down (amber in the last quarter) and the time left is words (“Expires in 4 hours”); “Your turn” and unread are words and counts, not colour alone",
          "Unmatch asks once more and says it can't be undone",
          "Today's picks: “3 of 5 left”, seen ones dim with a tick and say “seen”; the countdown is a silent timer",
          "Crossed paths: an ordered list in time order; Remove, Save (pressed state) and Charm; mutual charms say “Chat open”",
          "Map: pins are buttons named with who, where and when; choosing one opens the same card and actions",
          "Nearby: closest first, online dot plus words, distance in your units, favourite star (pressed), taps by long-press or button",
        ]}
      />
    </Section>
  );
}

/* ================================================================ 6c */

function EditPhone() {
  const { toast } = useToast();
  const base = useMemo(() => makeProfiles().find((p) => p.id === "maya")!, []);
  const [photos, setPhotos] = useState<DatingPhoto[]>(base.photos.slice(0, 3));
  const [prompts, setPrompts] = useState<DatingPrompt[]>(base.prompts!.slice(0, 1));
  const [mood, setMood] = useState<string | null>("coffee");
  const pct = Math.min(100, 40 + photos.length * 8 + prompts.length * 8);
  return (
    <div className="sd-app dt-app">
      <div className="sd-scroll dt-scroll dt-pad">
        <h2 className="dt-h">Edit profile</h2>
        <CompletenessRing value={pct} next={prompts.length < 3 ? "Answer another prompt" : photos.length < 6 ? "Add more photos" : undefined} />
        <h3 className="dt-h3">Photos</h3>
        <PhotoGrid
          contained
          photos={photos}
          onPhotosChange={setPhotos}
          onAdd={(f) => {
            const src = URL.createObjectURL(f);
            setPhotos((s) => [...s, { id: `u${Date.now()}`, src, alt: f.name }]);
            toast({ title: "Photo added" });
          }}
        />
        <button type="button" className="dt-pill dt-pill--sm" onClick={() => setPhotos((s) => (s.length < 6 ? [...s, { id: `d${Date.now()}`, src: thing(s.length % 2 ? "plant" : "coffee"), alt: s.length % 2 ? "A plant" : "A coffee" }] : s))}>
          Add a sample photo
        </button>
        <h3 className="dt-h3">Prompts</h3>
        <PromptEditor contained value={prompts} onValueChange={setPrompts} questions={["My simple pleasures", "We'll get along if", "A fact about me that surprises people", "The way to win me over is", "I'm looking for", "My most irrational fear"]} />
        <h3 className="dt-h3">Status</h3>
        <MoodPicker value={mood} onValueChange={setMood} />
        {mood && (
          <p className="dt-note">
            Shown as <MoodBadge mood={DEFAULT_MOODS.find((m) => m.id === mood)!} />
          </p>
        )}
      </div>
    </div>
  );
}

function SafetyPhone() {
  const { toast } = useToast();
  const [report, setReport] = useState(false);
  const [share, setShare] = useState(false);
  const [block, setBlock] = useState(false);
  return (
    <div className="sd-app dt-app">
      <div className="sd-scroll dt-scroll dt-pad">
        <h2 className="dt-h">Safety</h2>
        <p className="dt-note">For your chat with Arjun.</p>
        <SafetyToolkit name="Arjun" emergency="112" onShareDate={() => setShare(true)} onReport={() => setReport(true)} onBlock={() => setBlock(true)} onUnmatch={() => toast({ title: "Unmatched Arjun" })} onTips={() => toast({ title: "Meet in public, tell a friend, keep your own ride." })} />
      </div>
      <ReportFlow contained open={report} onOpenChange={setReport} name="Arjun" onSubmit={(r) => toast({ title: `Report sent (${r.reason}${r.block ? ", blocked" : ""})` })} help={<p className="dt-note">Feel unsafe right now? Call 112.</p>} />
      <ShareDateSheet contained open={share} onOpenChange={setShare} withName="Arjun" onShare={async (_t, p) => void toast({ title: `Shared with ${p.contact}` })} />
      <ActionSheet open={block} onOpenChange={setBlock} contained title="Block Arjun?" message="They won't be able to see your profile or message you. They aren't told." actions={[{ label: "Block", destructive: true, onSelect: () => toast({ title: "Arjun is blocked" }) }]} />
    </div>
  );
}

function VerifyPhone() {
  const [status, setStatus] = useState<VerifyStatus>("idle");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const tries = useRef(0);
  const capture = () => {
    setStatus("checking");
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
    setTimeout(() => setStatus(++tries.current % 2 ? "failed" : "verified"), 1600);
  };
  return (
    <div className="sd-app dt-app">
      <div className="sd-scroll dt-scroll dt-pad">
        <SelfieVerification status={status} stream={stream} onStart={() => setStatus("camera")} onCapture={capture} onRetry={() => setStatus("camera")} onDone={() => setStatus("idle")} />
        {status === "camera" && !stream && (
          <button
            type="button"
            className="dt-pill dt-pill--sm dt-center"
            onClick={async () => {
              try {
                setStream(await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } }));
              } catch {
                /* no camera: keep the placeholder */
              }
            }}
          >
            Use my camera (optional)
          </button>
        )}
        <p className="dt-note">Demo: the first check fails, the second passes.</p>
      </div>
    </div>
  );
}

function Pieces6c() {
  const { toast } = useToast();
  const [ends, setEnds] = useState<number | null>(null);
  const [boosts, setBoosts] = useState(1);
  const [plan, setPlan] = useState("plus");
  const [burst, setBurst] = useState(1);
  const deckItems = useMemo(() => makeProfiles(), []);
  const [decided, setDecided] = useState<string[]>([]);
  const deck = useRef<SwipeDeckHandle>(null);
  const items = deckItems.filter((p) => !decided.includes(p.id));
  const kinds: { id: "pass" | "super" | "like" | "boost"; d?: Decision }[] = [{ id: "pass", d: "pass" }, { id: "super", d: "super" }, { id: "like", d: "like" }, { id: "boost" }];
  return (
    <div className="sd-gallery dt-gallery">
      <div className="sd-card">
        <h3>SwipeDeck with depth + ActionDiscs3D</h3>
        <p>The card turns in real 3D as you drag, with a sheen. The buttons below are 3D discs (embossed glyphs, lift on hover, sink on press) under the same DOM buttons.</p>
        <div className="dt-depth">
          <SwipeDeck depth deckRef={deck} items={items} getLabel={profileSpoken} onDecision={(p) => setDecided((s) => [...s, p.id])} label="Depth demo" renderCard={(p, { top }) => <DeckCard profile={p} interactive={top} />} empty={<button type="button" className="dt-pill" onClick={() => setDecided([])}>Start over</button>} />
        </div>
        <ActionDiscs3D
          discs={[
            { id: "pass", glyph: "close", color: "#6e6e73" },
            { id: "super", glyph: "star", color: "#0a84ff" },
            { id: "like", glyph: "heart", color: "#ff2d55", filled: true },
            { id: "boost", glyph: "bolt", color: "#a64fe0" },
          ]}
        >
          <ActionRow
            label="Depth demo actions"
            onLockedPress={() => toast({ title: "Boost is part of Plus" })}
            actions={kinds.map((k) => (k.d ? { kind: k.id, onPress: () => deck.current?.swipe(k.d!), disabled: !items.length } : { kind: k.id, onPress: () => {}, locked: true }))}
          />
        </ActionDiscs3D>
      </div>
      <div className="sd-card">
        <h3>MatchBurst3D</h3>
        <p>Two medallions meet and 3D hearts burst. Decorative; the words stay in the DOM. Reduced Motion or no WebGL: the two photos side by side.</p>
        <MatchBurst3D a={ME.photo} b={portrait({ scene: "sunset", skin: "#c68c5c", hair: "long", hairColor: "#2a1a14", shirt: "#f2efe9", scale: 1.5 })} trigger={burst} size={280} />
        <button type="button" className="dt-pill dt-pill--sm dt-center" onClick={() => setBurst((b) => b + 1)}>
          Play again
        </button>
      </div>
      <div className="sd-card">
        <h3>BoostTimer</h3>
        <p>Idle explains; running shows a ring that empties over 30 minutes (here 30 s) and a silent timer. Start and end are announced.</p>
        <BoostTimer endsAt={ends} duration={30e3} remaining={boosts} onStart={() => (setEnds(Date.now() + 30e3), setBoosts((b) => b - 1))} onUpgrade={() => toast({ title: "Plans below" })} />
      </div>
      <div className="sd-card">
        <h3>PlanCards</h3>
        <p>Radio cards; the button repeats exactly what you'll pay, with renewal terms under it.</p>
        <PlanCards
          value={plan}
          onValueChange={setPlan}
          locale="en-IN"
          onContinue={(p) => toast({ title: `Checkout for ${p.name} (demo)` })}
          plans={[
            { id: "plus", name: "Plus", price: 499, currency: "INR", period: "month", features: ["See who likes you", "Unlimited likes", "Height and activity filters"], badge: "Most popular" },
            { id: "premium", name: "Premium", price: 1199, currency: "INR", period: "3 months", features: ["Everything in Plus", "1 boost a week", "5 roses a week", "Priority likes"], saving: "Save 20%" },
          ]}
        />
      </div>
      <div className="sd-card">
        <h3>RatingFeedback</h3>
        <p>Private feedback: a radio group of stars per part (arrow keys work), the chosen word beside it; Submit points at what's missing.</p>
        <RatingFeedback subject="Arjun's profile" onSubmit={() => toast({ title: "Feedback sent" })} />
      </div>
    </div>
  );
}

export function Dating6c() {
  return (
    <>
      <Section id="dt-6c" title="Profile, safety and verification" badge="6c" note="First phone: completeness, photos (drag to reorder, or open a photo's menu), prompts (add, edit, remove), mood. Second: the safety toolkit with Report (3 steps), Share my date and Block. Third: selfie verification (the first check fails on purpose).">
        <div className="sd-stage">
          <Phone label="Edit profile">
            <EditPhone />
          </Phone>
          <Phone label="Safety">
            <SafetyPhone />
          </Phone>
          <Phone label="Verify">
            <VerifyPhone />
          </Phone>
        </div>
        <Checks
          items={[
            "Photos: drag onto another slot, or the photo's menu (Make main, Move earlier/later, Remove); each move is announced and focus follows the photo; Remove stops at 2 and says why",
            "Prompts: choose a question (used ones aren't offered), answer with a counter; an empty answer gets an inline error and focus",
            "Completeness: a ring plus words and the single next step",
            "Mood: radios as tiles, Clear, and how long it shows",
            "Report: why → details with “Also block” on → confirmation that says what happens next; each step's heading takes focus",
            "Share my date: labelled required fields, errors tied to fields, focus to the first problem, preview of the exact message",
            "Emergency number is a real phone link",
            "Verification: why and privacy first, a pose to copy with a 3-2-1 count (or now), checking, then verified or try again; each state's heading takes focus and the result is announced",
          ]}
        />
      </Section>
      <Section id="dt-6c-pieces" title="Boost, plans, feedback and 3D" badge="6c" note="3D pieces keep the DOM buttons; without WebGL or with Reduced Motion they fall back to the flat versions.">
        <Pieces6c />
      </Section>
    </>
  );
}

export type { DatingProfile, MatchItem };
