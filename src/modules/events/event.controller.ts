// src/modules/events/event.controller.ts
import type { RequestHandler } from "express";
import type {
  CreateEventBody,
  DeleteEventParams,
  GetEventByIdParams,
  GetEventsQuery,
  UpdateEventBody,
  UpdateEventParams,
} from "./event.interface.js";
import AppError from "../../utils/app-error.js";
import sendResponse from "../../utils/send-response.js";
import { eventService } from "./event.service.js";

/**
 * Returns the authenticated user's id.
 * The `authenticate` middleware already guarantees req.user on protected routes;
 * this keeps TypeScript strict-mode happy without non-null assertions.
 */
const getUserId = (req: { user?: { id: number } }): number => {
  if (!req.user) throw new AppError("Unauthorized", 401);
  return req.user.id;
};

const createEvent: RequestHandler<{}, {}, CreateEventBody> = async (
  req,
  res,
) => {
  const event = await eventService.createEvent(req.body, getUserId(req));
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Event created successfully",
    data: event,
  });
};

const getEvents: RequestHandler<{}, {}, {}, GetEventsQuery> = async (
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
  const event = await eventService.updateEvent({
    payload: req.body,
    eventId: Number(req.params.id),
    organizerId: getUserId(req),
  });
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

const deleteEvent: RequestHandler<DeleteEventParams> = async (req, res) => {
  await eventService.deleteEvent({
    eventId: Number(req.params.id),
    organizerId: getUserId(req),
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
