/**
 * Queue model: the order tracks play in, with shuffle, repeat and "Play next" / "Add to queue".
 * `playlistReducer` is pure (tests and other state managers can use it directly);
 * `usePlaylist` wraps it; `usePlayer` wires a playlist to a media element.
 */
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import type { LyricLine } from "./format";
import { MediaController, useMediaController, useMediaSession, useMediaState, type MediaInput } from "./controller";

/** A playable item. Only `id`, `title` and `artist` are required. */
export interface Track {
  /** Stable id (unique per track, not per queue entry). */
  id: string;
  /** Title. */
  title: string;
  /** Artist (or show, or channel). */
  artist: string;
  /** Album or collection. */
  album?: string;
  /** Artwork URL. */
  artwork?: string;
  /** Media URL that `usePlayer` puts on the element. */
  src?: string;
  /** Known length in seconds (shown before metadata loads). */
  duration?: number;
  /** Explicit content (shows a generic "E" badge). */
  explicit?: boolean;
  /** Lyrics: LRC text, parsed lines, or plain text. */
  lyrics?: string | LyricLine[];
}

/** One slot in the queue. The same track can be queued twice; `key` tells them apart. */
export interface QueueEntry<T extends Track = Track> {
  /** Unique per entry. */
  key: string;
  /** The track. */
  track: T;
  /** Added by the user with Play next / Add to queue (plays before the rest of the source). */
  queued?: boolean;
}

/** Repeat: off, the whole queue, or the current track. */
export type RepeatMode = "off" | "all" | "one";

export interface PlaylistState<T extends Track = Track> {
  /** Original order (what turning shuffle off goes back to). */
  source: QueueEntry<T>[];
  /** Play order (shuffled when `shuffle`). */
  order: QueueEntry<T>[];
  /** Index of the current entry in `order` (-1 when empty). */
  index: number;
  /** Shuffle on. */
  shuffle: boolean;
  /** Repeat mode. */
  repeat: RepeatMode;
  /** Entries played before the current one, most recent last (max 50). */
  history: QueueEntry<T>[];
  /** "Playing from" label (album or playlist name). */
  from: string;
}

export type PlaylistAction<T extends Track = Track> =
  | { type: "load"; tracks: T[]; index?: number; from?: string; shuffle?: boolean; random?: () => number }
  | { type: "playAt"; index: number }
  | { type: "playKey"; key: string }
  | { type: "next"; auto?: boolean; random?: () => number }
  | { type: "previous" }
  | { type: "shuffle"; on: boolean; random?: () => number }
  | { type: "repeat"; mode: RepeatMode }
  | { type: "playNext"; track: T }
  | { type: "addToQueue"; track: T }
  | { type: "move"; key: string; to: number }
  | { type: "remove"; key: string }
  | { type: "clear" }
  | { type: "replay"; key: string };

let seq = 0;
const entry = <T extends Track>(track: T, queued?: boolean): QueueEntry<T> => ({ key: `q${++seq}-${track.id}`, track, queued });

function shuffled<X>(list: X[], random: () => number = Math.random): X[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const pushHistory = <T extends Track>(s: PlaylistState<T>, e: QueueEntry<T> | undefined) => (e ? [...s.history.filter((h) => h.key !== e.key), e].slice(-50) : s.history);

export const EMPTY_PLAYLIST: PlaylistState = { source: [], order: [], index: -1, shuffle: false, repeat: "off", history: [], from: "" };

/** Pure reducer for the queue. */
export function playlistReducer<T extends Track>(s: PlaylistState<T>, a: PlaylistAction<T>): PlaylistState<T> {
  const cur = s.order[s.index];
  switch (a.type) {
    case "load": {
      const source = a.tracks.map((t) => entry(t));
      const start = Math.min(Math.max(0, a.index ?? 0), Math.max(0, source.length - 1));
      const shuffle = a.shuffle ?? s.shuffle;
      let order = source;
      let index = source.length ? start : -1;
      if (shuffle && source.length) {
        const first = a.index == null ? source[Math.floor((a.random ?? Math.random)() * source.length)]! : source[start]!;
        order = [first, ...shuffled(source.filter((e) => e !== first), a.random)];
        index = 0;
      }
      return { ...s, source, order, index, shuffle, history: pushHistory(s, cur), from: a.from ?? s.from };
    }
    case "playAt": {
      if (a.index < 0 || a.index >= s.order.length || a.index === s.index) return s;
      return { ...s, index: a.index, history: pushHistory(s, cur) };
    }
    case "playKey": {
      const i = s.order.findIndex((e) => e.key === a.key);
      return i < 0 ? s : playlistReducer(s, { type: "playAt", index: i });
    }
    case "next": {
      if (!s.order.length) return s;
      if (s.index < s.order.length - 1) return { ...s, index: s.index + 1, history: pushHistory(s, cur) };
      if (s.repeat === "all" || (s.repeat === "one" && !a.auto)) {
        // Wrap around; a shuffled queue gets a fresh order (the track that just ended never comes first).
        let order = s.order;
        if (s.shuffle && s.order.length > 2) {
          order = shuffled(s.order, a.random);
          if (order[0]!.key === cur?.key) [order[0], order[1]] = [order[1]!, order[0]!];
        }
        return { ...s, order, index: 0, history: pushHistory(s, cur) };
      }
      return s; // end of queue, repeat off
    }
    case "previous": {
      if (s.index > 0) return { ...s, index: s.index - 1, history: pushHistory(s, cur) };
      if (s.repeat === "all" && s.order.length > 1) return { ...s, index: s.order.length - 1, history: pushHistory(s, cur) };
      return s;
    }
    case "shuffle": {
      if (a.on === s.shuffle) return s;
      if (!cur) return { ...s, shuffle: a.on };
      if (a.on) {
        const upcoming = shuffled(s.order.filter((e) => e !== cur), a.random);
        // Keep user-queued entries right after the current one, in their order.
        const queued = upcoming.filter((e) => e.queued);
        const rest = upcoming.filter((e) => !e.queued);
        return { ...s, shuffle: true, order: [cur, ...queued, ...rest], index: 0 };
      }
      const i = s.source.findIndex((e) => e.key === cur.key);
      return { ...s, shuffle: false, order: s.source, index: Math.max(0, i) };
    }
    case "repeat":
      return a.mode === s.repeat ? s : { ...s, repeat: a.mode };
    case "playNext":
    case "addToQueue": {
      const e = entry(a.track, true);
      if (!cur) return { ...s, source: [e], order: [e], index: 0 };
      const insertAt = (list: QueueEntry<T>[], at: number) => {
        let i = at + 1;
        if (a.type === "addToQueue") while (i < list.length && list[i]!.queued) i++;
        return [...list.slice(0, i), e, ...list.slice(i)];
      };
      const order = insertAt(s.order, s.index);
      const si = s.source.findIndex((x) => x.key === cur.key);
      const source = s.shuffle ? insertAt(s.source, si) : order;
      return { ...s, order, source };
    }
    case "move": {
      const from = s.order.findIndex((e) => e.key === a.key);
      if (from < 0 || from === s.index) return s;
      // Only upcoming entries move, and only within Up Next.
      const to = Math.min(Math.max(a.to, s.index + 1), s.order.length - 1);
      if (to === from) return s;
      const order = [...s.order];
      const [m] = order.splice(from, 1);
      order.splice(to, 0, m!);
      return { ...s, order, source: s.shuffle ? s.source : order };
    }
    case "remove": {
      const i = s.order.findIndex((e) => e.key === a.key);
      if (i < 0) return s;
      const order = s.order.filter((e) => e.key !== a.key);
      const source = s.source.filter((e) => e.key !== a.key);
      let index = s.index;
      if (i < s.index) index--;
      else if (i === s.index) index = Math.min(index, order.length - 1);
      return { ...s, order, source, index };
    }
    case "clear": {
      if (!cur) return s;
      const keep = new Set(s.order.slice(0, s.index + 1).map((e) => e.key));
      return { ...s, order: s.order.slice(0, s.index + 1), source: s.source.filter((e) => keep.has(e.key)) };
    }
    case "replay": {
      const h = s.history.find((e) => e.key === a.key);
      if (!h || !cur) return s;
      const e = entry(h.track);
      const order = [...s.order.slice(0, s.index + 1), e, ...s.order.slice(s.index + 1)];
      return { ...s, order, source: s.shuffle ? s.source : order, index: s.index + 1, history: pushHistory(s, cur) };
    }
  }
  return s;
}

/** What `usePlaylist` returns. */
export interface Playlist<T extends Track = Track> {
  /** Full state. */
  state: PlaylistState<T>;
  /** The current entry, or undefined when empty. */
  current: QueueEntry<T> | undefined;
  /** Entries after the current one (Up Next). */
  upNext: QueueEntry<T>[];
  /** Replace the queue (e.g. "Play album", or tapping a track row). */
  load: (tracks: T[], opts?: { index?: number; from?: string; shuffle?: boolean }) => void;
  /** Jump to an entry by key. */
  playKey: (key: string) => void;
  /** Next entry; `auto` when the track ended by itself (repeat one never advances then). Returns whether it moved. */
  next: (auto?: boolean) => boolean;
  /** Previous entry. */
  previous: () => boolean;
  /** Shuffle on or off. */
  setShuffle: (on: boolean) => void;
  /** Repeat mode. */
  setRepeat: (m: RepeatMode) => void;
  /** Play right after the current track. */
  playNext: (track: T) => void;
  /** Add after anything already queued by the user. */
  addToQueue: (track: T) => void;
  /** Move an upcoming entry to an index in `state.order`. */
  move: (key: string, to: number) => void;
  /** Remove an entry. */
  remove: (key: string) => void;
  /** Clear Up Next. */
  clear: () => void;
  /** Play a history entry again (inserted after the current one). */
  replay: (key: string) => void;
}

/** Options for `usePlaylist`. */
export interface UsePlaylistOptions<T extends Track> {
  /** Initial tracks. */
  tracks?: T[];
  /** Initial index. */
  index?: number;
  /** "Playing from" label. */
  from?: string;
  /** Initial repeat mode. */
  repeat?: RepeatMode;
  /** Random source for shuffle (tests pass a seeded one). */
  random?: () => number;
}

/** A queue with shuffle, repeat, Play next and Add to queue. */
export function usePlaylist<T extends Track>(opts: UsePlaylistOptions<T> = {}): Playlist<T> {
  const [state, dispatch] = useReducer(
    playlistReducer<T>,
    undefined,
    () => playlistReducer<T>({ ...(EMPTY_PLAYLIST as PlaylistState<T>), repeat: opts.repeat ?? "off" }, { type: "load", tracks: opts.tracks ?? [], index: opts.index, from: opts.from }),
  );
  const ref = useRef(state);
  ref.current = state;
  const random = opts.random;
  const would = useCallback((a: PlaylistAction<T>) => {
    const next = playlistReducer(ref.current, a);
    const moved = next.index !== ref.current.index || next.order !== ref.current.order;
    dispatch(a);
    return moved;
  }, []);
  return useMemo<Playlist<T>>(
    () => ({
      state,
      current: state.order[state.index],
      upNext: state.order.slice(state.index + 1),
      load: (tracks, o) => dispatch({ type: "load", tracks, index: o?.index, from: o?.from, shuffle: o?.shuffle, random }),
      playKey: (key) => dispatch({ type: "playKey", key }),
      next: (auto) => would({ type: "next", auto, random }),
      previous: () => would({ type: "previous" }),
      setShuffle: (on) => dispatch({ type: "shuffle", on, random }),
      setRepeat: (mode) => dispatch({ type: "repeat", mode }),
      playNext: (track) => dispatch({ type: "playNext", track }),
      addToQueue: (track) => dispatch({ type: "addToQueue", track }),
      move: (key, to) => dispatch({ type: "move", key, to }),
      remove: (key) => dispatch({ type: "remove", key }),
      clear: () => dispatch({ type: "clear" }),
      replay: (key) => dispatch({ type: "replay", key }),
    }),
    [state, random, would],
  );
}

/** Options for `usePlayer`. */
export interface UsePlayerOptions<T extends Track> extends UsePlaylistOptions<T> {
  /** The <audio>/<video> element (or a ref to it). */
  media: MediaInput;
  /** Publish to the Media Session API (lock screen, media keys). Default true. */
  mediaSession?: boolean;
  /** Seconds after which Previous restarts the track instead of going back. Default 3. */
  restartThreshold?: number;
}

/** What `usePlayer` returns. */
export interface Player<T extends Track = Track> {
  /** The media controller (pass to components). */
  controller: MediaController;
  /** The queue. */
  playlist: Playlist<T>;
  /** Current track. */
  track: T | undefined;
  /** Next track and keep playing. */
  next: () => void;
  /** Restart the track if past the threshold, else the previous track. */
  previous: () => void;
  /** Load tracks and start playing (e.g. a track row's tap, or Play / Shuffle on an album). */
  playTracks: (tracks: T[], opts?: { index?: number; from?: string; shuffle?: boolean }) => void;
  /** Jump to a queue entry and play. */
  playKey: (key: string) => void;
  /** Play a history entry again and keep playing. */
  replay: (key: string) => void;
}

/**
 * Wires a playlist to a media element: sets `src` when the track changes (and keeps playing if it
 * was), advances on `ended` (repeat one restarts), Previous restarts after 3 s, and publishes
 * Media Session metadata and handlers.
 */
export function usePlayer<T extends Track>(opts: UsePlayerOptions<T>): Player<T> {
  const controller = useMediaController(opts.media);
  const playlist = usePlaylist<T>(opts);
  const track = playlist.current?.track;
  const key = playlist.current?.key;
  const attached = useMediaState(controller, (s) => s.attached);
  const wantPlay = useRef(false);
  const pl = useRef(playlist);
  pl.current = playlist;

  // Play after a track change only when asked to (a command while playing, a row tap, auto-advance).
  const lastKey = useRef<string | undefined>(undefined);
  useEffect(() => {
    const el = controller.el;
    if (!el || !track?.src) return;
    const changed = lastKey.current !== key;
    lastKey.current = key;
    if (el.getAttribute("src") !== track.src) {
      el.src = track.src;
      el.load();
    } else if (changed && el.currentTime > 0) el.currentTime = 0;
    if (wantPlay.current) {
      wantPlay.current = false;
      void controller.play();
    }
  }, [controller, attached, key, track?.src]);

  useEffect(() => {
    const el = controller.el;
    if (!el) return;
    // A natural end fires "pause" then "ended" in the same task. Seeking to the end while paused
    // fires only "ended" (WebKit): then stay put instead of starting the next song.
    let pausedAt = 0;
    const onPause = () => (pausedAt = performance.now());
    const onEnded = () => {
      if (performance.now() - pausedAt > 100) return;
      const p = pl.current;
      if (p.state.repeat === "one") {
        el.currentTime = 0;
        void controller.play();
        return;
      }
      if (p.next(true)) wantPlay.current = true;
    };
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onEnded);
    return () => {
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("pause", onPause);
    };
  }, [controller, attached]);

  const next = useCallback(() => {
    const playing = !!controller.el && !controller.el.paused;
    if (pl.current.next(false) && playing) wantPlay.current = true;
  }, [controller]);
  const previous = useCallback(() => {
    if (controller.currentTime > (opts.restartThreshold ?? 3)) {
      controller.seek(0);
      return;
    }
    const playing = !!controller.el && !controller.el.paused;
    if (pl.current.previous()) {
      if (playing) wantPlay.current = true;
    } else controller.seek(0);
  }, [controller, opts.restartThreshold]);
  const playTracks = useCallback<Player<T>["playTracks"]>((tracks, o) => {
    wantPlay.current = true;
    pl.current.load(tracks, o);
  }, []);
  const playKey = useCallback((k: string) => {
    if (pl.current.current?.key === k) {
      void controller.play();
      return;
    }
    wantPlay.current = true;
    pl.current.playKey(k);
  }, [controller]);

  const replay = useCallback((k: string) => {
    wantPlay.current = true;
    pl.current.replay(k);
  }, []);

  useMediaSession(controller, opts.mediaSession === false || !track ? null : { title: track.title, artist: track.artist, album: track.album, artwork: track.artwork }, { onNext: next, onPrevious: previous });

  return { controller, playlist, track, next, previous, playTracks, playKey, replay };
}
