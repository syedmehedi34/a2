// src/modules/events/event.repository.ts
import pool from "../../config/database.js";
import type {
  CreateEventBody,
  GetEventsQuery,
  IEvent,
  IEventWithOrganizerRow,
  UpdateEventBody,
} from "./event.interface.js";

/** Escape LIKE wildcards so user input like "100%" is matched literally. */
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, "\\$&");

const createEvent = async (
  payload: CreateEventBody,
  organizerId: number,
): Promise<IEvent | null> => {
  const result = await pool.query<IEvent>(
    `INSERT INTO events (
      title, description, category, date, location,
      total_seats, available_seats, price, organizer_id
    )
    -- $6 is reused: a new event starts with available_seats = total_seats
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *`,
    [
      payload.title,
      payload.description,
      payload.category,
      payload.date,
      payload.location,
      payload.total_seats,
      payload.price,
      organizerId,
    ],
  );
  return result.rows[0] ?? null;
};

const getEvents = async ({ search }: GetEventsQuery): Promise<IEvent[]> => {
  const keyword = search?.trim();
  const pattern = keyword ? `%${escapeLike(keyword)}%` : null;

  // One query for both cases: a NULL pattern disables the filter.
  const result = await pool.query<IEvent>(
    `SELECT * FROM events
     WHERE $1::text IS NULL
        OR title ILIKE $1::text
        OR description ILIKE $1::text
     ORDER BY created_at DESC, id DESC`,
    [pattern],
  );
  return result.rows;
};

/** Plain lookup (no JOIN), used for existence and ownership checks. */
const findById = async (id: number): Promise<IEvent | null> => {
  const result = await pool.query<IEvent>(
    `SELECT * FROM events WHERE id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
};

/** Event plus organizer details, used by GET /events/:id. */
const findByIdWithOrganizer = async (
  id: number,
): Promise<IEventWithOrganizerRow | null> => {
  const result = await pool.query<IEventWithOrganizerRow>(
    `SELECT
       e.*,
       u.name  AS organizer_name,
       u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
};

/**
 * Updates only the provided fields (COALESCE keeps the old value for NULLs).
 *
 * Seat adjustment happens atomically inside the same statement:
 *   - total_seats not sent -> available_seats stays unchanged
 *   - total_seats sent     -> available_seats = new_total - confirmed tickets sold
 * If the new total is lower than the tickets already sold, the WHERE clause
 * matches nothing and `null` is returned (the service maps it to a 400).
 */
const updateEvent = async (
  id: number,
  payload: UpdateEventBody,
): Promise<IEvent | null> => {
  const result = await pool.query<IEvent>(
    `UPDATE events AS e
     SET
       title           = COALESCE($1, e.title),
       description     = COALESCE($2, e.description),
       category        = COALESCE($3, e.category),
       date            = COALESCE($4, e.date),
       location        = COALESCE($5, e.location),
       total_seats     = COALESCE($6::int, e.total_seats),
       available_seats = CASE
                           WHEN $6::int IS NULL THEN e.available_seats
                           ELSE $6::int - sold.seats
                         END,
       price           = COALESCE($7, e.price),
       updated_at      = NOW()
     FROM (
       SELECT COALESCE(SUM(tickets_booked), 0)::int AS seats
       FROM bookings
       WHERE event_id = $8 AND status = 'confirmed'
     ) AS sold
     WHERE e.id = $8
       AND ($6::int IS NULL OR $6::int >= sold.seats)
     RETURNING e.*`,
    [
      payload.title ?? null,
      payload.description ?? null,
      payload.category ?? null,
      payload.date ?? null,
      payload.location ?? null,
      payload.total_seats ?? null,
      payload.price ?? null,
      id,
    ],
  );
  return result.rows[0] ?? null;
};

/**
 * Deletes the event only if it has no confirmed bookings (atomic check + delete).
 * Cancelled bookings are removed by the ON DELETE CASCADE foreign key.
 * Returns `null` when nothing was deleted.
 */
const deleteEventIfNoConfirmedBookings = async (
  id: number,
): Promise<{ id: number } | null> => {
  const result = await pool.query<{ id: number }>(
    `DELETE FROM events e
     WHERE e.id = $1
       AND NOT EXISTS (
         SELECT 1 FROM bookings b
         WHERE b.event_id = e.id AND b.status = 'confirmed'
       )
     RETURNING e.id`,
    [id],
  );
  return result.rows[0] ?? null;
};

export const eventRepository = {
  createEvent,
  getEvents,
  findById,
  findByIdWithOrganizer,
  updateEvent,
  deleteEventIfNoConfirmedBookings,
};
