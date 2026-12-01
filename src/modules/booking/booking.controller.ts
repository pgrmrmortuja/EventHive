import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import { validateCreateBooking } from "./booking.validation";
import { AppError } from "../../utils/AppError";
import sendResponse from "../../utils/sendResponse";
import { isValidId } from "../../utils/isValidId";

const bookEvent = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized access");
    }

    const body = req.body ?? {};

    const errors = validateCreateBooking(body);
    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    const booking = await bookingService.bookEventIntoDB(
      {
        event_id: Number(body.event_id),
        tickets_booked: Number(body.tickets_booked),
      },
      req.user.id,
    );

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully",
      data: booking,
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

const getMyBookings = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized access");
    }

    const bookings = await bookingService.getMyBookingsFromDB(req.user.id);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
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

const cancelBooking = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized access");
    }

    const id = String(req.params.id);

    if (!isValidId(id)) {
      throw new AppError(400, "Invalid booking id");
    }

    const booking = await bookingService.cancelBookingIntoDB(Number(id), req.user.id);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: booking,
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

export const bookingController = {
  bookEvent,
  getMyBookings,
  cancelBooking,
};
