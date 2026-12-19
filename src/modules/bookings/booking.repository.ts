import pool from "../../config/database.js";
import type {
  IBooking,
  IBookingWithEventRow,
  ICancelBookingRecord,
} from "./booking.interface.js";

const createBooking = async (payload: {
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
}): Promise<IBooking | null> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const updatedEvent = await client.query(
      `UPDATE events
       SET updated_at = NOW(), available_seats = available_seats - $1
       WHERE id = $2 AND available_seats >= $1
       RETURNING available_seats`,
      [payload.tickets_booked, payload.event_id],
    );
    if (!updatedEvent.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }

    const result = await client.query<IBooking>(
      `INSERT INTO bookings (
         event_id,
         attendee_id,
         tickets_booked,
         total_price,
         status
       )
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING *`,
      [
        payload.event_id,
        payload.attendee_id,
        payload.tickets_booked,
        payload.total_price,
      ],
    );
    if (!result.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query("COMMIT");
    return result.rows[0] ?? null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
const getUserBookings = async (userId: number) => {
  const query = `
    SELECT 
    bookings.*,
    events.title as event_title,
    events.date as event_date,
    events.location as event_location
    FROM bookings
    JOIN events 
    ON bookings.event_id = events.id
    WHERE bookings.attendee_id = $1
    ORDER BY bookings.created_at DESC
  `;

  const result = await pool.query<IBookingWithEventRow>(query, [userId]);

  return result.rows;
};
const getBookingById = async (id: number): Promise<IBooking | null> => {
  const result = await pool.query<IBooking>(
    `SELECT * FROM bookings WHERE id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
};

const cancelBooking = async (
  payload: ICancelBookingRecord,
): Promise<IBooking | null> => {
  const client = await pool.connect();
  // one client for the whole transaction, in other words transaction requires one connection
  // pool.connect() checks out one dedicated connection from the pool so all your queries in the transaction share the same client. The pool has a finite number of connections (default 10). If you don't give it back, that connection is leaked — eventually every request hangs waiting for a free client.
  try {
    await client.query("BEGIN");

    // step 1: return the booked tickets to the event
    const restoredSeats = await client.query(
      `UPDATE events
       SET updated_at = NOW(), available_seats = available_seats + $1
       WHERE id = $2
       RETURNING available_seats`,
      [payload.tickets, payload.eventId],
    );
    if (!restoredSeats.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }

    // step 2: cancel only a booking that is still confirmed
    const result = await client.query<IBooking>(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1 AND status = 'confirmed'
       RETURNING *`,
      [payload.bookingId],
    );
    if (!result.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query("COMMIT");
    return result.rows[0] ?? null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    // release() returns the connection to the pool for reuse. It doesn't close it permanently. Putting it in finally guarantees it runs on success, on the rollback paths, and if a query throws.
    client.release(); // return the client to the pool
  }
};

export const bookingRepository = {
  createBooking,
  getUserBookings,
  getBookingById,
  cancelBooking,
};
