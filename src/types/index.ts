export type Role = "attendee" | "organizer";

// Request bodies are unknown JSON objects until they are checked by hand
export type RequestBody = Record<string, unknown>;

export const USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer",
} as const;
