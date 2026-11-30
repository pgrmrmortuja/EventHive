import express, { type Application } from "express";
import globalErrorHandler, { notFound } from "./middleware/error.middleware";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";

const app: Application = express();

app.use(express.json());

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);

app.use(notFound);
app.use(globalErrorHandler);

export default app;
