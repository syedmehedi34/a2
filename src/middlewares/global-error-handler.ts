import type { ErrorRequestHandler } from "express";
import AppError from "../utils/app-error.js";
import sendResponse from "../utils/send-response.js";
import { ZodError } from "zod";

const globalErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = "Internal Server Error";

  console.error(err);
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: err.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  sendResponse(res, { statusCode, success: false, message });
};

export default globalErrorHandler;
