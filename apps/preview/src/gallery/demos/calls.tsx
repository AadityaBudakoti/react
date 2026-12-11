/** Gallery demos: calls from @aadi-ui/social (batch 4c). People and calls are simulated. */
import { useEffect, useMemo, useState } from "react";
import { useMotionValue } from "motion/react";
import { useToast } from "@aadi-ui/react";
import {
  AudioRouteButton,
  Avatar,
  CallActionButton,
  CallControlButton,
  CallControlsTray,
  CallHistoryList,
  CallNotice,
  CallStatus,
  ConnectionQuality,
  GroupCallGrid,
  IncomingCallScreen,
  OngoingCallPill,
  SpeakingRing,
  VideoCallScreen,
  VoiceCallScreen,
  type AudioRoute,
  type CallLogEntry,
  type CallParticipant,
  type CallState,
  type ConnectionLevel,
  type SocialPerson,
} from "@aadi-ui/social";
import { CamScene } from "../../CallsDemo";
import { me, people } from "../../social-model";



const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 } as const;
const col = { display: "grid", gap: 10 } as const;
const screen = { position: "absolute", inset: 0, overflow: "hidden", background: "#000" } as const;
const p = (k: string) => people[k] as SocialPerson;

/** A believable talking level without a microphone (0–1). */
function useFakeVoice(on = true) {
  const mv = useMotionValue(0);
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      mv.set(Math.sin(t * 0.7) > -0.2 ? Math.max(0, 0.35 + 0.35 * Math.sin(t * 9) * Math.sin(t * 2.3)) : 0);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [on, mv]);
  return mv;
}

export function CallControlsDemo() {
  const [muted, setMuted] = useState(true);
  const [camOff, setCamOff] = useState(false);
  const [route, setRoute] = useState<AudioRoute>("phone");
  const [route2, setRoute2] = useState<AudioRoute>("bluetooth");
  return (
    <div style={{ ...col, gap: 22 }}>
      <CallControlsTray layout="row" label="Call controls">
        <CallControlButton icon="mic" activeIcon="micOff" label="Mute" active={muted} onClick={() => setMuted(!muted)} />
        <CallControlButton icon="video" activeIcon="videoOff" label="Camera off" active={camOff} onClick={() => setCamOff(!camOff)} />
        <AudioRouteButton value={route} onValueChange={setRoute} available={["phone", "speaker"]} contained={false} />
        <AudioRouteButton value={route2} onValueChange={setRoute2} available={["phone", "speaker", "headphones", "bluetooth"]} names={{ bluetooth: "Car audio" }} contained={false} />
        <CallControlButton icon="video" label="Camera" unavailable="Camera access is off. Turn it on in Settings." />
      </CallControlsTray>
      <div style={{ ...row, justifyContent: "center", gap: 22 }}>
        <CallActionButton kind="decline" onClick={() => undefined} />
        <CallActionButton kind="accept" onClick={() => undefined} />
        <CallActionButton kind="acceptVideo" onClick={() => undefined} />
        <CallActionButton kind="end" onClick={() => undefined} />
      </div>
    </div>
  );
}

export function CallStatusDemo() {
  const [startedAt] = useState(() => Date.now() - 3723e3);
  const levels: ConnectionLevel[] = ["good", "fair", "poor", "lost"];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 26, width: "100%" }}>
      <div style={col}>
        {(["outgoing", "ringing", "connecting", "reconnecting", "onHold"] as CallState[]).map((s) => <CallStatus key={s} state={s} />)}
        <CallStatus state="active" startedAt={startedAt} />
        <CallStatus state="ended" endReason="busy" />
      </div>
      <div style={col}>
        {levels.map((l) => <ConnectionQuality key={l} level={l} showLabel />)}
        <CallNotice tone="warning" action={{ label: "Audio only", onPress: () => undefined }}>Poor connection</CallNotice>
        <CallNotice icon="screenShare" action={{ label: "Stop", onPress: () => undefined }}>You’re sharing your screen</CallNotice>
      </div>
    </div>
  );
}

export function SpeakingRingDemo() {
  const [lvl, setLvl] = useState(0.4);
  const talking = useFakeVoice();
  return (
    <div style={{ ...col, justifyItems: "center", gap: 20 }}>
      <div style={{ ...row, gap: 34 }}>
        <SpeakingRing level={lvl} size={72}><Avatar person={p("noor")} size={72} /></SpeakingRing>
        <SpeakingRing level={talking} size={72}><Avatar person={p("theo")} size={72} /></SpeakingRing>
      </div>
      <label style={{ ...row, fontSize: 14 }}>
        Level
        <input type="range" min={0} max={1} step={0.01} value={lvl} onChange={(e) => setLvl(+e.target.value)} />
      </label>
    </div>
  );
}

export function IncomingCallDemo() {
  const { toast } = useToast();
  const [slide, setSlide] = useState(false);
  const [n, setN] = useState(0);
  return (
    <div style={screen}>
      <IncomingCallScreen
        key={`${n}${slide}`}
        caller={p("ava")}
        kind="video"
        subtitle="Moments Video"
        answerStyle={slide ? "slide" : "buttons"}
        quickReplies={["Can’t talk right now.", "I’m on my way.", "Can I call you later?"]}
        onMessage={(t) => toast({ title: t ? `Sent: “${t}”` : "Compose a message" })}
        reminders={["In 1 hour", "When I leave"]}
        onRemind={(o) => toast({ title: `Reminder set: ${o}` })}
        onDecline={() => { toast({ title: "Declined" }); setN((x) => x + 1); }}
        onAccept={() => { toast({ title: "Connected" }); setSlide((s) => !s); }}
      />
    </div>
  );
}

export function VoiceCallDemo() {
  const [state, setState] = useState<CallState>("ringing");
  const [startedAt, setStartedAt] = useState<number | undefined>();
  const [muted, setMuted] = useState(false);
  const [route, setRoute] = useState<AudioRoute>("phone");
  const level = useFakeVoice(state === "active");
  useEffect(() => {
    if (state !== "ringing") return;
    const t = setTimeout(() => { setState("active"); setStartedAt(Date.now()); }, 2200);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <div style={screen}>
      <VoiceCallScreen
        peer={p("theo")}
        state={state}
        startedAt={startedAt}
        endReason={state === "ended" ? "hungUp" : undefined}
        detail={state === "active" ? undefined : "Mobile"}
        muted={muted}
        onMutedChange={setMuted}
        route={route}
        onRouteChange={setRoute}
        routes={["phone", "speaker", "bluetooth"]}
        routeNames={{ phone: "iPhone", bluetooth: "Car audio" }}
        quality={state === "active" ? "good" : undefined}
        peerLevel={level}
        onEnd={() => setState("ended")}
        onRedial={() => setState("ringing")}
        onClose={() => setState("ringing")}
        onDigit={() => undefined}
      />
    </div>
  );
}

export function VideoCallDemo() {
  const [cam, setCam] = useState(true);
  const [muted, setMuted] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [route, setRoute] = useState<AudioRoute>("speaker");
  const [startedAt] = useState(() => Date.now() - 4 * 60e3 - 12e3);
  return (
    <div style={screen}>
      <VideoCallScreen
        peer={p("theo")}
        self={me}
        state="active"
        startedAt={startedAt}
        remote={<CamScene person={p("theo")} seed={5} />}
        local={<CamScene person={me} seed={8} />}
        cameraOn={cam}
        onCameraChange={setCam}
        muted={muted}
        onMutedChange={setMuted}
        onFlip={() => undefined}
        screenSharing={sharing}
        onScreenShareChange={setSharing}
        route={route}
        onRouteChange={setRoute}
        routes={["phone", "speaker", "headphones", "bluetooth"]}
        quality="good"
        onEnd={() => undefined}
      />
    </div>
  );
}

export function GroupCallDemo() {
  const [count, setCount] = useState(6);
  const [muted, setMuted] = useState(true);
  const [cam, setCam] = useState(true);
  const [route, setRoute] = useState<AudioRoute>("speaker");
  const [startedAt] = useState(() => Date.now() - 18 * 60e3);
  const lvl = useFakeVoice();
  const parts: CallParticipant[] = useMemo(() => {
    const others = ["mira", "theo", "ananya", "lucas", "noor", "kenji", "ava", "sam", "lena", "omar"].map(p).slice(0, count - 1);
    return [
      { person: me, self: true, muted, cameraOn: cam, video: <CamScene person={me} seed={8} /> },
      ...others.map((o, i) => ({ person: o, muted: i % 4 === 2, cameraOn: i % 3 !== 1, handRaised: i === 3, video: <CamScene person={o} seed={i + 2} />, level: i === 0 ? lvl : undefined })),
    ];
  }, [count, muted, cam, lvl]);
  return (
    <div style={screen}>
      <VideoCallScreen
        peer={p("mira")}
        self={me}
        title={`Weekend crew · ${count}`}
        state="active"
        startedAt={startedAt}
        stage={<GroupCallGrid participants={parts} activeSpeakerId="mira" onShowAll={() => setCount((c) => (c >= 11 ? 2 : c + 3))} />}
        cameraOn={cam}
        onCameraChange={setCam}
        muted={muted}
        onMutedChange={setMuted}
        route={route}
        onRouteChange={setRoute}
        onEnd={() => setCount((c) => (c >= 11 ? 2 : c + 3))}
        quality="good"
      />
    </div>
  );
}

export function OngoingCallDemo() {
  const [startedAt] = useState(() => Date.now() - 3 * 60e3);
  return (
    <div style={{ ...col, width: "min(420px, 100%)" }}>
      <OngoingCallPill name="Theo Park" startedAt={startedAt} onReturn={() => undefined} />
      <OngoingCallPill name="Maximiliana Alexandra Featherstonehaugh" startedAt={startedAt - 3600e3} muted onReturn={() => undefined} />
      <div style={row}>
        <OngoingCallPill name="Mira" variant="pill" startedAt={startedAt + 60e3} onReturn={() => undefined} />
        <OngoingCallPill name="Mira" variant="pill" state="reconnecting" onReturn={() => undefined} />
      </div>
    </div>
  );
}

export function CallHistoryDemo() {
  const { toast } = useToast();
  const [now] = useState(() => Date.now());
  const H = 3600e3;
  const items: CallLogEntry[] = [
    { id: "c1", person: p("mira"), direction: "missed", kind: "video", at: now - 0.4 * H, count: 2 },
    { id: "c2", person: p("theo"), direction: "outgoing", kind: "audio", at: now - 2 * H, duration: 754 },
    { id: "c3", person: p("ananya"), group: [p("lucas"), p("noor")], direction: "incoming", kind: "video", at: now - 26 * H, duration: 3725 },
    { id: "c5", person: p("kenji"), direction: "declined", kind: "audio", at: now - 3 * 24 * H },
    { id: "c6", person: p("lena"), direction: "missed", kind: "audio", at: now - 5 * 24 * H },
    { id: "c7", person: p("omar"), direction: "outgoing", kind: "video", at: now - 12 * 24 * H, duration: 1312 },
  ];
  return (
    <div style={{ position: "absolute", inset: 0, overflowY: "auto", background: "var(--lk-bg)", paddingTop: 12 }}>
      <CallHistoryList items={items} now={now} onCall={(e) => toast({ title: `Calling ${e.person.name}…` })} onInfo={(e) => toast({ title: e.person.name })} />
    </div>
  );
}
