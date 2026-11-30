import type { NextFunction, Request, Response } from "express";
import sendResponse from "../utils/sendResponse";

// Runs for routes that do not exist
export const notFound = (req: Request, res: Response) => {
  return sendResponse(res, {
    statusCode: 404,
    success: false,
    message: "Route not found",
  });
};

// Catches errors that controllers do not handle, for example broken JSON bodies
const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (err?.type === "entity.parse.failed") {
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
