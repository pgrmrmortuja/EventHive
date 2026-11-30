import type { Request, Response } from "express";
import { eventService } from "./event.service";
import { isValidId, validateCreateEvent } from "./event.validation";
import { AppError } from "../../utils/AppError";
import sendResponse from "../../utils/sendResponse";

const createEvent = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized access");
    }

    const body = req.body ?? {};

    const errors = validateCreateEvent(body);
    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    // organizer_id always comes from the token, never from the body
    const event = await eventService.createEventIntoDB(
      {
        title: String(body.title).trim(),
        description: String(body.description).trim(),
        category: String(body.category).trim(),
        date: String(body.date),
        location: String(body.location).trim(),
        total_seats: Number(body.total_seats),
        price: Number(body.price),
      },
      req.user.id,
    );

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return sendResponse(res, {
        statusCode: error.statusCode,
        success: false,
        message: error.message,
        errors: error.errors,
      });
    }

    console.log(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const getAllEvents = async (req: Request, res: Response) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const events = await eventService.getAllEventsFromDB(search);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data: events,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const getSingleEvent = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    if (!isValidId(id)) {
      throw new AppError(400, "Invalid event id");
    }

    const event = await eventService.getSingleEventFromDB(Number(id));

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event retrieved successfully",
      data: event,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return sendResponse(res, {
        statusCode: error.statusCode,
        success: false,
        message: error.message,
      });
    }

    console.log(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
};
