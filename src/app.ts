import express, { type Application, type NextFunction, type Request, type Response } from "express";
import globalErrorHandler, { notFound } from "./middleware/error.middleware";
import { initDB } from "./config/db";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";
import { bookingRoute } from "./modules/booking/booking.route";

const app: Application = express();

app.use(express.json());

app.use(async (req: Request, res: Response, next: NextFunction) => {
  try {
    await initDB();
    next();
  } catch (error) {
    next(error);
  }
});

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

app.use(notFound);
app.use(globalErrorHandler);

export default app;
