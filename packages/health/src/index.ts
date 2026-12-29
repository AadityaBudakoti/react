// @aadi-ui/health — family profiles, medicines, readings, reports, records and consent (batch 12), in English and Hindi.
import "@aadi-ui/core/styles.css";
export { HealthProvider, useHealth } from "./lang";
export type { HealthProviderProps, HealthContextValue, HealthText } from "./lang";
export { en as healthEnglish, hi as healthHindi } from "./strings";
export type { HealthKey, HealthStrings } from "./strings";
export { EmergencyCard, FamilySwitcher, PatientBanner, ViewingBar } from "./People";
export type { Allergy, EmergencyCardProps, FamilySwitcherProps, HealthPerson, PatientBannerProps, ViewingBarProps } from "./People";
export { AsNeeded, MedicineToday, Prescription } from "./Medicines";
export type { AsNeededProps, Dose, Food, Medicine, MedicineTodayProps, PrescribedItem, PrescriptionProps } from "./Medicines";
export { ReadingEntry, ReadingTrend } from "./Readings";
export type { Reading, ReadingEntryProps, ReadingTrendProps } from "./Readings";
export { LabReport, RecordTimeline, VaccineList } from "./Records";
export type { HealthRecord, LabReportProps, LabResult, RecordKind, RecordTimelineProps, Vaccine, VaccineListProps } from "./Records";
export { AbhaField, AccessList, ShareRecords } from "./Sharing";
export type { AbhaFieldProps, AccessGrant, AccessListProps, ShareKind, ShareLength, ShareRecordsProps } from "./Sharing";
export { ageOn, asNeededState, checkSlip, parsePattern, readAbha, safeDose } from "./rules";
export type { HealthDate, SlipCheck, VitalKind } from "./rules";
