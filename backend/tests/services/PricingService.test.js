const fc = require("fast-check");
const PricingService = require("../../services/PricingService");
const Flight = require("../../models/Flight");

describe("PricingService", () => {
  describe("Unit Tests", () => {
    test("should calculate base price when no booking attempts", () => {
      const flight = {
        flight_id: "TEST001",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [],
      };

      const price = PricingService.calculateSurgePrice(flight);
      expect(price).toBe(2500);
    });

    test("should calculate base price when less than 3 attempts in 5 minutes", () => {
      const now = new Date();
      const flight = {
        flight_id: "TEST001",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [
          { timestamp: new Date(now - 2 * 60 * 1000), count: 1 }, // 2 minutes ago
          { timestamp: new Date(now - 1 * 60 * 1000), count: 1 }, // 1 minute ago
        ],
      };

      const price = PricingService.calculateSurgePrice(flight);
      expect(price).toBe(2500);
    });

    test("should calculate surge price when 3 or more attempts in 5 minutes", () => {
      const now = new Date();
      const flight = {
        flight_id: "TEST001",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [
          { timestamp: new Date(now - 4 * 60 * 1000), count: 1 }, // 4 minutes ago
          { timestamp: new Date(now - 2 * 60 * 1000), count: 1 }, // 2 minutes ago
          { timestamp: new Date(now - 1 * 60 * 1000), count: 1 }, // 1 minute ago
        ],
      };

      const price = PricingService.calculateSurgePrice(flight);
      expect(price).toBe(2750); // 2500 * 1.1 = 2750
    });

    test("should ignore attempts older than 5 minutes", () => {
      const now = new Date();
      const flight = {
        flight_id: "TEST001",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [
          { timestamp: new Date(now - 10 * 60 * 1000), count: 1 }, // 10 minutes ago
          { timestamp: new Date(now - 8 * 60 * 1000), count: 1 }, // 8 minutes ago
          { timestamp: new Date(now - 6 * 60 * 1000), count: 1 }, // 6 minutes ago
          { timestamp: new Date(now - 2 * 60 * 1000), count: 1 }, // 2 minutes ago (only this counts)
        ],
      };

      const price = PricingService.calculateSurgePrice(flight);
      expect(price).toBe(2500); // Only 1 attempt in last 5 minutes
    });

    test("should return true for price reset when no attempts", () => {
      const flight = {
        booking_attempts: [],
      };

      const shouldReset = PricingService.shouldResetPrice(flight);
      expect(shouldReset).toBe(true);
    });

    test("should return true for price reset when last attempt > 10 minutes ago", () => {
      const now = new Date();
      const flight = {
        booking_attempts: [
          { timestamp: new Date(now - 15 * 60 * 1000), count: 1 }, // 15 minutes ago
        ],
      };

      const shouldReset = PricingService.shouldResetPrice(flight);
      expect(shouldReset).toBe(true);
    });

    test("should return false for price reset when last attempt < 10 minutes ago", () => {
      const now = new Date();
      const flight = {
        booking_attempts: [
          { timestamp: new Date(now - 5 * 60 * 1000), count: 1 }, // 5 minutes ago
        ],
      };

      const shouldReset = PricingService.shouldResetPrice(flight);
      expect(shouldReset).toBe(false);
    });

    test("should apply surge when 3 or more attempts in time window", () => {
      const now = new Date();
      const attempts = [
        { timestamp: new Date(now - 4 * 60 * 1000), count: 1 },
        { timestamp: new Date(now - 2 * 60 * 1000), count: 1 },
        { timestamp: new Date(now - 1 * 60 * 1000), count: 1 },
      ];

      const shouldSurge = PricingService.shouldApplySurge(attempts, 5);
      expect(shouldSurge).toBe(true);
    });

    test("should not apply surge when less than 3 attempts in time window", () => {
      const now = new Date();
      const attempts = [
        { timestamp: new Date(now - 4 * 60 * 1000), count: 1 },
        { timestamp: new Date(now - 2 * 60 * 1000), count: 1 },
      ];

      const shouldSurge = PricingService.shouldApplySurge(attempts, 5);
      expect(shouldSurge).toBe(false);
    });
  });

  describe("Database Integration Tests", () => {
    test("should track booking attempt and update price", async () => {
      // Create a test flight
      const flight = await Flight.create({
        flight_id: "PRICING001",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [],
      });

      // Track first attempt
      const result1 = await PricingService.trackBookingAttempt("PRICING001");

      expect(result1.flight.booking_attempts.length).toBe(1);
      expect(result1.flight.current_price).toBe(2500); // Still base price

      // Add two more attempts quickly
      const result2 = await PricingService.trackBookingAttempt("PRICING001");
      const result3 = await PricingService.trackBookingAttempt("PRICING001");

      expect(result3.flight.booking_attempts.length).toBe(3);
      expect(result3.flight.current_price).toBe(2750); // Surge price (10% increase)
    });

    test("should reset price after inactivity", async () => {
      // Create flight with old attempts
      const oldTimestamp = new Date(Date.now() - 15 * 60 * 1000); // 15 minutes ago

      const flight = await Flight.create({
        flight_id: "PRICING002",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2500,
        current_price: 2750, // Currently at surge price
        booking_attempts: [
          { timestamp: oldTimestamp, count: 1 },
          { timestamp: oldTimestamp, count: 1 },
          { timestamp: oldTimestamp, count: 1 },
        ],
      });

      const resetFlight = await PricingService.resetPriceIfExpired(
        "PRICING002"
      );

      expect(resetFlight.current_price).toBe(2500); // Reset to base price
    });

    test("should get current price with automatic reset", async () => {
      // Create flight with old surge pricing
      const oldTimestamp = new Date(Date.now() - 15 * 60 * 1000);

      await Flight.create({
        flight_id: "PRICING003",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2200,
        current_price: 2420, // Surge price
        booking_attempts: [{ timestamp: oldTimestamp, count: 1 }],
      });

      const currentPrice = await PricingService.getCurrentPrice("PRICING003");
      expect(currentPrice).toBe(2200); // Should be reset to base price
    });

    test("should get pricing statistics", async () => {
      const now = new Date();

      await Flight.create({
        flight_id: "PRICING004",
        airline: "Test Airlines",
        departure_city: "TestCity1",
        arrival_city: "TestCity2",
        base_price: 2800,
        current_price: 3080, // Surge price
        booking_attempts: [
          { timestamp: new Date(now - 3 * 60 * 1000), count: 1 },
          { timestamp: new Date(now - 2 * 60 * 1000), count: 1 },
          { timestamp: new Date(now - 1 * 60 * 1000), count: 1 },
        ],
      });

      const stats = await PricingService.getPricingStats("PRICING004");

      expect(stats.flightId).toBe("PRICING004");
      expect(stats.basePrice).toBe(2800);
      expect(stats.currentPrice).toBe(3080);
      expect(stats.totalAttempts).toBe(3);
      expect(stats.recentAttempts).toBe(3);
      expect(stats.surgeActive).toBe(true);
      expect(stats.should_reset).toBe(false);
    });
  });

  describe("Property-Based Tests", () => {
    /**
     * Feature: flight-booking-system, Property 3: Surge Pricing Activation
     * Validates: Requirements 2.1
     */
    test("Property 3: Surge Pricing Activation - For any flight, when 3 booking attempts occur within a 5-minute window, the current_price should increase by exactly 10% from the base_price", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 2000, max: 3000 }), // base_price within valid range
          fc.array(
            fc.date({
              min: new Date(Date.now() - 4 * 60 * 1000),
              max: new Date(),
            }),
            { minLength: 3, maxLength: 10 }
          ), // recent timestamps
          (basePrice, timestamps) => {
            // Create flight with 3+ attempts in last 5 minutes
            const flight = {
              flight_id: "TEST_SURGE",
              base_price: basePrice,
              current_price: basePrice,
              booking_attempts: timestamps.map((timestamp) => ({
                timestamp,
                count: 1,
              })),
            };

            const calculatedPrice = PricingService.calculateSurgePrice(flight);
            const expectedSurgePrice = Math.round(basePrice * 1.1);

            // Should apply surge pricing (10% increase)
            expect(calculatedPrice).toBe(expectedSurgePrice);
            expect(calculatedPrice).toBeGreaterThan(basePrice);

            // Verify it's exactly 10% increase (rounded)
            const actualIncrease = (calculatedPrice - basePrice) / basePrice;
            expect(actualIncrease).toBeCloseTo(0.1, 2);
          }
        ),
        { numRuns: 100 }
      );
    });

    test("Property: Base price maintenance - For any flight with less than 3 attempts in 5 minutes, price should remain at base_price", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 2000, max: 3000 }),
          fc.array(
            fc.date({
              min: new Date(Date.now() - 4 * 60 * 1000),
              max: new Date(),
            }),
            { minLength: 0, maxLength: 2 }
          ),
          (basePrice, timestamps) => {
            const flight = {
              flight_id: "TEST_BASE",
              base_price: basePrice,
              current_price: basePrice,
              booking_attempts: timestamps.map((timestamp) => ({
                timestamp,
                count: 1,
              })),
            };

            const calculatedPrice = PricingService.calculateSurgePrice(flight);
            expect(calculatedPrice).toBe(basePrice);
          }
        ),
        { numRuns: 100 }
      );
    });

    test("Property: Time window filtering - For any flight, only attempts within the specified time window should count for surge pricing", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 2000, max: 3000 }),
          fc.array(
            fc.date({
              min: new Date(Date.now() - 20 * 60 * 1000),
              max: new Date(Date.now() - 6 * 60 * 1000),
            }),
            { minLength: 1, maxLength: 5 }
          ), // old attempts
          fc.array(
            fc.date({
              min: new Date(Date.now() - 4 * 60 * 1000),
              max: new Date(),
            }),
            { minLength: 0, maxLength: 2 }
          ), // recent attempts
          (basePrice, oldTimestamps, recentTimestamps) => {
            const allAttempts = [
              ...oldTimestamps.map((timestamp) => ({ timestamp, count: 1 })),
              ...recentTimestamps.map((timestamp) => ({ timestamp, count: 1 })),
            ];

            const flight = {
              flight_id: "TEST_WINDOW",
              base_price: basePrice,
              current_price: basePrice,
              booking_attempts: allAttempts,
            };

            const calculatedPrice = PricingService.calculateSurgePrice(flight);

            // Should only consider recent attempts (< 3, so no surge)
            if (recentTimestamps.length < 3) {
              expect(calculatedPrice).toBe(basePrice);
            }
          }
        ),
        { numRuns: 50 }
      );
    });

    test("Property: Reset condition consistency - For any flight, shouldResetPrice should return true when last attempt is older than 10 minutes", () => {
      fc.assert(
        fc.property(
          fc.date({
            min: new Date(Date.now() - 60 * 60 * 1000),
            max: new Date(Date.now() - 11 * 60 * 1000),
          }), // 11-60 minutes ago
          (oldTimestamp) => {
            const flight = {
              booking_attempts: [{ timestamp: oldTimestamp, count: 1 }],
            };

            const shouldReset = PricingService.shouldResetPrice(flight);
            expect(shouldReset).toBe(true);
          }
        ),
        { numRuns: 50 }
      );
    });

    test("Property: No reset condition - For any flight with recent attempts, shouldResetPrice should return false", () => {
      fc.assert(
        fc.property(
          fc.date({
            min: new Date(Date.now() - 9 * 60 * 1000),
            max: new Date(),
          }), // 0-9 minutes ago
          (recentTimestamp) => {
            const flight = {
              booking_attempts: [{ timestamp: recentTimestamp, count: 1 }],
            };

            const shouldReset = PricingService.shouldResetPrice(flight);
            expect(shouldReset).toBe(false);
          }
        ),
        { numRuns: 50 }
      );
    });

    /**
     * Feature: flight-booking-system, Property 4: Price Reset After Inactivity
     * Validates: Requirements 2.2
     */
    test("Property 4: Price Reset After Inactivity - For any flight, when 10 minutes have elapsed since the last booking attempt, the current_price should reset to the original base_price", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 2000, max: 3000 }), // base_price
          fc.integer({ min: 2200, max: 3300 }), // current_price (potentially surged)
          fc.date({
            min: new Date(Date.now() - 60 * 60 * 1000),
            max: new Date(Date.now() - 11 * 60 * 1000),
          }), // old timestamp (11-60 minutes ago)
          fc.string({ minLength: 5, maxLength: 10 }), // flight_id suffix
          async (basePrice, currentPrice, oldTimestamp, flightIdSuffix) => {
            const flightId = `RESET_TEST_${flightIdSuffix}`;

            // Create flight with old booking attempts and potentially surged price
            const flight = await Flight.create({
              flight_id: flightId,
              airline: "Test Airlines",
              departure_city: "TestCity1",
              arrival_city: "TestCity2",
              base_price: basePrice,
              current_price: currentPrice,
              booking_attempts: [{ timestamp: oldTimestamp, count: 1 }],
            });

            // Reset price if expired
            const resetFlight = await PricingService.resetPriceIfExpired(
              flightId
            );

            // After reset, current_price should equal base_price
            expect(resetFlight.current_price).toBe(basePrice);
            expect(resetFlight.base_price).toBe(basePrice);

            // Verify the reset actually happened if prices were different
            if (currentPrice !== basePrice) {
              expect(resetFlight.current_price).not.toBe(currentPrice);
            }

            // Clean up
            await Flight.deleteOne({ flight_id: flightId });
          }
        ),
        { numRuns: 20 } // Reduced runs for database operations
      );
    });

    /**
     * Feature: flight-booking-system, Property 5: Pricing Independence
     * Validates: Requirements 2.5
     */
    test("Property 5: Pricing Independence - For any two different flights, surge pricing applied to one flight should not affect the pricing of the other flight", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 2000, max: 3000 }), // base_price for flight 1
          fc.integer({ min: 2000, max: 3000 }), // base_price for flight 2
          fc.string({ minLength: 5, maxLength: 8 }), // flight_id suffix 1
          fc.string({ minLength: 5, maxLength: 8 }), // flight_id suffix 2
          async (basePrice1, basePrice2, suffix1, suffix2) => {
            const flightId1 = `INDEP_TEST_1_${suffix1}`;
            const flightId2 = `INDEP_TEST_2_${suffix2}`;

            // Create two independent flights
            const flight1 = await Flight.create({
              flight_id: flightId1,
              airline: "Test Airlines 1",
              departure_city: "City1A",
              arrival_city: "City1B",
              base_price: basePrice1,
              current_price: basePrice1,
              booking_attempts: [],
            });

            const flight2 = await Flight.create({
              flight_id: flightId2,
              airline: "Test Airlines 2",
              departure_city: "City2A",
              arrival_city: "City2B",
              base_price: basePrice2,
              current_price: basePrice2,
              booking_attempts: [],
            });

            // Record initial prices
            const initialPrice1 = flight1.current_price;
            const initialPrice2 = flight2.current_price;

            // Apply surge pricing to flight 1 by adding 3 booking attempts
            await flight1.addBookingAttempt();
            await flight1.addBookingAttempt();
            await flight1.addBookingAttempt();

            // Reload both flights from database
            const updatedFlight1 = await Flight.findOne({
              flight_id: flightId1,
            });
            const updatedFlight2 = await Flight.findOne({
              flight_id: flightId2,
            });

            // Flight 1 should have surge pricing (10% increase)
            const expectedSurgePrice1 = Math.round(basePrice1 * 1.1);
            expect(updatedFlight1.current_price).toBe(expectedSurgePrice1);
            expect(updatedFlight1.current_price).toBeGreaterThan(initialPrice1);

            // Flight 2 should be completely unaffected
            expect(updatedFlight2.current_price).toBe(initialPrice2);
            expect(updatedFlight2.current_price).toBe(basePrice2);
            expect(updatedFlight2.booking_attempts.length).toBe(0);

            // Apply booking attempts to flight 2 - should not affect flight 1
            await flight2.addBookingAttempt();
            await flight2.addBookingAttempt();

            const finalFlight1 = await Flight.findOne({ flight_id: flightId1 });
            const finalFlight2 = await Flight.findOne({ flight_id: flightId2 });

            // Flight 1 should still have surge pricing (unchanged)
            expect(finalFlight1.current_price).toBe(expectedSurgePrice1);
            expect(finalFlight1.booking_attempts.length).toBe(3);

            // Flight 2 should still be at base price (only 2 attempts)
            expect(finalFlight2.current_price).toBe(basePrice2);
            expect(finalFlight2.booking_attempts.length).toBe(2);

            // Clean up
            await Flight.deleteOne({ flight_id: flightId1 });
            await Flight.deleteOne({ flight_id: flightId2 });
          }
        ),
        { numRuns: 15 } // Reduced runs for database operations
      );
    });
  });
});
/**
 * Feature: flight-booking-system, Property 6: Booking Attempt Tracking
 * Validates: Requirements 2.3, 2.4
 */
test("Property 6: Booking Attempt Tracking - For any flight, all booking attempts should be recorded with accurate timestamps and the current_price should be updated in the database when changes occur", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.integer({ min: 2000, max: 3000 }), // base_price
      fc.integer({ min: 1, max: 5 }), // number of booking attempts
      fc.string({ minLength: 5, maxLength: 8 }), // flight_id suffix
      async (basePrice, numAttempts, suffix) => {
        const flightId = `TRACK_TEST_${suffix}`;

        // Create flight
        const flight = await Flight.create({
          flight_id: flightId,
          airline: "Test Airlines",
          departure_city: "CityA",
          arrival_city: "CityB",
          base_price: basePrice,
          current_price: basePrice,
          booking_attempts: [],
        });

        const startTime = new Date();

        // Add booking attempts one by one
        for (let i = 0; i < numAttempts; i++) {
          await flight.addBookingAttempt();
        }

        const endTime = new Date();

        // Reload flight from database
        const updatedFlight = await Flight.findOne({ flight_id: flightId });

        // Verify all attempts were recorded
        expect(updatedFlight.booking_attempts.length).toBe(numAttempts);

        // Verify timestamps are accurate (within reasonable bounds)
        updatedFlight.booking_attempts.forEach((attempt, index) => {
          expect(attempt.timestamp).toBeInstanceOf(Date);
          expect(attempt.timestamp.getTime()).toBeGreaterThanOrEqual(
            startTime.getTime()
          );
          expect(attempt.timestamp.getTime()).toBeLessThanOrEqual(
            endTime.getTime()
          );
          expect(attempt.count).toBe(1);

          // Verify timestamps are in chronological order
          if (index > 0) {
            expect(attempt.timestamp.getTime()).toBeGreaterThanOrEqual(
              updatedFlight.booking_attempts[index - 1].timestamp.getTime()
            );
          }
        });

        // Verify price was updated correctly based on number of attempts
        if (numAttempts >= 3) {
          // Should have surge pricing
          const expectedSurgePrice = Math.round(basePrice * 1.1);
          expect(updatedFlight.current_price).toBe(expectedSurgePrice);
          expect(updatedFlight.current_price).toBeGreaterThan(basePrice);
        } else {
          // Should remain at base price
          expect(updatedFlight.current_price).toBe(basePrice);
        }

        // Verify database persistence by reloading again
        const persistedFlight = await Flight.findOne({ flight_id: flightId });
        expect(persistedFlight.booking_attempts.length).toBe(numAttempts);
        expect(persistedFlight.current_price).toBe(updatedFlight.current_price);

        // Clean up
        await Flight.deleteOne({ flight_id: flightId });
      }
    ),
    { numRuns: 20 } // Test various scenarios
  );
});
