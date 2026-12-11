// Batch 7a: server-render every @aadi-ui/media component with no DOM, as Next.js would.
// Run like ssr.mjs (`node ssr_7a.mjs` in the consumer app), or from source with Vite's SSR loader:
//   node -e "import('vite').then(async v=>{const s=await v.createServer({configFile:'apps/preview/vite.config.ts',server:{middlewareMode:true},appType:'custom'});await s.ssrLoadModule('/tests/consumer/ssr_7a.mjs');await s.close()})"
// Expect "all server-rendered" and no warnings on stderr.
import { createElement as h, useRef } from "react";
import { renderToString } from "react-dom/server";
import * as M from "@aadi-ui/media";

const noop = () => {};
const track = (i, extra = {}) => ({ id: `t${i}`, title: `Song ${i}`, artist: "Someone", album: "Album", duration: 30 + i, artwork: i % 2 ? undefined : "/art.png", ...extra });
const tracks = [track(1, { explicit: true, lyrics: "[00:01.00]One\n[00:03.00]Two" }), track(2), track(3, { title: "A very long title ".repeat(8) })];
const entries = tracks.map((t, i) => ({ key: `k${i}`, track: t, queued: i === 1 }));
const lrc = "[ti:x]\n[00:00.50] \n[00:02.00]Line one\n[00:04.00][00:08.00]Chorus\n[00:06.00]Line three";
const devices = [
  { id: "this", name: "This device", kind: "phone", volume: 0.5 },
  { id: "sp", name: "Speaker", kind: "speaker", detail: "Living room" },
  { id: "tv", name: "TV", kind: "tv", disabled: true, detail: "Off" },
];

// Hooks need a component; each wrapper renders what an app would on the server.
function WithController({ children }) {
  const ref = useRef(null);
  const c = M.useMediaController(ref);
  return h("div", null, h("audio", { ref }), children(c));
}
function WithPlayer() {
  const ref = useRef(null);
  const p = M.usePlayer({ media: ref, tracks, from: "Album" });
  const s = M.useMediaState(p.controller);
  M.useMediaTime(p.controller);
  return h("div", null, h("audio", { ref }), h(M.MiniPlayer, { media: p.controller, track: p.track, onOpen: noop, onNext: p.next, contained: true }), String(s.paused));
}
function WithSleep() {
  const c = M.useMediaController(null);
  const t = M.useSleepTimer(c);
  return h("span", null, t.mode.kind);
}
function ArtColor() {
  const a = M.useArtworkColor("/art.png", "#335");
  return h("span", { style: { background: a.deep } }, a.color);
}

const cases = {
  Controller: h(WithController, null, (c) => h(M.PlayButton, { media: c })),
  Player: h(WithPlayer),
  Playlist: h(() => { const p = M.usePlaylist({ tracks, repeat: "all" }); return h("span", null, p.upNext.length); }),
  Reducer: h("span", null, M.playlistReducer(M.EMPTY_PLAYLIST, { type: "load", tracks }).order.length),
  Formats: h("span", null, [M.formatTime(83), M.formatTime(NaN), M.formatRemaining(10, 225), M.spokenTime(83), M.positionText(83, 225), M.parseLrc(lrc).length, M.lineAt(M.parseLrc(lrc), 5)].join(" ")),
  Artwork: h(M.Artwork, { src: "/x.png", size: 64 }),
  ArtworkEmpty: h(M.Artwork, { alt: "No cover" }),
  ArtColor: h(ArtColor),
  Icons: h("div", null, ...M.mediaIconNames.map((n) => h(M.MediaIcon, { key: n, name: n }))),
  Scrubber: h(M.Scrubber, { deferSeek: true, renderPreview: (t) => String(t) }),
  ScrubberNoTimes: h(M.Scrubber, { showTimes: false, size: "lg", disabled: true }),
  ProgressLine: h(M.ProgressLine, {}),
  PlayButton: h(M.PlayButton, { size: "lg" }),
  SkipButtons: h("div", null, h(M.SkipButton, { direction: "next", onClick: noop }), h(M.SkipButton, { direction: "previous", disabled: true })),
  Shuffle: h(M.ShuffleButton, { pressed: true, onPressedChange: noop }),
  Repeat: h(M.RepeatButton, { value: "one", onValueChange: noop }),
  Volume: h(M.VolumeSlider, { muteButton: true }),
  OutputButton: h(M.OutputButton, { current: "Speaker", active: true }),
  ScrollingText: h(M.ScrollingText, null, "A long title"),
  Equalizer: h("div", null, h(M.EqualizerBars, {}), h(M.EqualizerBars, { playing: false, label: "Now playing" })),
  Explicit: h(M.ExplicitBadge, {}),
  TrackRow: h(M.TrackRow, { track: tracks[0], number: 1, current: true, playing: true, onClick: noop, onPlayNext: noop, onAddToQueue: noop }),
  TrackRowDisabled: h(M.TrackRow, { track: tracks[2], disabled: true }),
  TrackList: h(M.TrackList, { tracks, currentId: "t2", playing: true, onPlay: noop, onPlayNext: noop, onAddToQueue: noop }),
  AlbumHeader: h(M.AlbumHeader, { title: "Album", artist: "Someone", artwork: "/a.png", year: 2026, meta: "Ambient", onPlay: noop, onShuffle: noop, accent: "#c2305a", playing: true }),
  MiniPlayer: h(M.MiniPlayer, { track: tracks[0], onOpen: noop, onNext: noop, output: h(M.OutputButton, {}) }),
  MiniPlayerExpanded: h(M.MiniPlayer, { track: tracks[2], expanded: true, contained: true, bottomOffset: 64 }),
  MiniPlayerNone: h(M.MiniPlayer, {}),
  NowPlayingPortal: h(M.NowPlaying, { open: true, onOpenChange: noop, track: tracks[0] }),
  NowPlayingContained: h(M.NowPlaying, { open: true, onOpenChange: noop, contained: true, track: tracks[0], from: "Album", onNext: noop, onPrevious: noop, shuffle: true, onShuffleChange: noop, repeat: "all", onRepeatChange: noop, lyrics: h(M.Lyrics, { lyrics: lrc }), queue: h(M.Queue, { items: entries }), output: h(M.OutputButton, {}), actions: h(M.SleepTimer, {}) }),
  NowPlayingPanel: h(M.NowPlaying, { open: true, onOpenChange: noop, contained: true, track: tracks[1], defaultPanel: "lyrics", lyrics: h(M.Lyrics, { lyrics: "Plain words\nmore words" }) }),
  NowPlayingClosed: h(M.NowPlaying, { open: false, onOpenChange: noop, contained: true, track: tracks[0] }),
  Queue: h(M.Queue, { items: entries, playingFrom: "Album", history: entries.slice(0, 1), onMove: noop, onRemove: noop, onClear: noop, onSelect: noop, onReplay: noop, headingLevel: 2 }),
  QueueEmpty: h(M.Queue, { items: [], onClear: noop }),
  LyricsSynced: h(M.Lyrics, { lyrics: lrc }),
  LyricsLines: h(M.Lyrics, { lyrics: [{ time: 0, text: "a" }, { time: 2, text: "" }] }),
  LyricsPlain: h(M.Lyrics, { lyrics: "Verse one\n\nVerse two" }),
  LyricsEmpty: h(M.Lyrics, { lyrics: "" }),
  OutputPicker: h(M.OutputPicker, { devices, value: "this", onValueChange: noop, onVolumeChange: noop }),
  SleepTimer: h(M.SleepTimer, { presets: [0.25, 15, 60] }),
  SleepHook: h(WithSleep),
  VideoControls: h(M.VideoControls, { title: "Clip", renderPreview: () => "p", output: h(M.OutputButton, {}) }),
  Support: h("span", null, String(M.supportsSinkId())),
};

// Any React warning during render counts as a failure.
const warnings = [];
const origError = console.error;
const origWarn = console.warn;
console.error = (...a) => warnings.push(a.join(" "));
console.warn = (...a) => warnings.push(a.join(" "));
let fail = 0;
for (const [name, el] of Object.entries(cases)) {
  const before = warnings.length;
  try {
    const html = renderToString(el);
    if (warnings.length > before) {
      fail++;
      origError("FAIL", name, warnings.slice(before).join(" | ").slice(0, 300));
    } else console.log("PASS", name.padEnd(20), html.length, "bytes");
  } catch (e) {
    fail++;
    console.log("FAIL", name, String(e).slice(0, 300));
  }
}
console.error = origError;
console.warn = origWarn;
console.log(fail ? `${fail} failed` : `all server-rendered (${Object.keys(cases).length} cases)`);
if (typeof process !== "undefined" && process.argv[1]?.endsWith("ssr_7a.mjs")) process.exit(fail ? 1 : 0);
else if (fail) throw new Error(`${fail} SSR cases failed`);
