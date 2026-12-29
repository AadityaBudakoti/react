import { forwardRef } from "react";
import type { IconBaseProps, IconComponent } from "./create";
import { iconSet } from "./set";
import type { IconGroup } from "./types";

export type IconName = keyof typeof iconSet;
/** Every icon name, alphabetical. */
export const iconNames = Object.keys(iconSet) as IconName[];

export interface IconProps extends IconBaseProps {
  /** Which icon, by name ("rupee", "autoRickshaw"). */
  name: IconName;
}

/**
 * Icon by name, for names that come from data. It pulls in the whole set; when you
 * know the icon up front, import its own component instead (`import { BellIcon }`)
 * and only that one ships.
 */
export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon({ name, ...rest }, ref) {
  const C = iconSet[name] as IconComponent | undefined;
  return C ? <C ref={ref} {...rest} /> : null;
});

export interface IconInfo {
  name: IconName;
  group: IconGroup;
  keywords: string;
}
/** Name, group and search words of every icon, for building pickers. */
export const iconCatalog: IconInfo[] = iconNames.map((name) => ({ name, group: iconSet[name].group, keywords: iconSet[name].keywords }));

export const iconGroups: { id: IconGroup; label: string }[] = [
  { id: "interface", label: "Interface" },
  { id: "arrows", label: "Arrows" },
  { id: "communication", label: "Communication" },
  { id: "people", label: "People" },
  { id: "media", label: "Media" },
  { id: "files", label: "Files and code" },
  { id: "shopping", label: "Shopping" },
  { id: "payments", label: "Payments" },
  { id: "civic", label: "Civic India" },
  { id: "health", label: "Health" },
  { id: "travel", label: "Travel" },
  { id: "maps", label: "Maps and places" },
  { id: "weather", label: "Weather" },
  { id: "devices", label: "Devices" },
  { id: "lifestyle", label: "Lifestyle" },
];
