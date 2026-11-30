import type { Response } from "express";
import type { ErrorDetail } from "./AppError";

type TResponse<T> = {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T | undefined;
  errors?: ErrorDetail[] | undefined;
};

const sendResponse = <T>(res: Response, payload: TResponse<T>) => {
  if (payload.success) {
    res.status(payload.statusCode).json({
      success: true,
      message: payload.message,
      data: payload.data ?? null,
    });
    return;
  }

  res.status(payload.statusCode).json({
    success: false,
    message: payload.message,
    ...(payload.errors ? { errors: payload.errors } : {}),
  });
};

export default sendResponse;
