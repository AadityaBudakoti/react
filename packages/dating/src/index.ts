// @lib/dating — dating UI (batch 6). Profiles can be one person, a couple or a group.
import "@lib/core/styles.css";
export { DatingIcon, datingIconNames } from "./icons";
export type { DatingIconName, DatingIconProps } from "./icons";
export { profileName, profileAges, profileSpoken, formatDistance, formatHeight, spokenHeight } from "./types";
export type { DatingPhoto, DatingPrompt, DatingMember, DatingProfile, LifestyleKind, LifestyleFact, VoiceIntroData, Decision, DistanceUnit } from "./types";
// 6a
export { MatchPercent, ActiveBadge, LifestyleFacts, InterestChips, MemberAvatars } from "./Badges";
export type { MatchPercentProps, LifestyleFactsProps, InterestOption, InterestChipsProps, MemberAvatarsProps } from "./Badges";
export { ActionRow } from "./Actions";
export type { ActionKind, DatingAction, ActionRowProps } from "./Actions";
export { SwipeDeck, DeckCard } from "./Deck";
export type { SwipeDeckHandle, SwipeDeckProps, DeckCardProps } from "./Deck";
export { PromptCard, VoiceIntro, LikeComposer, DatingProfileCard } from "./Profile";
export type { PromptCardProps, VoiceIntroProps, LikeTarget, SentLike, LikeComposerProps, DatingProfileCardProps } from "./Profile";
export { DiscoveryFilters, DEFAULT_FILTERS, ModeSwitch, DEFAULT_MODES } from "./Filters";
export type { DiscoveryFilterValues, FilterKey, DiscoveryFiltersProps, DatingMode, ModeSwitchProps } from "./Filters";
export { VerifiedBadge } from "@lib/social";
