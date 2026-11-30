import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env";
import { USER_ROLE, type Role } from "../types";
import sendResponse from "../utils/sendResponse";

const auth = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // 1 -> Check if the token exists (Bearer <token> or <token>)
    const header = req.headers.authorization;

    if (!header) {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Unauthorized access",
      });
    }

    const parts = header.trim().split(" ");
    let token: string | undefined;

    if (parts.length === 2 && parts[0] === "Bearer") {
      token = parts[1];
    } else if (parts.length === 1) {
      token = parts[0];
    }

    if (!token) {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Unauthorized access",
      });
    }

    // 2 -> Verify the token
    let decode: string | jwt.JwtPayload;

    try {
      decode = jwt.verify(token, config.jwt_secret);
    } catch {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Invalid or expired token",
      });
    }

    if (typeof decode === "string") {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Invalid token",
      });
    }

    const id = decode.id;
    const role = decode.role;
    const validRoles: string[] = Object.values(USER_ROLE);

    if (typeof id !== "number" || typeof role !== "string" || !validRoles.includes(role)) {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Invalid token",
      });
    }

    req.user = { id, role: role as Role };

    // 3 -> Check the role (no roles given means any logged-in user)
    if (roles.length > 0 && !roles.includes(req.user.role)) {
      return sendResponse(res, {
        statusCode: 403,
        success: false,
        message: "You do not have permission to perform this action",
      });
    }

    next();
  };
};

export default auth;
