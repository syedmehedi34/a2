import type { RequestHandler } from "express";
import type { UserRole } from "../modules/auth/auth.interface.js";
import AppError from "../utils/app-error.js";

const authorize = (...allowdRoles: UserRole[]): RequestHandler => {
  return (req, _res, next) => {
    const user = req.user;
    if (!user) throw new AppError("Unauthorized", 401);

    if (!allowdRoles.includes(user.role)) throw new AppError("Forbidden", 403);
    next();
  };
};

export default authorize;
