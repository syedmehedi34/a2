import cors from "cors";
import express, { type Request, type Response } from "express";

import globalErrorHandler from "./middlewares/global-error-handler.js";

import authRoutes from "./modules/auth/auth.route.js";
import eventRoutes from "./modules/events/event.route.js";
import bookingRoutes from "./modules/bookings/booking.route.js";
import authenticate from "./middlewares/authenticate.js";
import authorize from "./middlewares/authorize.js";

const app = express();

// CORS configuration
const corsOptions = {
  origin: "*",
  optionsSuccessStatus: 200,
};

// Middlewares
app.use(cors(corsOptions));
app.use(express.json());

// API Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

// Root Route
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the EventHive API",
    author: "Syed Mehedi Hasan",
  });
});

// Global Error Handler
app.use(globalErrorHandler);

export default app;
