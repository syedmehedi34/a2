import pool from "../../config/database.js";
import type {
  CreateEventBody,
  GetEventsBody,
  IEvent,
  IEventWithOrganizerRow,
  UpdateEventBody,
} from "./event.interface.js";

const createEvent = async (payload: CreateEventBody, organizer_id: number) => {
  const result = await pool.query<IEvent>(
    `INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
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
      organizer_id,
    ],
  );

  return result.rows[0] ?? null;
};

const getEvents = async (payload: GetEventsBody) => {
  const search = payload.search?.trim();
  if (search) {
    const result = await pool.query<IEvent>(
      `
      SELECT * FROM events
      WHERE title ILIKE $1 OR description ILIKE $1
      `,
      [`%${search}%`],
    );

    return result.rows;
  }

  const result = await pool.query<IEvent>(
    `
    SELECT * FROM events
    ORDER BY created_at DESC
    `,
  );
  return result.rows;
};

const getEventById = async (
  id: number,
): Promise<IEventWithOrganizerRow | null> => {
  const query = `
    SELECT
    events.*,
    users.name AS organizer_name,
    users.email AS organizer_email
    FROM events
    JOIN users
    ON events.organizer_id = users.id
    WHERE events.id = $1
  `;

  const result = await pool.query<IEventWithOrganizerRow>(query, [id]);
  return result.rows[0] ?? null;
};

const getSoldSeats = async (eventId: number): Promise<number> => {
  const result = await pool.query<{ sold_seats: string }>(
    `
    SELECT COALESCE(SUM(tickets_booked), 0) AS sold_seats
    FROM bookings
    WHERE event_id = $1 AND status = 'confirmed';
    `,
    [eventId],
  );
  return Number(result.rows[0]?.sold_seats ?? 0);
};

const hasConfirmedBookings = async (eventId: number): Promise<boolean> => {
  const result = await pool.query<{ booking_count: string }>(
    `
    SELECT COUNT(*) AS booking_count
    FROM bookings
    WHERE event_id = $1 AND status = 'confirmed';
    `,
    [eventId],
  );
  return Number(result.rows[0]?.booking_count ?? 0) > 0;
};

const updateEvent = async (
  payload: UpdateEventBody,
  id: number,
  availableSeats: number | null,
) => {
  const query = `
    UPDATE events
    SET 
      updated_at = NOW(),
      title = COALESCE($1, title),
      description = COALESCE($2, description),
      category = COALESCE($3, category),
      date = COALESCE($4, date),
      location = COALESCE($5, location),
      total_seats = COALESCE($6, total_seats),
      available_seats = COALESCE($7, available_seats),
      price = COALESCE($8, price)
    WHERE events.id = $9
    RETURNING *
  `;

  const result = await pool.query<IEvent>(query, [
    payload.title,
    payload.description,
    payload.category,
    payload.date,
    payload.location,
    payload.total_seats,
    availableSeats,
    payload.price,
    id,
  ]);
  return result.rows[0] ?? null;
};

const deleteEvent = async (id: number) => {
  const query = `
    DELETE FROM events
    WHERE id = $1
    RETURNING id
  `;
  const result = await pool.query<{ id: number }>(query, [id]);
  return result.rows[0] ?? null;
};

export const eventRepository = {
  createEvent,
  getEvents,
  getEventById,
  getSoldSeats,
  hasConfirmedBookings,
  updateEvent,
  deleteEvent,
};
