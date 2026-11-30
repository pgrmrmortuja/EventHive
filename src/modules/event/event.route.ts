import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../types";

const router = Router();
// /api/v1/events

router.post("/", auth(USER_ROLE.organizer), eventController.createEvent);

export const eventRoute = router;
