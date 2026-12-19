// src/modules/bookings/booking.interface.ts
import type { z } from "zod";
import type { bookingValidation } from "./booking.validation.js";

export const BOOKING_STATUS = ["confirmed", "cancelled"] as const;
export type TBookingStatus = (typeof BOOKING_STATUS)[number];

// ---------- Database shapes ----------

// A row of the `bookings` table
export interface IBooking {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string; // NUMERIC columns are returned as strings by pg
  status: TBookingStatus;
  created_at: Date;
  updated_at: Date;
}

// A booking together with its event date (used by the cancel flow)
export interface IBookingWithEventDate extends IBooking {
  event_date: Date;
}

// Flat row returned by the "get my bookings" JOIN query
export interface IUserBookingRow {
  id: number;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
  tickets_booked: number;
  total_price: string;
  status: TBookingStatus;
  created_at: Date;
}

// Data needed to insert a booking (total_price is calculated by the database)
export interface ICreateBookingRecord {
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
}

// ---------- API response shape ----------

// Booking with a nested event object, as required by GET /bookings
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

// ---------- Request types inferred from the Zod schemas ----------

export type CreateBookingBody = z.infer<
  typeof bookingValidation.createBookingSchema.body
>;
export type CancelBookingParams = z.infer<
  typeof bookingValidation.cancelBookingSchema.params
>;
