const express = require("express");
const FlightController = require("../controllers/FlightController");

const router = express.Router();
const flightController = new FlightController();

// Search flights (returns exactly 10 flights)
router.get("/", (req, res) => flightController.searchFlights(req, res));

// Get specific flight by ID
router.get("/:id", (req, res) => flightController.getFlightById(req, res));

// Update flight price (internal use)
router.put("/:id/price", (req, res) =>
  flightController.updateFlightPrice(req, res)
);

module.exports = router;
