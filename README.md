# 🎉 EventHive API

A scalable, modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

| Resource              | Link                                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Live API**          | [Your Live API URL](https://event-hive-a2-six.vercel.app/)                                                        |
| **GitHub Repository** | [Your GitHub Repository](https://github.com/syedmehedi34/a2)                                                      |
| **Interview Videos**  | [Your Interview Video Link](https://drive.google.com/drive/folders/1ocF--wcuYUiNmivnKam6-_o5IovqLpW5?usp=sharing) |

---

## 📌 Project Overview

EventHive is a backend platform that allows organizers to create and manage events while attendees can browse events, book tickets, and manage their bookings.

The platform provides secure authentication, role-based authorization, and reliable seat inventory management.

### Key Features

- **Authentication:** Secure user registration and login using JWT.
- **Role-Based Access Control:** Separate permissions for attendees and organizers.
- **Event Management:** Organizers can create, update, and delete their own events.
- **Event Discovery:** Public event listing with case-insensitive search.
- **Ticket Booking:** Users can reserve tickets with automatic seat availability validation.
- **Booking Management:** Users can view their booking history and cancel their own bookings.
- **Seat Inventory:** Available seats are automatically updated after booking and cancellation.
- **Atomic Operations:** Database operations prevent overselling and duplicate seat restoration.
- **Data Integrity:** PostgreSQL constraints enforce important business rules at the database level.

---

## 🛠️ Technology Stack

| Technology                  | Purpose                     |
| --------------------------- | --------------------------- |
| Node.js (22.x / 24.x)       | Runtime environment         |
| TypeScript (`strict: true`) | Type-safe development       |
| Express.js 5.x              | Backend framework           |
| PostgreSQL                  | Relational database         |
| `pg` (Pool)                 | Database connection pooling |
| bcrypt                      | Password hashing            |
| jsonwebtoken                | JWT authentication          |
| Zod                         | Request validation          |

**Database Approach:** Native PostgreSQL using parameterized SQL queries. No ORM is used.

---

## 🏗️ Project Architecture

The project follows a feature-based modular architecture with a layered structure:

**Route → Controller → Service → Repository**

### Folder Structure

```text
src/
├── app.ts
├── server.ts
│
├── config/
│   ├── database.ts
│   └── env.ts
│
├── middlewares/
│   ├── authenticate.ts
│   ├── authorize.ts
│   ├── validate-request.ts
│   └── global-error-handler.ts
│
├── utils/
│   ├── app-error.ts
│   ├── jwt.ts
│   └── send-response.ts
│
└── modules/
    ├── auth/
    │   ├── auth.route.ts
    │   ├── auth.controller.ts
    │   ├── auth.service.ts
    │   └── auth.repository.ts
    │
    ├── events/
    │   ├── event.route.ts
    │   ├── event.controller.ts
    │   ├── event.service.ts
    │   └── event.repository.ts
    │
    └── bookings/
        ├── booking.route.ts
        ├── booking.controller.ts
        ├── booking.service.ts
        └── booking.repository.ts
```

_Note: The structure above represents the architectural organization. Refer to the actual repository for the exact file and folder names._

### Architectural Highlights

- **Modular Architecture:** Each feature has its own route, controller, service, and repository layers.
- **Centralized Error Handling:** A custom `AppError` class and global error middleware handle application errors, Zod validation errors, malformed JSON, and unexpected exceptions.
- **SQL Injection Prevention:** Every database operation uses parameterized SQL queries (`$1`, `$2`, etc.).
- **Connection Pooling:** PostgreSQL connections are managed using `pg.Pool`.
- **Secure Authentication:** JWT middleware verifies tokens and attaches the decoded user payload to `req.user`.
- **Role-Based Authorization:** Dedicated middleware restricts protected operations based on user roles.
- **Atomic Booking Operations:** Seat reservation and cancellation use atomic database operations to prevent overselling and duplicate seat restoration.
- **Data Integrity:** PostgreSQL constraints enforce unique emails, valid roles, positive ticket quantities, and seat availability limits.

---

## ⚙️ Installation & Setup

### 1. Prerequisites

Make sure you have installed:

- Node.js 22.x or 24.x
- npm
- PostgreSQL database (local or hosted)
- Git

### 2. Clone the Repository

```bash
git clone gh repo clone syedmehedi34/a2

cd eventhive-api

npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root.

Use the following `.env.example` as a reference:

```env
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/eventhive
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d
```

| Variable         | Description                      |
| ---------------- | -------------------------------- |
| `PORT`           | Server port                      |
| `DATABASE_URL`   | PostgreSQL connection string     |
| `JWT_SECRET`     | Secret key used to sign JWTs     |
| `JWT_EXPIRES_IN` | JWT expiration time (e.g., `7d`) |

**Important:** Never commit your actual `.env` file or expose database credentials and JWT secrets.

### 4. Database Setup

Create a PostgreSQL database and execute the following SQL statements.

#### Users Table

```sql
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'attendee'
        CHECK (role IN ('attendee', 'organizer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### Events Table

```sql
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

    CHECK (
        available_seats >= 0
        AND available_seats <= total_seats
    )
);
```

#### Bookings Table

```sql
CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL
        REFERENCES events(id) ON DELETE CASCADE,
    attendee_id INTEGER NOT NULL REFERENCES users(id),
    tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
    total_price NUMERIC(12, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### Automatic Updated Timestamp

The following trigger function keeps `updated_at` synchronized whenever a record is updated.

```sql
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_events_updated_at
BEFORE UPDATE ON events
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_bookings_updated_at
BEFORE UPDATE ON bookings
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();
```

_Note: If your application already updates `updated_at` explicitly in every UPDATE query, the triggers are an alternative approach. Use one consistent approach in your actual implementation._

### 5. Run the Application

```bash
# Development mode
npm run dev

# Compile TypeScript
npm run build

# Start production server
npm start
```

The API will be available at:

```text
http://localhost:8001/api/v1
```

---

## 👥 User Roles & Permissions

EventHive supports two user roles:

| Role        | Permissions                                                                                                       |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| `attendee`  | Register, login, browse events, book tickets, view booking history, and cancel own bookings.                      |
| `organizer` | All attendee permissions except booking their own events, plus creating, updating, and deleting their own events. |

### Authorization Rules

- Only organizers can create events.
- Organizers can modify or delete only their own events.
- Both attendees and organizers can book tickets.
- Organizers cannot book their own events.
- Users can access and cancel only their own bookings.

---

## 🔐 Authentication

EventHive uses JSON Web Tokens (JWT) for stateless authentication.

### JWT Payload

```json
{
  "id": 1,
  "role": "organizer"
}
```

### Authorization Header

Protected endpoints accept both formats:

```http
Authorization: Bearer <JWT_TOKEN>
```

Or:

```http
Authorization: <JWT_TOKEN>
```

### Authentication & Authorization Responses

| Condition                                   | HTTP Status      |
| ------------------------------------------- | ---------------- |
| Missing or invalid token                    | 401 Unauthorized |
| Expired token                               | 401 Unauthorized |
| Insufficient role permission                | 403 Forbidden    |
| Resource does not exist                     | 404 Not Found    |
| Resource exists but belongs to another user | 403 Forbidden    |

For resource-specific operations, resource existence is checked before ownership authorization.

---

## 📦 API Response Format

All API responses follow a consistent structure.

### Success Response

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

### Validation Error Response

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

### Business Rule Error Response

```json
{
  "success": false,
  "message": "Insufficient available seats for this event"
}
```

### HTTP Status Codes

| Status | Description                                   |
| ------ | --------------------------------------------- |
| 200    | Successful GET, PATCH, or DELETE              |
| 201    | Resource successfully created                 |
| 400    | Validation failure or business rule violation |
| 401    | Missing, expired, or invalid JWT              |
| 403    | Insufficient permissions                      |
| 404    | Requested resource not found                  |
| 409    | Duplicate email or conflicting resource state |
| 500    | Unexpected server error                       |

Stack traces, database credentials, and raw SQL errors are never exposed in API responses.

---

# 📚 API Documentation

**Base URL:**

```text
/api/v1
```

### API Endpoint Overview

| #   | Method | Endpoint               | Access            |
| --- | ------ | ---------------------- | ----------------- |
| 1   | POST   | `/auth/signup`         | Public            |
| 2   | POST   | `/auth/login`          | Public            |
| 3   | POST   | `/events`              | Organizer         |
| 4   | GET    | `/events`              | Public            |
| 5   | GET    | `/events/:id`          | Public            |
| 6   | PATCH  | `/events/:id`          | Organizer (Owner) |
| 7   | DELETE | `/events/:id`          | Organizer (Owner) |
| 8   | POST   | `/bookings`            | Authenticated     |
| 9   | GET    | `/bookings`            | Authenticated     |
| 10  | PATCH  | `/bookings/:id/cancel` | Booking Owner     |

All protected endpoints require a valid JWT in the `Authorization` header.

---

## 🔹 Authentication Module

### 1. User Registration

**Endpoint:** `POST /api/v1/auth/signup`

**Access:** Public

**Request Body:**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

The `role` field is optional and defaults to `attendee`.

Accepted roles: `attendee`, `organizer`.

**Success Response — 201 Created:**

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

**Error Responses:**

- `400` — Validation failure.
- `409` — Email already registered.

Passwords are hashed before being stored and are never returned in responses.

### 2. User Login

**Endpoint:** `POST /api/v1/auth/login`

**Access:** Public

**Request Body:**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success Response — 200 OK:**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Error Responses:**

- `400` — Validation failure.
- `401` — Invalid email or password. The same message is used for both cases.

---

## 🔹 Events Module

### 3. Create Event

**Endpoint:** `POST /api/v1/events`

**Access:** Organizer only.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
```

**Request Body:**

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

**Success Response — 201 Created:**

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

**Business Rules:**

- `organizer_id` is extracted from the authenticated JWT payload.
- `available_seats` is initialized to `total_seats`.
- Only organizers can create events.

**Error Responses:** `400`, `401`, `403`.

### 4. Get All Events (With Optional Search)

**Endpoint:** `GET /api/v1/events`

**Access:** Public.

**Optional Query Parameter:**

```text
GET /api/v1/events?search=TypeScript
```

**Search Rules:**

- Case-insensitive partial search using PostgreSQL `ILIKE`.
- Searches both `title` and `description`.
- Events are ordered by `created_at` descending.
- If no events match, returns `200 OK` with an empty array.

**Success Response — 200 OK:**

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

### 5. Get Single Event by ID

**Endpoint:** `GET /api/v1/events/:id`

**Access:** Public.

**Example:**

```text
GET /api/v1/events/1
```

**Success Response — 200 OK:**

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

**Error Responses:**

- `400` — Invalid event ID.
- `404` — Event not found.

### 6. Update Event

**Endpoint:** `PATCH /api/v1/events/:id`

**Access:** Organizer who created the event.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
```

**Updatable Fields:**

- `title`
- `description`
- `category`
- `date`
- `location`
- `total_seats`
- `price`

At least one field is required. Only the fields provided in the request body are updated.

**Request Body:**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Seat Adjustment Rules:**

- When `total_seats` is updated, confirmed tickets already sold are counted.
- `available_seats` becomes `new_total_seats - confirmed_tickets_sold`.
- If the new total is lower than the number of confirmed tickets sold, the update is rejected with `400`.
- If `total_seats` is not provided, `available_seats` remains unchanged.
- Updating the event price affects future bookings only. Existing booking prices remain unchanged.

**Success Response — 200 OK:**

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

**Error Responses:**

- `400` — Validation failure, empty body, or total seats below tickets sold.
- `401` — Missing or invalid token.
- `403` — Not the event owner.
- `404` — Event not found.

### 7. Delete Event

**Endpoint:** `DELETE /api/v1/events/:id`

**Access:** Organizer who created the event.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
```

**Business Rules:**

- An event cannot be deleted if it has any confirmed bookings.
- If confirmed bookings exist, the API returns `400 Bad Request`.
- Cancelled bookings are automatically deleted with the event through the foreign key cascade rule.

**Success Response — 200 OK:**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Error Responses:**

- `400` — Event has confirmed bookings.
- `401` — Missing or invalid token.
- `403` — Not the event owner.
- `404` — Event not found.

---

## 🔹 Bookings Module

### 8. Book Event Tickets

**Endpoint:** `POST /api/v1/bookings`

**Access:** Any authenticated user (attendee or organizer).

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
```

**Request Body:**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Business Rules:**

1. The requested event must exist.
2. Organizers cannot book their own events.
3. Events that have already passed cannot be booked.
4. Sufficient available seats must exist.
5. Total price is calculated as `event.price × tickets_booked`.
6. Available seats are decremented when the booking is successfully created.
7. The booking status is initialized as `confirmed`.

Seat validation, seat decrement, and booking creation must be performed atomically.

**Success Response — 201 Created:**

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

**Error Responses:**

- `400` — Validation failure, insufficient seats, or event already passed.
- `401` — Missing or invalid token.
- `403` — Organizer attempting to book their own event.
- `404` — Event not found.

### 9. Get User Bookings

**Endpoint:** `GET /api/v1/bookings`

**Access:** Any authenticated user.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
```

**Business Rules:**

- Returns only bookings belonging to the authenticated user.
- Results are ordered by `created_at` descending.
- Event information is included as a nested object.
- An empty booking history returns `200 OK` with an empty array.

**Success Response — 200 OK:**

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

**Error Responses:**

- `401` — Missing or invalid token.

### 10. Cancel Booking

**Endpoint:** `PATCH /api/v1/bookings/:id/cancel`

**Access:** Any authenticated user who owns the booking.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
```

**Example:**

```text
PATCH /api/v1/bookings/1/cancel
```

**Business Rules:**

1. The booking must exist.
2. The authenticated user must own the booking.
3. Already cancelled bookings cannot be cancelled again.
4. Bookings cannot be cancelled after the event has passed.
5. The booking status changes to `cancelled`.
6. The reserved tickets are returned to the event's available seat inventory.
7. Booking cancellation and seat restoration must happen atomically.

**Success Response — 200 OK:**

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

**Error Responses:**

- `400` — Invalid ID or event already passed.
- `401` — Missing or invalid token.
- `403` — Booking belongs to another user.
- `404` — Booking not found.
- `409` — Booking already cancelled.

---

## 🧪 Testing

The project includes a Postman collection for API testing.

**Collection File:** `EventHive.postman_collection.json`

### How to Run Tests

1. Open Postman.
2. Import `EventHive.postman_collection.json`.
3. Set the `base_url` collection variable.

For local development:

```text
http://localhost:5000
```

For production:

```text
https://eventhive-api.onrender.com
```

4. Register and log in to obtain authentication tokens.
5. Run the collection to test the available endpoints.

The collection can be used to verify endpoint responses, authentication, authorization, validation, and booking-related business rules.

_The test coverage described here should match the actual requests and assertions included in the Postman collection._

---

## 🚀 Deployment

The backend is deployed using **[Render / Railway / Vercel]**, with PostgreSQL hosted on **[NeonDB / Supabase / Aiven]**.

**Production API Base URL:**

```text
https://event-hive-a2-six.vercel.app/api/v1
```

**Live API:**

[Open EventHive API](https://event-hive-a2-six.vercel.app/)

---

## 🎤 Technical Interview Video

As part of the assignment requirements, a technical interview video has been recorded covering two selected backend development topics.

**Video Link:** [Add Your Google Drive or YouTube Link Here]

### Questions Answered

1. [Write the first selected interview question]
2. [Write the second selected interview question]

The video is shared through Google Drive with public link access or YouTube as an unlisted video.

---

## 👨‍💻 Author

**Syed Mehedi Hasan**

- **GitHub:** [@syedmehedi34](https://github.com/syedmehedi34)
- **LinkedIn:** [Syed Mehedi Hasan](https://www.linkedin.com/in/syedmehedi34/)
- **Email:** syedmehedi34@gmail.com

---

## 📄 License

This project was developed as part of a backend development assignment for educational purposes.
