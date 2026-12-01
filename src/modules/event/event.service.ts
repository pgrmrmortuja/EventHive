import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";

export type CreateEventPayload = {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
};

export type UpdateEventPayload = Partial<CreateEventPayload>;

const escapeLikePattern = (value: string): string => {
  return value.replace(/[\\%_]/g, "\\$&");
};

const createEventIntoDB = async (payload: CreateEventPayload, organizerId: number) => {
  const result = await pool.query(
    `
    INSERT INTO events (
      title, description, category, date, location,
      total_seats, available_seats, price, organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING
      id, title, description, category, date, location,
      total_seats, available_seats, price, organizer_id,
      created_at, updated_at
    `,
    [
      payload.title,
      payload.description,
      payload.category,
      payload.date,
      payload.location,
      payload.total_seats,
      payload.price,
      organizerId,
    ],
  );

  return result.rows[0];
};

const getAllEventsFromDB = async (search: string) => {
  if (search !== "") {
    const pattern = `%${escapeLikePattern(search)}%`;

    const result = await pool.query(
      `
      SELECT
        id, title, description, category, date, location,
        total_seats, available_seats, price, organizer_id,
        created_at, updated_at
      FROM events
      WHERE title ILIKE $1 OR description ILIKE $1
      ORDER BY created_at DESC, id DESC
      `,
      [pattern],
    );

    return result.rows;
  }

  const result = await pool.query(
    `
    SELECT
      id, title, description, category, date, location,
      total_seats, available_seats, price, organizer_id,
      created_at, updated_at
    FROM events
    ORDER BY created_at DESC, id DESC
    `,
  );

  return result.rows;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `
    SELECT
      e.id, e.title, e.description, e.category, e.date, e.location,
      e.total_seats, e.available_seats, e.price, e.organizer_id,
      json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer,
      e.created_at, e.updated_at
    FROM events e
    JOIN users u ON u.id = e.organizer_id
    WHERE e.id = $1
    `,
    [id],
  );

  return result.rows[0] ?? null;
};

const updateEventIntoDB = async (eventId: number, userId: number, payload: UpdateEventPayload) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the event row so seat changes cannot happen at the same time as bookings
    const eventResult = await client.query(
      "SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [eventId],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (event.organizer_id !== userId) {
      throw new AppError(403, "You do not have permission to update this event");
    }

    // Column names come from this fixed list, never from user input.
    // Values always go through $1, $2, ... so the query stays safe.
    const setClauses: string[] = [];
    const values: unknown[] = [];

    const addField = (column: string, value: unknown) => {
      values.push(value);
      setClauses.push(`${column} = $${values.length}`);
    };

    if (payload.title !== undefined) addField("title", payload.title);
    if (payload.description !== undefined) addField("description", payload.description);
    if (payload.category !== undefined) addField("category", payload.category);
    if (payload.date !== undefined) addField("date", payload.date);
    if (payload.location !== undefined) addField("location", payload.location);
    if (payload.price !== undefined) addField("price", payload.price);

    if (payload.total_seats !== undefined) {
      const soldResult = await client.query(
        `
        SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
        `,
        [eventId],
      );
      const sold: number = soldResult.rows[0].sold;
      const newAvailableSeats = payload.total_seats - sold;

      if (newAvailableSeats < 0) {
        throw new AppError(
          400,
          "Total seats cannot be less than the number of tickets already sold",
        );
      }

      addField("total_seats", payload.total_seats);
      addField("available_seats", newAvailableSeats);
    }

    setClauses.push("updated_at = NOW()");
    values.push(eventId);

    const result = await client.query(
      `
      UPDATE events
      SET ${setClauses.join(", ")}
      WHERE id = $${values.length}
      RETURNING
        id, title, description, category, date, location,
        total_seats, available_seats, price, organizer_id,
        created_at, updated_at
      `,
      values,
    );

    await client.query("COMMIT");

    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const deleteEventFromDB = async (eventId: number, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the event row so a booking cannot start while the event is being deleted
    const eventResult = await client.query(
      "SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [eventId],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (event.organizer_id !== userId) {
      throw new AppError(403, "You do not have permission to delete this event");
    }

    const confirmedResult = await client.query(
      `
      SELECT COUNT(*)::int AS count
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
      `,
      [eventId],
    );
    const confirmedCount: number = confirmedResult.rows[0].count;

    if (confirmedCount > 0) {
      throw new AppError(400, "Cannot delete an event that has confirmed bookings");
    }

    // Cancelled bookings of this event are removed automatically (ON DELETE CASCADE)
    await client.query("DELETE FROM events WHERE id = $1", [eventId]);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};
