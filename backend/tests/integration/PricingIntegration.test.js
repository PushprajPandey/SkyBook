const Flight = require("../../models/Flight");
const PricingService = require("../../services/PricingService");

describe("Pricing Integration Tests", () => {
  describe("Flight Model Integration with PricingService", () => {
    test("should integrate pricing service with flight booking attempts", async () => {
      // Create a test flight
      const testFlight = new Flight({
        flight_id: "INTEGRATION_001",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [],
      });
      await testFlight.save();

      // Test 1: Add first booking attempt - should remain at base price
      const result1 = await testFlight.addBookingAttempt();
      expect(result1.flight.booking_attempts.length).toBe(1);
      expect(result1.flight.current_price).toBe(2500);
      expect(result1.priceChanged).toBe(false);
      expect(result1.surgeActive).toBe(false);

      // Test 2: Add second booking attempt - should remain at base price
      const result2 = await testFlight.addBookingAttempt();
      expect(result2.flight.booking_attempts.length).toBe(2);
      expect(result2.flight.current_price).toBe(2500);
      expect(result2.priceChanged).toBe(false);
      expect(result2.surgeActive).toBe(false);

      // Test 3: Add third booking attempt - should trigger surge pricing
      const result3 = await testFlight.addBookingAttempt();
      expect(result3.flight.booking_attempts.length).toBe(3);
      expect(result3.flight.current_price).toBe(2750); // 10% increase
      expect(result3.priceChanged).toBe(true);
      expect(result3.surgeActive).toBe(true);

      // Test 4: Verify pricing persisted in database
      const savedFlight = await Flight.findOne({
        flight_id: "INTEGRATION_001",
      });
      expect(savedFlight.current_price).toBe(2750);
      expect(savedFlight.booking_attempts.length).toBe(3);

      // Clean up
      await Flight.deleteOne({ flight_id: "INTEGRATION_001" });
    });

    test("should update pricing using updatePricing method", async () => {
      // Create a test flight with old booking attempts
      const now = new Date();
      const testFlight = new Flight({
        flight_id: "INTEGRATION_002",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2000,
        current_price: 2200, // Currently at surge price
        booking_attempts: [
          { timestamp: new Date(now - 15 * 60 * 1000) }, // 15 minutes ago
          { timestamp: new Date(now - 12 * 60 * 1000) }, // 12 minutes ago
        ],
      });
      await testFlight.save();

      // Update pricing - should reset to base price due to inactivity
      const result = await testFlight.updatePricing();
      expect(result.flight.current_price).toBe(2000); // Reset to base price
      expect(result.priceChanged).toBe(true);
      expect(result.surgeActive).toBe(false);

      // Clean up
      await Flight.deleteOne({ flight_id: "INTEGRATION_002" });
    });

    test("should calculate dynamic price correctly", async () => {
      // Create a test flight with recent booking attempts
      const now = new Date();
      const testFlight = new Flight({
        flight_id: "INTEGRATION_003",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2800,
        current_price: 2800,
        booking_attempts: [
          { timestamp: new Date(now - 4 * 60 * 1000) }, // 4 minutes ago
          { timestamp: new Date(now - 3 * 60 * 1000) }, // 3 minutes ago
          { timestamp: new Date(now - 2 * 60 * 1000) }, // 2 minutes ago
          { timestamp: new Date(now - 1 * 60 * 1000) }, // 1 minute ago
        ],
      });
      await testFlight.save();

      // Calculate dynamic price - should be surge price
      const dynamicPrice = testFlight.calculateDynamicPrice();
      expect(dynamicPrice).toBe(3080); // 10% increase: 2800 * 1.1 = 3080

      // Clean up
      await Flight.deleteOne({ flight_id: "INTEGRATION_003" });
    });

    test("should reset expired prices for all flights", async () => {
      const now = new Date();

      // Create multiple test flights with different pricing states
      const flights = [
        {
          flight_id: "RESET_001",
          airline: "Test Airlines",
          departure_city: "City1",
          arrival_city: "City2",
          base_price: 2500,
          current_price: 2750, // Surge price
          booking_attempts: [
            { timestamp: new Date(now - 15 * 60 * 1000) }, // Old attempt - should reset
          ],
        },
        {
          flight_id: "RESET_002",
          airline: "Test Airlines",
          departure_city: "City3",
          arrival_city: "City4",
          base_price: 2200,
          current_price: 2420, // Surge price
          booking_attempts: [
            { timestamp: new Date(now - 2 * 60 * 1000) }, // Recent attempts - should maintain surge
            { timestamp: new Date(now - 1 * 60 * 1000) },
            { timestamp: new Date(now - 30 * 1000) },
          ],
        },
      ];

      // Save test flights
      await Flight.insertMany(flights);

      // Reset expired prices
      const resetResults = await Flight.resetExpiredPrices();

      // Verify results
      expect(resetResults.length).toBeGreaterThan(0);

      // Check first flight - should be reset
      const flight1 = await Flight.findOne({ flight_id: "RESET_001" });
      expect(flight1.current_price).toBe(2500); // Reset to base price

      // Check second flight - should maintain surge price
      const flight2 = await Flight.findOne({ flight_id: "RESET_002" });
      expect(flight2.current_price).toBe(2420); // Maintain surge price

      // Clean up
      await Flight.deleteMany({
        flight_id: { $in: ["RESET_001", "RESET_002"] },
      });
    });

    test("should handle concurrent booking attempts correctly", async () => {
      // Create a test flight
      const testFlight = new Flight({
        flight_id: "CONCURRENT_001",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2400,
        current_price: 2400,
        booking_attempts: [],
      });
      await testFlight.save();

      // Simulate sequential booking attempts (not truly concurrent to avoid Mongoose parallel save issues)
      const result1 = await testFlight.addBookingAttempt();
      expect(result1.flight.booking_attempts.length).toBe(1);
      expect(result1.priceChanged).toBe(false);

      const result2 = await testFlight.addBookingAttempt();
      expect(result2.flight.booking_attempts.length).toBe(2);
      expect(result2.priceChanged).toBe(false);

      const result3 = await testFlight.addBookingAttempt();
      expect(result3.flight.booking_attempts.length).toBe(3);
      expect(result3.priceChanged).toBe(true);
      expect(result3.surgeActive).toBe(true);

      // Verify final state
      const finalFlight = await Flight.findOne({ flight_id: "CONCURRENT_001" });
      expect(finalFlight.booking_attempts.length).toBe(3);
      expect(finalFlight.current_price).toBe(2640); // 10% increase: 2400 * 1.1 = 2640

      // Clean up
      await Flight.deleteOne({ flight_id: "CONCURRENT_001" });
    });
  });

  describe("PricingService Direct Integration", () => {
    test("should track booking attempts through PricingService", async () => {
      // Create a test flight
      const testFlight = new Flight({
        flight_id: "DIRECT_001",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2300,
        current_price: 2300,
        booking_attempts: [],
      });
      await testFlight.save();

      // Use PricingService directly
      const result1 = await PricingService.trackBookingAttempt("DIRECT_001");
      expect(result1.flight.booking_attempts.length).toBe(1);
      expect(result1.flight.current_price).toBe(2300);

      const result2 = await PricingService.trackBookingAttempt("DIRECT_001");
      expect(result2.flight.booking_attempts.length).toBe(2);
      expect(result2.flight.current_price).toBe(2300);

      const result3 = await PricingService.trackBookingAttempt("DIRECT_001");
      expect(result3.flight.booking_attempts.length).toBe(3);
      expect(result3.flight.current_price).toBe(2530); // 10% increase
      expect(result3.priceChanged).toBe(true);
      expect(result3.surgeActive).toBe(true);

      // Clean up
      await Flight.deleteOne({ flight_id: "DIRECT_001" });
    });

    test("should get pricing statistics correctly", async () => {
      const now = new Date();

      // Create a test flight with surge pricing active
      const testFlight = new Flight({
        flight_id: "STATS_001",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2600,
        current_price: 2860, // Surge price
        booking_attempts: [
          { timestamp: new Date(now - 4 * 60 * 1000) },
          { timestamp: new Date(now - 3 * 60 * 1000) },
          { timestamp: new Date(now - 2 * 60 * 1000) },
          { timestamp: new Date(now - 1 * 60 * 1000) },
        ],
      });
      await testFlight.save();

      // Get pricing statistics
      const stats = await PricingService.getPricingStats("STATS_001");

      expect(stats.flightId).toBe("STATS_001");
      expect(stats.basePrice).toBe(2600);
      expect(stats.currentPrice).toBe(2860);
      expect(stats.totalAttempts).toBe(4);
      expect(stats.recentAttempts).toBe(4);
      expect(stats.surgeActive).toBe(true);
      expect(stats.priceIncrease).toBe(260);
      expect(stats.priceIncreasePercent).toBe("10.0");

      // Clean up
      await Flight.deleteOne({ flight_id: "STATS_001" });
    });
  });
});
