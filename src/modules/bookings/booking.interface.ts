import type z from "zod";
import type { bookingValidation } from "./booking.validation.js";

export const BOOKING_STATUS = ["confirmed", "cancelled"] as const;
export type TBookingStatus = (typeof BOOKING_STATUS)[number];

export interface IBooking {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: TBookingStatus;
  created_at: Date;
  updated_at: Date;
}

export interface IUserBooking {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: TBookingStatus;
  created_at: Date;
}

export interface IBookingWithEventRow extends IBooking {
  event_title: string;
  event_date: Date;
  event_location: string;
}

export type CreateBookingBody = z.infer<
  typeof bookingValidation.createBookingSchema.body
>;
export type CancelBookingParams = z.infer<
  typeof bookingValidation.cancelBookingSchema.params
>;

export interface ICancelBookingRecord {
  bookingId: number;
  eventId: number;
  tickets: number;
}
