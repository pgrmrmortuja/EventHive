import type { Request, Response } from "express";
import { authService } from "./auth.service";
import { validateLogin, validateSignup } from "./auth.validation";
import { USER_ROLE, type Role } from "../../types";
import { AppError } from "../../utils/AppError";
import sendResponse from "../../utils/sendResponse";

const signupUser = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};

    const errors = validateSignup(body);
    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const user = await authService.signupIntoDB({
      name: String(body.name).trim(),
      email: String(body.email).trim(),
      password: String(body.password),
      role: (body.role ?? USER_ROLE.attendee) as Role,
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

    const errors = validateLogin(body);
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
