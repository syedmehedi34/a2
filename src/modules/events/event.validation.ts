// src/modules/events/event.validation.ts
import { z } from "zod";

// Postgres INTEGER upper bound. Larger ids/seat counts would cause a DB error (500).
const PG_INT_MAX = 2_147_483_647;
// Upper bound that fits a NUMERIC(10, 2) column.
const MAX_PRICE = 99_999_999.99;

/** Reusable `:id` path param: positive integer string within the INTEGER range. */
const idParams = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/, "Invalid Id")
    .refine((value) => Number(value) <= PG_INT_MAX, "Invalid Id"),
});

/** True when a number has at most 2 decimal places (float-safe). */
const hasAtMostTwoDecimals = (value: number): boolean =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

const eventBody = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required"),
  date: z.iso.datetime({ offset: true }),
  location: z.string().trim().min(1, "Location is required"),
  total_seats: z
    .number()
    .int()
    .positive("Total seats must be greater than 0")
    .max(PG_INT_MAX, "Total seats is too large"),
  price: z
    .number()
    .nonnegative("Price cannot be negative")
    .max(MAX_PRICE, "Price is too large")
    .refine(hasAtMostTwoDecimals, "Price can have at most 2 decimal places"),
});

const createEventSchema = {
  body: eventBody,
};

const getEventsSchema = {
  query: z.object({
    search: z.string().optional(),
  }),
};

const getEventByIdSchema = {
  params: idParams,
};

const updateEventSchema = {
  params: idParams,
  // Every field is optional, but an empty body is rejected with 400.
  body: eventBody.partial().refine((body) => Object.keys(body).length > 0, {
    message: "At least one field is required to update an event",
  }),
};

const deleteEventSchema = {
  params: idParams,
};

export const eventValidation = {
  createEventSchema,
  getEventsSchema,
  getEventByIdSchema,
  updateEventSchema,
  deleteEventSchema,
};
