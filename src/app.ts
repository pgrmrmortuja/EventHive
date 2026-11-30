import express, { type Application } from "express";
import globalErrorHandler, { notFound } from "./middleware/error.middleware";

const app: Application = express();

app.use(express.json());

// Routes will be added in the next steps

app.use(notFound);
app.use(globalErrorHandler);

export default app;
