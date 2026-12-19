# EventHive API

EventHive is a modular REST API for community events and ticket booking. It supports role-based accounts, event creation and management, event search, seat-count inventory, ticket reservations, booking history, and cancellation.

The project follows a feature-based layered architecture:

```text
route -> controller -> service -> repository
```

It uses raw parameterized SQL with the native `pg` driver, Zod validation, JWT authentication, bcrypt password hashing, and a centralized error handler.

---

## Live Deployment

- **API base URL:** `https://event-hive-asgorfaiyaz.onrender.com/api/v1`
- **Repository:** [github.com/asgorfaiyaz/event-hive](https://github.com/asgorfaiyaz/event-hive)

---

## Interview Video

- **Video link:** `https://drive.google.com/file/d/1ww8Te2iiVzS5DbbHJZlUEL335LhEinJu/view?usp=sharing`

---

## Tech Stack

| Area             | Technology                                 |
| :--------------- | :----------------------------------------- |
| Runtime          | Node.js                                    |
| Language         | TypeScript                                 |
| Framework        | Express 5                                  |
| Database         | PostgreSQL                                 |
| Driver           | `pg` (`Pool`) with raw parameterized SQL   |
| Validation       | Zod                                        |
| Authentication   | `jsonwebtoken`                             |
| Password hashing | `bcrypt` (10 salt rounds)                  |
| Error handling   | Custom `AppError` + centralized middleware |

No ORM is used.

---

## Getting Started

### Prerequisites

- Node.js 22.x or 24.x (LTS)
- PostgreSQL (local or hosted)
- npm

### Installation

```bash
git clone https://github.com/asgorfaiyaz/event-hive.git
cd event-hive
npm install
```

Create your local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Fill in the values described below, then start the development server:

```bash
npm run dev
```

The server starts on `http://localhost:5000` by default. On startup, `initDB()` creates the `users`, `events`, and `bookings` tables if they do not already exist.

For a production build:

```bash
npm run build
npm start
```

To type-check without emitting files:

```bash
npm run typecheck
```

### Environment Variables

| Variable         | Required | Description                                | Example                                                   |
| :--------------- | :------- | :----------------------------------------- | :-------------------------------------------------------- |
| `PORT`           | No       | HTTP port. Defaults to `5000`.             | `5000`                                                    |
| `DATABASE_URL`   | Yes      | PostgreSQL connection string.              | `postgresql://postgres:postgres@localhost:5432/eventhive` |
| `JWT_SECRET`     | Yes      | Secret used to sign and verify JWTs.       | `a-long-random-secret`                                    |
| `JWT_EXPIRES_IN` | Yes      | Token lifetime accepted by `jsonwebtoken`. | `7d`                                                      |

Example `.env`:

```dotenv
PORT=5000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/eventhive
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
```

---

## API Endpoints

- **Local base URL:** `http://localhost:5000/api/v1`
- **Deployed base URL:** `https://event-hive-asgorfaiyaz.onrender.com/api/v1`

All request bodies use JSON with `snake_case` keys. Path ids must be positive integers. Dates are ISO 8601 strings. `price` and `total_price` are returned as strings with two decimals because PostgreSQL `NUMERIC` values are serialized as strings.

Success responses use:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Errors use `{ "success": false, "message": "..." }`. Validation failures also include an `errors` array with `field` and `message`:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Tickets booked must be greater than 0"
    }
  ]
}
```

Protected endpoints accept both header forms:

```http
Authorization: Bearer <JWT_TOKEN>
```

```http
Authorization: <JWT_TOKEN>
```

Missing, malformed, expired, or invalid tokens return `401`. A valid token with the wrong role returns `403`.

### 1. Register User

**`POST /api/v1/auth/signup`** — Public

#### Request body

| Field      | Type   | Required | Notes                                             |
| :--------- | :----- | :------- | :------------------------------------------------ |
| `name`     | string | Yes      | Display name                                      |
| `email`    | string | Yes      | Must be a valid email and unique                  |
| `password` | string | Yes      | Stored as a bcrypt hash                           |
| `role`     | string | No       | `attendee` or `organizer`; defaults to `attendee` |

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

#### Success — `201 Created`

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

#### Errors

- `400` — validation failure
- `409` — email already registered

---

### 2. Login

**`POST /api/v1/auth/login`** — Public

#### Request body

| Field      | Type   | Required |
| :--------- | :----- | :------- |
| `email`    | string | Yes      |
| `password` | string | Yes      |

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

#### Success — `200 OK`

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

#### Errors

- `400` — validation failure
- `401` — invalid email or password (same message for both)

---

### 3. Create Event

**`POST /api/v1/events`** — Protected, `organizer` only

#### Headers

```http
Authorization: Bearer <JWT_TOKEN>
```

#### Request body

| Field         | Type    | Required | Notes                |
| :------------ | :------ | :------- | :------------------- |
| `title`       | string  | Yes      | Event title          |
| `description` | string  | Yes      | Event description    |
| `category`    | string  | Yes      | Category tag         |
| `date`        | string  | Yes      | ISO 8601 datetime    |
| `location`    | string  | Yes      | Venue or online link |
| `total_seats` | integer | Yes      | Greater than `0`     |
| `price`       | number  | Yes      | `0` or greater       |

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

`organizer_id` is taken from the JWT, never from the request body. `available_seats` is initialized to `total_seats`.

#### Success — `201 Created`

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

#### Errors

- `400` — validation failure
- `401` — missing or invalid token
- `403` — caller is not an organizer

---

### 4. Get All Events

**`GET /api/v1/events`** — Public

#### Optional query parameter

| Parameter | Type   | Description                                                |
| :-------- | :----- | :--------------------------------------------------------- |
| `search`  | string | Case-insensitive partial match on `title` or `description` |

Without `search`, events are ordered by `created_at` descending (newest first). An empty result returns `200` with `"data": []`.

#### Success — `200 OK`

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

**`GET /api/v1/events/:id`** — Public

#### Path parameter

| Parameter | Type    | Description |
| :-------- | :------ | :---------- |
| `id`      | integer | Event id    |

#### Success — `200 OK`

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

#### Errors

- `400` — invalid id
- `404` — event not found

---

### 6. Update Event

**`PATCH /api/v1/events/:id`** — Protected, organizer who owns the event

#### Headers

```http
Authorization: Bearer <JWT_TOKEN>
```

#### Updatable fields

At least one of the following is required:

`title`, `description`, `category`, `date`, `location`, `total_seats`, `price`

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

#### Seat adjustment rule

- Only fields present in the body are changed.
- When `total_seats` is present, `available_seats` becomes `new_total_seats - confirmed_tickets_sold`.
- When `total_seats` is omitted, `available_seats` stays unchanged.
- If the new total is below the tickets already sold, the request is rejected with `400`.
- Changing `price` affects only future bookings; existing bookings keep their original `total_price`.

#### Success — `200 OK`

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

#### Errors

- `400` — validation failure, empty body, or `total_seats` below tickets sold
- `401` — missing or invalid token
- `403` — caller does not own the event
- `404` — event not found

---

### 7. Delete Event

**`DELETE /api/v1/events/:id`** — Protected, organizer who owns the event

#### Headers

```http
Authorization: Bearer <JWT_TOKEN>
```

#### Business rule

Deletion is blocked with `400` if the event has any booking with status `confirmed`. If all of its bookings are cancelled, the event is deleted and those cancelled bookings are removed automatically by the database cascade.

#### Success — `200 OK`

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

#### Errors

- `400` — event has confirmed bookings
- `401` — missing or invalid token
- `403` — caller does not own the event
- `404` — event not found

---

### 8. Book Event Tickets

**`POST /api/v1/bookings`** — Protected, `attendee` or `organizer`

#### Headers

```http
Authorization: Bearer <JWT_TOKEN>
```

#### Request body

| Field            | Type    | Required | Notes             |
| :--------------- | :------ | :------- | :---------------- |
| `event_id`       | integer | Yes      | Positive event id |
| `tickets_booked` | integer | Yes      | Greater than `0`  |

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

#### Business rules

1. The event must exist.
2. An organizer cannot book their own event.
3. The event date must not have passed.
4. Enough seats must be available.
5. `total_price = event.price * tickets_booked`.
6. The seat decrement and booking insert happen atomically in one transaction.

#### Success — `201 Created`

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

#### Errors

- `400` — validation failure, insufficient seats, or event already passed
- `401` — missing or invalid token
- `403` — organizer booking their own event
- `404` — event not found

---

### 9. Get User Bookings

**`GET /api/v1/bookings`** — Protected, any authenticated user

Returns only the authenticated user's bookings, newest first. Cancelled bookings are included.

#### Headers

```http
Authorization: Bearer <JWT_TOKEN>
```

#### Success — `200 OK`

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

An empty list returns `200` with `"data": []`.

#### Errors

- `401` — missing or invalid token

---

### 10. Cancel Booking

**`PATCH /api/v1/bookings/:id/cancel`** — Protected, booking owner

#### Headers

```http
Authorization: Bearer <JWT_TOKEN>
```

#### Business rules

1. The booking must exist.
2. The booking must belong to the authenticated user.
3. An already cancelled booking returns `409`.
4. A booking cannot be cancelled after its event has started.
5. The booking status becomes `cancelled` and its tickets are returned to the event's `available_seats` in one transaction.

#### Success — `200 OK`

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

#### Errors

- `400` — invalid id or event already started
- `401` — missing or invalid token
- `403` — booking belongs to another user
- `404` — booking not found
- `409` — booking is already cancelled
