# EventHive API

A backend API for an event and ticket booking platform. Organizers create events with a fixed number of seats, and attendees book tickets. Seat counts stay correct even when many people book at the same time.

**Live API:** https://eventhive-api-coral.vercel.app
**Base URL:** https://eventhive-api-coral.vercel.app/api/v1
**GitHub:** https://github.com/pgrmrmortuja/EventHive

---

## Technology Stack

| Technology | Purpose |
| :--- | :--- |
| Node.js 22.x or 24.x | Runtime |
| TypeScript (strict mode) | Language |
| Express 5 | Web framework |
| PostgreSQL (Neon) | Database |
| `pg` (`Pool`) | Database driver, raw parameterized SQL (no ORM) |
| bcryptjs | Password hashing (salt rounds: 10) |
| jsonwebtoken | Login tokens |
| dotenv | Loads `.env` in local development |
| tsup | Bundles the server for deployment |
| tsx | Runs the server in development with auto restart |
| Vercel | Hosting |

---

## Project Structure

```text
EventHive/
├── README.md
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vercel.json
└── src/
    ├── app.ts                       # Express app, middleware and routes
    ├── server.ts                    # Local startup (npm run dev)
    ├── config/
    │   ├── db.ts                    # Database pool, table creation
    │   └── env.ts                   # Reads environment variables
    ├── middleware/
    │   ├── auth.middleware.ts       # Token check and role check
    │   ├── error.middleware.ts      # 404 handler and central error handler
    │   └── index.d.ts               # Adds req.user to the Express Request type
    ├── types/
    │   └── index.ts                 # Role type and USER_ROLE constants
    ├── utils/
    │   ├── AppError.ts              # Error class with a status code
    │   ├── isValidId.ts             # Checks that an id in the URL is valid
    │   └── sendResponse.ts          # Success and error response helper
    └── modules/
        ├── auth/                    # signup and login
        │   ├── auth.route.ts
        │   ├── auth.controller.ts
        │   └── auth.service.ts
        ├── event/                   # create, list, get, update, delete events
        │   ├── event.route.ts
        │   ├── event.controller.ts
        │   └── event.service.ts
        └── booking/                 # book, my bookings, cancel booking
            ├── booking.route.ts
            ├── booking.controller.ts
            └── booking.service.ts
```

Each module follows `route → controller → service → database`:
- **Route:** the URL and HTTP method, plus the auth middleware where needed.
- **Controller:** reads the request, checks the input, calls the service, and sends the response.
- **Service:** runs the SQL queries and business rules.

---

## Setup

### Prerequisites

- Node.js 22.x or 24.x
- A PostgreSQL database (this project uses [Neon](https://neon.tech))

### 1. Clone and install

```bash
git clone https://github.com/pgrmrmortuja/EventHive.git
cd EventHive
npm install
```

### 2. Create the environment file

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

| Variable | Example | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `postgresql://user:password@host/dbname?sslmode=require` | PostgreSQL connection string (Neon) |
| `JWT_SECRET` | `your_secret_key` | Secret used to sign login tokens. Use a long random text. |
| `JWT_EXPIRES_IN` | `7d` | How long a token stays valid (for example `7d` or `1h`) |
| `PORT` | `5000` | Port for local development |

Your `.env.example` should contain the following placeholders:

```env
# Neon PostgreSQL connection string (keep sslmode=require)
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require

# Secret key used to sign login tokens (use a long random text)
JWT_SECRET=your_secret_key

# How long a login token stays valid, for example 7d or 1h
JWT_EXPIRES_IN=7d

# Port for local development (for example 5000)
PORT=5000
```

Never commit the real `.env` file. It is listed in `.gitignore`.

### 3. Run locally

```bash
npm run dev
```

Terminal output:
```text
Database connected!!
The Express server is running on the port 5000
```

The three tables (`users`, `events`, `bookings`) are created automatically the first time the API receives a request.

### 4. Other scripts

| Script | What it does |
| :--- | :--- |
| `npm run dev` | Runs `src/server.ts` and restarts on file changes |
| `npm run build` | Bundles the server into `dist/server.js` with tsup |

---

## Deployment

The API is deployed on **Vercel** and uses **Neon PostgreSQL**.

- `vercel.json` tells Vercel to run the bundled file `dist/server.js` for every request.
- `npm run build` creates that bundle. Vercel runs it during deployment.
- Environment variables are set in the Vercel dashboard (**Settings → Environment Variables**), not uploaded from `.env`.

To deploy:
```bash
npm install -g vercel
vercel login
vercel link
vercel --prod
```

After changing an environment variable, run `vercel --prod` again.

---

## Database Schema

### users
| Column | Type | Rules |
| :--- | :--- | :--- |
| `id` | SERIAL | Primary key |
| `name` | VARCHAR(255) | Required |
| `email` | VARCHAR(255) | Required, unique |
| `password` | VARCHAR(255) | Required, stored as a bcrypt hash |
| `role` | VARCHAR(20) | `attendee` (default) or `organizer` |
| `created_at`, `updated_at` | TIMESTAMPTZ | Set automatically |

### events
| Column | Type | Rules |
| :--- | :--- | :--- |
| `id` | SERIAL | Primary key |
| `title` | VARCHAR(255) | Required |
| `description` | TEXT | Required |
| `category` | VARCHAR(100) | Required |
| `date` | TIMESTAMPTZ | Required, ISO format |
| `location` | VARCHAR(255) | Required |
| `total_seats` | INT | Required, greater than 0 |
| `available_seats` | INT | Between 0 and `total_seats` |
| `price` | NUMERIC(10,2) | 0 or more, at most 2 decimal places |
| `organizer_id` | INT | Foreign key to `users.id` |
| `created_at`, `updated_at` | TIMESTAMPTZ | Set automatically |

### bookings
| Column | Type | Rules |
| :--- | :--- | :--- |
| `id` | SERIAL | Primary key |
| `event_id` | INT | Foreign key to `events.id`, deleted with its event |
| `attendee_id` | INT | Foreign key to `users.id` |
| `tickets_booked` | INT | Greater than 0 |
| `total_price` | NUMERIC(10,2) | `price × tickets_booked` |
| `status` | VARCHAR(20) | `confirmed` (default) or `cancelled` |
| `created_at`, `updated_at` | TIMESTAMPTZ | Set automatically |

---

## Roles

| Role | What it can do |
| :--- | :--- |
| **attendee** | Sign up, log in, browse and search events, book tickets, see own bookings, cancel own bookings |
| **organizer** | Everything an attendee can do, except booking their own events (`403`). Create, update and delete their own events. |

An organizer cannot change or delete another organizer's event (`403`).

---

## Authentication

- Login returns a token with the payload `{ "id": <user id>, "role": "<role>" }`.
- Send the token in the `Authorization` header. Both forms work:
  - `Authorization: Bearer <token>`
  - `Authorization: <token>`
- Missing, malformed, expired, or invalid token → `401`.
- Valid token but the wrong role → `403`.

---

## Response Format

Success:
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    { "field": "total_seats", "message": "Total seats must be a whole number greater than 0" }
  ]
}
```

- `errors` appears for validation errors. Business rule errors return only `message`.
- Stack traces and database errors are never sent to the client. They are logged on the server only.

### Status Codes

| Code | Meaning |
| :--- | :--- |
| `200` | Success (read, update, delete, cancel) |
| `201` | Created |
| `400` | Validation error, invalid id, or a business rule was broken |
| `401` | Missing, expired, or invalid token, or wrong login details |
| `403` | Wrong role, or not the owner |
| `404` | Not found, or unknown route |
| `409` | Duplicate email, or booking already cancelled |
| `500` | Unexpected server error |

---

## API Endpoints

Base path: `/api/v1`

| # | Method | Path | Access |
| :--- | :--- | :--- | :--- |
| 1 | `POST` | `/auth/signup` | Public |
| 2 | `POST` | `/auth/login` | Public |
| 3 | `POST` | `/events` | Organizer |
| 4 | `GET` | `/events` | Public |
| 5 | `GET` | `/events/:id` | Public |
| 6 | `PATCH` | `/events/:id` | Organizer (owner only) |
| 7 | `DELETE` | `/events/:id` | Organizer (owner only) |
| 8 | `POST` | `/bookings` | Attendee or organizer |
| 9 | `GET` | `/bookings` | Any logged-in user (own bookings) |
| 10 | `PATCH` | `/bookings/:id/cancel` | Any logged-in user (own booking) |

---

### 1. Sign Up

`POST /api/v1/auth/signup` · Public

Request body:
```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```
`role` is optional. It defaults to `attendee`. Allowed values: `attendee`, `organizer`.

Success `201`:
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-12-01T18:03:00.000Z",
    "updated_at": "2026-12-01T18:03:00.000Z"
  }
}
```

Errors: `400` validation · `409` email already registered

---

### 2. Log In

`POST /api/v1/auth/login` · Public

Request body:
```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Success `200`:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation · `401` invalid email or password (the same message for both cases)

---

### 3. Create Event

`POST /api/v1/events` · Organizer · `Authorization` header required

Request body:
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2027-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

`organizer_id` is taken from the token, not the body. `available_seats` starts equal to `total_seats`.

Success `201`:
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2027-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-12-01T18:03:26.211Z",
    "updated_at": "2026-12-01T18:03:26.211Z"
  }
}
```

Errors: `400` validation · `401` missing or invalid token · `403` not an organizer

---

### 4. Get All Events

`GET /api/v1/events` · Public

Optional query: `?search=<text>` finds events whose title or description contains the text. Matching ignores upper and lower case. Without `search`, all events are returned, newest first.

Example: `GET /api/v1/events?search=TypeScript`

Success `200`:
```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2027-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-12-01T18:03:26.211Z",
      "updated_at": "2026-12-01T18:03:26.211Z"
    }
  ]
}
```

No match returns `200` with `"data": []`.

---

### 5. Get Single Event

`GET /api/v1/events/:id` · Public

Success `200`: the same fields as above, plus the organizer details:
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2027-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-12-01T18:03:26.211Z",
    "updated_at": "2026-12-01T18:03:26.211Z"
  }
}
```

Errors: `400` invalid id · `404` event not found

---

### 6. Update Event

`PATCH /api/v1/events/:id` · Organizer, owner only · `Authorization` header required

Only the fields you send are changed. Allowed fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one of them is required.

Request body:
```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Seat rule: when `total_seats` changes, `available_seats = new total_seats − confirmed tickets`. If the new total is lower than the tickets already sold, the request fails with `400` and nothing changes. Changing `price` only affects future bookings.

Success `200`: the updated event, with the same fields as the create response.

Errors: `400` validation, empty body, or total below tickets sold · `401` · `403` not the owner · `404` event not found

---

### 7. Delete Event

`DELETE /api/v1/events/:id` · Organizer, owner only · `Authorization` header required

An event with any confirmed booking cannot be deleted. Its cancelled bookings are removed with it.

Success `200`:
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### 8. Book Tickets

`POST /api/v1/bookings` · Attendee or organizer · `Authorization` header required

Request body:
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Checks, in this order:
1. Event not found → `404`
2. Organizer booking their own event → `403`
3. Event date already passed → `400`
4. Not enough seats → `400` ("Insufficient available seats for this event")

Then `total_price = price × tickets_booked`, seats are reduced, and the booking is saved as `confirmed`. This runs in one database transaction with a row lock, so overbooking cannot happen when many requests arrive together.

Success `201`:
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-12-01T18:10:00.000Z",
    "updated_at": "2026-12-01T18:10:00.000Z"
  }
}
```

Errors: `400` validation, insufficient seats, or event already passed · `401` · `403` booking own event · `404` event not found

---

### 9. Get My Bookings

`GET /api/v1/bookings` · Any logged-in user · `Authorization` header required

Returns only the caller's bookings, newest first.

Success `200`:
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2027-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-12-01T18:10:00.000Z"
    }
  ]
}
```

No bookings returns `200` with `"data": []`.

Errors: `401` missing or invalid token

---

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` · Any logged-in user, own booking only · `Authorization` header required

Checks, in this order:
1. Booking not found → `404`. Booking belongs to someone else → `403`.
2. Already cancelled → `409`.
3. Event date already passed → `400`.

Then the status becomes `cancelled`, the event's `available_seats` increases by `tickets_booked`, and `updated_at` is refreshed on both rows. This runs in one transaction.

Success `200`:
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-12-01T18:10:00.000Z",
    "updated_at": "2026-12-01T18:20:00.000Z"
  }
}
```

Errors: `400` invalid id or event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## Testing

All endpoints were tested with a Postman collection (53 requests) against the deployed API. The collection covers:
- Success responses and the response fields
- Every error case listed above
- Seat counts before and after booking and cancelling
- Concurrent bookings on an event with limited seats

---

## Interview Videos

The assignment requires two interview video answers

- **Interview Video 1:** https://drive.google.com/file/d/1i4rRsIe84yHWIQtHSCZadIKtmn9wyP1o/view
- **Interview Video 2:** https://drive.google.com/file/d/14xczrPcnqDU8bCGTsCtDdDl7vWG5iH9q/view

---

## Live Links

- **Live API:** https://eventhive-api-coral.vercel.app
- **Base URL:** https://eventhive-api-coral.vercel.app/api/v1
- **GitHub:** https://github.com/pgrmrmortuja/EventHive