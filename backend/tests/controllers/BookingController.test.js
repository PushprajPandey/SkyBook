const request = require("supertest");
const app = require("../../server");
const Booking = require("../../models/Booking");
const Flight = require("../../models/Flight");
const Wallet = require("../../models/Wallet");

describe("BookingController", () => {
  beforeEach(async () => {
    // Clear collections before each test
    await Booking.deleteMany({});
    await Flight.deleteMany({});
    await Wallet.deleteMany({});
  });

  describe("POST /api/bookings", () => {
    test("should create a new booking", async () => {
      // Create a test flight
      const flight = new Flight({
        flight_id: "TEST001",
        airline: "Test Airlines",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [],
      });
      await flight.save();

      const response = await request(app).post("/api/bookings").send({
        passenger_name: "John Doe",
        flight_id: "TEST001",
      });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.booking).toBeDefined();
      expect(response.body.data.booking.passenger_name).toBe("John Doe");
      expect(response.body.data.booking.flight_id).toBe("TEST001");
      expect(response.body.data.booking.pnr).toMatch(/^[A-Z0-9]{6}$/);
      expect(response.body.data.pdf_download_url).toBeDefined();
    });

    test("should return 400 for missing passenger name", async () => {
      const response = await request(app).post("/api/bookings").send({
        flight_id: "TEST001",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("INVALID_INPUT");
    });

    test("should return 404 for non-existent flight", async () => {
      const response = await request(app).post("/api/bookings").send({
        passenger_name: "John Doe",
        flight_id: "NONEXISTENT",
      });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("FLIGHT_NOT_FOUND");
    });
  });

  describe("GET /api/bookings/:id/ticket", () => {
    test("should download PDF ticket for existing booking", async () => {
      // Create test flight and booking
      const flight = new Flight({
        flight_id: "TEST002",
        airline: "Test Airlines",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [],
      });
      await flight.save();

      const booking = new Booking({
        booking_id: "BOOK123",
        passenger_name: "Jane Doe",
        flight_id: "TEST002",
        price_paid: 2500,
        pnr: "ABC123",
        booking_date: new Date(),
        status: "confirmed",
      });
      await booking.save();

      const response = await request(app).get("/api/bookings/BOOK123/ticket");

      expect(response.status).toBe(200);
      expect(response.headers["content-type"]).toBe("application/pdf");
      expect(response.headers["content-disposition"]).toContain("attachment");
      expect(response.headers["content-disposition"]).toContain(
        "ticket-ABC123.pdf"
      );
      expect(response.body).toBeInstanceOf(Buffer);

      // Verify PDF header
      const pdfHeader = response.body.toString("ascii", 0, 4);
      expect(pdfHeader).toBe("%PDF");
    });

    test("should return 404 for non-existent booking", async () => {
      const response = await request(app).get(
        "/api/bookings/NONEXISTENT/ticket"
      );

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("BOOKING_NOT_FOUND");
    });
  });

  describe("GET /api/bookings/:id", () => {
    test("should get booking details by ID", async () => {
      // Create test flight and booking
      const flight = new Flight({
        flight_id: "TEST003",
        airline: "Test Airlines",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [],
      });
      await flight.save();

      const booking = new Booking({
        booking_id: "BOOK456",
        passenger_name: "Bob Smith",
        flight_id: "TEST003",
        price_paid: 2500,
        pnr: "XYZ789",
        booking_date: new Date(),
        status: "confirmed",
      });
      await booking.save();

      const response = await request(app).get("/api/bookings/BOOK456");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.booking).toBeDefined();
      expect(response.body.data.flight).toBeDefined();
      expect(response.body.data.booking.passenger_name).toBe("Bob Smith");
    });
  });

  describe("GET /api/bookings", () => {
    test("should get booking history", async () => {
      // Create test flight and bookings
      const flight = new Flight({
        flight_id: "TEST004",
        airline: "Test Airlines",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 2500,
        current_price: 2500,
        booking_attempts: [],
      });
      await flight.save();

      const booking1 = new Booking({
        booking_id: "BOOK001",
        passenger_name: "Alice Johnson",
        flight_id: "TEST004",
        price_paid: 2500,
        pnr: "PNR001",
        booking_date: new Date(),
        status: "confirmed",
      });

      const booking2 = new Booking({
        booking_id: "BOOK002",
        passenger_name: "Charlie Brown",
        flight_id: "TEST004",
        price_paid: 2500,
        pnr: "PNR002",
        booking_date: new Date(),
        status: "confirmed",
      });

      await booking1.save();
      await booking2.save();

      const response = await request(app).get("/api/bookings");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0].flight).toBeDefined();
    });
  });

  // Property-based tests for booking system
  describe("Property-based Tests", () => {
    /**
     * Property 13: Booking History Completeness
     * Tests that booking history displays all required booking details.
     * Validates: Requirements 5.1, 5.2
     */
    describe("Property 13: Booking History Completeness", () => {
      test("should display all required booking details in history", async () => {
        const fc = require("fast-check");

        await fc.assert(
          fc.asyncProperty(
            // Generate multiple bookings with different data
            fc.array(
              fc.record({
                passenger_name: fc
                  .string({ minLength: 2, maxLength: 50 })
                  .filter((name) => name.trim().length >= 2),
                flight_id: fc
                  .string({ minLength: 4, maxLength: 10 })
                  .filter((s) => s.trim().length >= 4),
                airline: fc
                  .string({ minLength: 3, maxLength: 30 })
                  .filter((name) => name.trim().length >= 3),
                departure_city: fc
                  .string({ minLength: 3, maxLength: 20 })
                  .filter((name) => name.trim().length >= 3),
                arrival_city: fc
                  .string({ minLength: 3, maxLength: 20 })
                  .filter((name) => name.trim().length >= 3),
                price: fc.integer({ min: 2000, max: 3000 }),
              }),
              { minLength: 1, maxLength: 5 }
            ),
            async (bookingsData) => {
              // Clear collections
              await Booking.deleteMany({});
              await Flight.deleteMany({});
              await Wallet.deleteMany({});

              const createdBookings = [];

              // Create flights and bookings
              for (const bookingData of bookingsData) {
                // Create flight
                const flight = new Flight({
                  flight_id: bookingData.flight_id,
                  airline: bookingData.airline,
                  departure_city: bookingData.departure_city,
                  arrival_city: bookingData.arrival_city,
                  base_price: bookingData.price,
                  current_price: bookingData.price,
                  booking_attempts: [],
                });
                await flight.save();

                // Create booking via API
                const createResponse = await request(app)
                  .post("/api/bookings")
                  .send({
                    passenger_name: bookingData.passenger_name,
                    flight_id: bookingData.flight_id,
                  });

                expect(createResponse.status).toBe(201);
                createdBookings.push(createResponse.body.data.booking);
              }

              // Get booking history
              const historyResponse = await request(app).get("/api/bookings");

              expect(historyResponse.status).toBe(200);
              expect(historyResponse.body.success).toBe(true);
              expect(historyResponse.body.data).toHaveLength(
                bookingsData.length
              );

              // Verify all required fields are present for each booking
              for (const bookingInHistory of historyResponse.body.data) {
                // Required booking fields
                expect(bookingInHistory.booking_id).toBeDefined();
                expect(bookingInHistory.passenger_name).toBeDefined();
                expect(bookingInHistory.flight_id).toBeDefined();
                expect(bookingInHistory.price_paid).toBeDefined();
                expect(bookingInHistory.pnr).toBeDefined();
                expect(bookingInHistory.booking_date).toBeDefined();
                expect(bookingInHistory.status).toBeDefined();

                // Flight details should be included
                expect(bookingInHistory.flight).toBeDefined();
                expect(bookingInHistory.flight.airline).toBeDefined();
                expect(bookingInHistory.flight.departure_city).toBeDefined();
                expect(bookingInHistory.flight.arrival_city).toBeDefined();

                // Verify data types and formats
                expect(typeof bookingInHistory.booking_id).toBe("string");
                expect(typeof bookingInHistory.passenger_name).toBe("string");
                expect(typeof bookingInHistory.flight_id).toBe("string");
                expect(typeof bookingInHistory.price_paid).toBe("number");
                expect(typeof bookingInHistory.pnr).toBe("string");
                expect(bookingInHistory.pnr).toMatch(/^[A-Z0-9]{6}$/);
                expect(bookingInHistory.price_paid).toBeGreaterThan(0);

                // Verify booking date is valid
                const bookingDate = new Date(bookingInHistory.booking_date);
                expect(bookingDate).toBeInstanceOf(Date);
                expect(bookingDate.getTime()).not.toBeNaN();
              }

              // Verify pagination information is present
              expect(historyResponse.body.pagination).toBeDefined();
              expect(historyResponse.body.pagination.total_bookings).toBe(
                bookingsData.length
              );
              expect(historyResponse.body.pagination.current_page).toBe(1);
            }
          ),
          { numRuns: 10 } // Reduced runs due to API calls
        );
      });
    });

    /**
     * Property 14: Booking History Persistence
     * Tests that booking history persists across sessions and database operations.
     * Validates: Requirements 5.3, 5.5
     */
    describe("Property 14: Booking History Persistence", () => {
      test("should persist booking history across sessions and operations", async () => {
        const fc = require("fast-check");

        await fc.assert(
          fc.asyncProperty(
            fc.record({
              passenger_name: fc
                .string({ minLength: 2, maxLength: 50 })
                .filter((name) => name.trim().length >= 2),
              flight_id: fc
                .string({ minLength: 4, maxLength: 10 })
                .filter((s) => s.trim().length >= 4),
              airline: fc
                .string({ minLength: 3, maxLength: 30 })
                .filter((name) => name.trim().length >= 3),
              departure_city: fc
                .string({ minLength: 3, maxLength: 20 })
                .filter((name) => name.trim().length >= 3),
              arrival_city: fc
                .string({ minLength: 3, maxLength: 20 })
                .filter((name) => name.trim().length >= 3),
              price: fc.integer({ min: 2000, max: 3000 }),
            }),
            async (bookingData) => {
              // Clear collections
              await Booking.deleteMany({});
              await Flight.deleteMany({});
              await Wallet.deleteMany({});

              // Create flight
              const flight = new Flight({
                flight_id: bookingData.flight_id,
                airline: bookingData.airline,
                departure_city: bookingData.departure_city,
                arrival_city: bookingData.arrival_city,
                base_price: bookingData.price,
                current_price: bookingData.price,
                booking_attempts: [],
              });
              await flight.save();

              // Create booking via API
              const createResponse = await request(app)
                .post("/api/bookings")
                .send({
                  passenger_name: bookingData.passenger_name,
                  flight_id: bookingData.flight_id,
                });

              expect(createResponse.status).toBe(201);
              const originalBooking = createResponse.body.data.booking;

              // Verify booking exists in history immediately
              const immediateHistory = await request(app).get("/api/bookings");
              expect(immediateHistory.status).toBe(200);
              expect(immediateHistory.body.data).toHaveLength(1);
              expect(immediateHistory.body.data[0].booking_id).toBe(
                originalBooking.booking_id
              );

              // Simulate session restart by creating new controller instance
              // (In real scenario, this would be a server restart)
              const newBookingController =
                new (require("../../controllers/BookingController"))();

              // Verify booking still exists after "session restart"
              const persistentHistory = await request(app).get("/api/bookings");
              expect(persistentHistory.status).toBe(200);
              expect(persistentHistory.body.data).toHaveLength(1);

              const persistedBooking = persistentHistory.body.data[0];
              expect(persistedBooking.booking_id).toBe(
                originalBooking.booking_id
              );
              expect(persistedBooking.passenger_name).toBe(
                originalBooking.passenger_name
              );
              expect(persistedBooking.flight_id).toBe(
                originalBooking.flight_id
              );
              expect(persistedBooking.price_paid).toBe(
                originalBooking.price_paid
              );
              expect(persistedBooking.pnr).toBe(originalBooking.pnr);

              // Verify PDF download still works after persistence
              const pdfDownload = await request(app).get(
                `/api/bookings/${originalBooking.booking_id}/ticket`
              );
              expect(pdfDownload.status).toBe(200);
              expect(pdfDownload.headers["content-type"]).toBe(
                "application/pdf"
              );

              // Verify individual booking retrieval works
              const individualBooking = await request(app).get(
                `/api/bookings/${originalBooking.booking_id}`
              );
              expect(individualBooking.status).toBe(200);
              expect(individualBooking.body.data.booking.booking_id).toBe(
                originalBooking.booking_id
              );

              // Test persistence across multiple operations
              // Create another booking to test multi-booking persistence
              const secondBookingData = {
                passenger_name: "Test Passenger 2",
                flight_id: bookingData.flight_id, // Same flight
              };

              const secondBooking = await request(app)
                .post("/api/bookings")
                .send(secondBookingData);

              expect(secondBooking.status).toBe(201);

              // Verify both bookings persist
              const finalHistory = await request(app).get("/api/bookings");
              expect(finalHistory.status).toBe(200);
              expect(finalHistory.body.data).toHaveLength(2);

              // Verify both bookings have all required data
              const bookingIds = finalHistory.body.data.map(
                (b) => b.booking_id
              );
              expect(bookingIds).toContain(originalBooking.booking_id);
              expect(bookingIds).toContain(
                secondBooking.body.data.booking.booking_id
              );
            }
          ),
          { numRuns: 10 } // Reduced runs due to API calls
        );
      });
    });

    /**
     * Property 12: PDF Availability and Regeneration
     * For any completed booking, the PDF ticket should be immediately available for download
     * and should be regenerable for future downloads.
     * Validates: Requirements 4.4, 4.5
     */
    describe("Property 12: PDF Availability and Regeneration", () => {
      test("should make PDF available immediately and allow regeneration for any booking", async () => {
        const fc = require("fast-check");

        await fc.assert(
          fc.asyncProperty(
            // Generate random booking data
            fc.record({
              passenger_name: fc
                .string({ minLength: 2, maxLength: 50 })
                .filter((name) => name.trim().length >= 2),
              flight_id: fc
                .string({ minLength: 4, maxLength: 10 })
                .filter((s) => s.trim().length >= 4),
              airline: fc
                .string({ minLength: 3, maxLength: 30 })
                .filter((name) => name.trim().length >= 3),
              departure_city: fc
                .string({ minLength: 3, maxLength: 20 })
                .filter((name) => name.trim().length >= 3),
              arrival_city: fc
                .string({ minLength: 3, maxLength: 20 })
                .filter((name) => name.trim().length >= 3),
              price: fc.integer({ min: 2000, max: 3000 }),
            }),
            async (testData) => {
              // Clear collections
              await Booking.deleteMany({});
              await Flight.deleteMany({});
              await Wallet.deleteMany({});

              // Create test flight
              const flight = new Flight({
                flight_id: testData.flight_id,
                airline: testData.airline,
                departure_city: testData.departure_city,
                arrival_city: testData.arrival_city,
                base_price: testData.price,
                current_price: testData.price,
                booking_attempts: [],
              });
              await flight.save();

              // Create booking via API
              const createResponse = await request(app)
                .post("/api/bookings")
                .send({
                  passenger_name: testData.passenger_name,
                  flight_id: testData.flight_id,
                });

              // Verify booking creation
              expect(createResponse.status).toBe(201);
              expect(createResponse.body.success).toBe(true);
              expect(createResponse.body.data.pdf_download_url).toBeDefined();

              const bookingId = createResponse.body.data.booking.booking_id;

              // Test immediate PDF availability
              const firstDownload = await request(app).get(
                `/api/bookings/${bookingId}/ticket`
              );

              expect(firstDownload.status).toBe(200);
              expect(firstDownload.headers["content-type"]).toBe(
                "application/pdf"
              );
              expect(firstDownload.body).toBeInstanceOf(Buffer);
              expect(firstDownload.body.length).toBeGreaterThan(0);

              // Verify PDF format
              const pdfHeader = firstDownload.body.toString("ascii", 0, 4);
              expect(pdfHeader).toBe("%PDF");

              // Test PDF regeneration (download again)
              const secondDownload = await request(app).get(
                `/api/bookings/${bookingId}/ticket`
              );

              expect(secondDownload.status).toBe(200);
              expect(secondDownload.headers["content-type"]).toBe(
                "application/pdf"
              );
              expect(secondDownload.body).toBeInstanceOf(Buffer);
              expect(secondDownload.body.length).toBeGreaterThan(0);

              // Both downloads should be valid PDFs
              const secondPdfHeader = secondDownload.body.toString(
                "ascii",
                0,
                4
              );
              expect(secondPdfHeader).toBe("%PDF");

              // PDFs should have similar size (allowing for timestamp differences)
              const sizeDifference = Math.abs(
                firstDownload.body.length - secondDownload.body.length
              );
              expect(sizeDifference).toBeLessThan(100); // Allow small differences due to timestamps
            }
          ),
          { numRuns: 20 } // Reduced runs due to API calls
        );
      });
    });

    /**
     * Property 19: Input Validation Coverage
     * Tests that all invalid inputs are properly rejected with appropriate error messages.
     * Validates: Requirements 7.4
     */
    describe("Property 19: Input Validation Coverage", () => {
      test("should reject all invalid inputs with appropriate error messages", async () => {
        const fc = require("fast-check");

        await fc.assert(
          fc.asyncProperty(
            fc.oneof(
              // Test missing required fields
              fc.record({
                passenger_name: fc.constant(undefined),
                flight_id: fc.string({ minLength: 4, maxLength: 10 }),
              }),
              fc.record({
                passenger_name: fc.string({ minLength: 2, maxLength: 50 }),
                flight_id: fc.constant(undefined),
              }),
              // Test empty/whitespace passenger names
              fc.record({
                passenger_name: fc.oneof(
                  fc.constant(""),
                  fc.constant("   "),
                  fc.constant("\t\n")
                ),
                flight_id: fc.string({ minLength: 4, maxLength: 10 }),
              }),
              // Test invalid passenger name lengths
              fc.record({
                passenger_name: fc.oneof(
                  fc.string({ maxLength: 1 }), // Too short
                  fc.string({ minLength: 51, maxLength: 100 }) // Too long
                ),
                flight_id: fc.string({ minLength: 4, maxLength: 10 }),
              }),
              // Test invalid flight IDs (empty or whitespace)
              fc.record({
                passenger_name: fc.string({ minLength: 2, maxLength: 50 }),
                flight_id: fc.oneof(
                  fc.constant(""),
                  fc.constant("   "),
                  fc.constant("\t\n")
                ),
              })
            ),
            async (invalidInput) => {
              // Clear collections
              await Booking.deleteMany({});
              await Flight.deleteMany({});
              await Wallet.deleteMany({});

              // Create a valid flight for cases where flight_id is provided and valid
              if (
                invalidInput.flight_id &&
                invalidInput.flight_id.trim() &&
                invalidInput.flight_id.trim().length >= 4
              ) {
                const flight = new Flight({
                  flight_id: invalidInput.flight_id.trim(),
                  airline: "Test Airlines",
                  departure_city: "Delhi",
                  arrival_city: "Mumbai",
                  base_price: 2500,
                  current_price: 2500,
                  booking_attempts: [],
                });
                await flight.save();
              }

              // Attempt to create booking with invalid input
              const response = await request(app)
                .post("/api/bookings")
                .send(invalidInput);

              // Should return 400 Bad Request for validation errors
              expect(response.status).toBe(400);
              expect(response.body.success).toBe(false);
              expect(response.body.error).toBeDefined();
              expect(response.body.error.code).toBeDefined();
              expect(response.body.error.message).toBeDefined();

              // Verify specific error codes for different validation failures
              if (!invalidInput.passenger_name || !invalidInput.flight_id) {
                expect(response.body.error.code).toBe("INVALID_INPUT");
                expect(
                  response.body.error.details.missing_fields
                ).toBeDefined();
              } else if (
                typeof invalidInput.passenger_name === "string" &&
                invalidInput.passenger_name.trim().length === 0
              ) {
                expect(response.body.error.code).toBe("INVALID_PASSENGER_NAME");
              } else if (
                typeof invalidInput.passenger_name === "string" &&
                (invalidInput.passenger_name.trim().length < 2 ||
                  invalidInput.passenger_name.trim().length > 50)
              ) {
                expect(response.body.error.code).toBe("INVALID_PASSENGER_NAME");
              } else if (
                typeof invalidInput.flight_id === "string" &&
                invalidInput.flight_id.trim().length === 0
              ) {
                expect(response.body.error.code).toBe("INVALID_FLIGHT_ID");
              }

              // Ensure no booking was created
              const bookingCount = await Booking.countDocuments();
              expect(bookingCount).toBe(0);
            }
          ),
          { numRuns: 50 } // Run 50 test cases to cover various invalid inputs
        );
      });
    });
  });
});
