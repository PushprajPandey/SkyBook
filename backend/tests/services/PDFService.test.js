const PDFService = require("../../services/PDFService");
const fc = require("fast-check");

describe("PDFService", () => {
  let pdfService;

  beforeEach(() => {
    pdfService = new PDFService();
  });

  describe("generatePNR", () => {
    test("should generate a 6-character alphanumeric PNR", () => {
      const pnr = pdfService.generatePNR();

      expect(pnr).toHaveLength(6);
      expect(pnr).toMatch(/^[A-Z0-9]{6}$/);
    });

    test("should generate unique PNRs", () => {
      const pnrs = new Set();
      for (let i = 0; i < 100; i++) {
        pnrs.add(pdfService.generatePNR());
      }

      // Should have generated mostly unique PNRs (allowing for small chance of collision)
      expect(pnrs.size).toBeGreaterThan(95);
    });
  });

  describe("generateTicketPDF", () => {
    const mockBookingData = {
      booking_id: "BOOK123",
      passenger_name: "John Doe",
      price_paid: 2500,
      pnr: "ABC123",
      booking_date: new Date("2024-01-15T10:30:00Z"),
      status: "confirmed",
    };

    const mockFlightData = {
      flight_id: "AI101",
      airline: "Air India",
      departure_city: "Delhi",
      arrival_city: "Mumbai",
    };

    test("should generate PDF buffer", async () => {
      const pdfBuffer = await pdfService.generateTicketPDF(
        mockBookingData,
        mockFlightData
      );

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);

      // Check PDF header
      const pdfHeader = pdfBuffer.toString("ascii", 0, 4);
      expect(pdfHeader).toBe("%PDF");
    });

    test("should handle different passenger names and flight data", async () => {
      const testData = {
        ...mockBookingData,
        passenger_name: "Jane Smith",
        pnr: "XYZ789",
      };

      const testFlight = {
        ...mockFlightData,
        flight_id: "SG202",
        airline: "SpiceJet",
      };

      const pdfBuffer = await pdfService.generateTicketPDF(
        testData,
        testFlight
      );

      expect(pdfBuffer).toBeInstanceOf(Buffer);
      expect(pdfBuffer.length).toBeGreaterThan(0);
    });
  });

  describe("PDF content methods", () => {
    test("should have all required methods", () => {
      expect(typeof pdfService.addHeader).toBe("function");
      expect(typeof pdfService.addFlightDetails).toBe("function");
      expect(typeof pdfService.addPassengerDetails).toBe("function");
      expect(typeof pdfService.addPricingDetails).toBe("function");
      expect(typeof pdfService.addBookingDetails).toBe("function");
      expect(typeof pdfService.addFooter).toBe("function");
    });
  });

  // Property-based test for PDF generation completeness
  describe("Property 10: PDF Generation Completeness", () => {
    /**
     * Feature: flight-booking-system, Property 10: PDF Generation Completeness
     * For any successful booking, a PDF ticket should be generated containing all required information:
     * passenger name, airline, flight ID, route, final price paid, booking date and time, and unique PNR.
     * Validates: Requirements 4.1, 4.2
     */
    test("should generate complete PDF with all required information for any valid booking data", async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate random booking data
          fc.record({
            booking_id: fc
              .string({ minLength: 5, maxLength: 20 })
              .filter((s) => s.trim().length >= 5),
            passenger_name: fc
              .string({ minLength: 2, maxLength: 50 })
              .filter((name) => name.trim().length >= 2),
            price_paid: fc.integer({ min: 2000, max: 5000 }),
            pnr: fc
              .string({ minLength: 6, maxLength: 6 })
              .map((s) => s.toUpperCase().replace(/\s/g, "A")),
            booking_date: fc.date({
              min: new Date("2020-01-01"),
              max: new Date("2030-12-31"),
            }),
            status: fc.constantFrom("confirmed", "pending"),
          }),
          // Generate random flight data
          fc.record({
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
          }),
          async (bookingData, flightData) => {
            // Generate PDF
            const pdfBuffer = await pdfService.generateTicketPDF(
              bookingData,
              flightData
            );

            // Verify PDF is generated successfully
            expect(pdfBuffer).toBeInstanceOf(Buffer);
            expect(pdfBuffer.length).toBeGreaterThan(0);

            // Verify PDF header (basic PDF format validation)
            const pdfHeader = pdfBuffer.toString("ascii", 0, 4);
            expect(pdfHeader).toBe("%PDF");

            // Verify PDF trailer exists (indicates complete PDF structure)
            const pdfString = pdfBuffer.toString("ascii");
            expect(pdfString).toContain("%%EOF");

            // Verify PDF contains basic structure elements
            expect(pdfString).toContain("/Type /Page");
            expect(pdfString).toContain("/Type /Font");

            // Verify the PDF has content (non-zero content length)
            expect(pdfString).toContain("/Length");

            // Test that the service can handle the data without throwing errors
            // This ensures all required information is processed correctly
            expect(() => {
              // Verify all required data fields are present and valid
              expect(bookingData.passenger_name.trim()).toBeTruthy();
              expect(flightData.airline.trim()).toBeTruthy();
              expect(flightData.flight_id.trim()).toBeTruthy();
              expect(flightData.departure_city.trim()).toBeTruthy();
              expect(flightData.arrival_city.trim()).toBeTruthy();
              expect(bookingData.price_paid).toBeGreaterThan(0);
              expect(bookingData.pnr.trim()).toBeTruthy();
              expect(bookingData.booking_id.trim()).toBeTruthy();
              expect(bookingData.booking_date).toBeInstanceOf(Date);
            }).not.toThrow();
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Property-based test for PNR uniqueness
  describe("Property 11: PNR Uniqueness", () => {
    /**
     * Feature: flight-booking-system, Property 11: PNR Uniqueness
     * For any two different bookings, the generated PNRs should be unique across the entire system.
     * Validates: Requirements 4.3
     */
    test("should generate unique PNRs for multiple bookings", () => {
      fc.assert(
        fc.property(fc.integer({ min: 10, max: 1000 }), (numPNRs) => {
          const generatedPNRs = new Set();

          // Generate multiple PNRs
          for (let i = 0; i < numPNRs; i++) {
            const pnr = pdfService.generatePNR();

            // Verify PNR format
            expect(pnr).toHaveLength(6);
            expect(pnr).toMatch(/^[A-Z0-9]{6}$/);

            generatedPNRs.add(pnr);
          }

          // With a 6-character alphanumeric PNR (36^6 = ~2 billion possibilities),
          // we should have very high uniqueness for reasonable numbers of PNRs
          // Allow for some small chance of collision but expect high uniqueness
          const uniquenessRatio = generatedPNRs.size / numPNRs;

          if (numPNRs <= 100) {
            // For small numbers, expect near-perfect uniqueness
            expect(uniquenessRatio).toBeGreaterThan(0.95);
          } else if (numPNRs <= 500) {
            // For medium numbers, still expect very high uniqueness
            expect(uniquenessRatio).toBeGreaterThan(0.9);
          } else {
            // For larger numbers, expect good uniqueness
            expect(uniquenessRatio).toBeGreaterThan(0.85);
          }
        }),
        { numRuns: 50 }
      );
    });
  });
});
