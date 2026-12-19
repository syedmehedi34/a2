import { z } from "zod";

const createEventSchema = {
  body: z.object({
    title: z.string().min(1, "Title is required"),
    description: z.string().min(1, "Description is required"),
    category: z.string().min(1, "Category is required"),
    date: z.iso.datetime({ offset: true }),
    location: z.string().min(1, "Location is required"),
    total_seats: z
      .number()
      .int()
      .positive("Total seats must be greater than 0"),
    price: z.number().nonnegative("Price cannot be negative"),
  }),
};

const getEventsSchema = {
  query: z.object({
    search: z.string().optional(),
  }),
};

const getEventByIdSchema = {
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, "Invalid Id"),
  }),
};

const updateEventSchema = {
  body: createEventSchema.body.partial(),
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, "Invalid Id"),
  }),
};

const deleteEventSchema = {
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, "Invalid Id"),
  }),
};

export const eventValidation = {
  createEventSchema,
  getEventsSchema,
  getEventByIdSchema,
  updateEventSchema,
  deleteEventSchema,
};
