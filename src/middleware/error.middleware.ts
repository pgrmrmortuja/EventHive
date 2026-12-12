import type { NextFunction, Request, Response } from "express";
import sendResponse from "../utils/sendResponse";
import { AppError } from "../utils/AppError";

// Runs for routes that do not exist
export const notFound = (req: Request, res: Response) => {
  return sendResponse(res, {
    statusCode: 404,
    success: false,
    message: "Route not found",
  });
};

// Catches errors that controllers do not handle, for example broken JSON bodies
const isJsonParseError = (err: unknown): boolean => {
  return (
    typeof err === "object" &&
    err !== null &&
    "type" in err &&
    (err as { type: unknown }).type === "entity.parse.failed"
  );
};

const globalErrorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // AppError passed here with next(error) keeps its own status code
  if (err instanceof AppError) {
    return sendResponse(res, {
      statusCode: err.statusCode,
      success: false,
      message: err.message,
      errors: err.errors,
    });
  }

  if (isJsonParseError(err)) {
    return sendResponse(res, {
      statusCode: 400,
      success: false,
      message: "Invalid JSON body",
    });
  }

  console.error(err); // Logged on the server only, never sent to the client

  return sendResponse(res, {
    statusCode: 500,
    success: false,
    message: "Internal Server Error",
  });
};

export default globalErrorHandler;
