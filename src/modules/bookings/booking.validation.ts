import { z } from "zod";

const createBookingSchema = {
  body: z
    .object({
      event_id: z
        .number()
        .int()
        .positive("Event id must be a positive integer"),
      tickets_booked: z
        .number()
        .int()
        .positive("Tickets booked must be greater than 0"),
    })
    .strict(),
};

const cancelBookingSchema = {
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, "Invalid Id"),
  }),
};

export const bookingValidation = {
  createBookingSchema,
  cancelBookingSchema,
};
