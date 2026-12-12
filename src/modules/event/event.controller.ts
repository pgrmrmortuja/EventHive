import type { Request, Response } from "express";
import { eventService, type UpdateEventPayload } from "./event.service";
import { AppError, type ErrorDetail } from "../../utils/AppError";
import sendResponse from "../../utils/sendResponse";
import { isValidId } from "../../utils/isValidId";

const createEvent = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized access");
    }

    const body = req.body ?? {};
    const errors: ErrorDetail[] = [];

    if (typeof body.title !== "string" || body.title.trim() === "") {
      errors.push({ field: "title", message: "Title is required" });
    }

    if (typeof body.description !== "string" || body.description.trim() === "") {
      errors.push({ field: "description", message: "Description is required" });
    }

    if (typeof body.category !== "string" || body.category.trim() === "") {
      errors.push({ field: "category", message: "Category is required" });
    }

    if (typeof body.date !== "string" || !body.date.includes("T") || isNaN(Date.parse(body.date))) {
      errors.push({ field: "date", message: "Date must be a valid ISO date" });
    }

    if (typeof body.location !== "string" || body.location.trim() === "") {
      errors.push({ field: "location", message: "Location is required" });
    }

    if (!Number.isInteger(body.total_seats) || body.total_seats <= 0) {
      errors.push({ field: "total_seats", message: "Total seats must be a whole number greater than 0" });
    }

    if (typeof body.price !== "number" || body.price < 0) {
      errors.push({ field: "price", message: "Price must be 0 or greater" });
    } else if (Number(body.price.toFixed(2)) !== body.price) {
      errors.push({ field: "price", message: "Price can have at most 2 decimal places" });
    }

    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const event = await eventService.createEventIntoDB(
      {
        title: body.title.trim(),
        description: body.description.trim(),
        category: body.category.trim(),
        date: body.date,
        location: body.location.trim(),
        total_seats: body.total_seats,
        price: body.price,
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

const updateEvent = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized access");
    }

    const id = String(req.params.id);

    if (!isValidId(id)) {
      throw new AppError(400, "Invalid event id");
    }

    const body = req.body ?? {};
    const errors: ErrorDetail[] = [];

    if (
      body.title === undefined &&
      body.description === undefined &&
      body.category === undefined &&
      body.date === undefined &&
      body.location === undefined &&
      body.total_seats === undefined &&
      body.price === undefined
    ) {
      errors.push({ field: "body", message: "Provide at least one updatable field" });
    }

    if (body.title !== undefined && (typeof body.title !== "string" || body.title.trim() === "")) {
      errors.push({ field: "title", message: "Title cannot be empty" });
    }

    if (body.description !== undefined && (typeof body.description !== "string" || body.description.trim() === "")) {
      errors.push({ field: "description", message: "Description cannot be empty" });
    }

    if (body.category !== undefined && (typeof body.category !== "string" || body.category.trim() === "")) {
      errors.push({ field: "category", message: "Category cannot be empty" });
    }

    if (body.date !== undefined && (typeof body.date !== "string" || !body.date.includes("T") || isNaN(Date.parse(body.date)))) {
      errors.push({ field: "date", message: "Date must be a valid ISO date" });
    }

    if (body.location !== undefined && (typeof body.location !== "string" || body.location.trim() === "")) {
      errors.push({ field: "location", message: "Location cannot be empty" });
    }

    if (body.total_seats !== undefined && (!Number.isInteger(body.total_seats) || body.total_seats <= 0)) {
      errors.push({ field: "total_seats", message: "Total seats must be a whole number greater than 0" });
    }

    if (body.price !== undefined) {
      if (typeof body.price !== "number" || body.price < 0) {
        errors.push({ field: "price", message: "Price must be 0 or greater" });
      } else if (Number(body.price.toFixed(2)) !== body.price) {
        errors.push({ field: "price", message: "Price can have at most 2 decimal places" });
      }
    }

    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const payload: UpdateEventPayload = {};

    if (body.title !== undefined) payload.title = body.title.trim();
    if (body.description !== undefined) payload.description = body.description.trim();
    if (body.category !== undefined) payload.category = body.category.trim();
    if (body.date !== undefined) payload.date = body.date;
    if (body.location !== undefined) payload.location = body.location.trim();
    if (body.total_seats !== undefined) payload.total_seats = body.total_seats;
    if (body.price !== undefined) payload.price = body.price;

    const event = await eventService.updateEventIntoDB(Number(id), req.user.id, payload);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event updated successfully",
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

const deleteEvent = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized access");
    }

    const id = String(req.params.id);

    if (!isValidId(id)) {
      throw new AppError(400, "Invalid event id");
    }

    await eventService.deleteEventFromDB(Number(id), req.user.id);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event deleted successfully",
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
  updateEvent,
  deleteEvent,
};