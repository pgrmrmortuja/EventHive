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

export const bookingService = {
  bookEventIntoDB,
};
