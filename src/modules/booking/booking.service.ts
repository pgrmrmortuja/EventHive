import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";

export type CreateBookingPayload = {
  event_id: number;
  tickets_booked: number;
};

// Calculates price × tickets in cents (whole numbers), so floating point errors cannot happen
const calculateTotalPrice = (price: string, tickets: number): string => {
  const priceInCents = Math.round(Number(price) * 100);
  const totalInCents = priceInCents * tickets;
  return (totalInCents / 100).toFixed(2);
};

const bookEventIntoDB = async (payload: CreateBookingPayload, attendeeId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the event row so two bookings cannot take the same last seats at the same time
    const eventResult = await client.query(
      `
      SELECT id, organizer_id, date, price, available_seats
      FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [payload.event_id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (event.organizer_id === attendeeId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "This event has already passed");
    }

    if (event.available_seats < payload.tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    const totalPrice = calculateTotalPrice(event.price, payload.tickets_booked);

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats - $1, updated_at = NOW()
      WHERE id = $2
      `,
      [payload.tickets_booked, payload.event_id],
    );

    const bookingResult = await client.query(
      `
      INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
      VALUES ($1, $2, $3, $4, 'confirmed')
      RETURNING
        id, event_id, attendee_id, tickets_booked, total_price, status,
        created_at, updated_at
      `,
      [payload.event_id, attendeeId, payload.tickets_booked, totalPrice],
    );

    await client.query("COMMIT");

    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getMyBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `
    SELECT
      b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
      e.id AS event_id, e.title AS event_title, e.date AS event_date,
      e.location AS event_location
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC
    `,
    [userId],
  );

  // The nested event object is built in JavaScript so the date keeps the .000Z format
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBookingIntoDB = async (bookingId: number, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the booking row first, then the event row (same order every time, so no deadlock)
    const bookingResult = await client.query(
      `
      SELECT id, event_id, attendee_id, tickets_booked, status
      FROM bookings
      WHERE id = $1
      FOR UPDATE
      `,
      [bookingId],
    );
    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You do not have permission to cancel this booking");
    }

    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    const eventResult = await client.query(
      "SELECT id, date FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id],
    );
    const event = eventResult.rows[0];

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot cancel a booking for an event that has already passed");
    }

    const cancelledResult = await client.query(
      `
      UPDATE bookings
      SET status = 'cancelled', updated_at = NOW()
      WHERE id = $1
      RETURNING
        id, event_id, attendee_id, tickets_booked, total_price, status,
        created_at, updated_at
      `,
      [bookingId],
    );

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats + $1, updated_at = NOW()
      WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id],
    );

    await client.query("COMMIT");

    return cancelledResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  bookEventIntoDB,
  getMyBookingsFromDB,
  cancelBookingIntoDB,
};
