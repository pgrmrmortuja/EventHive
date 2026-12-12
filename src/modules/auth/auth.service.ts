import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db";
import config from "../../config/env";
import type { Role } from "../../types";
import { AppError } from "../../utils/AppError";

type ExpiresIn = NonNullable<SignOptions["expiresIn"]>;

const isUniqueViolation = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === "23505"
  );
};

export type SignupPayload = {
  name: string;
  email: string;
  password: string;
  role: Role;
};

export type LoginPayload = {
  email: string;
  password: string;
};

const signupIntoDB = async (payload: SignupPayload) => {
  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
    payload.email,
  ]);

  if (existing.rowCount && existing.rowCount > 0) {
    throw new AppError(409, "Email already registered");
  }

  const hashPassword = await bcrypt.hash(payload.password, 10);

  try {
    const result = await pool.query(
      `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, email, role, created_at, updated_at
      `,
      [payload.name, payload.email, hashPassword, payload.role],
    );

    return result.rows[0];
  } catch (error) {
    // 23505 = unique violation (two signups with the same email at the same moment)
    if (isUniqueViolation(error)) {
      throw new AppError(409, "Email already registered");
    }
    throw error;
  }
};

const loginUserIntoDB = async (payload: LoginPayload) => {
  const result = await pool.query(
    "SELECT id, name, email, password, role FROM users WHERE email = $1",
    [payload.email],
  );

  const user = result.rows[0];

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isPasswordMatch = await bcrypt.compare(payload.password, user.password);

  if (!isPasswordMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  const jwtPayload = {
    id: user.id,
    role: user.role,
  };

  const options: SignOptions = {
    expiresIn: config.jwt_expires_in as ExpiresIn,
  };

  const token = jwt.sign(jwtPayload, config.jwt_secret, options);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signupIntoDB,
  loginUserIntoDB,
};
