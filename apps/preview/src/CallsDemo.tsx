/**
 * Demo only: batch 4c (calls + 3D showpieces). People and calls are made up and
 * simulated; no audio or video leaves the page. "Use my camera / microphone"
 * shows the optional MediaStream props with your own devices, locally.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMotionValue } from "motion/react";
import { useToast } from "@aadi-ui/react";
import {
  AudioRouteButton,
  CallActionButton,
  CallControlButton,
  CallHistoryList,
  CallNotice,
  CallStatus,
  ConnectionQuality,
  FeedTabs,
  GroupCallGrid,
  Icon,
  IncomingCallScreen,
  LargeTitleBar,
  OngoingCallPill,
  SpeakingRing,
  Avatar,
  VideoCallScreen,
  VoiceCallScreen,
  useAudioLevel,
  type AudioRoute,
  type CallEndReason,
  type CallKind,
  type CallLogEntry,
  type CallParticipant,
  type CallState,
  type ConnectionLevel,
  type SocialPerson,
} from "@aadi-ui/social";
import { GlassTabBar3D, ProfileCard3D, ReactionBurst3D } from "@aadi-ui/react-three";
import { face } from "@photos";
import { me, people } from "./social-model";
import { Phone } from "./SocialDemo";
import { Section, Checks } from "./pv-ui";
import "./social-demo.css";
import "./calls-demo.css";

const P = people as Record<string, SocialPerson>;
const p = (k: string) => P[k]!;
const NOWISH = () => Date.now();
const longName: SocialPerson = { id: "long", name: "Maximiliana Alexandra Featherstonehaugh-Wolfeschlegel", handle: "maxi.f", color: "#5856d6", avatar: face("maxi") };

/* ---------------------------------------------------------------- generated "camera" scene */
export function CamScene({ person, seed = 1, still }: { person: SocialPerson; seed?: number; still?: boolean }) {
  const hue = (seed * 47) % 360;
  const tones = ["#f1c7a5", "#d9a47c", "#b97c55", "#8d5a3b", "#e8b896", "#6b4429"];
  const hair = ["#2a1d16", "#5a3b22", "#121212", "#7a4b2a", "#3b2a20"];
  const k = person.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <span className="cd-cam" data-still={still || undefined} style={{ ["--room" as string]: `hsl(${hue} 30% 72%)`, ["--room2" as string]: `hsl(${(hue + 40) % 360} 35% 52%)`, ["--shirt" as string]: person.color ?? "#888", ["--skin" as string]: tones[k % tones.length], ["--hair" as string]: hair[k % hair.length] }}>
      <svg viewBox="0 0 100 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <rect x="8" y="14" width="26" height="34" rx="2" fill="rgb(255 255 255 / 0.35)" />
        <rect x="70" y="30" width="18" height="60" rx="2" fill="rgb(0 0 0 / 0.08)" />
        <g className="cd-cam__body">
          <ellipse cx="50" cy="168" rx="44" ry="46" fill="var(--shirt)" />
          <rect x="44" y="104" width="12" height="16" rx="5" fill="color-mix(in srgb, var(--skin) 85%, #000)" />
          <ellipse cx="50" cy="88" rx="19" ry="23" fill="var(--skin)" />
          <path d="M31 84 Q32 60 50 60 Q68 60 69 84 Q66 70 50 69 Q36 70 31 84Z" fill="var(--hair)" />
        </g>
      </svg>
    </span>
  );
}

/* ---------------------------------------------------------------- recents data */
const H = 3600e3;
function makeLog(now: number): CallLogEntry[] {
  return [
    { id: "c1", person: p("mira"), direction: "missed", kind: "video", at: now - 0.4 * H, count: 2 },
    { id: "c2", person: p("theo"), direction: "outgoing", kind: "audio", at: now - 2 * H, duration: 754 },
    { id: "c3", person: p("ananya"), group: [p("lucas"), p("noor")], direction: "incoming", kind: "video", at: now - 26 * H, duration: 3725 },
    { id: "c4", person: longName, direction: "incoming", kind: "audio", at: now - 30 * H, duration: 61 },
    { id: "c5", person: p("kenji"), direction: "declined", kind: "audio", at: now - 3 * 24 * H },
    { id: "c6", person: p("lena"), direction: "missed", kind: "audio", at: now - 5 * 24 * H },
    { id: "c7", person: p("omar"), direction: "outgoing", kind: "video", at: now - 12 * 24 * H, duration: 1312 },
  ];
}

/* ---------------------------------------------------------------- phone app (recents + calls) */
type Sim = "connect" | "busy" | "noAnswer";
interface Call {
  peer: SocialPerson;
  kind: CallKind;
  state: CallState;
  startedAt?: number;
  endReason?: CallEndReason;
  incoming?: boolean;
}

function PhoneApp({ ring, lockScreen, sim, onRingHandled }: { ring: number; lockScreen: boolean; sim: Sim; onRingHandled: () => void }) {
  const { toast } = useToast();
  const [log, setLog] = useState<CallLogEntry[]>(() => makeLog(NOWISH()));
  const [filter, setFilter] = useState("all");
  const [incoming, setIncoming] = useState<SocialPerson | null>(null);
  const [call, setCall] = useState<Call | null>(null);
  const [minimised, setMinimised] = useState(false);
  const [muted, setMuted] = useState(false);
  const [route, setRoute] = useState<AudioRoute>("phone");
  const [cam, setCam] = useState(true);
  const scroller = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const level = useFakeVoice(call?.state === "active" && !minimised);

  useEffect(() => {
    if (!ring) return;
    setIncoming(p("ava"));
    onRingHandled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ring]);

  const start = (peer: SocialPerson, kind: CallKind) => {
    timers.current.forEach(clearTimeout);
    setMuted(false);
    setRoute("phone");
    setMinimised(false);
    setCall({ peer, kind, state: "outgoing" });
    later(1200, () => setCall((c) => c && { ...c, state: "ringing" }));
    later(3000, () => {
      if (sim === "connect") setCall((c) => c && { ...c, state: "active", startedAt: Date.now() });
      else setCall((c) => c && { ...c, state: "ended", endReason: sim });
    });
  };
  const end = (reason: CallEndReason = "hungUp") => {
    timers.current.forEach(clearTimeout);
    setCall((c) => {
      if (!c) return c;
      const dur = c.startedAt ? Math.round((Date.now() - c.startedAt) / 1000) : undefined;
      setLog((l) => [{ id: `n${Date.now()}`, person: c.peer, direction: c.incoming ? "incoming" : "outgoing", kind: c.kind, at: Date.now(), duration: dur }, ...l]);
      return { ...c, state: "ended", endReason: reason };
    });
    setMinimised(false);
    later(1600, () => setCall((c) => (c?.state === "ended" && (reason === "hungUp" || reason === "remoteHungUp") ? null : c)));
  };

  const shown = filter === "missed" ? log.filter((e) => e.direction === "missed") : log;
  return (
    <div className="sd-app cd-phoneapp">
      <div ref={scroller} className="sd-scroll" data-pill={call && minimised ? "" : undefined}>
        {call && minimised && (
          <div className="cd-pillslot">
            <OngoingCallPill name={call.peer.name} startedAt={call.startedAt} state={call.state} kind={call.kind} muted={muted} onReturn={() => setMinimised(false)} />
          </div>
        )}
        <LargeTitleBar
          title="Recents"
          scrollRef={scroller}
          accessory={<FeedTabs tabs={[{ id: "all", label: "All" }, { id: "missed", label: "Missed" }]} value={filter} onValueChange={setFilter} variant="underline" aria-label="Show calls" />}
        />
        <CallHistoryList
          items={shown}
          onCall={(e) => start(e.person, e.kind)}
          onInfo={(e) => toast({ title: `${e.person.name}`, description: "Contact details would open here." })}
          emptyText={filter === "missed" ? "No missed calls" : "No recent calls"}
        />
      </div>
      {incoming && (
        <IncomingCallScreen
          caller={incoming}
          kind="video"
          subtitle="Moments Video"
          answerStyle={lockScreen ? "slide" : "buttons"}
          quickReplies={["Can’t talk right now.", "I’m on my way.", "Can I call you later?"]}
          onMessage={(t) => {
            setIncoming(null);
            toast({ title: t ? `Sent: “${t}”` : "Compose a message" });
          }}
          reminders={["In 1 hour", "When I leave"]}
          onRemind={(o) => {
            setIncoming(null);
            toast({ title: `Reminder set: ${o}` });
          }}
          onDecline={() => {
            setLog((l) => [{ id: `d${Date.now()}`, person: incoming, direction: "declined", kind: "video", at: Date.now() }, ...l]);
            setIncoming(null);
          }}
          onAccept={() => {
            setIncoming(null);
            setCall({ peer: incoming, kind: "video", state: "connecting", incoming: true });
            later(900, () => setCall((c) => c && { ...c, state: "active", startedAt: Date.now() }));
          }}
        />
      )}
      {call && !minimised && call.kind === "audio" && (
        <VoiceCallScreen
          peer={call.peer}
          state={call.state}
          startedAt={call.startedAt}
          endReason={call.endReason}
          detail={call.state === "active" ? undefined : "Mobile"}
          muted={muted}
          onMutedChange={setMuted}
          route={route}
          onRouteChange={setRoute}
          routes={["phone", "speaker", "bluetooth"]}
          routeNames={{ phone: "iPhone", bluetooth: "Car audio" }}
          quality={call.state === "active" ? "good" : undefined}
          peerLevel={level}
          onEnd={() => end()}
          onVideo={() => setCall((c) => c && { ...c, kind: "video" })}
          onAddPerson={() => toast({ title: "Add someone: a contact picker would open." })}
          onDigit={() => undefined}
          onMinimize={() => setMinimised(true)}
          onRedial={() => start(call.peer, call.kind)}
          onClose={() => setCall(null)}
        />
      )}
      {call && !minimised && call.kind === "video" && (
        <VideoCallScreen
          peer={call.peer}
          self={me}
          state={call.state}
          startedAt={call.startedAt}
          endReason={call.endReason}
          remote={<CamScene person={call.peer} seed={3} />}
          local={<CamScene person={me} seed={8} />}
          cameraOn={cam}
          onCameraChange={setCam}
          muted={muted}
          onMutedChange={setMuted}
          route={route}
          onRouteChange={setRoute}
          onFlip={() => toast({ title: "Camera flipped" })}
          onEnd={() => end()}
          onMinimize={() => setMinimised(true)}
          quality="good"
        />
      )}
    </div>
  );
}

/** A believable talking level without a microphone. */
function useFakeVoice(on: boolean) {
  const mv = useMotionValue(0);
  useEffect(() => {
    if (!on) {
      mv.set(0);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      const talking = Math.sin(t * 0.7) > -0.2; // pauses between phrases
      const v = talking ? Math.max(0, 0.35 + 0.35 * Math.sin(t * 9) * Math.sin(t * 2.3) + 0.2 * Math.sin(t * 17)) : 0;
      mv.set(v);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [on, mv]);
  return mv;
}

/* ---------------------------------------------------------------- video phone */
interface VideoSim {
  remoteOff: boolean;
  reconnecting: boolean;
  quality: ConnectionLevel;
  remoteMuted: boolean;
  camDenied: boolean;
}
function VideoPhone({ sim, localStream }: { sim: VideoSim; localStream: MediaStream | null }) {
  const { toast } = useToast();
  const [state, setState] = useState<CallState>("active");
  const [startedAt, setStartedAt] = useState(() => Date.now() - 4 * 60e3 - 12e3);
  const [cam, setCam] = useState(true);
  const [muted, setMuted] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [route, setRoute] = useState<AudioRoute>("speaker");
  const [front, setFront] = useState(true);
  const peer = p("theo");
  return (
    <div className="sd-app">
      <VideoCallScreen
        peer={peer}
        self={me}
        state={sim.reconnecting && state === "active" ? "reconnecting" : state}
        startedAt={startedAt}
        remote={<CamScene person={peer} seed={5} />}
        local={<CamScene person={me} seed={front ? 8 : 11} />}
        localStream={localStream}
        cameraOn={cam && !sim.camDenied}
        onCameraChange={setCam}
        cameraUnavailable={sim.camDenied ? "Camera access is off. Turn it on in Settings." : undefined}
        muted={muted}
        onMutedChange={setMuted}
        remoteCameraOff={sim.remoteOff}
        remoteMuted={sim.remoteMuted}
        onFlip={() => setFront((f) => !f)}
        screenSharing={sharing}
        onScreenShareChange={setSharing}
        route={route}
        onRouteChange={setRoute}
        routes={["phone", "speaker", "headphones", "bluetooth"]}
        routeNames={{ bluetooth: "Studio buds" }}
        quality={sim.quality}
        onAudioOnly={() => {
          setCam(false);
          toast({ title: "Video paused to save your connection" });
        }}
        onEnd={() => {
          setState("ended");
          window.setTimeout(() => {
            setState("active");
            setStartedAt(Date.now());
          }, 2500);
        }}
        onMinimize={() => toast({ title: "Minimised: the call continues in a pill (see the first phone)." })}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- group phone */
const groupPeople = ["mira", "theo", "ananya", "lucas", "noor", "kenji", "ava", "sam", "lena", "omar"].map(p);
function GroupPhone({ count }: { count: number }) {
  const { toast } = useToast();
  const [speaker, setSpeaker] = useState(1);
  const [muted, setMuted] = useState(true);
  const [cam, setCam] = useState(true);
  const [route, setRoute] = useState<AudioRoute>("speaker");
  const lvl = useFakeVoice(true);
  useEffect(() => {
    const t = window.setInterval(() => setSpeaker((s) => (s + 1 + Math.floor(Math.random() * 3)) % Math.max(1, count - 1)), 3200);
    return () => window.clearInterval(t);
  }, [count]);
  const parts: CallParticipant[] = useMemo(() => {
    const others = groupPeople.slice(0, Math.max(0, count - 1)).concat(count > 11 ? Array.from({ length: count - 11 }, (_, i) => ({ id: `x${i}`, name: `Guest ${i + 1}`, color: `hsl(${(i * 53) % 360} 55% 45%)` })) : []);
    return [
      { person: me, self: true, muted, cameraOn: cam, video: <CamScene person={me} seed={8} /> },
      ...others.map((o, i) => ({
        person: o,
        muted: i % 4 === 2,
        cameraOn: i % 3 !== 1,
        handRaised: i === 3,
        connecting: i === count - 2 && count > 4,
        video: <CamScene person={o} seed={i + 2} />,
      })),
    ];
  }, [count, muted, cam]);
  // Only unmuted people can be the active speaker.
  const talkers = parts.filter((x) => !x.self && !x.muted && !x.connecting);
  const active = talkers[speaker % Math.max(1, talkers.length)]?.person.id;
  const withLevel = parts.map((x) => (x.person.id === active ? { ...x, level: lvl } : x));
  return (
    <div className="sd-app">
      <VideoCallScreen
        peer={p("mira")}
        self={me}
        title={`Weekend crew · ${count}`}
        state="active"
        startedAt={useMemo(() => Date.now() - 18 * 60e3, [])}
        stage={<GroupCallGrid participants={withLevel} activeSpeakerId={active} onShowAll={() => toast({ title: `All ${count} people would be listed here.` })} onTilePress={(x) => toast({ title: `Pinned ${x.self ? "yourself" : x.person.name}` })} />}
        cameraOn={cam}
        onCameraChange={setCam}
        muted={muted}
        onMutedChange={setMuted}
        route={route}
        onRouteChange={setRoute}
        onEnd={() => toast({ title: "Left the call (demo keeps it open)" })}
        quality="good"
      />
    </div>
  );
}

/* ---------------------------------------------------------------- pieces */
function Pieces({ mic, onMic }: { mic: MediaStream | null; onMic: () => void }) {
  const [muted, setMuted] = useState(true);
  const [camOff, setCamOff] = useState(false);
  const [route, setRoute] = useState<AudioRoute>("phone");
  const [route2, setRoute2] = useState<AudioRoute>("bluetooth");
  const [lvl, setLvl] = useState(0.4);
  const micLevel = useAudioLevel(mic);
  const [states] = useState(() => Date.now() - 3723e3);
  return (
    <div className="sd-gallery">
      <div className="sd-card cd-dark">
        <h3>Controls</h3>
        <p>Off is frosted, on is solid white. Unavailable stays focusable and says why.</p>
        <div className="cd-row">
          <CallControlButton icon="mic" activeIcon="micOff" label="Mute" active={muted} onClick={() => setMuted(!muted)} />
          <CallControlButton icon="video" activeIcon="videoOff" label="Camera off" active={camOff} onClick={() => setCamOff(!camOff)} />
          <CallControlButton icon="video" label="Camera" unavailable="Camera access is off. Turn it on in Settings." />
        </div>
        <div className="cd-row">
          <AudioRouteButton value={route} onValueChange={setRoute} available={["phone", "speaker"]} contained={false} />
          <AudioRouteButton value={route2} onValueChange={setRoute2} available={["phone", "speaker", "headphones", "bluetooth"]} names={{ bluetooth: "Car audio" }} contained={false} />
          <CallControlButton icon="keypad" label="Keypad" />
        </div>
      </div>
      <div className="sd-card cd-dark">
        <h3>Accept, decline, end</h3>
        <p>Colours are fills; glyphs are white at 4.5:1 or better.</p>
        <div className="cd-row">
          <CallActionButton kind="decline" onClick={() => undefined} />
          <CallActionButton kind="accept" onClick={() => undefined} />
          <CallActionButton kind="acceptVideo" onClick={() => undefined} />
          <CallActionButton kind="end" onClick={() => undefined} />
        </div>
      </div>
      <div className="sd-card cd-dark">
        <h3>Status and timer</h3>
        <p>State changes are announced; the clock ticks silently. Over an hour: h:mm:ss.</p>
        <div className="sd-col cd-status">
          {(["outgoing", "ringing", "connecting", "reconnecting", "onHold"] as CallState[]).map((s) => (
            <CallStatus key={s} state={s} />
          ))}
          <CallStatus state="active" startedAt={states} />
          <CallStatus state="ended" endReason="busy" />
          <CallStatus state="ended" endReason="noAnswer" />
        </div>
      </div>
      <div className="sd-card cd-dark">
        <h3>Connection</h3>
        <p>Bars plus words; the banner offers a fix.</p>
        <div className="sd-col">
          {(["good", "fair", "poor", "lost"] as ConnectionLevel[]).map((l) => (
            <ConnectionQuality key={l} level={l} showLabel />
          ))}
          <CallNotice tone="warning" action={{ label: "Audio only", onPress: () => undefined }}>Poor connection</CallNotice>
          <CallNotice icon="screenShare" action={{ label: "Stop", onPress: () => undefined }}>You’re sharing your screen</CallNotice>
        </div>
      </div>
      <div className="sd-card cd-dark">
        <h3>Speaking ring</h3>
        <p>Follows a level (0–1) or a live MediaStream. Your microphone stays on this page.</p>
        <div className="cd-row">
          <SpeakingRing level={lvl} size={64}>
            <Avatar person={p("noor")} size={64} />
          </SpeakingRing>
          <SpeakingRing level={micLevel} size={64}>
            <Avatar person={me} size={64} />
          </SpeakingRing>
        </div>
        <label className="cd-range">
          Level <input type="range" min={0} max={1} step={0.01} value={lvl} onChange={(e) => setLvl(+e.target.value)} />
        </label>
        <button type="button" className="cd-btn" onClick={onMic}>
          {mic ? "Stop my microphone" : "Use my microphone"}
        </button>
      </div>
      <div className="sd-card">
        <h3>Return to call</h3>
        <p>Bar and compact pill. Muted shows a mic-off glyph; the waveform stops.</p>
        <div className="sd-col">
          <OngoingCallPill name="Theo Park" startedAt={states + 3600e3 - 40e3} onReturn={() => undefined} />
          <OngoingCallPill name={longName.name} startedAt={states + 3600e3} muted onReturn={() => undefined} />
          <div className="cd-row">
            <OngoingCallPill name="Mira" variant="pill" startedAt={states + 3600e3 - 125e3} onReturn={() => undefined} />
            <OngoingCallPill name="Mira" variant="pill" state="reconnecting" onReturn={() => undefined} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- 3D */
const tabs = [
  { id: "home", label: "Home", icon: <Icon name="home" size={24} />, activeIcon: <Icon name="home" filled size={24} /> },
  { id: "search", label: "Search", icon: <Icon name="search" size={24} />, activeIcon: <Icon name="search" filled size={24} /> },
  { id: "calls", label: "Calls", icon: <Icon name="phone" size={24} />, activeIcon: <Icon name="phone" filled size={24} />, badge: 2 },
  { id: "inbox", label: "Inbox", icon: <Icon name="send" size={24} />, activeIcon: <Icon name="send" filled size={24} />, badge: true as const },
  { id: "me", label: "Profile", icon: <Icon name="user" size={24} /> },
];
const reactions = [
  { e: "❤️", l: "Love" },
  { e: "😂", l: "Haha" },
  { e: "🔥", l: "Fire" },
  { e: "👏", l: "Applause" },
  { e: "😮", l: "Wow" },
];

function ThreeD() {
  const [tab, setTab] = useState("home");
  const [mode, setMode] = useState("…");
  const [burst, setBurst] = useState<{ n: number; e: string; x?: number; y?: number }>({ n: 0, e: "❤️" });
  const [said, setSaid] = useState("");
  const [flipped, setFlipped] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const fire = useCallback((e: string, l: string, x?: number, y?: number) => {
    setBurst((b) => ({ n: b.n + 1, e, x, y }));
    setSaid(`${l} sent`);
  }, []);
  return (
    <>
      <Section id="cd-glass" title="Glass tab bar" badge="4c · 3D" note="Apple-style glass: a thin smoked bar with a soft, lighter capsule on the selected tab. Press and drag the capsule (or anywhere on the bar): it lifts into a clear lens that follows your finger, then settles on the nearest tab. WebGL off or Reduce Transparency → CSS bar with the same draggable pill.">
        <GlassTabBar3D items={tabs} value={tab} onValueChange={setTab} onModeChange={setMode} height={260} />
        <p className="cd-note">Mode: <strong>{mode}</strong>. Selected: {tabs.find((t) => t.id === tab)!.label}.</p>
        <Checks
          items={[
            "Glass lines up with the DOM buttons by measuring them (resize, labels, RTL, font load)",
            "Keyboard and screen readers use the normal buttons: aria-current, badges read as “2 new”",
            "Drag to select: the lens lifts (slightly larger, clear, bends light at the rim), the tab under it previews, release picks the nearest; a short move is still a tap",
            "Keyboard: ← → Home End move between tabs; after a drag, focus lands on the chosen tab",
            "No wobble or stretch: it follows the finger closely and settles with a soft spring; Reduce Motion skips the settle",
            "Reduce Transparency, WebGL off or a lost GPU context → solid/CSS bar, no blank area",
            "CSS backdrop is visible until the first 3D frame, so nothing flashes",
            "Off-screen or hidden tab: rendering stops; low-power devices get fewer segments and a lower pixel ratio",
            "Reflections come from a generated studio environment (no HDR download, works offline)",
          ]}
        />
      </Section>
      <Section id="cd-burst" title="Reaction burst" badge="4c · 3D" note="Tap a reaction, or tap anywhere in the box to burst from that point. Glyphs fly toward you, tumble and fall. The canvas only exists while a burst plays.">
        <div
          ref={area}
          className="cd-burstbox"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            const r = e.currentTarget.getBoundingClientRect();
            fire(burst.e, reactions.find((x) => x.e === burst.e)!.l, e.clientX - r.left, e.clientY - r.top);
          }}
        >
          <ReactionBurst3D trigger={burst.n} emoji={burst.e} x={burst.x} y={burst.y} />
          <div className="cd-reacts" role="group" aria-label="Reactions">
            {reactions.map((r) => (
              <button key={r.e} type="button" className="cd-react" aria-label={r.l} onClick={(ev) => {
                const box = area.current!.getBoundingClientRect();
                const b = ev.currentTarget.getBoundingClientRect();
                fire(r.e, r.l, b.left + b.width / 2 - box.left, b.top - box.top);
              }}>
                <span aria-hidden="true">{r.e}</span>
              </button>
            ))}
          </div>
          <span className="lk-sr-only" aria-live="polite">{said}</span>
        </div>
        <Checks
          items={[
            "Up to four bursts overlap; older ones finish, newer ones never cancel them",
            "28 particles on desktop, 16 on phones and low-power devices",
            "Same burst looks the same on re-render (seeded), so React updates don't make it jump",
            "Reduce Motion: one glyph fades in and out. No WebGL: a 2D burst",
            "Pointer-transparent and hidden from screen readers; the reaction itself is announced",
            "GPU context is released when the burst ends (no idle canvas holding memory)",
          ]}
        />
      </Section>
      <Section id="cd-card" title="3D profile card" badge="4c · 3D" note="Move the pointer over it to tilt (mouse only). Click, swipe sideways (touch), or use the button to flip. The print is unlit, so text keeps its contrast; only a faint sheen moves with the tilt.">
        <div className="cd-cards">
          <ProfileCard3D
            person={{ ...p("mira"), name: "Mira Holt", handle: "@mira.holt" }}
            stats={[{ label: "Posts", value: 1284 }, { label: "Followers", value: 128_440 }, { label: "Following", value: 312 }]}
            bio="Illustrator and weekend climber. Drawing one small city a day until I run out of cities. Prints and commissions open in spring."
            details={[{ label: "Joined", value: "March 2021" }, { label: "Based in", value: "Lisbon" }, { label: "Link", value: "mira.example" }]}
            palette="dusk"
            flipped={flipped}
            onFlippedChange={setFlipped}
          />
          <ProfileCard3D
            person={{ ...longName, handle: "@maximiliana.alexandra.featherstonehaugh" }}
            stats={[{ label: "Posts", value: 0 }, { label: "Followers", value: 2_400_000_000 }, { label: "Following", value: 1 }]}
            bio={"A very long bio with a supercalifragilisticexpialidociouslylongwordthatneverbreaks and many more words that keep going far beyond what the card can fit on its back so it has to stop somewhere sensible with an ellipsis."}
            details={[{ label: "Joined", value: "January 2009" }]}
            palette="sea"
          />
        </div>
        <Checks
          items={[
            "Text is real DOM under the canvas: screen readers read the name, stats in full (“128,440”), and the back when flipped",
            "Long names shrink to fit, then ellipsis; long words in the bio are broken; huge counts are compact (2.4B)",
            "Touch: no tilt (it would fight scrolling); a tap or a sideways swipe flips, vertical drags scroll",
            "Reduce Motion: no tilt, the flip is a cross-fade. No WebGL: a CSS 3D flip with the same layout",
            "Flip state is controllable (first card) or self-managed (second)",
            "Renders on demand: no frames while it's still; nothing at all off-screen",
            "Profile code is decorative and derived from the handle (not a scannable code)",
            "RTL: text, stats and the badge mirror on the card faces",
          ]}
        />
      </Section>
    </>
  );
}

/* ---------------------------------------------------------------- page */
export function CallsDemo() {
  const { toast } = useToast();
  const [ring, setRing] = useState(0);
  const [lock, setLock] = useState(false);
  const [sim, setSim] = useState<Sim>("connect");
  const [vs, setVs] = useState<VideoSim>({ remoteOff: false, reconnecting: false, quality: "good", remoteMuted: false, camDenied: false });
  const [count, setCount] = useState(5);
  const [cam, setCam] = useState<MediaStream | null>(null);
  const [mic, setMic] = useState<MediaStream | null>(null);
  const getMedia = async (kind: "video" | "audio") => {
    const cur = kind === "video" ? cam : mic;
    const set = kind === "video" ? setCam : setMic;
    if (cur) {
      cur.getTracks().forEach((t) => t.stop());
      set(null);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia(kind === "video" ? { video: { facingMode: "user" } } : { audio: true });
      set(s);
    } catch {
      toast({ title: `Couldn’t open your ${kind === "video" ? "camera" : "microphone"}`, description: "Permission was denied or no device was found. The demo keeps using generated scenes.", kind: "error" });
    }
  };
  useEffect(() => () => [cam, mic].forEach((s) => s?.getTracks().forEach((t) => t.stop())), [cam, mic]);

  return (
    <>
      <Section id="cd-calls" title="Calls" badge="4c" note="First phone: tap a recent to call (audio rings, then connects or fails as chosen below), minimise to see the green bar, or ring it to get an incoming video call. Second: a 1:1 video call (tap to hide controls, drag your preview to a corner). Third: a group call.">
        <div className="cd-sims">
          <fieldset>
            <legend>Phone 1</legend>
            <button type="button" className="cd-btn" onClick={() => setRing((r) => r + 1)}>Ring this phone</button>
            <label><input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} /> Lock screen (slide to answer)</label>
            <label>
              Outgoing calls
              <select value={sim} onChange={(e) => setSim(e.target.value as Sim)}>
                <option value="connect">connect</option>
                <option value="busy">are busy</option>
                <option value="noAnswer">aren’t answered</option>
              </select>
            </label>
          </fieldset>
          <fieldset>
            <legend>Phone 2</legend>
            <label><input type="checkbox" checked={vs.remoteOff} onChange={(e) => setVs({ ...vs, remoteOff: e.target.checked })} /> Theo’s camera off</label>
            <label><input type="checkbox" checked={vs.remoteMuted} onChange={(e) => setVs({ ...vs, remoteMuted: e.target.checked })} /> Theo muted</label>
            <label><input type="checkbox" checked={vs.reconnecting} onChange={(e) => setVs({ ...vs, reconnecting: e.target.checked })} /> Reconnecting</label>
            <label><input type="checkbox" checked={vs.camDenied} onChange={(e) => setVs({ ...vs, camDenied: e.target.checked })} /> Camera permission denied</label>
            <label>
              Connection
              <select value={vs.quality} onChange={(e) => setVs({ ...vs, quality: e.target.value as ConnectionLevel })}>
                <option value="good">good</option>
                <option value="fair">fair</option>
                <option value="poor">poor</option>
                <option value="lost">lost</option>
              </select>
            </label>
            <button type="button" className="cd-btn" onClick={() => void getMedia("video")}>{cam ? "Stop my camera" : "Use my camera"}</button>
          </fieldset>
          <fieldset>
            <legend>Phone 3</legend>
            <label className="cd-range">
              People: {count}
              <input type="range" min={1} max={14} value={count} onChange={(e) => setCount(+e.target.value)} />
            </label>
          </fieldset>
        </div>
        <div className="sd-stage">
          <Phone label="Phone app with recents and calls">
            <PhoneApp ring={ring} lockScreen={lock} sim={sim} onRingHandled={() => undefined} />
          </Phone>
          <Phone label="One-to-one video call" dark>
            <VideoPhone sim={vs} localStream={cam} />
          </Phone>
          <Phone label="Group video call" dark>
            <GroupPhone count={count} />
          </Phone>
        </div>
        <Checks
          items={[
            "UI only: no calling backend. Every screen takes optional MediaStreams (remote, local, per participant), so WebRTC plugs straight in",
            "Incoming: alertdialog, focus starts on Accept (or the slide knob); slide works by drag, and the knob is a button for keyboard/VoiceOver; Message and Remind Me open action sheets",
            "Outgoing: Calling… → Ringing… → time; Busy / No answer / Call failed offer Call again and Close",
            "Timer is aligned to the second, switches to h:mm:ss after an hour, renders nothing on the server (no hydration mismatch)",
            "Screen readers hear “Call connected”, “Reconnecting…”, “Call ended, 4 minutes 12 seconds” — not every tick",
            "Mute, camera, share are toggle buttons (aria-pressed); unavailable ones stay focusable with the reason",
            "Speaker toggles with only phone+speaker; with Bluetooth or headphones it opens a route sheet with a tick on the current device",
            "Video: controls hide after 4 s, but not while a control has keyboard focus; tap or any key brings them back; hidden controls are inert",
            "Keyboard: M mutes, V toggles the camera, ← → move through the controls, arrow keys move your preview between corners",
            "Preview drag snaps to the nearest corner, sits above the controls when they're showing, and mirrors in RTL",
            "Tap the preview to swap who's in the big view",
            "Remote camera off → their avatar on a blurred backdrop; reconnecting → frozen frame with a spinner",
            "Poor/lost connection banner with an Audio only fix; it can be dismissed and comes back if quality changes",
            "Group: 1 fills, 2 stack, then two columns; over 6 the last tile is “+N” and the active speaker is swapped in; you always stay visible",
            "Tiles read as “Noor Haddad, muted, hand raised, speaking”; long names ellipsize",
            "Minimise → green Return to call bar with live time; muted shows mic-off and the waveform stops",
            "Recents: missed in red (text colour, 4.5:1), grouped counts “(2)”, group calls show two avatars, Today/Yesterday/weekday/date",
            "Reduce Motion: no pulse, shimmer, waveform or spring; Reduce Transparency: solid controls and backdrops",
            "Your camera/microphone (optional) never leave the page; denied permission shows a toast and the demo carries on",
          ]}
        />
      </Section>
      <Section id="cd-pieces" title="Call controls on their own" badge="4c" note="The building blocks, for custom call screens.">
        <Pieces mic={mic} onMic={() => void getMedia("audio")} />
      </Section>
      <ThreeD />
    </>
  );
}

