import type { CSSProperties, ReactNode } from "react";
import { readableInk } from "@aadi-ui/core";
import { DropdownMenu, cx, useReducedMotion, type MenuEntry } from "@aadi-ui/react";
import { Artwork } from "./artwork";
import { formatTime, isKnownDuration, spokenTime } from "./format";
import { MediaIcon } from "./icons";
import type { Track } from "./playlist";

/* ================================================================== EqualizerBars */

/** Props for `EqualizerBars`. */
export interface EqualizerBarsProps {
  /** Animate (playing). When false the bars rest low. */
  playing?: boolean;
  /** Height in px (width follows). Default 14. */
  size?: number;
  /** Bar colour. Default the accent colour. */
  color?: string;
  /** Spoken label. Leave empty (default) when the row already says "now playing". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** The "now playing" bars. CSS-only animation; still under Reduce Motion. */
export function EqualizerBars({ playing = true, size = 14, color, label, className }: EqualizerBarsProps) {
  const reduced = useReducedMotion();
  return (
    <span
      className={cx("lkm-eq", className)}
      data-playing={playing || undefined}
      data-still={reduced || undefined}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      style={{ "--lkm-eq-h": `${size}px`, color } as CSSProperties}
    >
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

/* ================================================================== ExplicitBadge */

/** Props for `ExplicitBadge`. */
export interface ExplicitBadgeProps {
  /** Extra class on the root element. */
  className?: string;
}

/** A generic "E" marker for explicit content, read as "Explicit". */
export function ExplicitBadge({ className }: ExplicitBadgeProps) {
  return (
    <span className={cx("lkm-e", className)} role="img" aria-label="Explicit">
      <span aria-hidden="true">E</span>
    </span>
  );
}

/* ================================================================== TrackRow */

/** Props for `TrackRow`. */
export interface TrackRowProps {
  /** The track. */
  track: Track;
  /** Number shown at the start (album order). Omit to show the artwork instead. */
  number?: number;
  /** Show the artwork thumbnail. Default: when there is no `number`. */
  showArtwork?: boolean;
  /** Show the artist line. Default true. */
  showArtist?: boolean;
  /** This row is the current track. */
  current?: boolean;
  /** The current track is playing (bars animate). */
  playing?: boolean;
  /** Play this track. */
  onClick?: () => void;
  /** "Play Next" in the ⋯ menu. */
  onPlayNext?: () => void;
  /** "Add to Queue" in the ⋯ menu. */
  onAddToQueue?: () => void;
  /** More ⋯ menu entries after the queue ones. */
  menuItems?: MenuEntry[];
  /** Unavailable (greyed, not playable, says why). */
  disabled?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Spoken summary for a track: "Low Tide Lanterns, Mira Vale, explicit, 3 minutes 12 seconds". */
export function trackSpoken(t: Track): string {
  return [t.title, t.artist, t.explicit ? "explicit" : "", isKnownDuration(t.duration) ? spokenTime(t.duration) : ""].filter(Boolean).join(", ");
}

/**
 * One track: number (or animated bars when it is the current one), title, artist, a generic
 * "E" badge, duration and a ⋯ menu with Play Next / Add to Queue. The row is one button
 * named with a full sentence; the menu is its own button.
 */
export function TrackRow({ track, number, showArtwork, showArtist = true, current, playing, onClick, onPlayNext, onAddToQueue, menuItems, disabled, className }: TrackRowProps) {
  const art = showArtwork ?? number == null;
  const menu: MenuEntry[] = [
    ...(onPlayNext ? [{ label: "Play Next", icon: <MediaIcon name="playNext" size={18} />, onSelect: onPlayNext }] : []),
    ...(onAddToQueue ? [{ label: "Add to Queue", icon: <MediaIcon name="plusQueue" size={18} />, onSelect: onAddToQueue }] : []),
    ...(menuItems ?? []),
  ];
  const state = current ? (playing ? "now playing" : "paused") : "";
  return (
    <div className={cx("lkm-row", className)} data-current={current || undefined} data-disabled={disabled || undefined}>
      <button
        type="button"
        className="lkm-row__main"
        onClick={onClick}
        disabled={disabled}
        aria-current={current ? "true" : undefined}
      >
        <span className="lk-sr-only">{[trackSpoken(track), state, disabled ? "unavailable" : ""].filter(Boolean).join(", ")}</span>
        {art ? (
          <span className="lkm-row__art">
            <Artwork src={track.artwork} size={44} radius="xs" />
            {current && <span className="lkm-row__artbars"><EqualizerBars playing={playing} size={12} color="#fff" /></span>}
          </span>
        ) : (
          <span className="lkm-row__num" aria-hidden="true">
            {current ? <EqualizerBars playing={playing} /> : number}
          </span>
        )}
        <span className="lkm-row__text" aria-hidden="true">
          <span className="lkm-row__title">
            <span className="lkm-row__t">{track.title}</span>
            {track.explicit && <span className="lkm-e" aria-hidden="true">E</span>}
          </span>
          {showArtist && <span className="lkm-row__artist">{track.artist}</span>}
        </span>
        <span className="lkm-row__dur" aria-hidden="true">
          {isKnownDuration(track.duration) ? formatTime(track.duration) : ""}
        </span>
      </button>
      {menu.length > 0 && !disabled && (
        <DropdownMenu items={menu} align="end">
          <button type="button" className="lkm-iconbtn lkm-row__more" aria-label={`More for ${track.title}`}>
            <MediaIcon name="more" size={20} />
          </button>
        </DropdownMenu>
      )}
    </div>
  );
}

/** Props for `TrackList`. */
export interface TrackListProps {
  /** Tracks in order. */
  tracks: Track[];
  /** Id of the current track. */
  currentId?: string;
  /** The current track is playing. */
  playing?: boolean;
  /** Number the rows (album view). Default true. */
  numbered?: boolean;
  /** Show the artist on every row (playlists). Default false for numbered lists. */
  showArtist?: boolean;
  /** Tap a row. */
  onPlay?: (index: number) => void;
  /** "Play Next" for a row. */
  onPlayNext?: (track: Track) => void;
  /** "Add to Queue" for a row. */
  onAddToQueue?: (track: Track) => void;
  /** Accessible name of the list. Default "Tracks". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** An ordered list of `TrackRow`s. Long lists use `content-visibility` to stay cheap. */
export function TrackList({ tracks, currentId, playing, numbered = true, showArtist, onPlay, onPlayNext, onAddToQueue, label = "Tracks", className }: TrackListProps) {
  return (
    <ol className={cx("lkm-tracks", className)} aria-label={label}>
      {tracks.map((t, i) => (
        <li key={t.id}>
          <TrackRow
            track={t}
            number={numbered ? i + 1 : undefined}
            showArtist={showArtist ?? !numbered}
            current={t.id === currentId}
            playing={t.id === currentId && playing}
            onClick={onPlay ? () => onPlay(i) : undefined}
            onPlayNext={onPlayNext ? () => onPlayNext(t) : undefined}
            onAddToQueue={onAddToQueue ? () => onAddToQueue(t) : undefined}
          />
        </li>
      ))}
    </ol>
  );
}

/* ================================================================== AlbumHeader */

/** Props for `AlbumHeader`. */
export interface AlbumHeaderProps {
  /** Album or playlist title. */
  title: string;
  /** Artist or curator. */
  artist: string;
  /** Artwork URL. */
  artwork?: string;
  /** Year. */
  year?: number | string;
  /** Extra details after the year ("Ambient", "12 songs, 41 minutes"). */
  meta?: ReactNode;
  /** Play the album. */
  onPlay?: () => void;
  /** Shuffle the album. */
  onShuffle?: () => void;
  /** The album is the one playing: the Play button becomes Pause. */
  playing?: boolean;
  /** Button colour (any CSS colour). Default red. */
  accent?: string;
  /** Heading level of the title. Default 1. */
  level?: 1 | 2 | 3;
  /** Extra content under the buttons (description, badges). */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** Album / playlist header: large artwork, title, artist, year, Play and Shuffle. */
export function AlbumHeader({ title, artist, artwork, year, meta, onPlay, onShuffle, playing, accent, level = 1, children, className }: AlbumHeaderProps) {
  const H = `h${level}` as "h1";
  const ink = accent && /^#/.test(accent) ? readableInk(accent) : undefined;
  return (
    <header className={cx("lkm-album", className)} style={accent ? ({ "--lkm-accent": accent, "--lkm-accent-ink": ink } as CSSProperties) : undefined}>
      <Artwork src={artwork} className="lkm-album__art" radius="md" />
      <div className="lkm-album__text">
        <H className="lkm-album__title">{title}</H>
        <p className="lkm-album__artist">{artist}</p>
        {(year != null || meta) && (
          <p className="lkm-album__meta">
            {[year, meta].filter((x) => x != null && x !== "").map((x, i) => (
              <span key={i}>{x}</span>
            ))}
          </p>
        )}
      </div>
      <div className="lkm-album__actions">
        {onPlay && (
          <button type="button" className="lkm-pillbtn" data-kind="primary" onClick={onPlay}>
            <MediaIcon name={playing ? "pause" : "play"} size={18} />
            {playing ? "Pause" : "Play"}
          </button>
        )}
        {onShuffle && (
          <button type="button" className="lkm-pillbtn" onClick={onShuffle}>
            <MediaIcon name="shuffle" size={18} />
            Shuffle
          </button>
        )}
      </div>
      {children}
    </header>
  );
}
