import { Router } from "express";
import authenticate from "../../middlewares/authenticate.js";
import authorize from "../../middlewares/authorize.js";
import validateRequest from "../../middlewares/validate-request.js";
import { bookingController } from "./booking.controller.js";
import { bookingValidation } from "./booking.validation.js";

const router = Router();

router.get("/", authenticate, bookingController.getUserBookings);
router.post(
  "/",
  authenticate,
  authorize("attendee", "organizer"),
  validateRequest(bookingValidation.createBookingSchema),
  bookingController.createBooking,
);
router.patch(
  "/:id/cancel",
  authenticate,
  validateRequest(bookingValidation.cancelBookingSchema),
  bookingController.cancelBooking,
);

export default router;
