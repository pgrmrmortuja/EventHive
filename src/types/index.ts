export type Role = "attendee" | "organizer";

export type RequestBody = Record<string, unknown>;

export const USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer",
} as const;
