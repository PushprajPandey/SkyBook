const Flight = require("../../models/Flight");
const PricingService = require("../../services/PricingService");

describe("Flight Pricing Integration", () => {
  describe("Flight Model Integration with PricingService", () => {
    test("should track booking attempts and apply surge pricing", async () => {
      // Create a test flight
      const flight = await Flight.create({
        flight_id: "INTEGRATION001",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2500,
        current_price: 2500,
      });

      // Add first booking attempt
      const result1 = await flight.addBookingAttempt();
      expect(result1.priceChanged).toBe(false);
      expect(result1.newPrice).toBe(2500);
      expect(result1.surgeActive).toBe(false);
      expect(result1.recentAttempts).toBe(1);

      // Add second booking attempt
      const result2 = await flight.addBookingAttempt();
      expect(result2.priceChanged).toBe(false);
      expect(result2.newPrice).toBe(2500);
      expect(result2.surgeActive).toBe(false);
      expect(result2.recentAttempts).toBe(2);

      // Add third booking attempt - should trigger surge pricing
      const result3 = await flight.addBookingAttempt();
      expect(result3.priceChanged).toBe(true);
      expect(result3.newPrice).toBe(2750); // 10% increase
      expect(result3.surgeActive).toBe(true);
      expect(result3.recentAttempts).toBe(3);

      // Verify flight is saved with correct price
      const updatedFlight = await Flight.findOne({
        flight_id: "INTEGRATION001",
      });
      expect(updatedFlight.current_price).toBe(2750);
      expect(updatedFlight.booking_attempts.length).toBe(3);
    });

    test("should reset price after inactivity when adding booking attempt", async () => {
      // Create flight with old booking attempts
      const oldTimestamp = new Date(Date.now() - 15 * 60 * 1000); // 15 minutes ago

      const flight = await Flight.create({
        flight_id: "INTEGRATION002",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2300,
        current_price: 2530, // Surge price
        booking_attempts: [
          { timestamp: oldTimestamp, count: 1 },
          { timestamp: oldTimestamp, count: 1 },
          { timestamp: oldTimestamp, count: 1 },
        ],
      });

      // Add new booking attempt - should reset price first
      const result = await flight.addBookingAttempt();

      expect(result.priceChanged).toBe(false); // No change from base price after reset
      expect(result.newPrice).toBe(2300); // Reset to base price
      expect(result.surgeActive).toBe(false);
      expect(result.recentAttempts).toBe(1); // Only the new attempt

      // Verify old attempts were cleared
      const updatedFlight = await Flight.findOne({
        flight_id: "INTEGRATION002",
      });
      expect(updatedFlight.current_price).toBe(2300);
      expect(updatedFlight.booking_attempts.length).toBe(1);
    });

    test("should update pricing correctly using updatePricing method", async () => {
      const flight = await Flight.create({
        flight_id: "INTEGRATION003",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2800,
        current_price: 2800,
      });

      // Manually add booking attempts to simulate rapid bookings
      const now = new Date();
      flight.booking_attempts = [
        { timestamp: new Date(now - 4 * 60 * 1000), count: 1 },
        { timestamp: new Date(now - 2 * 60 * 1000), count: 1 },
        { timestamp: new Date(now - 1 * 60 * 1000), count: 1 },
      ];

      const result = await flight.updatePricing();

      expect(result.priceChanged).toBe(true);
      expect(result.newPrice).toBe(3080); // 2800 * 1.1 = 3080
      expect(result.surgeActive).toBe(true);
      expect(result.resetDueToInactivity).toBe(false);
    });

    test("should reset price due to inactivity using updatePricing method", async () => {
      const oldTimestamp = new Date(Date.now() - 20 * 60 * 1000); // 20 minutes ago

      const flight = await Flight.create({
        flight_id: "INTEGRATION004",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2600,
        current_price: 2860, // Surge price
        booking_attempts: [{ timestamp: oldTimestamp, count: 1 }],
      });

      const result = await flight.updatePricing();

      expect(result.priceChanged).toBe(true);
      expect(result.oldPrice).toBe(2860);
      expect(result.newPrice).toBe(2600);
      expect(result.surgeActive).toBe(false);
      expect(result.resetDueToInactivity).toBe(true);

      // Verify attempts were cleared
      const updatedFlight = await Flight.findOne({
        flight_id: "INTEGRATION004",
      });
      expect(updatedFlight.booking_attempts.length).toBe(0);
    });

    test("should bulk reset expired prices for all flights", async () => {
      const oldTimestamp = new Date(Date.now() - 25 * 60 * 1000); // 25 minutes ago

      // Create multiple flights with expired surge pricing
      await Flight.create([
        {
          flight_id: "BULK001",
          airline: "Test Airlines",
          departure_city: "City1",
          arrival_city: "City2",
          base_price: 2200,
          current_price: 2420, // Surge price
          booking_attempts: [{ timestamp: oldTimestamp, count: 1 }],
        },
        {
          flight_id: "BULK002",
          airline: "Test Airlines",
          departure_city: "City3",
          arrival_city: "City4",
          base_price: 2700,
          current_price: 2970, // Surge price
          booking_attempts: [{ timestamp: oldTimestamp, count: 1 }],
        },
        {
          flight_id: "BULK003",
          airline: "Test Airlines",
          departure_city: "City5",
          arrival_city: "City6",
          base_price: 2400,
          current_price: 2400, // Already at base price
          booking_attempts: [],
        },
      ]);

      const resetResults = await Flight.resetExpiredPrices();

      expect(resetResults.length).toBe(2); // Only 2 flights needed reset

      const resetFlightIds = resetResults.map((r) => r.flight_id);
      expect(resetFlightIds).toContain("BULK001");
      expect(resetFlightIds).toContain("BULK002");

      // Verify prices were reset
      const flight1 = await Flight.findOne({ flight_id: "BULK001" });
      const flight2 = await Flight.findOne({ flight_id: "BULK002" });
      const flight3 = await Flight.findOne({ flight_id: "BULK003" });

      expect(flight1.current_price).toBe(2200);
      expect(flight2.current_price).toBe(2700);
      expect(flight3.current_price).toBe(2400); // Unchanged

      // Verify attempts were cleared for reset flights
      expect(flight1.booking_attempts.length).toBe(0);
      expect(flight2.booking_attempts.length).toBe(0);
    });

    test("should get recent booking attempts correctly", () => {
      const now = new Date();
      const flight = new Flight({
        flight_id: "RECENT001",
        airline: "Test Airlines",
        departure_city: "City1",
        arrival_city: "City2",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [
          { timestamp: new Date(now - 10 * 60 * 1000), count: 1 }, // 10 minutes ago
          { timestamp: new Date(now - 4 * 60 * 1000), count: 1 }, // 4 minutes ago
          { timestamp: new Date(now - 2 * 60 * 1000), count: 1 }, // 2 minutes ago
          { timestamp: new Date(now - 1 * 60 * 1000), count: 1 }, // 1 minute ago
        ],
      });

      const recentAttempts = flight.getRecentBookingAttempts(5);
      expect(recentAttempts.length).toBe(3); // Only last 3 within 5 minutes

      const veryRecentAttempts = flight.getRecentBookingAttempts(3);
      expect(veryRecentAttempts.length).toBe(2); // Only last 2 within 3 minutes
    });

    test("should check reset condition correctly", () => {
      const now = new Date();

      // Flight with recent attempts - should not reset
      const recentFlight = new Flight({
        flight_id: "RESET001",
        booking_attempts: [
          { timestamp: new Date(now - 5 * 60 * 1000), count: 1 }, // 5 minutes ago
        ],
      });
      expect(recentFlight.shouldResetPrice()).toBe(false);

      // Flight with old attempts - should reset
      const oldFlight = new Flight({
        flight_id: "RESET002",
        booking_attempts: [
          { timestamp: new Date(now - 15 * 60 * 1000), count: 1 }, // 15 minutes ago
        ],
      });
      expect(oldFlight.shouldResetPrice()).toBe(true);

      // Flight with no attempts - should not reset (already at base)
      const noAttemptsFlight = new Flight({
        flight_id: "RESET003",
        booking_attempts: [],
      });
      expect(noAttemptsFlight.shouldResetPrice()).toBe(false);
    });
  });
});
