/** Demo only: batch 6 (dating). People are made up and drawn as illustrations. */
import { useMemo, useRef, useState } from "react";
import { SegmentedControl, useToast } from "@aadi-ui/react";
import {
  ActionRow,
  ActiveBadge,
  DEFAULT_FILTERS,
  DEFAULT_MODES,
  DatingIcon,
  DatingProfileCard,
  DeckCard,
  DiscoveryFilters,
  InterestChips,
  LifestyleFacts,
  MatchPercent,
  ModeSwitch,
  PromptCard,
  SwipeDeck,
  VoiceIntro,
  profileName,
  profileSpoken,
  type DatingProfile,
  type Decision,
  type DiscoveryFilterValues,
  type DistanceUnit,
  type SentLike,
  type SwipeDeckHandle,
} from "@aadi-ui/dating";
import { Phone } from "./SocialDemo";
import { Checks, Section } from "./pv-ui";
import { INTENTS, INTERESTS, MY_INTERESTS, makeProfiles } from "./dating-model";
import { thing, voiceClip } from "./dating-art";
import { Dating6b, Dating6c } from "./DatingDemo6bc";
import "./social-demo.css";
import "./dating-demo.css";

const INTENT_OF: Record<string, string> = { "Long-term": "long", "New friends": "friends" };

function matches(p: DatingProfile, f: DiscoveryFilterValues) {
  const ageOk = p.members.some((m) => m.age >= f.ages[0] && (f.ages[1] >= 80 || m.age <= f.ages[1]));
  const distOk = p.distanceKm == null || p.distanceKm <= f.distanceKm;
  const verOk = !f.verifiedOnly || p.verified;
  const intent = p.facts?.find((x) => x.kind === "intent")?.value;
  const intOk = !f.intents.length || (intent != null && f.intents.includes(INTENT_OF[intent] ?? ""));
  const actOk = !f.activeToday || p.active === "now" || p.active === "today";
  const newOk = !f.newHere || p.isNew;
  return ageOk && distOk && verOk && intOk && actOk && newOk;
}

const sentText = (l: SentLike) => `${l.rose ? "Rose" : "Like"} sent to ${profileName(l.profile)}${l.comment ? " with your comment" : ""}`;

/* ---------------------------------------------------------------- phone 1: discover */
function Discover({ units }: { units: DistanceUnit }) {
  const { toast } = useToast();
  const all = useMemo(() => makeProfiles(), []);
  const [filters, setFilters] = useState<DiscoveryFilterValues>({ ...DEFAULT_FILTERS, ages: [24, 36] });
  const [decided, setDecided] = useState<{ id: string; d: Decision }[]>([]);
  const [returning, setReturning] = useState<{ id: string; from: Decision; n: number } | null>(null);
  const [supers, setSupers] = useState(2);
  const [open, setOpen] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [mode, setMode] = useState("date");
  const deck = useRef<SwipeDeckHandle>(null);
  const done = new Set(decided.map((x) => x.id));
  const pool = all.filter((p) => matches(p, filters));
  const items = pool.filter((p) => !done.has(p.id));
  const accent = DEFAULT_MODES.find((m) => m.id === mode)?.accent;
  const onDecision = (p: DatingProfile, d: Decision) => {
    setDecided((s) => [...s, { id: p.id, d }]);
    setReturning(null);
    if (d === "super") setSupers((n) => n - 1);
  };
  const undo = () => {
    const last = decided[decided.length - 1];
    if (!last) return;
    setDecided((s) => s.slice(0, -1));
    if (last.d === "super") setSupers((n) => n + 1);
    setReturning({ id: last.id, from: last.d, n: Date.now() });
  };
  const changed = (Object.keys(DEFAULT_FILTERS) as (keyof DiscoveryFilterValues)[]).filter((k) => k !== "ages" && JSON.stringify(filters[k]) !== JSON.stringify(DEFAULT_FILTERS[k])).length;
  const openP = all.find((p) => p.id === open);
  return (
    <div className="sd-app dt-app" style={accent ? ({ ["--lkd-like" as string]: accent } as React.CSSProperties) : undefined}>
      {openP ? (
        <div className="sd-scroll dt-scroll">
          <button type="button" className="dt-back" onClick={() => setOpen(null)}>
            <DatingIcon name="chevronLeft" size={20} strokeWidth={2.4} /> Discover
          </button>
          <DatingProfileCard
            profile={openP}
            units={units}
            contained
            rosesLeft={1}
            myInterests={MY_INTERESTS}
            interestLabels={INTERESTS}
            onSendLike={(l) => {
              toast({ title: sentText(l) });
              setOpen(null);
              requestAnimationFrame(() => deck.current?.swipe("like"));
            }}
            onPass={() => {
              setOpen(null);
              requestAnimationFrame(() => deck.current?.swipe("pass"));
            }}
            onHide={() => {
              setOpen(null);
              requestAnimationFrame(() => deck.current?.swipe("pass"));
              toast({ title: `${profileName(openP)} won't be shown again` });
            }}
            onReport={() => toast({ title: "Report flow is in 6c" })}
          />
        </div>
      ) : (
        <div className="dt-discover">
          <div className="dt-top">
            <h2 className="dt-h">Discover</h2>
            <button type="button" className="dt-iconbtn" aria-label={`Dating preferences${changed ? `, ${changed} changed` : ""}`} aria-haspopup="dialog" onClick={() => setSheet(true)}>
              <DatingIcon name="sliders" size={22} strokeWidth={2} />
              {changed > 0 && <span className="dt-dot" aria-hidden="true">{changed}</span>}
            </button>
          </div>
          <ModeSwitch value={mode} onValueChange={setMode} className="dt-mode" />
          <SwipeDeck
            className="dt-deck"
            deckRef={deck}
            items={items}
            returning={returning}
            getLabel={profileSpoken}
            onDecision={onDecision}
            label={mode === "date" ? "Dating profiles" : mode === "friends" ? "People to meet as friends" : "People to network with"}
            renderCard={(p, { top }) => <DeckCard profile={p} units={units} interactive={top} tagline={p.prompts?.[0]?.answer} onOpen={() => setOpen(p.id)} />}
            empty={
              <div className="dt-empty">
                <DatingIcon name="sparkle" size={34} />
                <p>
                  <strong>You've seen everyone for now.</strong>
                  <br />
                  Widen your preferences or come back later.
                </p>
                <div className="dt-empty__btns">
                  <button type="button" className="dt-pill" onClick={() => setSheet(true)}>
                    Preferences
                  </button>
                  <button type="button" className="dt-pill" onClick={() => setDecided([])}>
                    Start over
                  </button>
                </div>
              </div>
            }
          />
          <ActionRow
            className="dt-actions"
            onLockedPress={(k) => toast({ title: k === "boost" ? "Boost is part of Plus. Be seen first for 30 minutes." : "Part of Plus" })}
            actions={[
              { kind: "undo", onPress: undo, disabled: decided.length === 0, disabledReason: "nothing to undo" },
              { kind: "pass", onPress: () => deck.current?.swipe("pass"), disabled: !items.length },
              { kind: "super", onPress: () => deck.current?.swipe("super"), remaining: supers, disabled: !items.length },
              { kind: "like", onPress: () => deck.current?.swipe("like"), disabled: !items.length },
              { kind: "boost", onPress: () => {}, locked: true },
            ]}
          />
        </div>
      )}
      <DiscoveryFilters
        open={sheet}
        onOpenChange={setSheet}
        value={filters}
        onValueChange={setFilters}
        units={units}
        intentOptions={INTENTS}
        locked={["heightCm", "activeToday"]}
        onLockedPress={(k) => toast({ title: `${k === "heightCm" ? "Height" : "Active today"} is a Plus filter` })}
        resultCount={pool.length}
        contained
      />
    </div>
  );
}

/* ---------------------------------------------------------------- phone 2: profile */
function Profile({ units, id, voice }: { units: DistanceUnit; id: string; voice?: string }) {
  const { toast } = useToast();
  const p0 = useMemo(() => makeProfiles().find((p) => p.id === id)!, [id]);
  const p = voice && p0.voice ? { ...p0, voice: { ...p0.voice, src: voice } } : p0;
  const [roses, setRoses] = useState(1);
  return (
    <div className="sd-app dt-app">
      <div className="sd-scroll dt-scroll">
        <DatingProfileCard
          profile={p}
          units={units}
          contained
          rosesLeft={roses}
          myInterests={MY_INTERESTS}
          interestLabels={INTERESTS}
          onSendLike={(l) => {
            if (l.rose) setRoses((r) => r - 1);
            toast({ title: sentText(l) });
          }}
          onPass={() => toast({ title: `Passed on ${profileName(p)}` })}
          onHide={() => toast({ title: "Hidden from your feed" })}
          onReport={() => toast({ title: "Report flow is in 6c" })}
        />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- gallery */
const PICKS = [
  { id: "a", label: "Slow mornings", glyph: "☕" },
  { id: "b", label: "Road trips", glyph: "🚗" },
  { id: "c", label: "Live music", glyph: "🎶" },
  { id: "d", label: "Dancing", glyph: "💃" },
  { id: "e", label: "Museums", glyph: "🖼️" },
  { id: "f", label: "Gaming", glyph: "🎮" },
  { id: "g", label: "Gardening", glyph: "🌱" },
  { id: "h", label: "Stand-up", glyph: "🎤" },
  { id: "i", label: "Volunteering", glyph: "🤝" },
];
const ROLES = [
  { id: "lead", label: "Likes to plan" },
  { id: "follow", label: "Happy to follow" },
  { id: "either", label: "Either way" },
];

function Gallery({ units, voice }: { units: DistanceUnit; voice: string }) {
  const { toast } = useToast();
  const [picked, setPicked] = useState(["a", "c"]);
  const [role, setRole] = useState("either");
  const [liked, setLiked] = useState(0);
  return (
    <div className="sd-gallery dt-gallery">
      <div className="sd-card">
        <h3>InterestChips (pick up to 5)</h3>
        <p>Real checkboxes. At the limit, the rest dim and say why when tapped. Same piece for any tag set (desires, tribes, kinks) with your own labels.</p>
        <InterestChips label="Things you enjoy" options={PICKS} value={picked} onValueChange={setPicked} max={5} highlight={["g"]} />
      </div>
      <div className="sd-card">
        <h3>Single choice as chips</h3>
        <p>A neutral role picker (radios styled as chips): the same pattern a “role” or “experience” choice would use.</p>
        <fieldset className="dt-radios">
          <legend>On a first date I…</legend>
          {ROLES.map((r) => (
            <label key={r.id} className="lkd-chip" data-state={role === r.id ? "selected" : "plain"}>
              <input type="radio" className="lkd-chip__input" name="dt-role" checked={role === r.id} onChange={() => setRole(r.id)} />
              {r.label}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="sd-card">
        <h3>MatchPercent and ActiveBadge</h3>
        <p>Colour steps with the score; the number and “92% match” carry the meaning.</p>
        <div className="dt-row">
          <MatchPercent value={92} size="lg" />
          <MatchPercent value={64} size="lg" />
          <MatchPercent value={31} size="lg" />
        </div>
        <div className="dt-row">
          <ActiveBadge active="now" />
          <ActiveBadge active="today" isNew />
        </div>
      </div>
      <div className="sd-card">
        <h3>LifestyleFacts</h3>
        <p>Icons with words; height follows the units switch (cm or feet and inches) and is spoken in full.</p>
        <LifestyleFacts units={units} facts={[{ kind: "height", value: "172" }, { kind: "work", value: "Teacher" }, { kind: "drinks", value: "Rarely" }, { kind: "pets", value: "Cat" }, { kind: "kids", value: "Want someday" }]} />
      </div>
      <div className="sd-card">
        <h3>VoiceIntro (real audio)</h3>
        <p>Plays a generated clip. The waveform is the seek bar: a real slider, ← → seek 5 s.</p>
        <VoiceIntro name="Maya" voice={{ src: voice, duration: 6, prompt: "The way to win me over is" }} />
      </div>
      <div className="sd-card">
        <h3>PromptCard</h3>
        <p>Question small, answer large. Any action can sit in the corner.</p>
        <PromptCard prompt={{ id: "x", question: "I'll fall for you if", answer: "You send me a song before you send me a meme." }} />
      </div>
      <div className="sd-card dt-floatcard" style={{ backgroundImage: `linear-gradient(rgb(0 0 0 / 0.45), rgb(0 0 0 / 0.05) 60%), url("${thing("mountains")}")` }}>
        <h3>ActionRow, floating</h3>
        <p className="dt-onphoto">Frosted discs over a photo; Like is biggest. Arrow keys move along the row; one Tab stop.</p>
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
        <p className="dt-onphoto" aria-live="polite">{liked ? `Liked ${liked} ${liked === 1 ? "time" : "times"}` : ""}</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- page */
export function DatingDemo() {
  const [units, setUnits] = useState<DistanceUnit>("km");
  const voice = useMemo(() => voiceClip(6, 2), []);
  const voiceLong = useMemo(() => voiceClip(14, 3), []);
  return (
    <>
      <div className="shp-currency dt-units">
        <span>Units</span>
        <SegmentedControl aria-label="Units" value={units} onValueChange={(v) => setUnits(v as DistanceUnit)} options={[{ value: "km", label: "km · cm" }, { value: "mi", label: "mi · ft" }]} />
      </div>
      <Section id="dt-6a" title="Discover: deck, profiles and filters" badge="6a" note="Drag a card right to like, left to pass, up to super like, or use the buttons, or focus the deck and press ← → ↑. Undo brings the last one back. The ⓘ button opens the full profile; the sliders open preferences. Second phone: like a specific photo or answer, with a comment or as a rose. Third: a couple's profile.">
        <div className="sd-stage">
          <Phone label="Discover">
            <Discover units={units} />
          </Phone>
          <Phone label="Profile">
            <Profile units={units} id="maya" voice={voiceLong} />
          </Phone>
          <Phone label="Couple profile">
            <Profile units={units} id="robin-sky" />
          </Phone>
        </div>
        <Checks
          items={[
            "Deck: the card tilts with the drag and a Like / Nope / Super label fades in; past the line (or a flick) it flies off, otherwise it springs back",
            "Same decisions from the buttons and from the keyboard (← → ↑ on the focused deck; flipped in right-to-left); each is announced with the next person's name",
            "Undo brings the card back in from the side it left; Undo is unavailable (and says why) when there's nothing to undo",
            "Super like shows how many are left; Boost is locked behind a plan and says so instead of doing nothing",
            "Card: tap left/right halves for photos (bars at the top, “Photo 2 of 4”), name and age, verified, distance in your units, activity, match %",
            "Profile: photos, answers, voice and details interleaved; every photo and answer has its own heart with a specific name (“Like answer to …”)",
            "Like sheet: the comment field is focused, has a counter, and the button says what you're sending; rose option shows how many are left and turns off at 0",
            "Couples and groups: every name, age and pronoun is shown and read; nothing assumes one person",
            "Preferences: age range, distance, a little outside, looking for, locked filters shown with a lock, live count on the button (also announced)",
            "Mode switch changes the accent and the deck's name (Date / Friends / Network)",
          ]}
        />
      </Section>
      <Section id="dt-6a-pieces" title="Pieces" badge="6a" note="The building blocks on their own.">
        <Gallery units={units} voice={voice} />
      </Section>
      <Dating6b units={units} />
      <Dating6c />
    </>
  );
}
