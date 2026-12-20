// src/modules/bookings/booking.validation.ts
import { z } from "zod";

// Upper bound of a PostgreSQL INTEGER (int4) column.
// Anything larger would make the query fail with a 500 instead of a clean 400.
const MAX_INT4 = 2_147_483_647;

// Positive integer without leading zeros, e.g. "1", "25" (but not "0", "01", "-3")
const ID_PATTERN = /^[1-9]\d*$/;

const createBookingSchema = {
  // Unknown keys are stripped automatically by Zod (no .strict())
  body: z.object({
    event_id: z
      .number()
      .int()
      .positive("Event id must be a positive integer")
      .max(MAX_INT4, "Event id is too large"),
    tickets_booked: z
      .number()
      .int()
      .positive("Tickets booked must be greater than 0")
      .max(MAX_INT4, "Tickets booked is too large"),
  }),
};

const cancelBookingSchema = {
  params: z.object({
    // Single refine so an invalid id produces exactly one error message
    id: z
      .string()
      .refine(
        (value) => ID_PATTERN.test(value) && Number(value) <= MAX_INT4,
        "Invalid Id",
      ),
  }),
};

export const bookingValidation = {
  createBookingSchema,
  cancelBookingSchema,
};
