// src/modules/events/event.interface.ts
import type { z } from "zod";
import type { eventValidation } from "./event.validation.js";

export interface IEvent {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  /** pg returns NUMERIC as a string (e.g. "1500.00"), which matches the API spec. */
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

/** Raw row returned by the events + users JOIN. */
export interface IEventWithOrganizerRow extends IEvent {
  organizer_name: string;
  organizer_email: string;
}

/** Shape returned by GET /events/:id. */
export interface IEventWithOrganizer extends IEvent {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

export type CreateEventBody = z.infer<
  typeof eventValidation.createEventSchema.body
>;
export type GetEventsQuery = z.infer<
  typeof eventValidation.getEventsSchema.query
>;
export type GetEventByIdParams = z.infer<
  typeof eventValidation.getEventByIdSchema.params
>;
export type UpdateEventParams = z.infer<
  typeof eventValidation.updateEventSchema.params
>;
export type UpdateEventBody = z.infer<
  typeof eventValidation.updateEventSchema.body
>;
export type DeleteEventParams = z.infer<
  typeof eventValidation.deleteEventSchema.params
>;
