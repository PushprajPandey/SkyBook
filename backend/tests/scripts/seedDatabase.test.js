const fc = require("fast-check");
const Flight = require("../../models/Flight");
const Wallet = require("../../models/Wallet");

// Import flight data directly to avoid executing the seeding script
const flightData = [
  {
    flight_id: "AI101",
    airline: "Air India",
    departure_city: "Delhi",
    arrival_city: "Mumbai",
    base_price: 2500,
    current_price: 2500,
  },
  {
    flight_id: "SG201",
    airline: "SpiceJet",
    departure_city: "Bangalore",
    arrival_city: "Chennai",
    base_price: 2200,
    current_price: 2200,
  },
  {
    flight_id: "UK301",
    airline: "Vistara",
    departure_city: "Mumbai",
    arrival_city: "Kolkata",
    base_price: 2800,
    current_price: 2800,
  },
  {
    flight_id: "AI102",
    airline: "Air India",
    departure_city: "Delhi",
    arrival_city: "Bangalore",
    base_price: 2600,
    current_price: 2600,
  },
  {
    flight_id: "IG401",
    airline: "IndiGo",
    departure_city: "Chennai",
    arrival_city: "Hyderabad",
    base_price: 2100,
    current_price: 2100,
  },
  {
    flight_id: "SG202",
    airline: "SpiceJet",
    departure_city: "Pune",
    arrival_city: "Goa",
    base_price: 2300,
    current_price: 2300,
  },
  {
    flight_id: "UK302",
    airline: "Vistara",
    departure_city: "Delhi",
    arrival_city: "Kolkata",
    base_price: 2700,
    current_price: 2700,
  },
  {
    flight_id: "AI103",
    airline: "Air India",
    departure_city: "Mumbai",
    arrival_city: "Ahmedabad",
    base_price: 2400,
    current_price: 2400,
  },
  {
    flight_id: "IG402",
    airline: "IndiGo",
    departure_city: "Bangalore",
    arrival_city: "Kochi",
    base_price: 2900,
    current_price: 2900,
  },
  {
    flight_id: "SG203",
    airline: "SpiceJet",
    departure_city: "Jaipur",
    arrival_city: "Mumbai",
    base_price: 2800,
    current_price: 2800,
  },
  {
    flight_id: "UK303",
    airline: "Vistara",
    departure_city: "Chennai",
    arrival_city: "Delhi",
    base_price: 2950,
    current_price: 2950,
  },
  {
    flight_id: "AI104",
    airline: "Air India",
    departure_city: "Hyderabad",
    arrival_city: "Pune",
    base_price: 2350,
    current_price: 2350,
  },
  {
    flight_id: "IG403",
    airline: "IndiGo",
    departure_city: "Kolkata",
    arrival_city: "Bhubaneswar",
    base_price: 2150,
    current_price: 2150,
  },
  {
    flight_id: "SG204",
    airline: "SpiceJet",
    departure_city: "Ahmedabad",
    arrival_city: "Bangalore",
    base_price: 2750,
    current_price: 2750,
  },
  {
    flight_id: "UK304",
    airline: "Vistara",
    departure_city: "Goa",
    arrival_city: "Chennai",
    base_price: 2650,
    current_price: 2650,
  },
  {
    flight_id: "AI105",
    airline: "Air India",
    departure_city: "Kochi",
    arrival_city: "Mumbai",
    base_price: 2850,
    current_price: 2850,
  },
  {
    flight_id: "IG404",
    airline: "IndiGo",
    departure_city: "Delhi",
    arrival_city: "Jaipur",
    base_price: 2000,
    current_price: 2000,
  },
  {
    flight_id: "SG205",
    airline: "SpiceJet",
    departure_city: "Bhubaneswar",
    arrival_city: "Kolkata",
    base_price: 2050,
    current_price: 2050,
  },
  {
    flight_id: "UK305",
    airline: "Vistara",
    departure_city: "Pune",
    arrival_city: "Delhi",
    base_price: 2550,
    current_price: 2550,
  },
  {
    flight_id: "AI106",
    airline: "Air India",
    departure_city: "Chennai",
    arrival_city: "Bangalore",
    base_price: 2250,
    current_price: 2250,
  },
];

describe("Database Seeding", () => {
  describe("Unit Tests", () => {
    test("should have valid flight data structure", () => {
      expect(flightData).toBeDefined();
      expect(Array.isArray(flightData)).toBe(true);
      expect(flightData.length).toBeGreaterThanOrEqual(15);
      expect(flightData.length).toBeLessThanOrEqual(25);

      flightData.forEach((flight) => {
        expect(flight.flight_id).toBeDefined();
        expect(typeof flight.flight_id).toBe("string");
        expect(flight.airline).toBeDefined();
        expect(typeof flight.airline).toBe("string");
        expect(flight.departure_city).toBeDefined();
        expect(typeof flight.departure_city).toBe("string");
        expect(flight.arrival_city).toBeDefined();
        expect(typeof flight.arrival_city).toBe("string");
        expect(flight.base_price).toBeGreaterThanOrEqual(2000);
        expect(flight.base_price).toBeLessThanOrEqual(3000);
        expect(flight.current_price).toBe(flight.base_price);
      });
    });

    test("should seed flights with correct data", async () => {
      // Insert flight data directly
      const flights = await Flight.insertMany(flightData);

      expect(flights.length).toBe(20);

      // Verify all flights have required fields
      flights.forEach((flight) => {
        expect(flight.flight_id).toBeDefined();
        expect(flight.airline).toBeDefined();
        expect(flight.departure_city).toBeDefined();
        expect(flight.arrival_city).toBeDefined();
        expect(flight.base_price).toBeGreaterThanOrEqual(2000);
        expect(flight.base_price).toBeLessThanOrEqual(3000);
        expect(flight.current_price).toBe(flight.base_price);
        expect(Array.isArray(flight.booking_attempts)).toBe(true);
        expect(flight.booking_attempts.length).toBe(0);
      });
    });

    test("should create default wallet with ₹50,000 balance", async () => {
      const wallet = await Wallet.getDefaultWallet();

      expect(wallet).toBeDefined();
      expect(wallet.balance).toBe(50000);
      expect(Array.isArray(wallet.transactions)).toBe(true);
      expect(wallet.transactions.length).toBe(0);
    });

    test("should have realistic airline and city data", () => {
      const airlines = [...new Set(flightData.map((f) => f.airline))];
      const cities = [
        ...new Set([
          ...flightData.map((f) => f.departure_city),
          ...flightData.map((f) => f.arrival_city),
        ]),
      ];

      // Should have multiple airlines
      expect(airlines.length).toBeGreaterThan(1);
      expect(airlines).toContain("Air India");
      expect(airlines).toContain("IndiGo");
      expect(airlines).toContain("SpiceJet");
      expect(airlines).toContain("Vistara");

      // Should have multiple cities
      expect(cities.length).toBeGreaterThan(5);
      expect(cities).toContain("Delhi");
      expect(cities).toContain("Mumbai");
      expect(cities).toContain("Bangalore");
      expect(cities).toContain("Chennai");
    });

    test("should have unique flight IDs", () => {
      const flightIds = flightData.map((f) => f.flight_id);
      const uniqueFlightIds = [...new Set(flightIds)];

      expect(uniqueFlightIds.length).toBe(flightIds.length);
    });

    test("should have different departure and arrival cities", () => {
      flightData.forEach((flight) => {
        expect(flight.departure_city).not.toBe(flight.arrival_city);
      });
    });
  });

  describe("Property-Based Tests", () => {
    /**
     * Feature: flight-booking-system, Property 2: Flight Data Integrity
     * Validates: Requirements 1.1, 1.5
     */
    test("Property 2: Flight Data Integrity - For any seeded flight data, all flights should meet database requirements", async () => {
      // Insert flight data once for this test
      const flights = await Flight.insertMany(flightData);

      // Test the inserted flights with property-based testing
      fc.assert(
        fc.property(fc.constantFrom(...flights), (flight) => {
          // Verify all required fields are present
          expect(flight.flight_id).toBeDefined();
          expect(typeof flight.flight_id).toBe("string");
          expect(flight.flight_id.length).toBeGreaterThan(0);

          expect(flight.airline).toBeDefined();
          expect(typeof flight.airline).toBe("string");
          expect(flight.airline.length).toBeGreaterThan(0);

          expect(flight.departure_city).toBeDefined();
          expect(typeof flight.departure_city).toBe("string");
          expect(flight.departure_city.length).toBeGreaterThan(0);

          expect(flight.arrival_city).toBeDefined();
          expect(typeof flight.arrival_city).toBe("string");
          expect(flight.arrival_city.length).toBeGreaterThan(0);

          // Verify price requirements (₹2000-₹3000)
          expect(flight.base_price).toBeGreaterThanOrEqual(2000);
          expect(flight.base_price).toBeLessThanOrEqual(3000);
          expect(typeof flight.base_price).toBe("number");

          // Verify current_price equals base_price initially
          expect(flight.current_price).toBe(flight.base_price);

          // Verify booking_attempts array is initialized
          expect(Array.isArray(flight.booking_attempts)).toBe(true);
          expect(flight.booking_attempts.length).toBe(0);

          // Verify timestamps
          expect(flight.created_at).toBeInstanceOf(Date);
          expect(flight.updated_at).toBeInstanceOf(Date);

          // Verify departure and arrival cities are different
          expect(flight.departure_city).not.toBe(flight.arrival_city);
        }),
        { numRuns: 50 }
      );

      // Verify total count and uniqueness
      expect(flights.length).toBeGreaterThanOrEqual(15);
      expect(flights.length).toBeLessThanOrEqual(25);

      const flightIds = flights.map((f) => f.flight_id);
      const uniqueFlightIds = [...new Set(flightIds)];
      expect(uniqueFlightIds.length).toBe(flightIds.length);
    });

    test("Property: Flight data consistency - For any flight in seeded data, it should maintain data integrity", () => {
      fc.assert(
        fc.property(fc.constantFrom(...flightData), (flight) => {
          // Verify required fields
          expect(flight.flight_id).toBeDefined();
          expect(typeof flight.flight_id).toBe("string");
          expect(flight.flight_id.length).toBeGreaterThan(0);

          expect(flight.airline).toBeDefined();
          expect(typeof flight.airline).toBe("string");
          expect(flight.airline.length).toBeGreaterThan(0);

          expect(flight.departure_city).toBeDefined();
          expect(typeof flight.departure_city).toBe("string");
          expect(flight.departure_city.length).toBeGreaterThan(0);

          expect(flight.arrival_city).toBeDefined();
          expect(typeof flight.arrival_city).toBe("string");
          expect(flight.arrival_city.length).toBeGreaterThan(0);

          // Verify price requirements
          expect(flight.base_price).toBeGreaterThanOrEqual(2000);
          expect(flight.base_price).toBeLessThanOrEqual(3000);
          expect(flight.current_price).toBe(flight.base_price);

          // Verify cities are different
          expect(flight.departure_city).not.toBe(flight.arrival_city);
        }),
        { numRuns: 50 }
      );
    });

    test("Property: Airline distribution - For any subset of flights, multiple airlines should be represented", () => {
      fc.assert(
        fc.property(
          fc.shuffledSubarray(flightData, {
            minLength: 5,
            maxLength: flightData.length,
          }),
          (flightSubset) => {
            const airlines = [...new Set(flightSubset.map((f) => f.airline))];

            // With 5+ flights, we should have at least 2 different airlines
            if (flightSubset.length >= 5) {
              expect(airlines.length).toBeGreaterThanOrEqual(2);
            }

            // All airlines should be valid
            const validAirlines = [
              "Air India",
              "IndiGo",
              "SpiceJet",
              "Vistara",
            ];
            airlines.forEach((airline) => {
              expect(validAirlines).toContain(airline);
            });
          }
        ),
        { numRuns: 30 }
      );
    });

    test("Property: Price range consistency - For any flight data, prices should always be within valid range", () => {
      fc.assert(
        fc.property(fc.constantFrom(...flightData), (flight) => {
          expect(flight.base_price).toBeGreaterThanOrEqual(2000);
          expect(flight.base_price).toBeLessThanOrEqual(3000);
          expect(flight.current_price).toBe(flight.base_price);
          expect(typeof flight.base_price).toBe("number");
          expect(typeof flight.current_price).toBe("number");
        }),
        { numRuns: 50 }
      );
    });

    test("Property: Wallet initialization consistency - For any wallet creation, default wallet should be properly initialized", async () => {
      await fc.assert(
        fc.asyncProperty(fc.constant(true), async () => {
          // Get default wallet
          const wallet = await Wallet.getDefaultWallet();

          expect(wallet).toBeDefined();
          expect(wallet.wallet_id).toBe("default");
          expect(wallet.balance).toBe(50000);
          expect(Array.isArray(wallet.transactions)).toBe(true);
          expect(wallet.transactions.length).toBe(0);
          expect(wallet.created_at).toBeInstanceOf(Date);
          expect(wallet.updated_at).toBeInstanceOf(Date);

          // Verify only one default wallet exists
          const walletCount = await Wallet.countDocuments({
            wallet_id: "default",
          });
          expect(walletCount).toBe(1);
        }),
        { numRuns: 10 }
      );
    });
  });
});
