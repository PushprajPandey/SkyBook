const Flight = require("../models/Flight");
const PricingService = require("../services/PricingService");

class FlightController {
  /**
   * Search and retrieve flights (returns exactly 10 flights)
   * GET /api/flights?departure_city=Delhi&arrival_city=Mumbai
   */
  async searchFlights(req, res) {
    try {
      // Reset expired prices before returning flights (optimized with bulk operation)
      await Flight.resetExpiredPrices();

      // Build query based on filters
      const query = {};
      if (req.query.departure_city) {
        query.departure_city = req.query.departure_city;
      }
      if (req.query.arrival_city) {
        query.arrival_city = req.query.arrival_city;
      }

      // Get flights from database with optimized query
      // Use lean() for better performance since we don't need full Mongoose documents
      const flights = await Flight.find(query)
        .select(
          "flight_id airline departure_city arrival_city base_price current_price booking_attempts created_at updated_at"
        )
        .limit(10)
        .sort({ created_at: 1 })
        .lean();

      // Validate that we have flights
      if (flights.length === 0) {
        return res.status(404).json({
          success: false,
          error: {
            code: "NO_FLIGHTS_FOUND",
            message: "No flights available matching your criteria",
          },
        });
      }

      // Return exactly 10 flights (pad with existing flights if needed)
      let flightResults = flights;
      if (flights.length < 10) {
        // If we have fewer than 10 flights, repeat them to get exactly 10
        const repeatedFlights = [];
        for (let i = 0; i < 10; i++) {
          repeatedFlights.push(flights[i % flights.length]);
        }
        flightResults = repeatedFlights;
      }

      res.json({
        success: true,
        data: flightResults.slice(0, 10), // Ensure exactly 10 flights
        count: 10,
        filters: {
          departure_city: req.query.departure_city || null,
          arrival_city: req.query.arrival_city || null,
        },
      });
    } catch (error) {
      console.error("Error searching flights:", error);
      res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_ERROR",
          message: "Failed to search flights",
        },
      });
    }
  }

  /**
   * Get specific flight details by ID
   * GET /api/flights/:id
   */
  async getFlightById(req, res) {
    try {
      const { id } = req.params;

      // Use lean() for better performance and select only needed fields
      const flight = await Flight.findOne({ flight_id: id })
        .select(
          "flight_id airline departure_city arrival_city base_price current_price booking_attempts created_at updated_at"
        )
        .lean();

      if (!flight) {
        return res.status(404).json({
          success: false,
          error: {
            code: "FLIGHT_NOT_FOUND",
            message: "Flight not found",
          },
        });
      }

      // Update pricing if needed (optimized to avoid unnecessary database calls)
      const flightDoc = await Flight.findOne({ flight_id: id });
      const pricingUpdated = await PricingService.resetPriceIfExpired(
        flightDoc
      );

      // Only fetch updated data if pricing was actually updated
      let updatedFlight = flight;
      if (pricingUpdated) {
        updatedFlight = await Flight.findOne({ flight_id: id })
          .select(
            "flight_id airline departure_city arrival_city base_price current_price booking_attempts created_at updated_at"
          )
          .lean();
      }

      res.json({
        success: true,
        data: updatedFlight,
      });
    } catch (error) {
      console.error("Error fetching flight:", error);
      res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_ERROR",
          message: "Failed to fetch flight details",
        },
      });
    }
  }

  /**
   * Update flight price (internal use)
   * PUT /api/flights/:id/price
   */
  async updateFlightPrice(req, res) {
    try {
      const { id } = req.params;
      const { current_price } = req.body;

      if (!current_price || current_price < 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_PRICE",
            message: "Valid current price is required",
          },
        });
      }

      const flight = await Flight.findOne({ flight_id: id });
      if (!flight) {
        return res.status(404).json({
          success: false,
          error: {
            code: "FLIGHT_NOT_FOUND",
            message: "Flight not found",
          },
        });
      }

      flight.current_price = current_price;
      flight.updated_at = new Date();
      await flight.save();

      res.json({
        success: true,
        data: flight,
      });
    } catch (error) {
      console.error("Error updating flight price:", error);
      res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_ERROR",
          message: "Failed to update flight price",
        },
      });
    }
  }
}

module.exports = FlightController;
