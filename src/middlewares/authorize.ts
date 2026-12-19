// src/middlewares/authorize.ts
import type { RequestHandler } from "express";

import type { UserRole } from "../modules/auth/auth.interface.js";
import AppError from "../utils/app-error.js";

// Authorize user based on allowed roles
const authorize = (...allowedRoles: UserRole[]): RequestHandler => {
  return (req, _res, next) => {
    // Check if user is authenticated
    const user = req.user;

    if (!user) {
      throw new AppError(
        "Authentication required. Please log in to access this resource.",
        401,
      );
    }

    // Check if user has the required role
    if (!allowedRoles.includes(user.role)) {
      throw new AppError(
        "You do not have permission to perform this action.",
        403,
      );
    }

    next();
  };
};

export default authorize;
