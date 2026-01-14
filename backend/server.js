const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const performanceMonitor = require("./middleware/performanceMonitor");
const Logger = require("./utils/logger");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Add performance monitoring (only in development and production, not in tests)
if (process.env.NODE_ENV !== "test") {
  app.use(performanceMonitor);
}

// Database connection
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    Logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    Logger.error("Database connection error", error);
    process.exit(1);
  }
};

// Connect to database only if not in test environment
if (process.env.NODE_ENV !== "test") {
  connectDB();
}

// Routes
const walletRoutes = require("./routes/wallet");
const bookingRoutes = require("./routes/booking");
const flightRoutes = require("./routes/flight");

// Use routes
app.use("/api/wallet", walletRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/flights", flightRoutes);

// Basic health check route
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Flight Booking System API is running",
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  Logger.error("Unhandled error", err, {
    method: req.method,
    path: req.path,
    body: req.body,
    params: req.params,
    query: req.query,
  });

  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong!",
      details: process.env.NODE_ENV === "development" ? err.message : {},
    },
  });
});

// Handle 404 routes
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "ROUTE_NOT_FOUND",
      message: `Route ${req.originalUrl} not found`,
    },
  });
});

const PORT = process.env.PORT || 5000;

module.exports = app;
