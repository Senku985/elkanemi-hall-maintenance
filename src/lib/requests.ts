import type { Enums } from "@/lib/supabase/database.types";

export type RequestStatus = Enums<"request_status">;
export type RequestCategory = Enums<"request_category">;

export const CATEGORY_LABELS: Record<RequestCategory, string> = {
  plumbing: "Plumbing",
  electrical: "Electrical",
  furniture: "Furniture and carpentry",
  doors_windows: "Doors, locks and windows",
  cleaning_pests: "Cleaning and pests",
  other: "Other",
};

export const STATUS_LABELS: Record<RequestStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  fixed: "Fixed",
  cancelled: "Cancelled",
};

/** Turns "12" from a web address into 12, and anything odd into null. */
export function parseId(value: string) {
  return /^\d{1,15}$/.test(value) ? Number(value) : null;
}

/** 7 becomes "0007", like the number on a paper job card. */
export function jobNumber(id: number) {
  return String(id).padStart(4, "0");
}

const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});

export function formatDateTime(iso: string) {
  return dateTime.format(new Date(iso));
}

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Lagos" });

export function formatDate(iso: string) {
  return date.format(new Date(iso));
}
