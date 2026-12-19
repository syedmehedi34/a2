import type { RequestHandler } from "express";
import AppError from "../utils/app-error.js";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { authValidation } from "../modules/auth/auth.validation.js";
import { authRepository } from "../modules/auth/auth.repository.js";

const authenticate: RequestHandler = async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : authHeader;
  if (!token) {
    throw new AppError("Unauthorized", 401);
  }
  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt_secret);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid or expired token";
    throw new AppError(message, 401);
  }
  const payload = authValidation.jwtPayloadSchema.safeParse(decoded);
  if (!payload.success) {
    throw new AppError("Invalid token payload", 401);
  }

  const user = await authRepository.getUserById(payload.data.id);
  if (!user) {
    throw new AppError("User not found", 401);
  }

  req.user = {
    id: user.id,
    role: user.role,
  };

  next();
};

export default authenticate;
