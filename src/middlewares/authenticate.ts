// src/middlewares/authenticate.ts
import type { RequestHandler } from "express";

import { authRepository } from "../modules/auth/auth.repository.js";
import AppError from "../utils/app-error.js";
import { verifyToken } from "../utils/jwt.js";

// Authenticate user using JWT
const authenticate: RequestHandler = async (req, _res, next) => {
  // Accepts both "Authorization: Bearer <token>" and "Authorization: <token>"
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

  // Throws a 401 AppError if the token is invalid, expired or malformed
  const payload = verifyToken(token);

  // Make sure the user still exists in the database
  const user = await authRepository.getUserById(payload.id);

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
