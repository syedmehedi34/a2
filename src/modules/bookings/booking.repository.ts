// src/modules/bookings/booking.repository.ts
import pool from "../../config/database.js";
import type {
  IBooking,
  IBookingWithEventDate,
  ICreateBookingRecord,
  IUserBookingRow,
} from "./booking.interface.js";

// Explicit column list so the API never leaks columns added to the table later
const BOOKING_COLUMNS = `
  id, event_id, attendee_id, tickets_booked,
  total_price, status, created_at, updated_at
`;

/**
 * Reserves seats and creates the booking in ONE atomic SQL statement.
 *
 * - The UPDATE only succeeds while `available_seats >= tickets`, so two
 *   concurrent requests can never oversell the event (the row is locked).
 * - total_price is calculated in the database with NUMERIC arithmetic,
 *   which avoids JavaScript floating-point errors.
 * - If the UPDATE matches no row, the INSERT selects nothing and we return null.
 */
const createBooking = async (
  payload: ICreateBookingRecord,
): Promise<IBooking | null> => {
  const result = await pool.query<IBooking>(
    `WITH reserved_event AS (
       UPDATE events
       SET available_seats = available_seats - $1::int,
           updated_at = NOW()
       WHERE id = $2::int AND available_seats >= $1::int
       RETURNING id, price
     )
     INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
     SELECT id, $3::int, $1::int, price * $1::int, 'confirmed'
     FROM reserved_event
     RETURNING ${BOOKING_COLUMNS}`,
    [payload.tickets_booked, payload.event_id, payload.attendee_id],
  );

  return result.rows[0] ?? null;
};

// Returns all bookings of a user (with event info), newest first
const getUserBookings = async (userId: number): Promise<IUserBookingRow[]> => {
  const result = await pool.query<IUserBookingRow>(
    `SELECT
       b.id,
       b.event_id,
       e.title    AS event_title,
       e.date     AS event_date,
       e.location AS event_location,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  return result.rows;
};

// Finds one booking together with its event date (1 query instead of 2)
const getBookingById = async (
  id: number,
): Promise<IBookingWithEventDate | null> => {
  const result = await pool.query<IBookingWithEventDate>(
    `SELECT
       b.id, b.event_id, b.attendee_id, b.tickets_booked,
       b.total_price, b.status, b.created_at, b.updated_at,
       e.date AS event_date
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
};

/**
 * Cancels a booking and returns its tickets to the event in ONE atomic statement.
 *
 * - Only a booking that is still `confirmed` can be cancelled, so a double
 *   cancel (even concurrent) can never restore the seats twice.
 * - The seat count comes from the booking row itself, not from the caller.
 * - If nothing was cancelled, no seats are restored and we return null.
 */
const cancelBooking = async (bookingId: number): Promise<IBooking | null> => {
  const result = await pool.query<IBooking>(
    `WITH cancelled AS (
       UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1 AND status = 'confirmed'
       RETURNING ${BOOKING_COLUMNS}
     ),
     restored AS (
       UPDATE events
       SET available_seats = events.available_seats + cancelled.tickets_booked,
           updated_at = NOW()
       FROM cancelled
       WHERE events.id = cancelled.event_id
     )
     SELECT ${BOOKING_COLUMNS} FROM cancelled`,
    [bookingId],
  );

  return result.rows[0] ?? null;
};

export const bookingRepository = {
  createBooking,
  getUserBookings,
  getBookingById,
  cancelBooking,
};
