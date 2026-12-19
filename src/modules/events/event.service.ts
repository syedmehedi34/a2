import AppError from "../../utils/app-error.js";
import type {
  CreateEventBody,
  GetEventsBody,
  IEvent,
  IEventWithOrganizer,
  UpdateEventBody,
} from "./event.interface.js";
import { eventRepository } from "./event.repository.js";

const createEvent = async (
  payload: CreateEventBody,
  organizerId: number | undefined,
): Promise<IEvent> => {
  if (!organizerId) {
    throw new AppError("Unauthorized", 401);
  }
  const newEvent = await eventRepository.createEvent(payload, organizerId);
  if (!newEvent) throw new AppError("Event creation failed", 500);
  return newEvent;
};

const getEvents = async (payload: GetEventsBody): Promise<IEvent[]> => {
  const events = await eventRepository.getEvents(payload);
  return events;
};

const getEventById = async (id: number): Promise<IEventWithOrganizer> => {
  const event = await eventRepository.getEventById(id);
  if (!event) throw new AppError("Event not found", 404);

  const { organizer_name, organizer_email, ...eventData } = event;
  return {
    ...eventData,
    organizer: {
      id: eventData.organizer_id,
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
  organizerId: number | undefined;
}): Promise<IEvent> => {
  if (!organizerId) throw new AppError("Unauthorized", 401);

  const event = await eventRepository.getEventById(eventId);
  if (!event) throw new AppError("Event not found", 404);

  const checkOwnerOfEvent = event.organizer_id === organizerId;
  if (!checkOwnerOfEvent) throw new AppError("Forbidden", 403);

  if (Object.keys(payload).length === 0) {
    throw new AppError("One field is required to update an event", 400);
  }

  let newAvailableSeats: number | null = null;
  if (payload.total_seats !== undefined) {
    const sold = await eventRepository.getSoldSeats(eventId);
    newAvailableSeats = payload.total_seats - sold;
    if (newAvailableSeats < 0) {
      throw new AppError(
        "Total seats cannot be less than tickets already sold",
        400,
      );
    }
  }

  const updatedEvent = await eventRepository.updateEvent(
    payload,
    eventId,
    newAvailableSeats,
  );
  if (!updatedEvent) throw new AppError("Event not found", 404);
  return updatedEvent;
};

const deleteEvent = async ({
  eventId,
  organizerId,
}: {
  eventId: number;
  organizerId: number | undefined;
}): Promise<void> => {
  if (!organizerId) throw new AppError("Unauthorized", 401);

  const event = await eventRepository.getEventById(eventId);
  if (!event) throw new AppError("Event not found", 404);

  const checkOwnerOfEvent = event.organizer_id === organizerId;
  if (!checkOwnerOfEvent) throw new AppError("Forbidden", 403);

  const hasBookings = await eventRepository.hasConfirmedBookings(eventId);
  if (hasBookings) {
    throw new AppError("Cannot delete an event with confirmed bookings", 400);
  }

  const deletedEvent = await eventRepository.deleteEvent(eventId);
  if (!deletedEvent) throw new AppError("Event not found", 404);
};

export const eventService = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
