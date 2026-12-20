// src/modules/events/event.route.ts
import { Router } from "express";
import { eventController } from "./event.controller.js";
import authenticate from "../../middlewares/authenticate.js";
import authorize from "../../middlewares/authorize.js";
import validateRequest from "../../middlewares/validate-request.js";
import { eventValidation } from "./event.validation.js";

const router = Router();

// Public routes
router.get(
  "/",
  validateRequest(eventValidation.getEventsSchema),
  eventController.getEvents,
);
router.get(
  "/:id",
  validateRequest(eventValidation.getEventByIdSchema),
  eventController.getEventById,
);

// Organizer-only routes (ownership is verified in the service layer)
router.post(
  "/",
  authenticate,
  authorize("organizer"),
  validateRequest(eventValidation.createEventSchema),
  eventController.createEvent,
);
router.patch(
  "/:id",
  authenticate,
  authorize("organizer"),
  validateRequest(eventValidation.updateEventSchema),
  eventController.updateEvent,
);
router.delete(
  "/:id",
  authenticate,
  authorize("organizer"),
  validateRequest(eventValidation.deleteEventSchema),
  eventController.deleteEvent,
);

export default router;
