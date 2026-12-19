// src/middlewares/global-error-handler.ts
import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

import AppError from "../utils/app-error.js";
import sendResponse from "../utils/send-response.js";

// Centralized error handling middleware
const globalErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error("Application Error:", err);

  // Custom application errors
  if (err instanceof AppError) {
    return sendResponse(res, {
      statusCode: err.statusCode,
      success: false,
      message: err.message,
    });
  }

  // Zod validation errors
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: err.issues.map(({ path, message }) => ({
        field: path.join("."),
        message,
      })),
    });
  }

  // Unexpected server errors (never expose internals)
  return sendResponse(res, {
    statusCode: 500,
    success: false,
    message: "Internal server error",
  });
};

export default globalErrorHandler;

// sample use
//  return sendResponse(res, {
//     statusCode: 400,
//     success: false,
//     message: "Invalid JSON body",
//   });
