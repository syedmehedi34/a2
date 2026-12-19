// src/modules/auth/auth.route.ts
import type { RequestHandler } from "express";
import type { SignInBody, SignUpBody } from "./auth.interface.js";
import { authService } from "./auth.service.js";
import sendResponse from "../../utils/send-response.js";

const signUpUser: RequestHandler<{}, {}, SignUpBody> = async (req, res) => {
  const user = await authService.signUpUser(req.body);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "User registered successfully",
    data: user,
  });
};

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
