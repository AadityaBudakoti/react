// @aadi-ui/media — music and video playback UI (batch 7a) and streaming browse UI (batch 7b). Components drive an <audio>/<video>
// element the app supplies; they never own playback.
import "@aadi-ui/core/styles.css";
import "./media.css";
import "./player.css";
import "./video.css";
export { MediaController, useMediaController, useMediaState, useMediaTick, useMediaTime, useMediaSession, INITIAL_SNAPSHOT } from "./controller";
export type { MediaSnapshot, MediaError, MediaTick, TimeRange, MediaInput, MediaSessionInfo, MediaSessionActions } from "./controller";
export { playlistReducer, usePlaylist, usePlayer, EMPTY_PLAYLIST } from "./playlist";
export type { Track, QueueEntry, RepeatMode, PlaylistState, PlaylistAction, Playlist, UsePlaylistOptions, UsePlayerOptions, Player } from "./playlist";
export { formatTime, formatRemaining, spokenTime, positionText, parseLrc, lineAt, isKnownDuration } from "./format";
export type { LyricLine } from "./format";
export { MediaIcon, mediaIconNames } from "./icons";
export type { MediaIconName, MediaIconProps } from "./icons";
export { Artwork, useArtworkColor, deepen } from "./artwork";
export type { ArtworkProps, ArtworkColor } from "./artwork";
export { Scrubber, ProgressLine } from "./Scrubber";
export type { ScrubberProps, ProgressLineProps } from "./Scrubber";
export { PlayButton, SkipButton, ShuffleButton, RepeatButton, VolumeSlider, OutputButton, ScrollingText } from "./Controls";
export type { PlayButtonProps, SkipButtonProps, ShuffleButtonProps, RepeatButtonProps, VolumeSliderProps, OutputButtonProps, ScrollingTextProps } from "./Controls";
export { EqualizerBars, ExplicitBadge, TrackRow, TrackList, AlbumHeader, trackSpoken } from "./Tracks";
export type { EqualizerBarsProps, ExplicitBadgeProps, TrackRowProps, TrackListProps, AlbumHeaderProps } from "./Tracks";
export { MiniPlayer } from "./MiniPlayer";
export type { MiniPlayerProps } from "./MiniPlayer";
export { NowPlaying } from "./NowPlaying";
export type { NowPlayingProps, NowPlayingPanel } from "./NowPlaying";
export { Queue } from "./Queue";
export type { QueueProps } from "./Queue";
export { Lyrics } from "./Lyrics";
export type { LyricsProps } from "./Lyrics";
export { OutputPicker, useAudioOutputs, supportsSinkId } from "./Output";
export type { OutputDevice, OutputKind, OutputPickerProps } from "./Output";
export { SleepTimer, useSleepTimer } from "./SleepTimer";
export type { SleepMode, SleepTimerState, SleepTimerProps, UseSleepTimerOptions } from "./SleepTimer";
export { VideoControls } from "./VideoControls";
export type { VideoControlsProps } from "./VideoControls";
// 7b: streaming browse
export * from "./browse";
// 7c: stores and games (store, library, account)
export * from "./store";
export * from "./library";
export * from "./account";
