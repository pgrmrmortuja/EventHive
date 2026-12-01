import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth.middleware";

const router = Router();
// /api/v1/bookings

// Any logged-in user (attendee or organizer) can book
router.post("/", auth(), bookingController.bookEvent);

// Any logged-in user sees only their own bookings
router.get("/", auth(), bookingController.getMyBookings);

// Any logged-in user can cancel only their own booking
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);

export const bookingRoute = router;
