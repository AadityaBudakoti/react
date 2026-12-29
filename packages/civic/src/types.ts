import type { ReactNode } from "react";
import type { CivicDate, LocalText } from "./lang";

export type ComplaintStatus = "submitted" | "assigned" | "in-progress" | "need-info" | "resolved" | "closed" | "rejected" | "merged" | "withdrawn";
export type ComplaintEventKind = "submitted" | "assigned" | "reassigned" | "started" | "info-asked" | "info-given" | "interim" | "resolved" | "rejected" | "reopened" | "appealed" | "escalated" | "merged" | "withdrawn" | "closed" | "note";

export interface CivicPhoto {
  src: string;
  /** What the photo shows. */
  alt: string;
}
export interface ComplaintEvent {
  id: string;
  kind: ComplaintEventKind;
  /** When it happened. A missing or bad date is shown as "Date not recorded". */
  at?: CivicDate | null;
  /** Your own title instead of the built-in one for this kind. */
  title?: LocalText;
  /** Who did it: a role or office ("Ward engineer, Ward 12"). */
  by?: LocalText;
  /** The reason or message. */
  note?: LocalText;
  /** A new date promised with this update. */
  newDue?: CivicDate;
  photos?: CivicPhoto[];
}
export interface Complaint {
  /** Number the citizen uses to follow it. */
  id: string;
  title: LocalText;
  /** Kind of problem ("Streetlight"). */
  category?: LocalText;
  status: ComplaintStatus;
  filedAt?: CivicDate;
  /** Date it should be fixed by. Leave out when none was given. */
  dueBy?: CivicDate | null;
  place?: LocalText;
  /** Office or team looking after it. */
  office?: LocalText;
  /** How many people reported the same thing (including the first). */
  supporters?: number;
  /** For merged complaints: the one to follow instead. */
  mergedInto?: string;
  photo?: CivicPhoto;
  events?: ComplaintEvent[];
}
export interface Place {
  /** Pin position. */
  lng?: number;
  lat?: number;
  /** How far off the device's position could be, in metres. Gone once the pin is moved by hand. */
  accuracy?: number;
  address: string;
  landmark: string;
  /** Ward id, when known. */
  ward?: string;
}
export interface PhotoItem {
  id: string;
  name: string;
  /** Preview address (an object URL). */
  src: string;
  /** The cleaned photo, ready to upload. Missing while `preparing`. */
  blob?: Blob;
  status: "preparing" | "ready";
}
export interface ComplaintCategory {
  id: string;
  name: LocalText;
  icon?: ReactNode;
  /** Other words people might search for ("bulb, lamp, andhera"). */
  keywords?: string;
  /** Heading it's listed under. */
  group?: LocalText;
  /** Could be dangerous: shows the emergency number first. */
  urgent?: boolean;
  /** Private matter (harassment, corruption): says it won't be listed, and skips the similar check. */
  sensitive?: boolean;
  /** Skip the place step (a wrong bill, a late certificate). */
  noPlace?: boolean;
  /** Extra line shown once chosen. */
  note?: LocalText;
  /** Another body looks after it: send people there instead. */
  elsewhere?: { name: LocalText; href: string };
}
export interface ComplaintDraft {
  /** Same id on every try, so your server can spot a repeat. */
  clientId: string;
  category: string | null;
  place: Place;
  description: string;
  anonymous: boolean;
  name: string;
  mobile: string;
}
export interface SimilarReport {
  id: string;
  title: LocalText;
  status: ComplaintStatus;
  /** Metres from the pin. */
  distance?: number;
  place?: LocalText;
  supporters?: number;
  /** The person already added their voice. */
  supported?: boolean;
  photo?: CivicPhoto;
}
/** GeoJSON geometry, [longitude, latitude]. */
export type WardShape = { type: "Polygon"; coordinates: number[][][] } | { type: "MultiPolygon"; coordinates: number[][][][] };
export interface WardArea {
  id: string;
  name: LocalText;
  /** Ward number, drawn on the map when there's room. */
  number?: number | string;
  shape: WardShape;
}
