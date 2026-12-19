import jwt from "jsonwebtoken";
import type { RequestHandler } from "express";

import { env } from "../config/env.js";
import { authRepository } from "../modules/auth/auth.repository.js";
import { authValidation } from "../modules/auth/auth.validation.js";
import AppError from "../utils/app-error.js";

// Authenticate user using JWT
const authenticate: RequestHandler = async (req, _res, next) => {
  // Extract token from Authorization header
  const authHeader = req.headers.authorization;

  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : authHeader;

  if (!token) {
    throw new AppError(
      "Authentication required. Please log in to continue.",
      401,
    );
  }

  // Verify JWT token
  let decoded;

  try {
    decoded = jwt.verify(token, env.jwt_secret);
  } catch {
    throw new AppError(
      "Your session is invalid or has expired. Please log in again.",
      401,
    );
  }

  // Validate decoded JWT payload
  const payload = authValidation.jwtPayloadSchema.safeParse(decoded);

  if (!payload.success) {
    throw new AppError(
      "Invalid authentication token. Please log in again.",
      401,
    );
  }

  // Fetch user from database
  const user = await authRepository.getUserById(payload.data.id);

  if (!user) {
    throw new AppError(
      "Your account could not be found. Please log in again.",
      401,
    );
  }

  // Attach authenticated user to request
  req.user = {
    id: user.id,
    role: user.role,
  };

  next();
};

export default authenticate;
