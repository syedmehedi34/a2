// src/modules/bookings/booking.controller.ts
import type { Request, RequestHandler } from "express";
import AppError from "../../utils/app-error.js";
import sendResponse from "../../utils/send-response.js";
import type {
  CancelBookingParams,
  CreateBookingBody,
} from "./booking.interface.js";
import { bookingService } from "./booking.service.js";

// `authenticate` always runs before these handlers and sets req.user.
// This helper narrows the type once, so services can simply accept a number.
const getAuthUserId = (req: Request): number => {
  if (!req.user) {
    throw new AppError("Authentication required. Please log in.", 401);
  }
  return req.user.id;
};

// POST /api/v1/bookings
const createBooking: RequestHandler<{}, {}, CreateBookingBody> = async (
  req,
  res,
) => {
  const newBooking = await bookingService.createBooking({
    payload: req.body,
    attendeeId: getAuthUserId(req),
  });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Tickets booked successfully",
    data: newBooking,
  });
};

// GET /api/v1/bookings
const getUserBookings: RequestHandler = async (req, res) => {
  const bookings = await bookingService.getUserBookings(getAuthUserId(req));

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

// PATCH /api/v1/bookings/:id/cancel
const cancelBooking: RequestHandler<CancelBookingParams> = async (req, res) => {
  const cancelledBooking = await bookingService.cancelBooking({
    bookingId: Number(req.params.id), // already validated as a safe positive integer
    userId: getAuthUserId(req),
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Booking cancelled successfully",
    data: cancelledBooking,
  });
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
