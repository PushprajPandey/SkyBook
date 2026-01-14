const fc = require("fast-check");
const Flight = require("../../models/Flight");

describe("Flight Model", () => {
  describe("Unit Tests", () => {
    test("should create a flight with valid data", async () => {
      const flightData = {
        flight_id: "AI101",
        airline: "Air India",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 2500,
      };

      const flight = new Flight(flightData);
      const savedFlight = await flight.save();

      expect(savedFlight.flight_id).toBe("AI101");
      expect(savedFlight.airline).toBe("Air India");
      expect(savedFlight.departure_city).toBe("Delhi");
      expect(savedFlight.arrival_city).toBe("Mumbai");
      expect(savedFlight.base_price).toBe(2500);
      expect(savedFlight.current_price).toBe(2500); // Should default to base_price
      expect(savedFlight.booking_attempts).toEqual([]);
      expect(savedFlight.created_at).toBeDefined();
      expect(savedFlight.updated_at).toBeDefined();
    });

    test("should reject flight with base_price below ₹2000", async () => {
      const flightData = {
        flight_id: "AI102",
        airline: "Air India",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 1500, // Below minimum
      };

      const flight = new Flight(flightData);
      await expect(flight.save()).rejects.toThrow(
        "Base price must be at least ₹2000"
      );
    });

    test("should reject flight with base_price above ₹3000", async () => {
      const flightData = {
        flight_id: "AI103",
        airline: "Air India",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 3500, // Above maximum
      };

      const flight = new Flight(flightData);
      await expect(flight.save()).rejects.toThrow(
        "Base price must not exceed ₹3000"
      );
    });

    test("should add booking attempt correctly", async () => {
      const flight = new Flight({
        flight_id: "AI104",
        airline: "Air India",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 2500,
      });

      await flight.save();
      await flight.addBookingAttempt();

      expect(flight.booking_attempts).toHaveLength(1);
      expect(flight.booking_attempts[0].count).toBe(1);
      expect(flight.booking_attempts[0].timestamp).toBeDefined();
    });

    test("should calculate dynamic price with surge pricing", async () => {
      const flight = new Flight({
        flight_id: "AI105",
        airline: "Air India",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 2000,
      });

      await flight.save();

      // Add 3 booking attempts within 5 minutes
      const now = new Date();
      flight.booking_attempts = [
        { timestamp: new Date(now - 2 * 60 * 1000), count: 1 }, // 2 minutes ago
        { timestamp: new Date(now - 3 * 60 * 1000), count: 1 }, // 3 minutes ago
        { timestamp: new Date(now - 4 * 60 * 1000), count: 1 }, // 4 minutes ago
      ];

      const dynamicPrice = flight.calculateDynamicPrice();
      expect(dynamicPrice).toBe(2200); // 10% increase: 2000 * 1.1 = 2200
    });

    test("should reset price after 10 minutes of inactivity", async () => {
      const flight = new Flight({
        flight_id: "AI106",
        airline: "Air India",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 2000,
        current_price: 2200, // Surge price
      });

      // Add booking attempt more than 10 minutes ago
      const elevenMinutesAgo = new Date(Date.now() - 11 * 60 * 1000);
      flight.booking_attempts = [{ timestamp: elevenMinutesAgo, count: 1 }];

      const dynamicPrice = flight.calculateDynamicPrice();
      expect(dynamicPrice).toBe(2000); // Should reset to base_price
    });
  });

  describe("Property-Based Tests", () => {
    // Custom generators for valid flight data
    const validFlightIdGen = fc
      .string({ minLength: 4, maxLength: 8 })
      .filter((s) => /^[A-Z0-9]+$/.test(s))
      .map((s) => s.toUpperCase());

    const validStringGen = fc
      .string({ minLength: 4, maxLength: 30 })
      .filter((s) => s.trim().length >= 4 && /^[a-zA-Z\s]+$/.test(s.trim()))
      .map((s) => s.trim());

    /**
     * Feature: flight-booking-system, Property 2: Flight Data Integrity
     * Validates: Requirements 1.1, 1.5
     */
    test("Property 2: Flight Data Integrity - For any flight stored in the database, the base_price should be between ₹2000-₹3000, and all required fields should be present and valid", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            flight_id: validFlightIdGen,
            airline: validStringGen,
            departure_city: validStringGen,
            arrival_city: validStringGen,
            base_price: fc.integer({ min: 2000, max: 3000 }),
          }),
          async (flightData) => {
            // Ensure departure and arrival cities are different
            if (flightData.departure_city === flightData.arrival_city) {
              flightData.arrival_city = flightData.departure_city + "Dest";
            }

            const flight = new Flight(flightData);
            const savedFlight = await flight.save();

            // Verify all required fields are present and valid
            expect(savedFlight.flight_id).toBe(flightData.flight_id);
            expect(savedFlight.airline).toBe(flightData.airline);
            expect(savedFlight.departure_city).toBe(flightData.departure_city);
            expect(savedFlight.arrival_city).toBe(flightData.arrival_city);

            // Verify base_price is within valid range
            expect(savedFlight.base_price).toBeGreaterThanOrEqual(2000);
            expect(savedFlight.base_price).toBeLessThanOrEqual(3000);
            expect(savedFlight.base_price).toBe(flightData.base_price);

            // Verify current_price defaults to base_price
            expect(savedFlight.current_price).toBe(savedFlight.base_price);

            // Verify timestamps are set
            expect(savedFlight.created_at).toBeInstanceOf(Date);
            expect(savedFlight.updated_at).toBeInstanceOf(Date);

            // Verify booking_attempts array is initialized
            expect(Array.isArray(savedFlight.booking_attempts)).toBe(true);
          }
        ),
        { numRuns: 50 }
      );
    });

    test("Property: Surge pricing calculation consistency - For any flight with booking attempts, surge pricing should be calculated consistently", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            flight_id: validFlightIdGen,
            airline: validStringGen,
            departure_city: validStringGen,
            arrival_city: validStringGen,
            base_price: fc.integer({ min: 2000, max: 3000 }),
            attemptCount: fc.integer({ min: 0, max: 10 }),
          }),
          async ({ attemptCount, ...flightData }) => {
            // Ensure departure and arrival cities are different
            if (flightData.departure_city === flightData.arrival_city) {
              flightData.arrival_city = flightData.departure_city + "Dest";
            }

            const flight = new Flight(flightData);
            await flight.save();

            // Add booking attempts within the last 5 minutes
            const now = new Date();
            for (let i = 0; i < attemptCount; i++) {
              const minutesAgo = Math.floor(Math.random() * 4); // 0-4 minutes ago
              flight.booking_attempts.push({
                timestamp: new Date(now - minutesAgo * 60 * 1000),
                count: 1,
              });
            }

            const dynamicPrice = flight.calculateDynamicPrice();

            // If 3 or more attempts in last 5 minutes, price should be 10% higher
            const recentAttempts = flight.getRecentBookingAttempts(5);
            if (recentAttempts.length >= 3) {
              expect(dynamicPrice).toBe(Math.round(flight.base_price * 1.1));
            } else {
              // Otherwise, should be current price (which defaults to base price for new flights)
              expect(dynamicPrice).toBe(flight.current_price);
            }
          }
        ),
        { numRuns: 50 }
      );
    });

    test("Property: Price reset consistency - For any flight, if last booking attempt was more than 10 minutes ago, price should reset to base price", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            flight_id: validFlightIdGen,
            airline: validStringGen,
            departure_city: validStringGen,
            arrival_city: validStringGen,
            base_price: fc.integer({ min: 2000, max: 3000 }),
            minutesAgo: fc.integer({ min: 11, max: 60 }), // More than 10 minutes
          }),
          async ({ minutesAgo, ...flightData }) => {
            // Ensure departure and arrival cities are different
            if (flightData.departure_city === flightData.arrival_city) {
              flightData.arrival_city = flightData.departure_city + "Dest";
            }

            const flight = new Flight({
              ...flightData,
              current_price: Math.round(flightData.base_price * 1.1), // Set to surge price
            });
            await flight.save();

            // Add booking attempt more than 10 minutes ago
            const pastTime = new Date(Date.now() - minutesAgo * 60 * 1000);
            flight.booking_attempts.push({
              timestamp: pastTime,
              count: 1,
            });

            const dynamicPrice = flight.calculateDynamicPrice();

            // Price should reset to base price
            expect(dynamicPrice).toBe(flight.base_price);
          }
        ),
        { numRuns: 50 }
      );
    });
  });
});
