// src/modules/events/event.service.ts
import AppError from "../../utils/app-error.js";
import type {
  CreateEventBody,
  GetEventsQuery,
  IEvent,
  IEventWithOrganizer,
  UpdateEventBody,
} from "./event.interface.js";
import { eventRepository } from "./event.repository.js";

/**
 * Shared guard for update/delete.
 * Order matters (per spec): 404 if the event is missing, then 403 if not the owner.
 */
const getOwnedEventOrThrow = async (
  eventId: number,
  organizerId: number,
): Promise<IEvent> => {
  const event = await eventRepository.findById(eventId);
  if (!event) throw new AppError("Event not found", 404);
  if (event.organizer_id !== organizerId) {
    throw new AppError("You are not allowed to modify this event", 403);
  }
  return event;
};

const createEvent = async (
  payload: CreateEventBody,
  organizerId: number,
): Promise<IEvent> => {
  const event = await eventRepository.createEvent(payload, organizerId);
  if (!event) throw new AppError("Event creation failed", 500);
  return event;
};

const getEvents = (query: GetEventsQuery): Promise<IEvent[]> =>
  eventRepository.getEvents(query);

const getEventById = async (id: number): Promise<IEventWithOrganizer> => {
  const row = await eventRepository.findByIdWithOrganizer(id);
  if (!row) throw new AppError("Event not found", 404);

  // Move the flat JOIN columns into a nested `organizer` object.
  const { organizer_name, organizer_email, ...event } = row;
  return {
    ...event,
    organizer: {
      id: event.organizer_id,
      name: organizer_name,
      email: organizer_email,
    },
  };
};

const updateEvent = async ({
  payload,
  eventId,
  organizerId,
}: {
  payload: UpdateEventBody;
  eventId: number;
  organizerId: number;
}): Promise<IEvent> => {
  await getOwnedEventOrThrow(eventId, organizerId);

  const updatedEvent = await eventRepository.updateEvent(eventId, payload);
  if (updatedEvent) return updatedEvent;

  // Event existed a moment ago, so a miss means either the seat rule failed
  // (new total < tickets sold) or the event was deleted concurrently.
  if (payload.total_seats !== undefined) {
    throw new AppError(
      "Total seats cannot be less than tickets already sold",
      400,
    );
  }
  throw new AppError("Event not found", 404);
};

const deleteEvent = async ({
  eventId,
  organizerId,
}: {
  eventId: number;
  organizerId: number;
}): Promise<void> => {
  await getOwnedEventOrThrow(eventId, organizerId);

  const deleted =
    await eventRepository.deleteEventIfNoConfirmedBookings(eventId);
  if (!deleted) {
    throw new AppError("Cannot delete an event with confirmed bookings", 400);
  }
};

export const eventService = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
