// src/modules/bookings/booking.route.ts
import { Router } from "express";
import authenticate from "../../middlewares/authenticate.js";
import authorize from "../../middlewares/authorize.js";
import validateRequest from "../../middlewares/validate-request.js";
import { bookingController } from "./booking.controller.js";
import { bookingValidation } from "./booking.validation.js";

const router = Router();

// GET /api/v1/bookings - bookings of the logged-in user (any role)
router.get("/", authenticate, bookingController.getUserBookings);

// POST /api/v1/bookings - book tickets (attendee or organizer)
router.post(
  "/",
  authenticate,
  authorize("attendee", "organizer"),
  validateRequest(bookingValidation.createBookingSchema),
  bookingController.createBooking,
);

// PATCH /api/v1/bookings/:id/cancel - cancel own booking (any role)
router.patch(
  "/:id/cancel",
  authenticate,
  validateRequest(bookingValidation.cancelBookingSchema),
  bookingController.cancelBooking,
);

export default router;
