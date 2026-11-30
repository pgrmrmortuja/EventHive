import { pool } from "../../config/db";

export type CreateEventPayload = {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
};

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

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
};
