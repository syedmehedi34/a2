import type { RequestHandler } from "express";
import type {
  CancelBookingParams,
  CreateBookingBody,
} from "./booking.interface.js";
import { bookingService } from "./booking.service.js";
import sendResponse from "../../utils/send-response.js";

const createBooking: RequestHandler<{}, {}, CreateBookingBody> = async (
  req,
  res,
) => {
  const newBooking = await bookingService.createBooking({
    payload: req.body,
    attendeeId: req.user?.id,
  });
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Tickets booked successfully",
    data: newBooking,
  });
};
const getUserBookings: RequestHandler = async (req, res) => {
  const bookings = await bookingService.getUserBookings(req.user?.id);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};
const cancelBooking: RequestHandler<CancelBookingParams> = async (req, res) => {
  const cancelledBooking = await bookingService.cancelBooking({
    bookingId: Number(req.params.id),
    userId: req.user?.id,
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
