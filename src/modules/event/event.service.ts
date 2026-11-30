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

export const eventService = {
  createEventIntoDB,
};
