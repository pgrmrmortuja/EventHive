import type { ErrorDetail } from "../../utils/AppError";
import type { RequestBody } from "../../types";

const MAX_INT_ID = 2147483647;

export const validateCreateBooking = (body: RequestBody): ErrorDetail[] => {
  const errors: ErrorDetail[] = [];

  if (typeof body.event_id !== "number" || !Number.isInteger(body.event_id)) {
    errors.push({ field: "event_id", message: "Event id must be a whole number" });
  } else if (body.event_id <= 0 || body.event_id > MAX_INT_ID) {
    errors.push({ field: "event_id", message: "Event id must be greater than 0" });
  }

  if (typeof body.tickets_booked !== "number" || !Number.isInteger(body.tickets_booked)) {
    errors.push({ field: "tickets_booked", message: "Tickets booked must be a whole number" });
  } else if (body.tickets_booked <= 0 || body.tickets_booked > MAX_INT_ID) {
    errors.push({ field: "tickets_booked", message: "Tickets booked must be greater than 0" });
  }

  return errors;
};
