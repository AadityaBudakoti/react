import "./icons.css";

export { icon } from "./create";
export type { IconBaseProps, IconComponent, IconMeta, IconVariant, IconWeight } from "./create";
export { Icon, iconCatalog, iconGroups, iconNames } from "./Icon";
export type { IconInfo, IconName, IconProps } from "./Icon";
export { AnimatedIcon, animatedIconNames } from "./AnimatedIcon";
export type { AnimatedIconName, AnimatedIconProps } from "./AnimatedIcon";
export type { Glyph, IconEntry, IconGroup, MediaGlyph } from "./types";
export * from "./generated";

// Raw path data used by the social, commerce, dating and media kits' own icon components.
export { socialGlyphs } from "./glyphs/social";
export { commerceGlyphs } from "./glyphs/commerce";
export { datingGlyphs } from "./glyphs/dating";
export { mediaGlyphs } from "./glyphs/media";
