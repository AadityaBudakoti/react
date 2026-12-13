/** Gallery demos: @aadi-ui/media (batches 7a, 7b and 7c). Audio, artwork and video are generated offline; titles, people and names are made up. */
import { Suspense, lazy, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { LayoutGroup } from "motion/react";
import { BottomSheet, Popover, SegmentedControl, Switch, useToast } from "@aadi-ui/react";
import { TabBar } from "@aadi-ui/social";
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
  AutoplayNextCard,
  BrowseSearch,
  CategoryBar,
  ComingSoonRow,
  ContentRow,
  ContinueWatchingRow,
  Downloads,
  EpisodeList,
  HeroRotator,
  MaturityBadge,
  MoodTiles,
  MyListButton,
  ProfileAvatar,
  ProfilePicker,
  QualityBadges,
  RatingButtons,
  RemindMeButton,
  RentBuy,
  StillWatchingPrompt,
  TitleDetail,
  Top10Row,
  generatedArt,
  titleArt,
  continueText,
  nextEpisode,
  type BrowseTitle,
  type ContinueItem,
  type DownloadItem,
  type EpisodeDownload,
  type Episode,
  type Season,
  type SelectInfo,
  type StreamProfile,
  type TitleRating,
  type RentBuyChoice,
} from "@aadi-ui/media";
import { GENRES, HERO_IDS, LOCALES, MOODS, PRICES, PROFILES, PROFILE_PIN, STORAGE, TOP10_IDS, byId, catalogue, continueItems, demoDownloads, extrasFor, longList, moreLike, nightFerrySeasons, pick, seasonsFor, upcoming } from "../../browse-model";
import "../../browse-demo.css";
import { ALBUM, VIDEO_SOURCES, addDemoCaptions, clipThumbStyle, coverArt, useDemoLibrary } from "../../media-model";
import type { DemoProps } from "../types";
import "../../media-demo.css";
import {
  AppListing,
  AppShelf,
  ChartsList,
  DevicesList,
  DownloadMonitor,
  EditorialCard,
  GameDetail,
  GameLibrary,
  GetButton,
  LibraryCollections,
  MediaIcon,
  SignInApproval,
  StoreCollection,
  StoreRatings,
  StoreReviewCard,
  StoreSearch,
  TwoFactorSetup,
  WriteReviewSheet,
  collectionGames,
  type AccountDevice,
  type DownloadTask,
  type DownloadTaskAction,
  type GameAction,
  type GetAction,
  type GetState,
  type LibraryCollection,
  type LibraryFilter,
  type LibraryGame,
  type SignInStatus,
  type StoreApp,
} from "@aadi-ui/media";
import { ACTIVITY, CATEGORIES, COLLECTIONS, DEMO_OTP, DEMO_SECRET, DEVICES as ACCOUNT_DEVICES, DLC, FRIENDS, LAUNCH, LIB_GENRES, NOW, PLATFORMS, SIGNIN, STORIES, TRENDING, achievementsFor, app as storeApp, apps as storeApps, chart, demoBackupCodes, downloads as demoTasks, library, reviewsFor } from "../../store-model";
import "../../store-demo.css";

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

/* ################################################################## 7b: streaming browse */

const TRAILERS = { "night-ferry": VIDEO_SOURCES, "orbit-small": VIDEO_SOURCES };

/** Title page host: keeps the last title mounted while the modal animates out. */
function useDetail() {
  const [cur, setCur] = useState<{ t: BrowseTitle; layoutId?: string } | null>(null);
  const [open, setOpen] = useState(false);
  const show = useCallback((t: BrowseTitle, info?: Pick<SelectInfo, "layoutId">) => {
    setCur({ t, layoutId: info?.layoutId });
    setOpen(true);
  }, []);
  return { cur, open, setOpen, show, swap: (t: BrowseTitle) => setCur({ t }) };
}

/** Download simulator: the component is driven by props; this fakes the network. */
function useDownloadSim(initial: () => DownloadItem[], run = true) {
  const [items, setItems] = useState<DownloadItem[]>(initial);
  useEffect(() => {
    if (!run) return;
    const id = window.setInterval(() => {
      setItems((list) => {
        if (!list.some((d) => d.status === "downloading" || d.status === "queued")) return list;
        let active = list.some((d) => d.status === "downloading");
        return list.map((d) => {
          if (d.status === "queued" && !active) {
            active = true;
            return { ...d, status: "downloading", progress: d.progress ?? 0 };
          }
          if (d.status !== "downloading") return d;
          const p = (d.progress ?? 0) + 0.035;
          return p >= 1 ? { ...d, status: "done", progress: 1, expiresAt: Date.now() + 7 * 86_400_000 } : { ...d, progress: p };
        });
      });
    }, 450);
    return () => window.clearInterval(id);
  }, [run]);
  const act = (it: DownloadItem, a: string) =>
    setItems((list) => {
      if (a === "cancel" || a === "delete") return list.filter((d) => d.id !== it.id);
      return list.map((d) => {
        if (d.id !== it.id) return d;
        if (a === "pause") return { ...d, status: "paused" };
        if (a === "resume") return { ...d, status: "downloading" };
        if (a === "retry") return { ...d, status: "downloading", progress: 0, error: undefined };
        if (a === "renew") return { ...d, expiresAt: Date.now() + 7 * 86_400_000 };
        return d;
      });
    });
  return { items, setItems, act };
}

function DetailModal({ host, myList, setMyList, contained, onPlay, rent }: { host: ReturnType<typeof useDetail>; myList: string[]; setMyList: (ids: string[]) => void; contained?: boolean; onPlay?: (t: BrowseTitle, ep?: Episode) => void; rent?: boolean }) {
  const [ratings, setRatings] = useState<Record<string, TitleRating>>({});
  const [owned, setOwned] = useState<RentBuyChoice | null>(null);
  const { toast } = useToast();
  const t = host.cur?.t;
  if (!t) return null;
  const seasons = seasonsFor(t);
  const cw = continueItems().find((c) => c.title.id === t.id);
  const resume = cw && cw.progress > 0 && cw.progress < 0.98;
  const rentable = rent && t.id === "paper-satellites" && !owned;
  return (
    <TitleDetail
      title={t}
      open={host.open}
      onOpenChange={host.setOpen}
      layoutId={host.cur?.layoutId}
      contained={contained}
      onPlay={rentable ? undefined : (x) => onPlay?.(x)}
      playLabel={resume ? (cw!.season ? `Resume S${cw!.season} · E${cw!.episode}` : "Resume") : "Play"}
      progress={resume ? cw!.progress : undefined}
      playNote={resume ? continueText(cw!).text : undefined}
      inMyList={myList.includes(t.id)}
      onMyListChange={(on) => setMyList(on ? [...myList, t.id] : myList.filter((x) => x !== t.id))}
      rating={ratings[t.id] ?? null}
      onRatingChange={(r) => setRatings((m) => ({ ...m, [t.id]: r }))}
      onShare={(x) => toast({ title: `Link to “${x.title}” copied` })}
      episodes={seasons ? <EpisodeList key={t.id} seasons={seasons} titleName={t.title} onPlay={(ep) => onPlay?.(t, ep)} /> : undefined}
      extras={extrasFor(t)}
      onPlayExtra={(x) => toast({ title: `Playing “${x.title}”` })}
      moreLikeThis={moreLike(t)}
      onSelect={host.swap}
      actions={
        rent && t.id === "paper-satellites" ? (
          <RentBuy title={t} prices={PRICES.INR} contained={contained} owned={owned ? { kind: owned.kind, quality: owned.quality, note: owned.kind === "rent" ? "30 days to start" : undefined } : null} onConfirm={(c) => new Promise<void>((r) => window.setTimeout(() => (setOwned(c), r()), 500))} />
        ) : undefined
      }
    />
  );
}

/* ================================================================== Streaming app (showcase) */

const WORDMARK = (
  <span className="pvs-mark" role="img" aria-label="Lanternbox">
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 4.5a3 3 0 0 1 6 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><rect x="8" y="6" width="8" height="2" rx="1" fill="currentColor" /><path d="M8.5 9h7l1 9.5a1.5 1.5 0 0 1-1.5 1.5h-6a1.5 1.5 0 0 1-1.5-1.5z" fill="var(--lkm-accent)" /><ellipse cx="12" cy="14.5" rx="1.6" ry="2.4" fill="#ffd27a" /></svg>
    <span aria-hidden="true">Lanternbox</span>
  </span>
);

type AppTab = "home" | "shows" | "films" | "new" | "mylist" | "downloads" | "search";

export function StreamingAppDemo({ thumb }: DemoProps) {
  const [profile, setProfile] = useState<StreamProfile | null>(thumb ? PROFILES[0]! : null);
  const [profiles, setProfiles] = useState(PROFILES);
  const [editing, setEditing] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setNarrow((e?.contentRect.width ?? 1000) < 640));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={rootRef} className="pvs-app" data-lkm-browse="" data-narrow={narrow || undefined}>
      {profile ? (
        <StreamingHome key={profile.id} profile={profile} narrow={narrow} thumb={thumb} onSwitch={() => setProfile(null)} />
      ) : (
        <div className="pvs-scroll pvs-who">
          <div className="pvs-whomark">{WORDMARK}</div>
          <ProfilePicker
            profiles={profiles}
            onSelect={setProfile}
            onAdd={() => setProfiles((p) => [...p, { id: `guest-${p.length}`, name: `Guest ${p.length - 3 > 0 ? p.length - 3 : ""}`.trim(), seed: `guest-${p.length}` }])}
            editing={editing}
            onEditingChange={setEditing}
            onEdit={(p) => setProfiles((all) => all.map((x) => (x.id === p.id ? { ...x, name: x.name.endsWith("★") ? x.name.slice(0, -2) : `${x.name} ★` } : x)))}
            onDelete={(p) => setProfiles((all) => all.filter((x) => x.id !== p.id))}
            verifyPin={(_, pin) => pin === PROFILE_PIN}
          />
          <p className="pvs-hint">Meera’s profile is locked: PIN {PROFILE_PIN}.</p>
        </div>
      )}
    </div>
  );
}

function StreamingHome({ profile, narrow, thumb, onSwitch }: { profile: StreamProfile; narrow: boolean; thumb?: boolean; onSwitch: () => void }) {
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<AppTab>("home");
  const [genre, setGenre] = useState<string | null>(null);
  const [myList, setMyList] = useState<string[]>(["glasshouse", "undertow"]);
  const [reminders, setReminders] = useState<string[]>([]);
  const [cw, setCw] = useState<ContinueItem[]>(continueItems);
  const [recent, setRecent] = useState(["ferry", "Mei Lin", "documentary"]);
  const [q, setQ] = useState("");
  const [player, setPlayer] = useState<{ t: BrowseTitle; ep?: Episode; season?: Season } | null>(null);
  const host = useDetail();
  const dl = useDownloadSim(demoDownloads, !thumb);
  const all = catalogue();
  const long = useMemo(() => longList(60), []);
  const kids = !!profile.kids;
  const base = kids ? all.filter((t) => t.maturity === "U" || t.maturity === "7+") : all;
  const byGenre = (list: BrowseTitle[]) => (genre ? list.filter((t) => t.genres?.some((g) => g.toLowerCase() === genre)) : list);
  const play = (t: BrowseTitle, ep?: Episode) => {
    host.setOpen(false);
    const seasons = seasonsFor(t);
    const next = seasons && !ep ? nextEpisode(seasons) : null;
    const pickEp = ep ?? next?.episode;
    const season = pickEp ? seasons?.find((s) => s.episodes.some((e) => e.id === pickEp.id)) : undefined;
    setPlayer({ t, ep: pickEp, season });
  };
  const go = (next: AppTab) => {
    setTab(next);
    scrollRef.current?.scrollTo({ top: 0 });
  };
  useEffect(() => {
    if (tab === "home") return;
    const t = window.setTimeout(() => scrollRef.current?.querySelector<HTMLElement>("h2, [role=heading]")?.focus?.(), 0);
    return () => window.clearTimeout(t);
  }, [tab]);
  const cats = narrow
    ? [
        { id: "shows", label: "Shows" },
        { id: "films", label: "Films" },
      ]
    : [
        { id: "home", label: "Home" },
        { id: "shows", label: "Shows" },
        { id: "films", label: "Films" },
        { id: "new", label: "New & Hot" },
        { id: "mylist", label: "My List" },
      ];
  const select = (t: BrowseTitle, info?: SelectInfo) => host.show(t, info);
  const myTitles = myList.map((id) => byId(id)).filter((x): x is BrowseTitle => !!x);
  const listProps = { onSelect: select, onPlay: (t: BrowseTitle) => play(t), myList, onMyListChange: (ids: string[]) => setMyList(ids) };

  return (
    <>
      <div ref={scrollRef} className="pvs-scroll" data-tabs={narrow || undefined}>
        <CategoryBar
          items={cats}
          value={tab}
          onValueChange={(v) => go(v as AppTab)}
          genres={tab === "shows" || tab === "films" || tab === "home" ? GENRES : undefined}
          genre={genre}
          onGenreChange={setGenre}
          scrollRef={scrollRef}
          overlay={tab === "home"}
          start={WORDMARK}
          end={
            <>
              {!narrow && (
                <button type="button" className="lkm-round pvs-iconbtn" aria-label="Search" onClick={() => go("search")}>
                  <MediaIconSmall name="search" />
                </button>
              )}
              {!narrow && (
                <button type="button" className="lkm-round pvs-iconbtn" aria-label="Downloads" onClick={() => go("downloads")}>
                  <MediaIconSmall name="download" />
                </button>
              )}
              <button type="button" className="pvs-me" aria-label={`Profile: ${profile.name}. Switch profile`} onClick={onSwitch}>
                <ProfileAvatar seed={profile.seed ?? profile.id} src={profile.avatar} size={32} />
              </button>
            </>
          }
        />
        {/* A div, not <main>: the gallery page already has the main landmark. */}
        <div className="pvs-main" data-tab={tab}>
          {tab === "home" && (
            <>
              <HeroRotator
                items={pick(...HERO_IDS).filter((t) => !kids || t.maturity === "U" || t.maturity === "13+")}
                autoRotate={!thumb}
                trailers={thumb ? undefined : TRAILERS}
                onPlay={(t) => play(t)}
                onMoreInfo={select}
                myList={myList}
                onMyListChange={(ids) => setMyList(ids)}
                label="Featured on Lanternbox"
              />
              <div className="pvs-rows">
                <ContinueWatchingRow
                  title={`Continue watching for ${profile.name}`}
                  items={cw}
                  onResume={(it) => play(it.title)}
                  onRemove={(it) => setCw((l) => l.filter((x) => x !== it))}
                  onMarkWatched={(it) => setCw((l) => l.map((x) => (x === it ? { ...x, progress: 1 } : x)))}
                  onInfo={(it) => select(it.title)}
                />
                <ContentRow title="Trending now" items={byGenre(base).slice(0, 14)} eager onSeeAll={() => go("films")} {...listProps} />
                <Top10Row title="Top 10 shows and films today" items={pick(...TOP10_IDS)} onSelect={select} />
                <ContentRow title="New on Lanternbox" variant="landscape" items={byGenre(base).slice(6, 18)} {...listProps} />
                <ComingSoonRow items={upcoming()} reminders={reminders} onRemindersChange={(ids) => setReminders(ids)} onSelect={(t) => select(t)} />
                <section className="pvs-sec" aria-labelledby="pvs-moods">
                  <h2 id="pvs-moods" className="lkm-shelf__title">Browse by mood</h2>
                  <MoodTiles items={MOODS} onSelect={(m) => toast({ title: `Mood: ${m.label}` })} />
                </section>
                <ContentRow title="Because you watched Night Ferry" items={long} {...listProps} />
                <ContentRow title="Squares: soundtracks and specials" variant="square" items={base.slice(10, 22)} {...listProps} />
              </div>
            </>
          )}
          {(tab === "shows" || tab === "films") && (
            <div className="pvs-rows pvs-pad">
              <h2 className="pvs-h" tabIndex={-1}>{tab === "shows" ? "Shows" : "Films"}{genre ? ` · ${GENRES.find((g) => g.id === genre)?.label}` : ""}</h2>
              <ContentRow title="Popular" items={byGenre(base.filter((t) => (tab === "shows" ? t.kind === "show" : t.kind === "film")))} emptyText="Nothing in this genre yet. Try another." {...listProps} />
              <ContentRow title="Recently added" variant="landscape" items={byGenre(base.filter((t) => (tab === "shows" ? t.kind === "show" : t.kind === "film"))).slice().reverse()} emptyText="Nothing in this genre yet." {...listProps} />
            </div>
          )}
          {tab === "new" && (
            <div className="pvs-rows pvs-pad">
              <h2 className="pvs-h" tabIndex={-1}>New &amp; Hot</h2>
              <ComingSoonRow items={upcoming()} reminders={reminders} onRemindersChange={(ids) => setReminders(ids)} onSelect={(t) => select(t)} />
              <ContentRow title="New this week" variant="landscape" items={base.filter((t) => t.year === 2026)} {...listProps} />
            </div>
          )}
          {tab === "mylist" && (
            <div className="pvs-rows pvs-pad">
              <h2 className="pvs-h" tabIndex={-1}>My List</h2>
              <ContentRow title={`${myTitles.length} ${myTitles.length === 1 ? "title" : "titles"}`} items={myTitles} emptyText="Add films and shows with + to find them here." {...listProps} />
            </div>
          )}
          {tab === "downloads" && (
            <div className="pvs-pad pvs-narrowcol">
              <Downloads items={dl.items} onAction={(it, a) => (a === "play" ? play(it.title) : dl.act(it, a))} storage={STORAGE} smart onSmartChange={() => toast({ title: "Smart downloads updated" })} onBrowse={() => go("home")} />
            </div>
          )}
          {tab === "search" && (
            <div className="pvs-pad pvs-narrowcol">
              <BrowseSearch value={q} onValueChange={setQ} items={[...all, ...upcoming()]} recent={recent} onSearch={(s) => setRecent((r) => [s, ...r.filter((x) => x !== s)].slice(0, 6))} onRecentRemove={(s) => setRecent((r) => r.filter((x) => x !== s))} onRecentClear={() => setRecent([])} suggestions={pick("night-ferry", "orbit-small", "kitchen-midnight")} onSelect={(t) => select(t)} autoFocus={!narrow} />
            </div>
          )}
        </div>
      </div>
      {narrow && (
        <nav className="pvs-tabs" aria-label="Main">
          {(
            [
              ["home", "Home", "home"],
              ["new", "New & Hot", "film"],
              ["search", "Search", "search"],
              ["downloads", "Downloads", "download"],
              ["mylist", "My List", "stack"],
            ] as const
          ).map(([id, label, icon]) => (
            <button key={id} type="button" className="pvs-tab" aria-current={tab === id ? "page" : undefined} onClick={() => go(id)}>
              <MediaIconSmall name={icon} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      )}
      <DetailModal host={host} myList={myList} setMyList={setMyList} contained onPlay={play} rent />
      {player && <AppPlayer key={`${player.t.id}-${player.ep?.id ?? ""}`} t={player.t} ep={player.ep} season={player.season} onClose={() => setPlayer(null)} onNext={(ep) => setPlayer((p) => (p ? { ...p, ep } : p))} />}
    </>
  );
}

/** Tiny icon helper for the demo chrome. */
function MediaIconSmall({ name }: { name: "search" | "download" | "home" | "film" | "stack" }) {
  const d: Record<string, string> = {
    search: "M10.5 17.5a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM15.5 15.5l5 5",
    download: "M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14",
    home: "M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z",
    film: "M5 4.5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1zM8 4.5v15M16 4.5v15M4 9h4M4 15h4M16 9h4M16 15h4",
    stack: "M5 7.5h14M5 12h14M5 16.5h8M17.5 14v6M14.5 17h6",
  };
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d[name]} />
    </svg>
  );
}

/** The player: 7a VideoControls on the generated clip, next-episode card near the end, "still watching?" after two auto-plays. */
function AppPlayer({ t, ep, season, onClose, onNext }: { t: BrowseTitle; ep?: Episode; season?: Season; onClose: () => void; onNext: (ep: Episode) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const c = useMediaController(video);
  const [nextOpen, setNextOpen] = useState(false);
  const [still, setStill] = useState(false);
  const shown = useRef(false);
  const autoCount = useRef(Number(sessionStorage.getItem("pvs-auto") ?? "0"));
  const backRef = useRef<HTMLButtonElement>(null);
  const nextEp = season && ep ? season.episodes[season.episodes.findIndex((e) => e.id === ep.id) + 1] : undefined;
  const playable = nextEp && !nextEp.comingOn ? nextEp : undefined;
  useMediaTick(c, ({ time }) => {
    const d = c.el?.duration ?? NaN;
    if (playable && Number.isFinite(d) && time >= d - 6 && !shown.current) {
      shown.current = true;
      setNextOpen(true);
    }
  });
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    addDemoCaptions(v);
    backRef.current?.focus();
    void c.play();
    const onEnd = () => !playable && onClose();
    v.addEventListener("ended", onEnd);
    return () => v.removeEventListener("ended", onEnd);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (autoCount.current >= 2) {
      c.pause();
      setStill(true);
    }
  }, [c]);
  const goNext = (auto: boolean) => {
    if (!playable) return;
    autoCount.current = auto ? autoCount.current + 1 : 0;
    sessionStorage.setItem("pvs-auto", String(autoCount.current));
    onNext(playable);
  };
  const title = ep ? `${t.title} · S${season?.id.replace("s", "")} · E${ep.number} “${ep.title}”` : t.title;
  return (
    <div className="pvs-player" role="dialog" aria-modal="true" aria-label={`Playing ${title}`}>
      <div className="pvm-video pvs-video">
        <video ref={video} playsInline preload="auto">
          {VIDEO_SOURCES.map((s) => (
            <source key={s.type} src={s.src} type={s.type} />
          ))}
        </video>
        <VideoControls media={c} title={title} />
        <button ref={backRef} type="button" className="pvs-back" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="lkm-flip"><path d="M14.5 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          Back to browse
        </button>
        {playable && (
          <AutoplayNextCard
            open={nextOpen}
            onOpenChange={setNextOpen}
            next={{ title: `${playable.number}. ${playable.title}`, subtitle: `S${season?.id.replace("s", "")} · E${playable.number}`, still: playable.still }}
            onPlayNext={() => goNext(true)}
          />
        )}
        <StillWatchingPrompt
          open={still}
          onOpenChange={setStill}
          titleName={t.title}
          onContinue={() => {
            autoCount.current = 0;
            sessionStorage.setItem("pvs-auto", "0");
            void c.play();
          }}
          onStop={() => {
            sessionStorage.setItem("pvs-auto", "0");
            onClose();
          }}
        />
      </div>
    </div>
  );
}

/* ================================================================== Hero rotator */

export function HeroRotatorDemo({ thumb }: DemoProps) {
  const [myList, setMyList] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const host = useDetail();
  const { toast } = useToast();
  return (
    <div className="pvs-bleed" data-lkm-browse="">
      <HeroRotator items={pick(...HERO_IDS)} value={idx} onValueChange={setIdx} autoRotate={!thumb} trailers={thumb ? undefined : TRAILERS} onPlay={(t) => toast({ title: `Play “${t.title}”` })} onMoreInfo={host.show} myList={myList} onMyListChange={(ids) => setMyList(ids)} />
      {!thumb && <p className="pvs-note" data-testid="hero-index">Slide {idx + 1} of {HERO_IDS.length} · in My List: {myList.length ? myList.map((id) => byId(id)?.title).join(", ") : "nothing yet"}</p>}
      <DetailModal host={host} myList={myList} setMyList={setMyList} />
    </div>
  );
}

/* ================================================================== Content rows */

export function ContentRowDemo({ thumb }: DemoProps) {
  const [state, setState] = useState<"ready" | "loading" | "empty">("ready");
  const [myList, setMyList] = useState<string[]>([]);
  const host = useDetail();
  const long = useMemo(() => longList(60), []);
  const all = catalogue();
  const items = state === "empty" ? [] : all;
  const { toast } = useToast();
  const common = { loading: state === "loading", onSelect: host.show, onPlay: (t: BrowseTitle) => toast({ title: `Play “${t.title}”` }), myList, onMyListChange: (ids: string[]) => setMyList(ids) };
  return (
    <div className="pvs-bleed pvs-rowsdemo" data-lkm-browse="">
      {!thumb && <SegmentedControl size="sm" aria-label="Row state" value={state} onValueChange={setState} options={[{ value: "ready", label: "Loaded" }, { value: "loading", label: "Loading" }, { value: "empty", label: "Empty" }]} className="pvs-seg" />}
      <ContentRow title="Trending now" items={items.slice(0, 16)} eager onSeeAll={() => toast({ title: "See all: Trending now" })} morphId="row-trending" {...common} />
      <ContentRow title="New episodes" variant="landscape" items={items.slice(4, 16)} {...common} />
      {!thumb && <ContentRow title="Soundtracks and specials" variant="square" items={items.slice(8, 20)} {...common} />}
      {!thumb && <ContentRow title="Because you watched Night Ferry (60 titles)" items={state === "empty" ? [] : long} morphId="row-long" {...common} />}
      <DetailModal host={host} myList={myList} setMyList={setMyList} />
    </div>
  );
}

/* ================================================================== Top 10 */

export function Top10RowDemo() {
  const host = useDetail();
  const [myList, setMyList] = useState<string[]>([]);
  return (
    <div className="pvs-bleed" data-lkm-browse="">
      <Top10Row title="Top 10 shows and films today" items={pick(...TOP10_IDS)} onSelect={host.show} />
      <DetailModal host={host} myList={myList} setMyList={setMyList} />
    </div>
  );
}

/* ================================================================== Continue watching */

export function ContinueWatchingDemo({ thumb }: DemoProps) {
  const [items, setItems] = useState<ContinueItem[]>(continueItems);
  const [last, setLast] = useState("");
  const host = useDetail();
  const [myList, setMyList] = useState<string[]>([]);
  return (
    <div className="pvs-bleed" data-lkm-browse="">
      <ContinueWatchingRow
        items={items}
        onResume={(it) => setLast(`Resuming ${it.title.title}${it.season ? ` S${it.season} E${it.episode}` : ""}`)}
        onRemove={(it) => setItems((l) => l.filter((x) => x !== it))}
        onMarkWatched={(it) => setItems((l) => l.map((x) => (x === it ? { ...x, progress: 1 } : x)))}
        onInfo={(it) => host.show(it.title)}
      />
      {!thumb && (
        <p className="pvs-note" data-testid="cw-status">
          {last || "Press a card to resume; ⋯ (or Shift+F10 on a card) for more."}{" "}
          {items.length < continueItems().length && (
            <button type="button" className="lkm-link" onClick={() => setItems(continueItems())}>
              Reset
            </button>
          )}
        </p>
      )}
      <DetailModal host={host} myList={myList} setMyList={setMyList} />
    </div>
  );
}

/* ================================================================== Title detail */

export function TitleDetailDemo({ thumb }: DemoProps) {
  const [mode, setMode] = useState<"modal" | "page">(thumb ? "page" : "modal");
  const [myList, setMyList] = useState<string[]>(["night-ferry"]);
  const [rating, setRating] = useState<TitleRating>(null);
  const host = useDetail();
  const nf = byId("night-ferry")!;
  const cw = continueItems()[0]!;
  return (
    <div className="pvs-bleed" data-lkm-browse="">
      {!thumb && <SegmentedControl size="sm" aria-label="Show as" value={mode} onValueChange={setMode} options={[{ value: "modal", label: "Modal from a card" }, { value: "page", label: "Page" }]} className="pvs-seg" />}
      {mode === "modal" ? (
        <>
          <ContentRow title="Pick a title" items={catalogue().slice(0, 12)} onSelect={host.show} morphId="td-row" preview={false} eager />
          <p className="pvs-note">The artwork morphs from the card into the title page (instant with Reduce Motion). Esc, Close or the backdrop closes it and focus returns to the card.</p>
          <DetailModal host={host} myList={myList} setMyList={setMyList} rent />
        </>
      ) : (
        <TitleDetail
          mode="page"
          title={nf}
          onPlay={() => {}}
          playLabel="Resume S2 · E4"
          progress={cw.progress}
          playNote={continueText(cw).text}
          inMyList={myList.includes(nf.id)}
          onMyListChange={(on) => setMyList(on ? [...myList, nf.id] : myList.filter((x) => x !== nf.id))}
          rating={rating}
          onRatingChange={setRating}
          onShare={() => {}}
          episodes={<EpisodeList seasons={nightFerrySeasons()} titleName={nf.title} />}
          extras={extrasFor(nf)}
          moreLikeThis={moreLike(nf)}
        />
      )}
    </div>
  );
}

/* ================================================================== Episode list */

export function EpisodeListDemo() {
  const seasons = useMemo(() => nightFerrySeasons(), []);
  const [status, setStatus] = useState("");
  const [dls, setDls] = useState<Record<string, EpisodeDownload>>({ "night-ferry-s2e1": { status: "done" }, "night-ferry-s2e2": { status: "error" } });
  useEffect(() => {
    const id = window.setInterval(() => {
      setDls((m) => {
        let changed = false;
        const out: Record<string, EpisodeDownload> = {};
        for (const [k, v] of Object.entries(m)) {
          if (v.status === "downloading") {
            changed = true;
            const p = (v.progress ?? 0) + 0.06;
            out[k] = p >= 1 ? { status: "done" } : { status: "downloading", progress: p };
          } else out[k] = v;
        }
        return changed ? out : m;
      });
    }, 400);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="pvm-col" style={{ width: "min(860px, 100%)" }}>
      <EpisodeList
        seasons={seasons}
        titleName="Night Ferry"
        headingLevel={2}
        onPlay={(ep, s) => setStatus(`${(ep.progress ?? 0) > 0 && (ep.progress ?? 0) < 0.95 ? "Resuming" : "Playing"} ${s.label}, episode ${ep.number}: ${ep.title}`)}
        downloads={dls}
        onDownloadAction={(ep, a) =>
          setDls((m) => {
            const cur = m[ep.id];
            if (a === "start" || a === "retry") return { ...m, [ep.id]: { status: "downloading", progress: 0 } };
            if (a === "pause") return { ...m, [ep.id]: { status: "paused", progress: cur?.progress } };
            if (a === "resume") return { ...m, [ep.id]: { status: "downloading", progress: cur?.progress } };
            return m;
          })
        }
      />
      <p className="pvs-note" data-testid="ep-status">{status || "Season 2, episode 4 is the next one (started, 62%)."}</p>
    </div>
  );
}

/* ================================================================== My List button */

export function MyListButtonDemo() {
  const [a, setA] = useState(false);
  const [b, setB] = useState(true);
  return (
    <div className="pvs-dark pvm-col" style={{ justifyItems: "center" }}>
      <div className="pvm-row" style={{ gap: 18, flexWrap: "wrap", justifyContent: "center" }}>
        <MyListButton pressed={a} onPressedChange={setA} titleName="Night Ferry" size="sm" />
        <MyListButton pressed={a} onPressedChange={setA} titleName="Night Ferry" />
        <MyListButton pressed={a} onPressedChange={setA} titleName="Night Ferry" size="lg" />
        <MyListButton variant="pill" pressed={b} onPressedChange={setB} titleName="Paper Satellites" />
      </div>
      <p className="pvs-note" data-testid="mylist-state">Night Ferry: {a ? "in My List" : "not in My List"} · Paper Satellites: {b ? "in My List" : "not in My List"}</p>
    </div>
  );
}

/* ================================================================== Remind me + coming soon */

export function RemindMeDemo() {
  const [on, setOn] = useState(false);
  const [rem, setRem] = useState<string[]>(["tide-clock"]);
  const t = byId("afterglow")!;
  return (
    <div className="pvs-bleed pvm-col" data-lkm-browse="">
      <div className="pvm-row pvs-padrow" style={{ gap: 18, flexWrap: "wrap" }}>
        <RemindMeButton pressed={on} onPressedChange={setOn} releaseDate={t.releaseDate} titleName={t.title} />
        <RemindMeButton variant="pill" pressed={on} onPressedChange={setOn} releaseDate={t.releaseDate} titleName={t.title} announce={false} />
        <span className="pvs-note" data-testid="remind-state">{t.title}: {on ? "reminder set" : "no reminder"}</span>
      </div>
      <ComingSoonRow items={upcoming()} reminders={rem} onRemindersChange={(ids) => setRem(ids)} />
    </div>
  );
}

/* ================================================================== Rent / buy */

export function RentBuyDemo() {
  const [cur, setCur] = useState<keyof typeof PRICES>("INR");
  const [owned, setOwned] = useState<RentBuyChoice | null>(null);
  const t = byId("paper-satellites")!;
  return (
    <div className="pvm-col" style={{ width: "min(520px, 100%)" }}>
      <SegmentedControl size="sm" aria-label="Market" value={cur} onValueChange={(v) => (setCur(v), setOwned(null))} options={[{ value: "INR", label: "₹ India" }, { value: "EUR", label: "€ Germany" }, { value: "USD", label: "$ US" }]} />
      <div className="pvs-rentcard">
        <img src={t.still} alt="" width={160} height={90} />
        <div>
          <p className="pvs-rentt">{t.title}</p>
          <p className="pvs-note" style={{ margin: 0 }}>{t.year} · {t.maturity} · 1h 58m</p>
        </div>
      </div>
      <RentBuy key={cur} title={t} prices={PRICES[cur]} currency={cur} locale={LOCALES[cur]} owned={owned ? { kind: owned.kind, quality: owned.quality } : null} onConfirm={(c) => new Promise<void>((r) => window.setTimeout(() => (setOwned(c), r()), 400))} />
      {owned && (
        <button type="button" className="lkm-link" onClick={() => setOwned(null)}>
          Reset the demo
        </button>
      )}
    </div>
  );
}

/* ================================================================== Profiles */

export function ProfilePickerDemo() {
  const [profiles, setProfiles] = useState(PROFILES);
  const [who, setWho] = useState<StreamProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const { toast } = useToast();
  return (
    <div className="pvs-who pvs-whobox">
      {who ? (
        <div className="pvm-col" style={{ justifyItems: "center", padding: 40 }}>
          <ProfileAvatar seed={who.seed ?? who.id} src={who.avatar} size={96} />
          <p className="pvs-rentt" data-testid="who">Watching as {who.name}</p>
          <button type="button" className="lkm-btn" data-kind="outline" onClick={() => setWho(null)}>
            Switch profile
          </button>
        </div>
      ) : (
        <>
          <ProfilePicker
            profiles={profiles}
            onSelect={setWho}
            onAdd={() => setProfiles((p) => [...p, { id: `new-${p.length}`, name: `Profile ${p.length + 1}`, seed: `new-${p.length}` }])}
            editing={editing}
            onEditingChange={setEditing}
            onEdit={(p) => toast({ title: `Edit ${p.name}` })}
            onDelete={(p) => setProfiles((all) => all.filter((x) => x.id !== p.id))}
            verifyPin={(_, pin) => new Promise((r) => window.setTimeout(() => r(pin === PROFILE_PIN), 150))}
          />
          <p className="pvs-hint">Meera’s PIN is {PROFILE_PIN}.</p>
        </>
      )}
    </div>
  );
}

/* ================================================================== Category bar */

export function CategoryBarDemo({ thumb }: DemoProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [v, setV] = useState("home");
  const [genre, setGenre] = useState<string | null>(null);
  const nf = byId("night-ferry")!;
  return (
    <div ref={ref} className="pvs-catbox" data-lkm-browse="">
      <CategoryBar
        items={[
          { id: "home", label: "Home" },
          { id: "shows", label: "Shows" },
          { id: "films", label: "Films" },
          { id: "new", label: "New & Hot" },
          { id: "mylist", label: "My List" },
        ]}
        value={v}
        onValueChange={setV}
        genres={GENRES}
        genre={genre}
        onGenreChange={setGenre}
        scrollRef={ref}
        overlay
        start={WORDMARK}
      />
      <div className="pvs-catart" style={{ backgroundImage: `url("${nf.backdrop}")` }} aria-hidden="true" />
      {!thumb && (
        <div className="pvs-pad">
          <p className="pvs-note" data-testid="cat-state">Showing {v}{genre ? ` · ${genre}` : ""}. Scroll this box: the bar turns to glass and gets shorter.</p>
          <ContentRow title="Trending now" items={catalogue().slice(0, 10)} preview={false} />
          <ContentRow title="New episodes" variant="landscape" items={catalogue().slice(8, 18)} preview={false} />
        </div>
      )}
    </div>
  );
}

/* ================================================================== Mood tiles */

export function MoodTilesDemo() {
  const [last, setLast] = useState("");
  return (
    <div className="pvm-col" style={{ width: "min(900px, 100%)" }}>
      <MoodTiles items={MOODS} onSelect={(m) => setLast(m.label)} />
      <p className="pvs-note">{last ? `Opened “${last}”` : "Arrow keys move between tiles; it’s one Tab stop."}</p>
    </div>
  );
}

/* ================================================================== Downloads */

export function DownloadsDemo({ thumb }: DemoProps) {
  const dl = useDownloadSim(demoDownloads, !thumb);
  const [smart, setSmart] = useState(true);
  const [offline, setOffline] = useState(false);
  const [now] = useState(() => Date.now());
  return (
    <div className="pvm-col" style={{ width: "min(760px, 100%)" }}>
      {!thumb && (
        <div className="pvm-row" style={{ flexWrap: "wrap", gap: 16 }}>
          <Switch checked={offline} onCheckedChange={setOffline}>Offline</Switch>
          <button type="button" className="lkm-link" onClick={() => dl.setItems([])}>Empty</button>
          <button type="button" className="lkm-link" onClick={() => dl.setItems(demoDownloads())}>Reset</button>
        </div>
      )}
      <Downloads items={dl.items} onAction={(it, a) => (a === "play" ? undefined : dl.act(it, a))} storage={STORAGE} smart={smart} onSmartChange={setSmart} offline={offline} onBrowse={() => dl.setItems(demoDownloads())} now={now} />
    </div>
  );
}

/* ================================================================== Search */

export function BrowseSearchDemo() {
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState(["ferry", "Mei Lin", "documentary"]);
  const [picked, setPicked] = useState("");
  return (
    <div className="pvm-col" style={{ width: "min(980px, 100%)" }} data-lkm-browse="">
      <BrowseSearch value={q} onValueChange={setQ} items={[...catalogue(), ...upcoming()]} recent={recent} onSearch={(s) => setRecent((r) => [s, ...r.filter((x) => x !== s)].slice(0, 6))} onRecentRemove={(s) => setRecent((r) => r.filter((x) => x !== s))} onRecentClear={() => setRecent([])} suggestions={pick("night-ferry", "orbit-small", "kitchen-midnight")} onSelect={(t) => setPicked(t.title)} />
      <p className="pvs-note" data-testid="search-picked">{picked ? `Opened “${picked}”` : "Try “ferry”, “Mei”, “thriller” or “zzz”."}</p>
    </div>
  );
}

/* ================================================================== badges and rating */

export function TitleBadgesDemo() {
  const [r, setR] = useState<TitleRating>("up");
  return (
    <div className="pvm-col" style={{ justifyItems: "center", gap: 20 }}>
      <div className="pvm-row" style={{ gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        {["U", "7+", "13+", "16+", "18+"].map((m) => (
          <MaturityBadge key={m} rating={m} />
        ))}
        <MaturityBadge rating="16+" reasons={["language", "violence"]} showReasons />
      </div>
      <QualityBadges badges={["HD", "4K", "HDR", "5.1", "AD", "CC"]} />
      <RatingButtons value={r} onValueChange={setR} titleName="Night Ferry" />
      <p className="pvs-note">Rating: {r === "down" ? "Not for me" : r === "up" ? "I like this" : r === "love" ? "Love this" : "none"}</p>
    </div>
  );
}

/* ================================================================== Autoplay next / still watching */

export function AutoplayNextDemo({ thumb }: DemoProps) {
  const video = useRef<HTMLVideoElement>(null);
  const c = useMediaController(video);
  const [open, setOpen] = useState(!!thumb);
  const [ep, setEp] = useState(3);
  const [log, setLog] = useState("");
  const shown = useRef(false);
  const seasons = useMemo(() => nightFerrySeasons(), []);
  const next = seasons[0]!.episodes[ep] ?? seasons[0]!.episodes[0]!;
  useMediaTick(c, ({ time }) => {
    const d = c.el?.duration ?? NaN;
    if (Number.isFinite(d) && time >= d - 6 && !shown.current) {
      shown.current = true;
      setOpen(true);
    }
  });
  useEffect(() => {
    if (video.current) addDemoCaptions(video.current);
  }, []);
  return (
    <div className="pvm-col" style={{ width: "min(860px, 100%)" }}>
      <div className="pvm-video pvs-video">
        <video ref={video} playsInline preload="auto" onLoadedMetadata={(e) => addDemoCaptions(e.currentTarget)}>
          {VIDEO_SOURCES.map((s) => (
            <source key={s.type} src={s.src} type={s.type} />
          ))}
        </video>
        {!thumb && <VideoControls media={c} title={`Night Ferry · S1 · E${ep}`} />}
        <AutoplayNextCard
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (!o) setLog("Cancelled: staying on this episode");
          }}
          next={{ title: `${next.number}. ${next.title}`, subtitle: `S1 · E${next.number}`, still: next.still }}
          paused={thumb}
          onPlayNext={() => {
            setOpen(false);
            setEp((n) => n + 1);
            setLog(`Playing episode ${ep + 1}`);
            shown.current = false;
            if (video.current) {
              video.current.currentTime = 0;
              void c.play();
            }
          }}
        />
      </div>
      {!thumb && (
        <div className="pvm-row" style={{ flexWrap: "wrap" }}>
          <button type="button" className="pvm-btn" onClick={() => {
            const v = video.current;
            if (!v || !Number.isFinite(v.duration)) return;
            shown.current = false;
            v.currentTime = Math.max(0, v.duration - 8);
            void c.play();
          }}>
            Jump to 8 s before the end
          </button>
          <button type="button" className="pvm-btn" onClick={() => setOpen(true)}>Show the card now</button>
          <p className="pvs-note" data-testid="next-log" style={{ margin: 0 }}>{log || `Episode ${ep}`}</p>
        </div>
      )}
    </div>
  );
}

export function StillWatchingDemo({ thumb }: DemoProps) {
  const [open, setOpen] = useState(!!thumb);
  const [log, setLog] = useState("");
  const t = byId("night-ferry")!;
  return (
    <div className="pvm-col" style={{ width: "min(760px, 100%)" }}>
      <div className="pvm-video pvs-video" style={{ backgroundImage: `url("${t.backdrop}")`, backgroundSize: "cover" }}>
        {!open && (
          <div className="pvs-center">
            <button type="button" className="lkm-btn" data-kind="primary" onClick={() => setOpen(true)}>
              Ask “Are you still watching?”
            </button>
          </div>
        )}
        <StillWatchingPrompt open={open} onOpenChange={setOpen} titleName={t.title} onContinue={() => setLog("Continued watching")} onStop={() => setLog("Back to browse")} />
      </div>
      {!thumb && <p className="pvs-note" data-testid="still-log">{log || "Shown after a few episodes play on their own without input."}</p>}
    </div>
  );
}

/* ================================================================== generated art */

export function GeneratedArtDemo() {
  const seeds = ["night-ferry", "paper-satellites", "glasshouse", "quiet-hours", "static-bloom", "orbit-small", "copper-coast", "dust-neon"];
  return (
    <div className="pvm-col" style={{ width: "min(980px, 100%)" }}>
      <div className="pvs-artgrid">
        {seeds.map((s, i) => (
          <img key={s} src={generatedArt({ seed: s, shape: "poster", title: byId(s)?.title, tagline: i % 2 ? "A Lanternbox original" : undefined })} alt={`Generated poster: ${byId(s)?.title}`} />
        ))}
      </div>
      <div className="pvs-artgrid" data-wide="">
        {seeds.slice(0, 4).map((s) => (
          <img key={s} src={generatedArt({ seed: s, shape: "backdrop" })} alt={`Generated backdrop, seed ${s}`} />
        ))}
      </div>
      <div className="pvs-logos">
        {seeds.slice(0, 4).map((s) => (
          <img key={s} src={titleArt({ title: byId(s)!.title, seed: s })} alt={`Title art: ${byId(s)?.title}`} />
        ))}
      </div>
    </div>
  );
}

/* ================================================================== 7c: stores and games */

type GetEntry = { state: GetState; progress: number };

/** Simulates the store's downloads so Get buttons walk through their states (demo only). */
function useGetSim(live = true, initial: Record<string, GetEntry> = {}) {
  const { toast } = useToast();
  const [map, setMap] = useState<Record<string, GetEntry>>(initial);
  const failOnce = useRef(new Set(["cadence"]));
  const set = useCallback((id: string, e: Partial<GetEntry>) => setMap((m) => ({ ...m, [id]: { ...(m[id] ?? { state: "get", progress: 0 }), ...e } })), []);
  const downloading = Object.values(map).some((e) => e.state === "downloading" || e.state === "loading" || e.state === "installing");
  useEffect(() => {
    if (!live || !downloading) return;
    const t = window.setInterval(() => {
      setMap((m) => {
        const n = { ...m };
        for (const [id, e] of Object.entries(m)) {
          if (e.state === "loading") n[id] = { state: "downloading", progress: 0.02 };
          else if (e.state === "installing") n[id] = { state: "open", progress: 1 };
          else if (e.state === "downloading") {
            const p = Math.min(1, e.progress + 0.05 + ((id.length * 7) % 5) / 100);
            if (failOnce.current.has(id) && p > 0.55) {
              failOnce.current.delete(id);
              n[id] = { state: "error", progress: p };
            } else n[id] = p >= 1 ? { state: "installing", progress: 1 } : { state: "downloading", progress: p };
          }
        }
        return n;
      });
    }, 260);
    return () => window.clearInterval(t);
  }, [live, downloading]);
  const act = (a: StoreApp, action: GetAction) => {
    const cur = map[a.id];
    if (action === "open") return toast({ title: `Opening ${a.name}`, description: "Demo: nothing to open." });
    if (action === "stop") return set(a.id, { state: "get", progress: 0 });
    if (action === "cancel") return set(a.id, { state: "get", progress: 0 });
    if (action === "resume") return set(a.id, { state: "downloading" });
    if (action === "retry") return set(a.id, { state: "downloading", progress: cur?.progress ?? 0 });
    set(a.id, { state: "loading", progress: 0 });
  };
  const button = (a: StoreApp, opts: { size?: "sm" | "md"; variant?: "tinted" | "filled" | "glass" } = {}) => {
    const e = map[a.id] ?? { state: "get" as GetState, progress: 0 };
    return <GetButton key={`get-${a.id}`} state={e.state} progress={e.progress} appName={a.name} price={a.price} inAppPurchases={a.inAppPurchases} onAction={(x) => act(a, x)} size={opts.size} variant={opts.variant} openLabel={a.kind === "game" ? "Play" : "Open"} />;
  };
  return { map, act, button, set };
}

export function GetButtonDemo({ thumb }: DemoProps) {
  const sim = useGetSim(!thumb);
  const lumen = storeApp("lumen-notes");
  const quill = storeApp("quill");
  const ember = storeApp("ember-drift");
  const states: [GetState, string, number?][] = [
    ["get", "Get"], ["loading", "Loading"], ["downloading", "Downloading 42%", 0.42], ["paused", "Paused at 70%", 0.7], ["waiting", "Waiting"], ["installing", "Installing"], ["open", "Open"], ["update", "Update"], ["redownload", "Re-download"], ["error", "Error"],
  ];
  return (
    <div className="pvx-col">
      <section className="pvx-try" aria-label="Try it">
        <div className="pvx-tryrow">{[lumen, quill, ember].map((a) => <div key={a.id} className="pvx-trycell"><span>{a.name}{a.price ? " (paid)" : ""}</span>{sim.button(a, { variant: "filled" })}</div>)}</div>
        <p className="pvs-note">Press Get: spinner, a ring you can stop, then Open. The paid app asks for a second press (“Buy”). Cadence Run fails once at about 60% so you can try Retry.</p>
        <div className="pvx-tryrow">{sim.button(storeApp("cadence"))}</div>
      </section>
      {!thumb && (
        <ul className="pvx-states" aria-label="Every state">
          {states.map(([st, label, p]) => (
            <li key={st}>
              <span className="pvx-stlabel">{label}</span>
              <GetButton state={st} progress={p} appName={`Demo app (${label})`} announce={false} />
              <GetButton state={st} progress={p} appName={`Demo app (${label}, filled)`} variant="filled" size="sm" announce={false} />
            </li>
          ))}
          <li><span className="pvx-stlabel">Price + in‑app</span><GetButton state="get" price={299} appName="Priced app" inAppPurchases announce={false} /></li>
          <li className="pvx-onart"><span className="pvx-stlabel">On artwork</span><GetButton state="get" appName="App on art" variant="glass" announce={false} /><GetButton state="downloading" progress={0.3} appName="App on art, downloading" variant="glass" announce={false} /></li>
        </ul>
      )}
    </div>
  );
}

export function AppListingDemo({ thumb }: DemoProps) {
  const sim = useGetSim(!thumb);
  const { toast } = useToast();
  const [id, setId] = useState("lumen-notes");
  const a = storeApp(id);
  const e = sim.map[a.id];
  const more = storeApps().filter((x) => x.developer === a.developer && x.id !== a.id);
  const like = storeApps().filter((x) => x.category === a.category && x.id !== a.id).concat(storeApps().filter((x) => x.kind === a.kind && x.id !== a.id)).filter((x, i, arr) => arr.findIndex((y) => y.id === x.id) === i).slice(0, 6);
  return (
    <div className="pvx-col">
      {!thumb && <SegmentedControl size="sm" aria-label="App" value={id} onValueChange={setId} options={[{ value: "lumen-notes", label: "App" }, { value: "ember-drift", label: "Game" }, { value: "cadence", label: "Paid" }, { value: "new-app", label: "New, empty" }]} />}
      <AppListing
        key={a.id}
        app={a}
        getState={e?.state ?? "get"}
        progress={e?.progress}
        onGetAction={(x) => sim.act(a, x)}
        reviews={reviewsFor(a.id)}
        onSubmitReview={(d) => toast({ title: "Review sent", description: `${d.rating} stars. Demo: nothing was posted.`, kind: "success" })}
        moreByDeveloper={more}
        alsoLike={like}
        onSelectApp={(x) => setId(x.id)}
        renderAction={(x) => sim.button(x, { size: "sm" })}
        onDeveloper={(n) => toast({ title: n, description: "Developer page (demo)" })}
        onShare={(x) => toast({ title: `Share ${x.name}`, description: "Demo: nothing was shared." })}
      />
    </div>
  );
}

export function StoreRatingsDemo() {
  const a = storeApp("lumen-notes");
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  return (
    <div className="pvx-col">
      <StoreRatings average={a.rating} count={a.ratingCount} distribution={a.ratingDist} />
      <div className="pvx-reviews">{reviewsFor(a.id).map((r) => <StoreReviewCard key={r.id} review={r} headingLevel={2} />)}</div>
      <div><button type="button" className="lkm-btn" data-size="sm" onClick={() => setOpen(true)}>Write a Review</button></div>
      <StoreRatings />
      <WriteReviewSheet open={open} onOpenChange={setOpen} appName={a.name} onSubmit={(d) => toast({ title: "Review sent", description: `${d.rating} stars (demo)`, kind: "success" })} />
    </div>
  );
}

export function EditorialCardDemo({ thumb }: DemoProps) {
  const sim = useGetSim(!thumb);
  const [listing, setListing] = useState<StoreApp | null>(null);
  const { toast } = useToast();
  const stories = thumb ? STORIES.slice(0, 1) : STORIES;
  return (
    <div className="pvx-today">
      <header className="pvx-todayh">
        <p>Friday 11 December</p>
        <h2>Today</h2>
      </header>
      <div className="pvx-cards">
        {stories.map((s) => (
          <EditorialCard key={s.id} story={s} renderAction={(a) => sim.button(a, { size: "sm", variant: s.kind === "app-of-day" || s.kind === "game-of-day" ? "glass" : "tinted" })} onSelectApp={(a) => (setListing(a), toast({ title: a.name, description: "Opens the app page in the Store & games demo." }))} />
        ))}
      </div>
      {listing && <p className="pvs-note" role="status">Picked {listing.name}.</p>}
    </div>
  );
}

const LISTS = () => ({ free: chart("free"), paid: chart("paid"), grossing: chart("grossing") });

export function ChartsListDemo({ thumb }: DemoProps) {
  const sim = useGetSim(!thumb);
  const { toast } = useToast();
  const lists = useMemo(LISTS, []);
  return <ChartsList lists={thumb ? { free: lists.free.slice(0, 6) } : lists} categories={CATEGORIES} renderAction={(a) => sim.button(a, { size: "sm" })} onSelectApp={(a) => toast({ title: a.name, description: "App page (demo)" })} />;
}

export function StoreSearchDemo({ thumb }: DemoProps) {
  const sim = useGetSim(!thumb);
  const all = useMemo(() => [...storeApps(), ...chart("free", 60).slice(storeApps().length)], []);
  return <StoreSearch apps={all} trending={TRENDING} categories={CATEGORIES} renderAction={(a) => sim.button(a, { size: "sm" })} />;
}

export function StoreCollectionDemo({ thumb }: DemoProps) {
  const sim = useGetSim(!thumb);
  const calm = ["sundial", "lumen-notes", "tally", "monsoon-weather", "quill", "pantry", "metro-mate", "rangoli"].map(storeApp);
  const games = ["ember-drift", "paper-orchard", "tidal-chess"].map(storeApp);
  return (
    <div className="pvx-col pvx-gap">
      <StoreCollection id="calm" eyebrow="Collection" title="Apps for a calmer week" description="Small tools that do one thing well and get out of your way." apps={calm} renderAction={(a) => sim.button(a, { size: "sm" })} />
      {!thumb && <StoreCollection id="offline" eyebrow="Editors’ picks" title="Games to play offline" description="No signal, no problem: these play anywhere." art={generatedArt({ seed: "offline-games", shape: "backdrop", scene: 3 })} apps={games} layout="list" renderAction={(a) => sim.button(a, { size: "sm" })} />}
    </div>
  );
}

/* ---------- library */

function useLibrarySim(live = true) {
  const [games, setGames] = useState<LibraryGame[]>(() => library());
  const [collections, setCollections] = useState<LibraryCollection[]>(COLLECTIONS);
  const busy = games.some((g) => g.install === "downloading");
  useEffect(() => {
    if (!live || !busy) return;
    const t = window.setInterval(() => setGames((all) => all.map((g) => (g.install !== "downloading" ? g : (g.progress ?? 0) >= 0.98 ? { ...g, install: "installed", progress: undefined } : { ...g, progress: Math.min(1, (g.progress ?? 0) + 0.04) }))), 400);
    return () => window.clearInterval(t);
  }, [live, busy]);
  const patch = (id: string, p: Partial<LibraryGame>) => setGames((all) => all.map((g) => (g.id === id ? { ...g, ...p } : g)));
  const act = (g: LibraryGame, a: GameAction) => {
    if (a === "install" || a === "update") patch(g.id, { install: "downloading", progress: a === "update" ? 0.5 : 0 });
    else if (a === "pause") patch(g.id, { install: "paused" });
    else if (a === "resume") patch(g.id, { install: "downloading" });
    else if (a === "play") patch(g.id, { lastPlayed: Date.now() });
  };
  return { games, setGames, collections, setCollections, patch, act };
}

export function GameLibraryDemo({ thumb }: DemoProps) {
  const lib = useLibrarySim(!thumb);
  const { toast } = useToast();
  const [filter, setFilter] = useState<LibraryFilter>({});
  const coll = filter.collection ?? null;
  const setColl = (c: string | null) => setFilter((f) => ({ ...f, collection: c }));
  const [open, setOpen] = useState<string | null>(null);
  const g = open ? lib.games.find((x) => x.id === open) : null;
  return (
    <div className="pvx-lib">
      {g ? (
        <div className="pvx-libscroll">
          <GameDetail game={g} now={NOW} onBack={() => setOpen(null)} onAction={(a) => lib.act(g, a)} launchOptions={LAUNCH} onLaunch={(id) => toast({ title: `Launching (${id})`, description: "Demo" })} achievements={achievementsFor(g)} friends={FRIENDS} activity={ACTIVITY} dlc={DLC} installPath={`/Games/Library/${g.title.replace(/[^A-Za-z0-9]+/g, "")}`} onUninstall={() => lib.patch(g.id, { install: "not-installed" })} onFavouriteChange={(f) => lib.patch(g.id, { favourite: f })} collections={lib.collections} onCollectionsChange={lib.setCollections} />
        </div>
      ) : (
        <GameLibrary
          games={lib.games}
          collections={lib.collections}
          onCollectionsChange={lib.setCollections}
          filter={filter}
          onFilterChange={setFilter}
          now={NOW}
          onSelect={(x) => setOpen(x.id)}
          onAction={lib.act}
          onFavouriteChange={(x, f) => lib.patch(x.id, { favourite: f })}
          sidebar={thumb ? undefined : <LibraryCollections collections={lib.collections} onCollectionsChange={lib.setCollections} games={lib.games} value={coll} onValueChange={setColl} platforms={PLATFORMS} genres={LIB_GENRES} className="pvx-side" />}
        />
      )}
    </div>
  );
}

export function LibraryCollectionsDemo() {
  const [games] = useState(() => library(80));
  const [collections, setCollections] = useState<LibraryCollection[]>(COLLECTIONS);
  const [value, setValue] = useState<string | null>("c-couch");
  const c = collections.find((x) => x.id === value);
  const list = c ? collectionGames(c, games) : games;
  return (
    <div className="pvx-collsdemo">
      <LibraryCollections collections={collections} onCollectionsChange={setCollections} games={games} value={value} onValueChange={setValue} platforms={PLATFORMS} genres={LIB_GENRES} />
      <section aria-label="Games in the collection" className="pvx-colllist">
        <h3>{c?.name ?? "All games"} <span>{list.length}</span></h3>
        <ul>{list.slice(0, 14).map((g) => <li key={g.id}>{g.title}</li>)}</ul>
        {list.length > 14 && <p className="pvs-note">…and {list.length - 14} more</p>}
      </section>
    </div>
  );
}

export function GameDetailDemo({ thumb }: DemoProps) {
  const lib = useLibrarySim(!thumb);
  const { toast } = useToast();
  const [id, setId] = useState("g-ember");
  const [verify, setVerify] = useState<number | null>(null);
  useEffect(() => {
    if (verify == null) return;
    const t = window.setTimeout(() => setVerify(verify >= 1 ? null : Math.min(1, verify + 0.1)), 160);
    return () => window.clearTimeout(t);
  }, [verify]);
  const g = lib.games.find((x) => x.id === id)!;
  return (
    <div className="pvx-col">
      {!thumb && <SegmentedControl size="sm" aria-label="Game" value={id} onValueChange={setId} options={[{ value: "g-ember", label: "Installed" }, { value: "g-orchard", label: "Never played" }, { value: "g-huge", label: "1,204 hours" }, { value: "g-noart", label: "No art" }]} />}
      <GameDetail game={g} now={NOW} onAction={(a) => lib.act(g, a)} launchOptions={LAUNCH} onLaunch={(o) => toast({ title: `Launching: ${LAUNCH.find((x) => x.id === o)?.label}`, description: "Demo" })} achievements={achievementsFor(g)} friends={id === "g-orchard" ? [] : FRIENDS} activity={id === "g-orchard" ? [] : ACTIVITY} dlc={id === "g-ember" ? DLC : []} onDlcAction={(d, a) => toast({ title: `${a === "buy" ? "Buy" : "Install"} ${d.name}`, description: "Demo" })} installPath={`/Games/Library/${g.title.replace(/[^A-Za-z0-9]+/g, "")}`} onVerify={() => setVerify(0)} verifyProgress={verify} onUninstall={() => lib.patch(g.id, { install: "not-installed" })} onFavouriteChange={(f) => lib.patch(g.id, { favourite: f })} collections={lib.collections} onCollectionsChange={lib.setCollections} />
    </div>
  );
}

const MBs = 1_000_000;
function useDownloadMonitorSim(live = true) {
  const [tasks, setTasks] = useState<DownloadTask[]>(() => demoTasks(library(20)));
  const [hist, setHist] = useState<number[]>(() => Array.from({ length: 40 }, (_, i) => (18 + Math.sin(i / 3) * 4 + ((i * 37) % 7)) * MBs));
  const [limit, setLimit] = useState<number | null>(null);
  const activeDownloading = tasks.some((t) => t.status === "downloading");
  useEffect(() => {
    if (!live) return;
    const t = window.setInterval(() => {
      const raw = (16 + Math.random() * 10) * MBs;
      const sp = activeDownloading ? (limit ? Math.min(raw, limit * (0.92 + Math.random() * 0.08)) : raw) : 0;
      setHist((h) => [...h.slice(-59), sp]);
      if (!activeDownloading) return;
      setTasks((all) => {
        const i = all.findIndex((x) => x.status === "downloading");
        if (i < 0) return all;
        const a = all[i]!;
        const done = Math.min(a.bytesTotal, (a.bytesDone ?? 0) + sp * 60); // demo time runs 60× faster
        const next = all.slice();
        if (done >= a.bytesTotal) {
          next[i] = { ...a, bytesDone: done, status: "done", finishedAt: Date.now() };
          const q = next.findIndex((x) => x.status === "queued");
          if (q >= 0) next[q] = { ...next[q]!, status: "downloading" };
        } else next[i] = { ...a, bytesDone: done };
        return next;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [live, activeDownloading, limit]);
  const act = (task: DownloadTask, a: DownloadTaskAction) => {
    setTasks((all) => {
      let next = all.slice();
      const i = next.findIndex((x) => x.id === task.id);
      const cur = next[i]!;
      if (a === "pause") next[i] = { ...cur, status: "paused" };
      else if (a === "resume") next[i] = { ...cur, status: "downloading" };
      else if (a === "retry") next[i] = { ...cur, status: "queued", error: undefined };
      else if (a === "remove" || a === "cancel") next = next.filter((x) => x.id !== task.id);
      else if (a === "start") {
        next = next.map((x) => (x.status === "downloading" || x.status === "paused" ? { ...x, status: "queued" as const } : x));
        const j = next.findIndex((x) => x.id === task.id);
        const [moved] = next.splice(j, 1);
        next.unshift({ ...moved!, status: "downloading", error: undefined });
      }
      return next;
    });
  };
  const reorder = (ids: string[]) => setTasks((all) => {
    const q = ids.map((id) => all.find((x) => x.id === id)!).filter(Boolean);
    const rest = all.filter((x) => !ids.includes(x.id));
    const at = all.findIndex((x) => ids.includes(x.id));
    return [...rest.slice(0, at), ...q, ...rest.slice(at)];
  });
  return { tasks, hist, limit, setLimit, act, reorder };
}

export function DownloadMonitorDemo({ thumb }: DemoProps) {
  const d = useDownloadMonitorSim(!thumb);
  const { toast } = useToast();
  const [offline, setOffline] = useState(false);
  return (
    <div className="pvx-col">
      {!thumb && <Switch checked={offline} onCheckedChange={setOffline}>Simulate offline</Switch>}
      <DownloadMonitor tasks={d.tasks} speedHistory={d.hist} diskSpeed={(d.hist[d.hist.length - 1] ?? 0) * 1.3} limit={d.limit} onLimitChange={d.setLimit} onAction={(t, a) => (a === "play" ? toast({ title: `Playing ${t.game.title}`, description: "Demo" }) : d.act(t, a))} onReorder={d.reorder} offline={offline} now={NOW} />
    </div>
  );
}

/* ---------- account */

export function SignInApprovalDemo({ thumb }: DemoProps) {
  const [round, setRound] = useState(0);
  const [exp, setExp] = useState(() => Date.now() + 60_000);
  const [status, setStatus] = useState<SignInStatus>("pending");
  const [variant, setVariant] = useState<"card" | "sheet">("card");
  const [open, setOpen] = useState(true);
  const [pick, setPick] = useState<"pick" | "compare">("pick");
  const { toast } = useToast();
  const reset = () => (setRound((r) => r + 1), setExp(Date.now() + 60_000), setStatus("pending"), setOpen(true));
  const req = { ...SIGNIN, time: exp - 60_000, choices: pick === "pick" ? SIGNIN.choices : undefined };
  return (
    <div className="pvx-col">
      {!thumb && (
        <div className="pvx-ctl">
          <SegmentedControl size="sm" aria-label="Layout" value={variant} onValueChange={(v) => (setVariant(v), setOpen(true))} options={[{ value: "card", label: "Card" }, { value: "sheet", label: "Sheet" }]} />
          <SegmentedControl size="sm" aria-label="Number match" value={pick} onValueChange={setPick} options={[{ value: "pick", label: "Pick the number" }, { value: "compare", label: "Compare" }]} />
          <button type="button" className="lkm-btn" data-size="sm" onClick={reset}>New request</button>
          <button type="button" className="lkm-btn" data-size="sm" onClick={() => setExp(Date.now() + 1500)}>Expire in 1 s</button>
        </div>
      )}
      <div className="pvx-sia">
        <div className="pvx-other" aria-label="The other device (demo)" role="group">
          <span className="lkm-demo">Demo</span>
          <p>On the laptop that’s signing in:</p>
          <strong>{SIGNIN.code}</strong>
        </div>
        <div className="pvx-siabox" data-lks-bounds="">
          <SignInApproval key={round} request={req} expiresAt={exp} status={status} onStatusChange={setStatus} variant={variant} open={open} onOpenChange={setOpen} onSecure={() => toast({ title: "Secure your account", description: "Demo: would change your password and sign out everywhere." })} contained={variant === "sheet"} />
          {variant === "sheet" && !open && <button type="button" className="lkm-btn" data-size="sm" onClick={() => setOpen(true)}>Show the request</button>}
        </div>
      </div>
    </div>
  );
}

export function DevicesListDemo() {
  const [devices, setDevices] = useState<AccountDevice[]>(ACCOUNT_DEVICES);
  return (
    <div className="pvx-col">
      <DevicesList devices={devices} now={NOW} onSignOut={(d) => setDevices((all) => all.filter((x) => x.id !== d.id))} onSignOutOthers={() => setDevices((all) => all.filter((x) => x.current))} />
      <div><button type="button" className="lkm-btn" data-size="sm" onClick={() => setDevices(ACCOUNT_DEVICES)}>Reset devices</button></div>
    </div>
  );
}

export function TwoFactorDemo() {
  const [enabled, setEnabled] = useState(false);
  const [n, setN] = useState(1);
  const codes = useMemo(() => demoBackupCodes(n), [n]);
  return (
    <TwoFactorSetup
      enabled={enabled}
      onEnabledChange={setEnabled}
      secret={DEMO_SECRET}
      accountLabel="aarav@example.test"
      phoneEnding="4821"
      verifyCode={(c) => new Promise((res) => window.setTimeout(() => res(c === DEMO_OTP), 300))}
      backupCodes={codes}
      onRegenerateCodes={() => {
        const next = demoBackupCodes(n + 1);
        setN((x) => x + 1);
        return next;
      }}
      demoHint={<>the code is <strong>{DEMO_OTP}</strong>; anything else is wrong.</>}
    />
  );
}

/* ---------- showcase */

const CoverFlow3DLazy = lazy(() => import("@aadi-ui/react-three").then((m) => ({ default: m.CoverFlow3D })));
type StoreTab = "today" | "charts" | "search" | "library" | "account";
const STORE_TABS: { id: StoreTab; label: string; icon: "sparkle" | "chart" | "search" | "gamepad" | "user" }[] = [
  { id: "today", label: "Today", icon: "sparkle" },
  { id: "charts", label: "Charts", icon: "chart" },
  { id: "search", label: "Search", icon: "search" },
  { id: "library", label: "Library", icon: "gamepad" },
  { id: "account", label: "Account", icon: "user" },
];

export function StoreAppDemo({ thumb }: DemoProps) {
  const root = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  const [tab, setTab] = useState<StoreTab>("today");
  const [listing, setListing] = useState<string | null>(null);
  const [game, setGame] = useState<string | null>(null);
  const [libView, setLibView] = useState<"games" | "downloads">("games");
  const [libFilter, setLibFilter] = useState<LibraryFilter>({});
  const coll = libFilter.collection ?? null;
  const setColl = (c: string | null) => setLibFilter((f) => ({ ...f, collection: c }));
  const [sia, setSia] = useState<{ open: boolean; exp: number; status: SignInStatus; n: number } | null>(null);
  const [devices, setDevices] = useState<AccountDevice[]>(ACCOUNT_DEVICES);
  const [tfa, setTfa] = useState(false);
  const [featured, setFeatured] = useState("paper-orchard");
  const sim = useGetSim(!thumb);
  const lib = useLibrarySim(!thumb);
  const dl = useDownloadMonitorSim(!thumb && tab === "library");
  const { toast } = useToast();
  const lists = useMemo(LISTS, []);
  const searchable = useMemo(() => [...storeApps(), ...chart("free", 60).slice(storeApps().length)], []);
  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setNarrow((e?.contentRect.width ?? 1000) < 700));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // A sign-in request pops in a few seconds after you first open Account.
  const popped = useRef(false);
  useEffect(() => {
    if (tab !== "account" || popped.current || thumb) return;
    const t = window.setTimeout(() => {
      popped.current = true;
      setSia({ open: true, exp: Date.now() + 90_000, status: "pending", n: 1 });
    }, 3500);
    return () => window.clearTimeout(t);
  }, [tab, thumb]);
  const go = (t: StoreTab) => {
    setTab(t);
    setListing(null);
    setGame(null);
    pane.current?.scrollTo({ top: 0 });
  };
  const open = (a: StoreApp) => {
    setListing(a.id);
    pane.current?.scrollTo({ top: 0 });
  };
  const featuredApps = ["ember-drift", "lumen-notes", "tally", "paper-orchard", "sundial", "tidal-chess", "monsoon-weather", "cadence", "rangoli", "brightboard"].map(storeApp);
  const flowItems = useMemo(() => featuredApps.map((a) => ({ id: a.id, title: a.name, subtitle: a.category, art: generatedArt({ seed: `feat-${a.id}`, shape: "square", title: a.name }) })), []); // eslint-disable-line react-hooks/exhaustive-deps
  const la = listing ? storeApp(listing) : null;
  const g = game ? lib.games.find((x) => x.id === game) : null;

  const body = (() => {
    if (la) {
      const e = sim.map[la.id];
      return (
        <div className="pvx-page">
          <button type="button" className="pvx-back" onClick={() => setListing(null)}><MediaIconBack /> {STORE_TABS.find((x) => x.id === tab)?.label}</button>
          <AppListing app={la} getState={e?.state ?? "get"} progress={e?.progress} onGetAction={(x) => sim.act(la, x)} reviews={reviewsFor(la.id)} onSubmitReview={() => toast({ title: "Review sent (demo)", kind: "success" })} moreByDeveloper={storeApps().filter((x) => x.developer === la.developer && x.id !== la.id)} alsoLike={storeApps().filter((x) => x.category === la.category && x.id !== la.id).slice(0, 6)} onSelectApp={open} renderAction={(x) => sim.button(x, { size: "sm" })} onShare={() => toast({ title: "Share (demo)" })} contained />
        </div>
      );
    }
    switch (tab) {
      case "today":
        return (
          <div className="pvx-page">
            <header className="pvx-todayh"><p>Friday 11 December</p><h2>Today</h2></header>
            <section className="pvx-feat" aria-labelledby="pvx-feat-h">
              <h3 id="pvx-feat-h" className="lkm-sec__h">Featured</h3>
              {thumb ? <div style={{ height: 240 }} /> : (
                <Suspense fallback={<div style={{ height: narrow ? 220 : 280 }} />}>
                  <CoverFlow3DLazy items={flowItems} value={featured} onValueChange={setFeatured} onSelect={(c) => open(storeApp(c.id))} label="Featured apps and games" height={narrow ? 220 : 280} />
                </Suspense>
              )}
            </section>
            <div className="pvx-cards">
              {STORIES.map((s) => <EditorialCard key={s.id} story={s} contained renderAction={(a) => sim.button(a, { size: "sm", variant: s.kind === "app-of-day" || s.kind === "game-of-day" ? "glass" : "tinted" })} onSelectApp={open} />)}
            </div>
            <AppShelf title="Apps We Love" apps={storeApps().filter((a) => a.kind !== "game").slice(0, 9)} onSelect={open} renderAction={(a) => sim.button(a, { size: "sm" })} />
          </div>
        );
      case "charts":
        return <div className="pvx-page"><ChartsList lists={lists} categories={CATEGORIES} renderAction={(a) => sim.button(a, { size: "sm" })} onSelectApp={open} /></div>;
      case "search":
        return <div className="pvx-page"><h2 className="pvx-h">Search</h2><StoreSearch apps={searchable} trending={TRENDING} categories={CATEGORIES} renderAction={(a) => sim.button(a, { size: "sm" })} onSelectApp={open} /></div>;
      case "library":
        if (g) return <div className="pvx-page"><GameDetail game={g} now={NOW} onBack={() => setGame(null)} onAction={(a) => lib.act(g, a)} launchOptions={LAUNCH} onLaunch={() => toast({ title: "Launching (demo)" })} achievements={achievementsFor(g)} friends={FRIENDS} activity={ACTIVITY} dlc={g.id === "g-ember" ? DLC : []} installPath={`/Games/Library/${g.title.replace(/[^A-Za-z0-9]+/g, "")}`} onUninstall={() => lib.patch(g.id, { install: "not-installed" })} onFavouriteChange={(f) => lib.patch(g.id, { favourite: f })} collections={lib.collections} onCollectionsChange={lib.setCollections} /></div>;
        return (
          <div className="pvx-page pvx-libpage">
            <SegmentedControl size="sm" aria-label="Library view" value={libView} onValueChange={setLibView} options={[{ value: "games", label: "Games" }, { value: "downloads", label: `Downloads (${dl.tasks.filter((x) => x.status !== "done").length})` }]} />
            {libView === "games" ? (
              <div className="pvx-libbox">
                <GameLibrary games={lib.games} collections={lib.collections} onCollectionsChange={lib.setCollections} filter={libFilter} onFilterChange={setLibFilter} now={NOW} onSelect={(x) => setGame(x.id)} onAction={lib.act} onFavouriteChange={(x, f) => lib.patch(x.id, { favourite: f })} sidebar={narrow ? undefined : <LibraryCollections collections={lib.collections} onCollectionsChange={lib.setCollections} games={lib.games} value={coll} onValueChange={setColl} platforms={PLATFORMS} genres={LIB_GENRES} className="pvx-side" />} />
              </div>
            ) : (
              <DownloadMonitor tasks={dl.tasks} speedHistory={dl.hist} diskSpeed={(dl.hist[dl.hist.length - 1] ?? 0) * 1.3} limit={dl.limit} onLimitChange={dl.setLimit} onAction={(t, a) => (a === "play" ? toast({ title: `Playing ${t.game.title} (demo)` }) : dl.act(t, a))} onReorder={dl.reorder} now={NOW} />
            )}
          </div>
        );
      case "account":
        return (
          <div className="pvx-page pvx-acct">
            <h2 className="pvx-h">Account</h2>
            <div><button type="button" className="lkm-btn" data-size="sm" onClick={() => setSia({ open: true, exp: Date.now() + 90_000, status: "pending", n: (sia?.n ?? 0) + 1 })}><span className="lkm-demo">Demo</span> Simulate a sign-in request</button></div>
            <DevicesList devices={devices} now={NOW} headingLevel={3} onSignOut={(d) => setDevices((all) => all.filter((x) => x.id !== d.id))} onSignOutOthers={() => setDevices((all) => all.filter((x) => x.current))} />
            <TwoFactorSetup enabled={tfa} onEnabledChange={setTfa} secret={DEMO_SECRET} accountLabel="aarav@example.test" phoneEnding="4821" verifyCode={(c) => c === DEMO_OTP} backupCodes={demoBackupCodes(3)} onRegenerateCodes={() => demoBackupCodes(4)} demoHint={<>the code is <strong>{DEMO_OTP}</strong>.</>} />
          </div>
        );
    }
  })();

  return (
    <div ref={root} className="pvx-app" data-narrow={narrow || undefined} data-lks-bounds="" data-lkm-browse="">
      {!narrow && (
        <nav className="pvx-side-nav" aria-label="Store">
          <p className="pvx-brand"><span aria-hidden="true" className="pvx-mark" />Store <span className="lkm-demo">Demo</span></p>
          {STORE_TABS.map((t) => (
            <button key={t.id} type="button" className="pvx-navbtn" aria-current={tab === t.id ? "page" : undefined} onClick={() => go(t.id)}>
              <MediaIcon name={t.icon} /> {t.label}
            </button>
          ))}
        </nav>
      )}
      <div ref={pane} className="pvx-pane" data-tabs={narrow || undefined} role="region" aria-label={`Store: ${la ? la.name : g ? g.title : STORE_TABS.find((x) => x.id === tab)?.label}`}>
        {body}
      </div>
      {narrow && (
        <nav className="pvs-tabs pvx-tabs" aria-label="Store">
          {STORE_TABS.map((t) => (
            <button key={t.id} type="button" className="pvs-tab" aria-current={tab === t.id ? "page" : undefined} onClick={() => go(t.id)}>
              <MediaIcon name={t.icon} size={24} />
              {t.label}
            </button>
          ))}
        </nav>
      )}
      {sia && (
        <SignInApproval key={sia.n} request={{ ...SIGNIN, time: sia.exp - 90_000 }} expiresAt={sia.exp} status={sia.status} onStatusChange={(s) => setSia((x) => (x ? { ...x, status: s } : x))} variant="sheet" open={sia.open} onOpenChange={(o) => setSia((x) => (x ? { ...x, open: o } : x))} onSecure={() => toast({ title: "Secure your account (demo)" })} contained />
      )}
    </div>
  );
}

function MediaIconBack() {
  return <MediaIcon name="chevronLeft" size={18} className="lkm-flip" />;
}
