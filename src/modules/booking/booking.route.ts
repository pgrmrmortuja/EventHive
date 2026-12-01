import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth.middleware";

const router = Router();
// /api/v1/bookings

// Any logged-in user (attendee or organizer) can book
router.post("/", auth(), bookingController.bookEvent);

export const bookingRoute = router;
