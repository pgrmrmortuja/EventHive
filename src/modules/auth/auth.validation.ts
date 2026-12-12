import { USER_ROLE, type RequestBody } from "../../types";
import type { ErrorDetail } from "../../utils/AppError";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateSignup = (body: RequestBody): ErrorDetail[] => {
  const errors: ErrorDetail[] = [];

  if (typeof body.name !== "string" || body.name.trim() === "") {
    errors.push({ field: "name", message: "Name is required" });
  }

  if (typeof body.email !== "string" || body.email.trim() === "") {
    errors.push({ field: "email", message: "Email is required" });
  } else if (!EMAIL_PATTERN.test(body.email.trim())) {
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

  return errors;
};

export const validateLogin = (body: RequestBody): ErrorDetail[] => {
  const errors: ErrorDetail[] = [];

  if (typeof body.email !== "string" || body.email.trim() === "") {
    errors.push({ field: "email", message: "Email is required" });
  } else if (!EMAIL_PATTERN.test(body.email.trim())) {
    errors.push({ field: "email", message: "Email format is invalid" });
  }

  if (typeof body.password !== "string" || body.password === "") {
    errors.push({ field: "password", message: "Password is required" });
  }

  return errors;
};
