const express = require("express");
const BookingController = require("../controllers/BookingController");

const router = express.Router();
const bookingController = new BookingController();

// Get booking history
router.get("/", (req, res) => bookingController.getBookingHistory(req, res));

// Create new booking
router.post("/", (req, res) => bookingController.createBooking(req, res));

// Get specific booking
router.get("/:id", (req, res) => bookingController.getBookingById(req, res));

// Download PDF ticket
router.get("/:id/ticket", (req, res) =>
  bookingController.downloadTicket(req, res)
);

module.exports = router;
