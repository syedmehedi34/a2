import type { RequestHandler } from "express";
import type {
  CreateEventBody,
  DeleteEventParams,
  GetEventByIdParams,
  GetEventsBody,
  UpdateEventBody,
  UpdateEventParams,
} from "./event.interface.js";
import sendResponse from "../../utils/send-response.js";
import { eventService } from "./event.service.js";

const createEvent: RequestHandler<{}, {}, CreateEventBody> = async (
  req,
  res,
) => {
  const newEvent = await eventService.createEvent(req.body, req.user?.id);
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Event created successfully",
    data: newEvent,
  });
};

const getEvents: RequestHandler<{}, {}, {}, GetEventsBody> = async (
  req,
  res,
) => {
  const events = await eventService.getEvents(req.query);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

const getEventById: RequestHandler<GetEventByIdParams> = async (req, res) => {
  const event = await eventService.getEventById(Number(req.params.id));
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};

const updateEvent: RequestHandler<
  UpdateEventParams,
  {},
  UpdateEventBody
> = async (req, res) => {
  const updatedEvent = await eventService.updateEvent({
    payload: req.body,
    eventId: Number(req.params.id),
    organizerId: req.user?.id,
  });
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Event updated successfully",
    data: updatedEvent,
  });
};

const deleteEvent: RequestHandler<DeleteEventParams> = async (req, res) => {
  await eventService.deleteEvent({
    eventId: Number(req.params.id),
    organizerId: req.user?.id,
  });
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
