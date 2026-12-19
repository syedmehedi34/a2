// src/modules/bookings/booking.service.ts
import AppError from "../../utils/app-error.js";
import { eventRepository } from "../events/event.repository.js";
import type {
  CreateBookingBody,
  IBooking,
  IUserBooking,
} from "./booking.interface.js";
import { bookingRepository } from "./booking.repository.js";

// An event counts as "passed" once its start time has been reached
const hasEventStarted = (eventDate: Date | string): boolean =>
  new Date(eventDate).getTime() <= Date.now();

const createBooking = async ({
  payload,
  attendeeId,
}: {
  payload: CreateBookingBody;
  attendeeId: number;
}): Promise<IBooking> => {
  // 1. The event must exist
  const event = await eventRepository.getEventById(payload.event_id);
  if (!event) throw new AppError("Event not found", 404);

  // 2. Organizers cannot book their own events
  if (event.organizer_id === attendeeId) {
    throw new AppError("Organizers cannot book their own events", 403);
  }

  // 3. Booking is not allowed once the event date has passed
  if (hasEventStarted(event.date)) {
    throw new AppError("Event has already passed", 400);
  }

  // 4. Seat check + seat decrement + price calculation + insert happen
  //    atomically in the repository. null means there were not enough seats.
  const newBooking = await bookingRepository.createBooking({
    event_id: payload.event_id,
    attendee_id: attendeeId,
    tickets_booked: payload.tickets_booked,
  });
  if (!newBooking) {
    throw new AppError("Insufficient available seats for this event", 400);
  }

  return newBooking;
};

const getUserBookings = async (userId: number): Promise<IUserBooking[]> => {
  const rows = await bookingRepository.getUserBookings(userId);

  // Reshape the flat JOIN rows into the nested `event` object required by the API
  return rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBooking = async ({
  bookingId,
  userId,
}: {
  bookingId: number;
  userId: number;
}): Promise<IBooking> => {
  // 1. The booking must exist (404 before ownership check, as per the spec)
  const booking = await bookingRepository.getBookingById(bookingId);
  if (!booking) throw new AppError("Booking not found", 404);

  // 2. Only the owner can cancel
  if (booking.attendee_id !== userId) {
    throw new AppError("You are not allowed to cancel this booking", 403);
  }

  // 3. Already cancelled bookings cannot be cancelled again
  if (booking.status === "cancelled") {
    throw new AppError("Booking is already cancelled", 409);
  }

  // 4. Cancelling is not allowed once the event has started
  if (hasEventStarted(booking.event_date)) {
    throw new AppError(
      "A booking cannot be cancelled after the event has started",
      400,
    );
  }

  // 5. Cancel + restore seats atomically. null means another request
  //    cancelled the same booking in the meantime.
  const cancelledBooking = await bookingRepository.cancelBooking(bookingId);
  if (!cancelledBooking) {
    throw new AppError("Booking is already cancelled", 409);
  }

  return cancelledBooking;
};

export const bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
