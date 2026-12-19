// src/modules/auth/auth.controller.ts
import type { RequestHandler } from "express";

import sendResponse from "../../utils/send-response.js";
import type { SignInBody, SignUpBody } from "./auth.interface.js";
import { authService } from "./auth.service.js";

// POST /api/v1/auth/signup
const signUpUser: RequestHandler<{}, {}, SignUpBody> = async (req, res) => {
  const user = await authService.signUpUser(req.body);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "User registered successfully",
    data: user,
  });
};

// POST /api/v1/auth/login
const signInUser: RequestHandler<{}, {}, SignInBody> = async (req, res) => {
  const result = await authService.signInUser(req.body);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Login successful",
    data: result,
  });
};

export const authController = {
  signUpUser,
  signInUser,
};
