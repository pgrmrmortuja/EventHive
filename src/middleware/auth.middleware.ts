import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env";
import { USER_ROLE, type Role } from "../types";
import sendResponse from "../utils/sendResponse";

const auth = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {

    const header = req.headers.authorization;
    const token = header && header.startsWith("Bearer ") ? header.slice(7) : header;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access!"
      })
    }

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

    const id: unknown = decode.id;
    const role: unknown = decode.role;
    const validRoles: string[] = Object.values(USER_ROLE);

    if (typeof id !== "number" || typeof role !== "string" || !validRoles.includes(role)) {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Invalid token",
      });
    }

    req.user = { id, role: role as Role };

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