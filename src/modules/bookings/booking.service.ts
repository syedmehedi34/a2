import AppError from "../../utils/app-error.js";
import { eventRepository } from "../events/event.repository.js";
import type {
  CreateBookingBody,
  IBooking,
  IUserBooking,
} from "./booking.interface.js";
import { bookingRepository } from "./booking.repository.js";

const createBooking = async ({
  payload,
  attendeeId,
}: {
  payload: CreateBookingBody;
  attendeeId: number | undefined;
}): Promise<IBooking> => {
  if (!attendeeId) throw new AppError("Unauthorized", 401);

  const event = await eventRepository.getEventById(payload.event_id);
  if (!event) throw new AppError("Event not found", 404);

  if (event.organizer_id === attendeeId) {
    throw new AppError("Organizers cannot book their own events", 403);
  }

  if (new Date(event.date).getTime() <= Date.now()) {
    throw new AppError("Event has already passed", 400);
  }

  const total_price = (event.price * payload.tickets_booked).toFixed(2);

  const newBooking = await bookingRepository.createBooking({
    event_id: payload.event_id,
    attendee_id: attendeeId,
    tickets_booked: payload.tickets_booked,
    total_price,
  });
  if (!newBooking) throw new AppError("Sold Out / Insufficient seats", 400);
  return newBooking;
};

const getUserBookings = async (
  userId: number | undefined,
): Promise<IUserBooking[]> => {
  if (!userId) throw new AppError("Unauthorized", 401);
  const myBookings = await bookingRepository.getUserBookings(userId);
  return myBookings.map((booking) => {
    return {
      id: booking.id,
      event: {
        id: booking.event_id,
        title: booking.event_title,
        date: booking.event_date,
        location: booking.event_location,
      },
      tickets_booked: booking.tickets_booked,
      total_price: booking.total_price,
      status: booking.status,
      created_at: booking.created_at,
    };
  });
};
const cancelBooking = async ({
  bookingId,
  userId,
}: {
  bookingId: number;
  userId: number | undefined;
}): Promise<IBooking> => {
  if (!userId) throw new AppError("Unauthorized", 401);

  const booking = await bookingRepository.getBookingById(bookingId);
  if (!booking) throw new AppError("Booking not found", 404);

  const checkOwner = booking.attendee_id === userId;
  if (!checkOwner) throw new AppError("Forbidden", 403);

  if (booking.status === "cancelled")
    throw new AppError("Booking is already cancelled", 409);

  const event = await eventRepository.getEventById(booking.event_id);
  if (!event) throw new AppError("Event not found", 404);

  if (new Date(event.date).getTime() <= Date.now()) {
    throw new AppError(
      "A booking cannot be cancelled after the event has started",
      400,
    );
  }

  const cancelledBooking = await bookingRepository.cancelBooking({
    bookingId,
    eventId: booking.event_id,
    tickets: booking.tickets_booked,
  });
  if (!cancelledBooking)
    throw new AppError("Booking is already cancelled", 409);

  return cancelledBooking;
};

export const bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
