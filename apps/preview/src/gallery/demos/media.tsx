/** Gallery demos: @lib/media (batch 7a). Audio, artwork and video are generated offline; names are made up. */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { LayoutGroup } from "motion/react";
import { BottomSheet, Popover, SegmentedControl, useToast } from "@lib/react";
import { TabBar } from "@lib/social";
import {
  AlbumHeader,
  EqualizerBars,
  ExplicitBadge,
  Lyrics,
  MiniPlayer,
  NowPlaying,
  OutputButton,
  OutputPicker,
  PlayButton,
  Queue,
  Scrubber,
  SkipButton,
  ShuffleButton,
  RepeatButton,
  SleepTimer,
  TrackList,
  TrackRow,
  VideoControls,
  VolumeSlider,
  formatTime,
  useAudioOutputs,
  useMediaController,
  useMediaState,
  useMediaTick,
  usePlayer,
  type NowPlayingPanel,
  type OutputDevice,
  type Track,
} from "@lib/media";
import { ALBUM, VIDEO_SOURCES, addDemoCaptions, clipThumbStyle, coverArt, useDemoLibrary } from "../../media-model";
import type { DemoProps } from "../types";
import "../../media-demo.css";

const muted = { margin: 0, color: "var(--lk-text-secondary)", fontSize: 14 } as const;

function Preparing({ height = 200 }: { height?: number }) {
  return (
    <div className="pvm-prep" style={{ minHeight: height }} role="status">
      <EqualizerBars playing size={18} /> Generating audio…
    </div>
  );
}

const DEVICES: OutputDevice[] = [
  { id: "this", name: "This phone", kind: "phone", volume: 0.8 },
  { id: "living", name: "Living Room", kind: "speaker", detail: "Speaker", volume: 0.45 },
  { id: "buds", name: "Studio Buds", kind: "headphones", detail: "Battery 80%", volume: 0.6 },
  { id: "den", name: "Den TV", kind: "tv", detail: "Not available right now", disabled: true },
];

function useOutputs(controller: ReturnType<typeof useMediaController>) {
  const real = useAudioOutputs();
  const [value, setValue] = useState("this");
  const [vols, setVols] = useState<Record<string, number>>({});
  const devices = [...DEVICES, ...real].map((d) => (d.volume != null || vols[d.id] != null ? { ...d, volume: vols[d.id] ?? (d.id === "this" ? controller.getSnapshot().volume : d.volume) } : d));
  const current = devices.find((d) => d.id === value);
  return {
    devices,
    value,
    current,
    onValueChange: setValue,
    onVolumeChange: (id: string, v: number) => {
      setVols((s) => ({ ...s, [id]: v }));
      if (id === "this") controller.setVolume(v);
    },
  };
}

/* ================================================================== Music app (showcase) */

export function MusicAppDemo({ thumb }: DemoProps) {
  const lib = useDemoLibrary();
  if (!lib.ready) return <Preparing height={600} />;
  return <MusicApp tracks={lib.tracks} singles={lib.singles} thumb={thumb} />;
}

const TAB_H = 72;

function MusicApp({ tracks, singles, thumb }: { tracks: Track[]; singles: Track[]; thumb?: boolean }) {
  const { toast } = useToast();
  const audio = useRef<HTMLAudioElement>(null);
  const p = usePlayer({ media: audio, tracks, from: ALBUM.title });
  const paused = useMediaState(p.controller, (s) => s.paused);
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<NowPlayingPanel>(null);
  const [outOpen, setOutOpen] = useState(false);
  const [tab, setTab] = useState("library");
  const out = useOutputs(p.controller);
  const group = useId();
  const st = p.playlist.state;
  const albumPlaying = !paused && tracks.some((t) => t.id === p.track?.id);
  const lastIndex = st.index >= st.order.length - 1 && st.repeat === "off";

  const queue = (
    <Queue
      items={p.playlist.upNext}
      history={st.history}
      onMove={(key, to) => p.playlist.move(key, st.index + 1 + to)}
      onRemove={p.playlist.remove}
      onClear={p.playlist.clear}
      onSelect={p.playKey}
      onReplay={p.replay}
    />
  );
  const outputButton = <OutputButton current={out.current?.name} active={out.value !== "this"} onClick={() => setOutOpen(true)} />;

  return (
    <LayoutGroup id={group}>
      <div className="pvm-app">
        <audio ref={audio} preload="auto" />
        <div className="pvm-app__scroll" style={{ paddingBottom: TAB_H + 90 }}>
          <AlbumHeader
            title={ALBUM.title}
            artist={ALBUM.artist}
            artwork={coverArt(0)}
            year={ALBUM.year}
            meta={ALBUM.genre}
            playing={albumPlaying}
            onPlay={() => (albumPlaying ? p.controller.pause() : st.from === ALBUM.title && p.track ? void p.controller.play() : p.playTracks(tracks, { index: 0, from: ALBUM.title, shuffle: false }))}
            onShuffle={() => p.playTracks(tracks, { from: ALBUM.title, shuffle: true })}
            className="lkm-album--stack"
          />
          <TrackList
            tracks={tracks}
            currentId={p.track?.id}
            playing={!paused}
            onPlay={(i) => p.playTracks(tracks, { index: i, from: ALBUM.title, shuffle: false })}
            onPlayNext={(t) => {
              p.playlist.playNext(t);
              toast({ title: `“${t.title}” will play next` });
            }}
            onAddToQueue={(t) => {
              p.playlist.addToQueue(t);
              toast({ title: `Added “${t.title}” to the queue` });
            }}
            label={`${ALBUM.title} tracks`}
          />
          <p className="pvm-foot">{tracks.length} songs, {Math.round(tracks.reduce((a, t) => a + (t.duration ?? 0), 0) / 60)} minutes · Generated audio, invented names</p>
          <h2 className="pvm-h3">More to queue</h2>
          <TrackList tracks={singles} numbered={false} currentId={p.track?.id} playing={!paused} onPlay={(i) => p.playTracks(singles, { index: i, from: "Singles", shuffle: false })} onPlayNext={(t) => p.playlist.playNext(t)} onAddToQueue={(t) => p.playlist.addToQueue(t)} label="Singles" />
        </div>
        <MiniPlayer media={p.controller} track={p.track} onOpen={() => setOpen(true)} onNext={lastIndex ? undefined : p.next} expanded={open} contained bottomOffset={TAB_H} output={thumb ? undefined : outputButton} />
        <TabBar
          contained
          labels
          value={tab}
          onValueChange={setTab}
          items={[
            { id: "home", label: "Home", icon: "home" },
            { id: "new", label: "New", icon: "sparkle" },
            { id: "radio", label: "Radio", icon: "waveform" },
            { id: "library", label: "Library", icon: "music" },
            { id: "search", label: "Search", icon: "search" },
          ]}
        />
        <NowPlaying
          contained
          open={open}
          onOpenChange={setOpen}
          media={p.controller}
          track={p.track}
          from={st.from}
          onNext={p.next}
          onPrevious={p.previous}
          nextDisabled={lastIndex}
          shuffle={st.shuffle}
          onShuffleChange={p.playlist.setShuffle}
          repeat={st.repeat}
          onRepeatChange={p.playlist.setRepeat}
          panel={panel}
          onPanelChange={setPanel}
          lyrics={<Lyrics key={p.track?.id} media={p.controller} lyrics={p.track?.lyrics ?? ""} />}
          queue={queue}
          output={outputButton}
          actions={<SleepTimer media={p.controller} presets={[0.25, 15, 30, 45, 60]} />}
        />
        <BottomSheet contained open={outOpen} onOpenChange={setOutOpen} title="Audio output" hideTitle detents={[0.62]}>
          <OutputPicker media={p.controller} devices={out.devices} value={out.value} onValueChange={out.onValueChange} onVolumeChange={out.onVolumeChange} />
        </BottomSheet>
      </div>
    </LayoutGroup>
  );
}

/* ================================================================== Now Playing */

export function NowPlayingDemo({ thumb }: DemoProps) {
  const lib = useDemoLibrary();
  if (!lib.ready) return <Preparing height={600} />;
  return <NowPlayingInner tracks={lib.tracks} thumb={thumb} />;
}

function NowPlayingInner({ tracks, thumb }: { tracks: Track[]; thumb?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const p = usePlayer({ media: audio, tracks, from: ALBUM.title, index: 1 });
  const [open, setOpen] = useState(true);
  const [panel, setPanel] = useState<NowPlayingPanel>(null);
  const group = useId();
  const st = p.playlist.state;
  return (
    <LayoutGroup id={group}>
      <div className="pvm-app">
        <audio ref={audio} preload="auto" />
        <div className="pvm-app__scroll">
          <p style={{ ...muted, padding: "60px 24px" }}>Close the player (chevron, Esc or drag down) and open it again from the mini player to see the artwork morph.</p>
        </div>
        <MiniPlayer media={p.controller} track={p.track} onOpen={() => setOpen(true)} onNext={p.next} expanded={open} contained />
        <NowPlaying
          contained
          open={open}
          onOpenChange={setOpen}
          media={p.controller}
          track={p.track}
          from={st.from}
          onNext={p.next}
          onPrevious={p.previous}
          shuffle={st.shuffle}
          onShuffleChange={p.playlist.setShuffle}
          repeat={st.repeat}
          onRepeatChange={p.playlist.setRepeat}
          panel={thumb ? null : panel}
          onPanelChange={setPanel}
          lyrics={<Lyrics key={p.track?.id} media={p.controller} lyrics={p.track?.lyrics ?? ""} />}
          queue={<Queue items={p.playlist.upNext} playingFrom={st.from} history={st.history} onMove={(k, to) => p.playlist.move(k, st.index + 1 + to)} onRemove={p.playlist.remove} onClear={p.playlist.clear} onSelect={p.playKey} onReplay={p.replay} />}
          output={<OutputButton current="This phone" />}
          actions={<SleepTimer media={p.controller} />}
        />
      </div>
    </LayoutGroup>
  );
}

/* ================================================================== Mini player */

export function MiniPlayerDemo({ thumb }: DemoProps) {
  const lib = useDemoLibrary();
  if (!lib.ready) return <Preparing height={400} />;
  return <MiniInner tracks={lib.tracks} thumb={thumb} />;
}

function MiniInner({ tracks, thumb }: { tracks: Track[]; thumb?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const p = usePlayer({ media: audio, tracks, index: 2, from: ALBUM.title });
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("home");
  const group = useId();
  // Resume the last session on load, without a tap: browsers usually refuse, so "Tap play to start" shows.
  useEffect(() => {
    if (thumb) return;
    const t = window.setTimeout(() => void p.controller.play(), 400);
    return () => window.clearTimeout(t);
  }, [p.controller, thumb]);
  return (
    <LayoutGroup id={group}>
      <div className="pvm-app">
        <audio ref={audio} preload="auto" />
        <div className="pvm-app__scroll pvm-tiles" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} style={{ backgroundImage: `url(${coverArt(i, 240)})` }} />
          ))}
        </div>
        <MiniPlayer media={p.controller} track={p.track} onOpen={() => setOpen(true)} onNext={p.next} expanded={open} contained bottomOffset={TAB_H} output={<OutputButton current="This phone" />} />
        <TabBar contained labels value={tab} onValueChange={setTab} items={[{ id: "home", label: "Home", icon: "home" }, { id: "radio", label: "Radio", icon: "waveform" }, { id: "library", label: "Library", icon: "music" }, { id: "search", label: "Search", icon: "search" }]} />
        <NowPlaying contained open={open} onOpenChange={setOpen} media={p.controller} track={p.track} from={ALBUM.title} onNext={p.next} onPrevious={p.previous} />
      </div>
    </LayoutGroup>
  );
}

/* ================================================================== Scrubber */

export function ScrubberDemo({ thumb }: DemoProps) {
  const lib = useDemoLibrary();
  if (!lib.ready) return <Preparing />;
  return <ScrubberInner src={lib.tracks[0]!.src!} thumb={thumb} />;
}

function ScrubberInner({ src, thumb }: { src: string; thumb?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const live = useRef<HTMLAudioElement>(null);
  const c = useMediaController(audio);
  const lc = useMediaController(live);
  const [liveOn, setLiveOn] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const startLive = async () => {
    const el = live.current;
    if (!el) return;
    if (liveOn) {
      el.pause();
      el.srcObject = null;
      await ctx.current?.close();
      ctx.current = null;
      setLiveOn(false);
      return;
    }
    const ac = new AudioContext();
    const o = ac.createOscillator();
    const g = ac.createGain();
    const lfo = ac.createOscillator();
    const lg = ac.createGain();
    o.frequency.value = 330;
    g.gain.value = 0.05;
    lfo.frequency.value = 0.5;
    lg.gain.value = 40;
    lfo.connect(lg).connect(o.frequency);
    const dest = ac.createMediaStreamDestination();
    o.connect(g).connect(dest);
    o.start();
    lfo.start();
    ctx.current = ac;
    el.srcObject = dest.stream;
    setLiveOn(true);
    void lc.play();
  };
  useEffect(() => () => void ctx.current?.close(), []);
  return (
    <div className="pvm-col" style={{ width: "min(520px, 100%)" }}>
      <audio ref={audio} src={src} preload="auto" />
      <audio ref={live} />
      <section className="pvm-card" aria-label="Track scrubber">
        <p className="pvm-label">Seeks while dragging</p>
        <div className="pvm-row">
          <PlayButton media={c} />
          <div style={{ flex: 1, minWidth: 0 }}><Scrubber media={c} /></div>
        </div>
      </section>
      {!thumb && (
        <>
          <section className="pvm-card" aria-label="Deferred scrubber">
            <p className="pvm-label">Seeks on release (time bubble while dragging)</p>
            <Scrubber media={c} deferSeek label="Playback position, seeks on release" size="lg" />
          </section>
          <section className="pvm-card" dir="rtl" aria-label="Right-to-left scrubber">
            <p className="pvm-label">Right to left</p>
            <Scrubber media={c} label="Playback position, right to left" />
          </section>
          <section className="pvm-card" aria-label="Live stream">
            <p className="pvm-label">Live stream (no duration)</p>
            <div className="pvm-row">
              <button type="button" className="pvm-btn" onClick={() => void startLive()}>{liveOn ? "Stop live stream" : "Start live stream"}</button>
              <div style={{ flex: 1, minWidth: 0 }}><Scrubber media={lc} label="Live position" /></div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

/* ================================================================== Queue */

export function QueueDemo() {
  const lib = useDemoLibrary();
  if (!lib.ready) return <Preparing />;
  return <QueueInner tracks={lib.tracks} singles={lib.singles} />;
}

function QueueInner({ tracks, singles }: { tracks: Track[]; singles: Track[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const p = usePlayer({ media: audio, tracks, from: ALBUM.title });
  const st = p.playlist.state;
  return (
    <div className="pvm-col" style={{ width: "min(460px, 100%)" }}>
      <audio ref={audio} preload="auto" />
      <section className="pvm-card pvm-now" aria-label="Player">
        <div className="pvm-row">
          <span className="pvm-nowt"><strong>{p.track?.title}</strong><span>{p.track?.artist}</span></span>
          <SkipButton direction="previous" size="sm" onClick={p.previous} />
          <PlayButton media={p.controller} size="sm" />
          <SkipButton direction="next" size="sm" onClick={p.next} />
          <ShuffleButton pressed={st.shuffle} onPressedChange={p.playlist.setShuffle} />
          <RepeatButton value={st.repeat} onValueChange={p.playlist.setRepeat} />
        </div>
        <div className="pvm-row" style={{ flexWrap: "wrap" }}>
          {singles.map((t) => (
            <span key={t.id} className="pvm-row" style={{ gap: 6 }}>
              <button type="button" className="pvm-btn" onClick={() => p.playlist.playNext(t)}>Play “{t.title}” next</button>
              <button type="button" className="pvm-btn" onClick={() => p.playlist.addToQueue(t)}>Add “{t.title}”</button>
            </span>
          ))}
        </div>
      </section>
      <section className="pvm-card">
        <Queue headingLevel={2} items={p.playlist.upNext} playingFrom={st.from} history={st.history} onMove={(k, to) => p.playlist.move(k, st.index + 1 + to)} onRemove={p.playlist.remove} onClear={p.playlist.clear} onSelect={p.playKey} onReplay={p.replay} />
      </section>
    </div>
  );
}

/* ================================================================== Lyrics */

export function LyricsDemo({ thumb }: DemoProps) {
  const lib = useDemoLibrary();
  if (!lib.ready) return <Preparing />;
  return <LyricsInner tracks={lib.tracks} thumb={thumb} />;
}

function LyricsInner({ tracks, thumb }: { tracks: Track[]; thumb?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const c = useMediaController(audio);
  const [which, setWhich] = useState<"synced" | "plain">("synced");
  const t = which === "synced" ? tracks[0]! : tracks[2]!;
  return (
    <div className="pvm-col" style={{ width: "min(480px, 100%)" }}>
      <audio ref={audio} src={t.src} preload="auto" />
      {!thumb && <SegmentedControl size="sm" aria-label="Lyrics type" value={which} onValueChange={setWhich} options={[{ value: "synced", label: "Synced" }, { value: "plain", label: "Plain text" }]} />}
      <section className="pvm-lyrics" aria-label={`${t.title} lyrics`}>
        <Lyrics key={t.id} media={c} lyrics={t.lyrics ?? ""} />
      </section>
      <div className="pvm-row">
        <PlayButton media={c} />
        <div style={{ flex: 1, minWidth: 0 }}><Scrubber media={c} /></div>
      </div>
    </div>
  );
}

/* ================================================================== Output picker */

export function OutputPickerDemo() {
  const audio = useRef<HTMLAudioElement>(null);
  const c = useMediaController(audio);
  const out = useOutputs(c);
  const [open, setOpen] = useState(false);
  return (
    <div className="pvm-col" style={{ width: "min(400px, 100%)" }}>
      <audio ref={audio} />
      <div className="pvm-row">
        <Popover open={open} onOpenChange={setOpen} align="start" label="Audio output" content={<div style={{ width: 320, padding: 12 }}><OutputPicker headingLevel={2} media={c} devices={out.devices} value={out.value} onValueChange={out.onValueChange} onVolumeChange={out.onVolumeChange} /></div>}>
          <OutputButton current={out.current?.name} active={out.value !== "this"} />
        </Popover>
        <p style={muted}>Playing on <strong>{out.current?.name}</strong></p>
      </div>
      <section className="pvm-card">
        <OutputPicker media={c} devices={out.devices} value={out.value} onValueChange={out.onValueChange} onVolumeChange={out.onVolumeChange} title="Inline" headingLevel={2} />
      </section>
    </div>
  );
}

/* ================================================================== Sleep timer */

export function SleepTimerDemo() {
  const lib = useDemoLibrary();
  if (!lib.ready) return <Preparing />;
  return <SleepInner src={lib.tracks[2]!.src!} />;
}

function SleepInner({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const c = useMediaController(audio);
  const vol = useRef<HTMLSpanElement>(null);
  useMediaTick(c, () => {
    if (vol.current && c.el) vol.current.textContent = `${Math.round(c.el.volume * 100)}%`;
  });
  return (
    <div className="pvm-col" style={{ width: "min(460px, 100%)" }}>
      <audio ref={audio} src={src} preload="auto" loop />
      <section className="pvm-card">
        <div className="pvm-row">
          <PlayButton media={c} />
          <div style={{ flex: 1, minWidth: 0 }}><Scrubber media={c} /></div>
          <SleepTimer media={c} presets={[0.25, 15, 30, 45, 60]} />
        </div>
        <p style={muted}>
          Output volume <span ref={vol} className="pvm-vol">100%</span> · the “15 seconds” preset is for trying the 10 s fade.
        </p>
      </section>
    </div>
  );
}

/* ================================================================== Video controls */

export function VideoControlsDemo({ thumb }: DemoProps) {
  const video = useRef<HTMLVideoElement>(null);
  const c = useMediaController(video);
  const [source, setSource] = useState<"clip" | "broken">("clip");
  const preview = useMemo(
    () => (t: number) => {
      const { x, y } = clipThumbStyle(t);
      return (
        <span className="pvm-thumb">
          <span style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />
        </span>
      );
    },
    [],
  );
  useEffect(() => {
    if (video.current) addDemoCaptions(video.current);
  }, []);
  return (
    <div className="pvm-col" style={{ width: "min(760px, 100%)" }}>
      <div className="pvm-video">
        <video ref={video} playsInline preload="auto" key={source} src={source === "broken" ? "data:video/mp4;base64,AAAA" : undefined} onLoadedMetadata={(e) => addDemoCaptions(e.currentTarget)}>
          {source === "clip" && VIDEO_SOURCES.map((s) => <source key={s.type} src={s.src} type={s.type} />)}
        </video>
        {!thumb && <VideoControls media={c} title="Evening Tide — a generated clip" renderPreview={preview} />}
      </div>
      {!thumb && (
        <div className="pvm-row" style={{ flexWrap: "wrap" }}>
          <SegmentedControl size="sm" aria-label="Source" value={source} onValueChange={setSource} options={[{ value: "clip", label: "Clip" }, { value: "broken", label: "Broken source" }]} />
          <p style={muted}>Focus the player for shortcuts: Space/K, J/L, ←/→, ↑/↓, F, M, C.</p>
        </div>
      )}
    </div>
  );
}

/* ================================================================== Track rows, album header, bars */

export function TrackRowsDemo() {
  const lib = useDemoLibrary();
  const { toast } = useToast();
  const [playing, setPlaying] = useState(true);
  return (
    <div className="pvm-col" style={{ width: "min(520px, 100%)" }}>
      <section className="pvm-card">
        <TrackList
          tracks={lib.tracks}
          currentId="t2"
          playing={playing}
          onPlay={(i) => toast({ title: `Play “${lib.tracks[i]!.title}”` })}
          onPlayNext={(t) => toast({ title: `“${t.title}” will play next` })}
          onAddToQueue={(t) => toast({ title: `Added “${t.title}” to the queue` })}
        />
      </section>
      <section className="pvm-card">
        <TrackRow track={lib.singles[0]!} current playing={playing} onClick={() => setPlaying((x) => !x)} onPlayNext={() => {}} onAddToQueue={() => {}} />
        <TrackRow track={{ ...lib.singles[1]!, title: "Unavailable in your region" }} disabled />
      </section>
    </div>
  );
}

export function AlbumHeaderDemo() {
  const [playing, setPlaying] = useState(false);
  const [shuffled, setShuffled] = useState(0);
  return (
    <div className="pvm-col" style={{ width: "min(760px, 100%)" }}>
      <AlbumHeader title={ALBUM.title} artist={ALBUM.artist} artwork={coverArt(0)} year={ALBUM.year} meta={`${ALBUM.genre} · 5 songs`} playing={playing} onPlay={() => setPlaying((x) => !x)} onShuffle={() => setShuffled((n) => n + 1)} level={2} />
      <p style={{ ...muted, textAlign: "center" }} aria-live="polite">{playing ? "Playing" : "Paused"}{shuffled ? ` · shuffled ${shuffled}×` : ""}</p>
    </div>
  );
}

export function EqualizerBarsDemo() {
  return (
    <div className="pvm-row" style={{ gap: 28 }}>
      <EqualizerBars playing size={14} />
      <EqualizerBars playing size={24} />
      <EqualizerBars playing={false} size={24} />
      <EqualizerBars playing size={24} color="var(--lk-blue-fill)" label="Now playing" />
      <ExplicitBadge />
    </div>
  );
}

/* ================================================================== controller readout */

export function MediaControllerDemo() {
  const lib = useDemoLibrary();
  if (!lib.ready) return <Preparing />;
  return <ControllerInner src={lib.tracks[3]!.src!} />;
}

function ControllerInner({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const c = useMediaController(audio);
  const s = useMediaState(c);
  const time = useRef<HTMLElement>(null);
  const renders = useRef(0);
  renders.current++;
  useMediaTick(c, ({ time: t, buffered }) => {
    if (time.current) time.current.textContent = `${formatTime(t)} (buffered to ${formatTime(buffered)})`;
  });
  return (
    <div className="pvm-col" style={{ width: "min(560px, 100%)" }}>
      <audio ref={audio} src={src} preload="auto" />
      <div className="pvm-row">
        <PlayButton media={c} />
        <div style={{ flex: 1, minWidth: 0 }}><Scrubber media={c} /></div>
      </div>
      <div className="pvm-row" style={{ flexWrap: "wrap" }}>
        {[0.75, 1, 1.5].map((r) => (
          <button key={r} type="button" className="pvm-btn" aria-pressed={s.rate === r} onClick={() => c.setRate(r)}>{r}×</button>
        ))}
        <button type="button" className="pvm-btn" aria-pressed={s.muted} onClick={() => c.toggleMuted()}>Mute</button>
        <div style={{ flex: 1, minWidth: 160 }}><VolumeSlider media={c} /></div>
      </div>
      <dl className="pvm-dl">
        <dt>Time (via onTick, no re-render)</dt><dd><code ref={time}>0:00</code></dd>
        <dt>paused / ended</dt><dd>{String(s.paused)} / {String(s.ended)}</dd>
        <dt>waiting / stalled / loading</dt><dd>{String(s.waiting)} / {String(s.stalled)} / {String(s.loading)}</dd>
        <dt>duration</dt><dd>{Number.isFinite(s.duration) ? `${s.duration.toFixed(1)} s` : String(s.duration)}</dd>
        <dt>rate / volume / muted</dt><dd>{s.rate} / {Math.round(s.volume * 100)}% / {String(s.muted)}</dd>
        <dt>blocked / error</dt><dd>{String(s.blocked)} / {s.error ? s.error.message : "none"}</dd>
        <dt>Renders of this panel</dt><dd data-testid="renders">{renders.current}</dd>
      </dl>
    </div>
  );
}
