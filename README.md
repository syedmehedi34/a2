# 🎉 EventHive API

A scalable, modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

|                     |                                                                  |
| ------------------- | ---------------------------------------------------------------- |
| **Live API**        | https://eventhive-api.onrender.com _(replace with your URL)_     |
| **GitHub Repo**     | https://github.com/syedmehedi34/eventhive-api _(replace)_        |
| **Interview Video** | https://drive.google.com/... or https://youtu.be/... _(replace)_ |

---

## 📌 Overview

<!--  -->

EventHive lets **organizers** publish events with a fixed number of seats, and lets **attendees** (and other organizers) book tickets for them.

- Seat inventory is tracked per event (`total_seats` / `available_seats`).
- Booking and cancelling update the seat count **atomically** in a single SQL statement, so an event can never be oversold, even under concurrent requests.
- `total_price` is calculated inside PostgreSQL with `NUMERIC` arithmetic (no floating-point errors).
- Authentication uses stateless JWT; authorization is role-based (`attendee`, `organizer`).

## 🛠️ Tech Stack

| Technology                  | Usage                                         |
| --------------------------- | --------------------------------------------- |
| Node.js (LTS 22.x / 24.x)   | Runtime                                       |
| TypeScript (`strict: true`) | Language                                      |
| Express.js 5.x              | Web framework                                 |
| PostgreSQL + `pg` (Pool)    | Database, raw parameterized SQL only (no ORM) |
| bcrypt                      | Password hashing (10 salt rounds)             |
| jsonwebtoken                | JWT generation & verification                 |
| Zod                         | Body / query / params validation              |

## 🏗️ Architecture

Feature-based modular structure with layers: **route → controller → service → repository**.

```
src/
├── app.ts
├── server.ts
├── config/
│   ├── database.ts        # pg Pool
│   └── env.ts
├── middlewares/
│   ├── authenticate.ts    # JWT verification -> req.user
│   ├── authorize.ts       # role-based access (RBAC)
│   ├── validate-request.ts# Zod validation (params -> query -> body)
│   └── global-error-handler.ts
├── utils/
│   ├── app-error.ts       # custom AppError class
│   ├── jwt.ts
│   └── send-response.ts
└── modules/
    ├── auth/              # signup, login
    ├── events/            # create, list/search, get, update, delete
    └── bookings/          # book, my bookings, cancel
```

**Highlights**

- Centralized error handling (`AppError`, `ZodError`, malformed JSON, unexpected errors). Stack traces and raw SQL errors are never exposed.
- Every SQL query is parameterized (`$1, $2, ...`). User input is never concatenated into SQL.
- Seat checks, seat updates and booking inserts are atomic (CTE statements), preventing overselling and double-cancel seat restoration.
- The auth middleware accepts both `Authorization: Bearer <token>` and `Authorization: <token>`.

---

## ⚙️ Setup Instructions

### 1. Prerequisites

- Node.js 22.x or 24.x
- A PostgreSQL database (local, or hosted on NeonDB / Supabase / Aiven)

### 2. Clone & install

```bash
git clone https://github.com/yourusername/eventhive-api.git
cd eventhive-api
npm install
```

### 3. Environment variables

Copy `.env.example` to `.env` and fill in the values:

```env
# .env.example
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/eventhive
JWT_SECRET=change-this-to-a-long-random-string
JWT_EXPIRES_IN=7d
```

| Variable         | Description                  |
| ---------------- | ---------------------------- |
| `PORT`           | Port the server listens on   |
| `DATABASE_URL`   | PostgreSQL connection string |
| `JWT_SECRET`     | Secret used to sign JWTs     |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d`    |

### 4. Create the database tables

Run the SQL below once (psql, or the SQL editor of Neon / Supabase):

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  location TEXT NOT NULL,
  total_seats INTEGER NOT NULL CHECK (total_seats > 0),
  available_seats INTEGER NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  organizer_id INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (available_seats >= 0 AND available_seats <= total_seats)
);

CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  attendee_id INTEGER NOT NULL REFERENCES users(id),
  tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
  total_price NUMERIC(12, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 5. Run

```bash
npm run dev      # development (watch mode)
npm run build    # compile TypeScript
npm start        # run the compiled build
```

The API is then available at `http://localhost:5000/api/v1`.

---

## 👥 Roles & Permissions

| Role        | Allowed actions                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| `attendee`  | Register/login, browse & search events, book tickets, view own bookings, cancel own bookings                             |
| `organizer` | Everything an attendee can do, **except booking their own events** (403), plus create / update / delete their own events |

## 🔐 Authentication

Protected endpoints expect a JWT in the `Authorization` header. Both formats work:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

JWT payload: `{ "id": <user id>, "role": "<role>" }`

- Missing / malformed / expired / invalid token → **401**
- Valid token but wrong role → **403**
- For `:id` routes: resource not found → **404** is checked before ownership → **403**

## 📦 Response Format

**Success**

```json
{ "success": true, "message": "Operation description", "data": {} }
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

The `errors` array is present for validation failures only.

**Status codes:** `200` OK · `201` Created · `400` Bad Request · `401` Unauthorized · `403` Forbidden · `404` Not Found · `409` Conflict · `500` Internal Server Error

---

## 📚 API Documentation

Base URL: `/api/v1`

| #   | Method | Endpoint               | Access                                 |
| --- | ------ | ---------------------- | -------------------------------------- |
| 1   | POST   | `/auth/signup`         | Public                                 |
| 2   | POST   | `/auth/login`          | Public                                 |
| 3   | POST   | `/events`              | Organizer                              |
| 4   | GET    | `/events` (`?search=`) | Public                                 |
| 5   | GET    | `/events/:id`          | Public                                 |
| 6   | PATCH  | `/events/:id`          | Organizer (owner)                      |
| 7   | DELETE | `/events/:id`          | Organizer (owner)                      |
| 8   | POST   | `/bookings`            | Any authenticated user                 |
| 9   | GET    | `/bookings`            | Any authenticated user                 |
| 10  | PATCH  | `/bookings/:id/cancel` | Any authenticated user (booking owner) |

---

### 1. User Registration

`POST /api/v1/auth/signup` · **Public**

`role` is optional (`attendee` | `organizer`), defaults to `attendee`.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `409` email already registered

---

### 2. User Login

`POST /api/v1/auth/login` · **Public**

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

**200 OK**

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

**Errors:** `400` validation failure · `401` invalid email or password (same message for both)

---

### 3. Create Event

`POST /api/v1/events` · **Organizer only** · Header: `Authorization`

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.0
}
```

**201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

`organizer_id` is taken from the JWT, never from the body. `available_seats` starts equal to `total_seats`.

**Errors:** `400` validation failure · `401` missing/invalid token · `403` not an organizer

---

### 4. Get All Events (with optional search)

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` · **Public**

- `search` (optional): case-insensitive partial match (`ILIKE`) on `title` or `description`.
- Ordered by `created_at` descending (newest first).
- An empty result returns `200` with `"data": []`.

**200 OK**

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
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

---

### 5. Get Single Event

`GET /api/v1/events/:id` · **Public**

**200 OK**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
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
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

---

### 6. Update Event

`PATCH /api/v1/events/:id` · **Organizer who created the event** · Header: `Authorization`

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required). Only the fields sent are changed.

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

**Seat adjustment rule:** when `total_seats` is sent, `available_seats = new_total_seats - confirmed tickets sold`. If that value would be negative, the request is rejected with `400`. If `total_seats` is not sent, `available_seats` is unchanged. Changing `price` affects future bookings only.

**200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

---

### 7. Delete Event

`DELETE /api/v1/events/:id` · **Organizer who created the event** · Header: `Authorization`

An event with any `confirmed` booking cannot be deleted. Remaining `cancelled` bookings are removed with it (`ON DELETE CASCADE`).

**200 OK**

```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### 8. Book Event Tickets

`POST /api/v1/bookings` · **Authenticated (attendee or organizer)** · Header: `Authorization`

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Rules (checked in this order):

1. Event not found → `404`
2. Caller is the event's organizer → `403`
3. Event date already passed → `400`
4. `available_seats < tickets_booked` → `400`
5. `total_price = event.price * tickets_booked`; seats are decremented and the booking is created as `confirmed`.

**201 Created**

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
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

---

### 9. Get My Bookings

`GET /api/v1/bookings` · **Any authenticated user** · Header: `Authorization`

Returns only the caller's bookings, newest first. An empty list returns `200` with `"data": []`.

**200 OK**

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
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

**Errors:** `401` missing/invalid token

---

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` · **Any authenticated user who owns the booking** · Header: `Authorization`

Rules (checked in this order):

1. Booking not found → `404`
2. Booking belongs to another user → `403`
3. Already cancelled → `409`
4. Event date already passed → `400`
5. Status becomes `cancelled` and `tickets_booked` is added back to the event's `available_seats` (atomically).

**200 OK**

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
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## 🧪 Testing

A Postman collection that checks all 10 endpoints (status codes, response shape, business rules) is included: `EventHive.postman_collection.json`.

1. Import it into Postman.
2. Set the `base_url` collection variable (e.g. `http://localhost:5000`).
3. Right-click the collection → **Run collection**.

## 🎤 Technical Interview Video

📹 **Video link:** https://drive.google.com/... or https://youtu.be/... _(replace)_

Questions answered:

1. _(write the first question you chose)_
2. _(write the second question you chose)_

## 👤 Author

**Your Name** · your.email@example.com · [GitHub](https://github.com/yourusername)
