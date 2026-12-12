import type { Request, Response } from "express";
import { authService } from "./auth.service";
import { USER_ROLE } from "../../types";
import { AppError, type ErrorDetail } from "../../utils/AppError";
import sendResponse from "../../utils/sendResponse";

const isValidEmail = (email: string): boolean => {
  return email.includes("@") && email.includes(".");
};

const signupUser = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const errors: ErrorDetail[] = [];

    if (typeof body.name !== "string" || body.name.trim() === "") {
      errors.push({ field: "name", message: "Name is required" });
    }

    if (typeof body.email !== "string" || body.email.trim() === "") {
      errors.push({ field: "email", message: "Email is required" });
    } else if (!isValidEmail(body.email.trim())) {
      errors.push({ field: "email", message: "Email format is invalid" });
    }

    if (typeof body.password !== "string" || body.password === "") {
      errors.push({ field: "password", message: "Password is required" });
    }

    if (
      body.role !== undefined &&
      body.role !== USER_ROLE.attendee &&
      body.role !== USER_ROLE.organizer
    ) {
      errors.push({ field: "role", message: "Role must be attendee or organizer" });
    }

    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const user = await authService.signupIntoDB({
      name: String(body.name).trim(),
      email: String(body.email).trim(),
      password: String(body.password),
      role: body.role ?? USER_ROLE.attendee,
    });

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: user,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return sendResponse(res, {
        statusCode: error.statusCode,
        success: false,
        message: error.message,
        errors: error.errors,
      });
    }

    console.log(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const loginUser = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const errors: ErrorDetail[] = [];

    if (typeof body.email !== "string" || body.email.trim() === "") {
      errors.push({ field: "email", message: "Email is required" });
    } else if (!isValidEmail(body.email.trim())) {
      errors.push({ field: "email", message: "Email format is invalid" });
    }

    if (typeof body.password !== "string" || body.password === "") {
      errors.push({ field: "password", message: "Password is required" });
    }

    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await authService.loginUserIntoDB({
      email: String(body.email).trim(),
      password: String(body.password),
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return sendResponse(res, {
        statusCode: error.statusCode,
        success: false,
        message: error.message,
        errors: error.errors,
      });
    }

    console.log(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const authController = {
  signupUser,
  loginUser,
};