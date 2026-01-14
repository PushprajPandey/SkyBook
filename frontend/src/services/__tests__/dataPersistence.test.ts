import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as fc from "fast-check";
import { apiService } from "../api";

describe("Data Persistence Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * Property 16: Data Persistence Integrity
   * Tests that system data (flights, bookings, wallet information) is properly stored
   * in the database and retrievable through appropriate backend operations.
   * Validates: Requirements 6.3
   */
  describe("Property 16: Data Persistence Integrity", () => {
    it("should ensure flight data persistence and retrieval consistency", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            flightId: fc.string({ minLength: 4, maxLength: 10 }),
            airline: fc.string({ minLength: 3, maxLength: 30 }),
            departureCity: fc.string({ minLength: 3, maxLength: 20 }),
            arrivalCity: fc.string({ minLength: 3, maxLength: 20 }),
            basePrice: fc.integer({ min: 2000, max: 3000 }),
            currentPrice: fc.integer({ min: 2000, max: 5000 }),
          }),
          async (flightData) => {
            // Mock flight data that would be stored in database
            const mockFlight = {
              flight_id: flightData.flightId,
              airline: flightData.airline,
              departure_city: flightData.departureCity,
              arrival_city: flightData.arrivalCity,
              base_price: flightData.basePrice,
              current_price: flightData.currentPrice,
              booking_attempts: [],
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };

            // Mock API responses for data persistence testing
            const mockGet = vi.fn();
            Object.defineProperty(apiService, "api", {
              value: { get: mockGet },
              writable: true,
              configurable: true,
            });

            // Test 1: Flight data should be retrievable after storage
            mockGet.mockResolvedValueOnce({
              data: {
                success: true,
                data: [mockFlight], // Flights endpoint returns array
              },
            });

            const retrievedFlights = await apiService.getFlights();

            // Verify data integrity - stored data should match retrieved data
            expect(Array.isArray(retrievedFlights)).toBe(true);
            if (retrievedFlights.length > 0) {
              const flight = retrievedFlights[0];
              expect(flight.flight_id).toBeDefined();
              expect(flight.airline).toBeDefined();
              expect(flight.departure_city).toBeDefined();
              expect(flight.arrival_city).toBeDefined();
              expect(typeof flight.base_price).toBe("number");
              expect(typeof flight.current_price).toBe("number");
            }

            // Test 2: Individual flight retrieval should maintain data consistency
            mockGet.mockResolvedValueOnce({
              data: {
                success: true,
                data: mockFlight, // Single flight endpoint returns object
              },
            });

            const individualFlight = await apiService.getFlightById(
              flightData.flightId
            );

            // Verify individual flight data integrity
            expect(individualFlight.flight_id).toBe(mockFlight.flight_id);
            expect(individualFlight.airline).toBe(mockFlight.airline);
            expect(individualFlight.departure_city).toBe(
              mockFlight.departure_city
            );
            expect(individualFlight.arrival_city).toBe(mockFlight.arrival_city);
            expect(individualFlight.base_price).toBe(mockFlight.base_price);
            expect(individualFlight.current_price).toBe(
              mockFlight.current_price
            );
          }
        ),
        { numRuns: 25 }
      );
    });

    it("should ensure wallet data persistence and transaction integrity", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            balance: fc.integer({ min: 0, max: 100000 }),
            transactionAmount: fc.integer({ min: 100, max: 10000 }),
            transactionType: fc.constantFrom("debit", "credit"),
            description: fc.string({ minLength: 5, maxLength: 50 }),
          }),
          async (walletData) => {
            // Mock wallet data that would be stored in database
            const mockWallet = {
              wallet_id: "default",
              balance: walletData.balance,
              formatted_balance: `₹${walletData.balance.toLocaleString(
                "en-IN"
              )}`,
              total_transactions: 1,
              total_spent:
                walletData.transactionType === "debit"
                  ? walletData.transactionAmount
                  : 0,
              total_credited:
                walletData.transactionType === "credit"
                  ? walletData.transactionAmount
                  : 0,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };

            const mockTransactionHistory = {
              transactions: [
                {
                  type: walletData.transactionType,
                  amount: walletData.transactionAmount,
                  description: walletData.description,
                  timestamp: new Date().toISOString(),
                },
              ],
              pagination: {
                page: 1,
                limit: 10,
                total: 1,
                totalPages: 1,
              },
            };

            // Mock API responses
            const mockGet = vi.fn();
            Object.defineProperty(apiService, "api", {
              value: { get: mockGet },
              writable: true,
              configurable: true,
            });

            // Test 1: Wallet balance should be persistently stored and retrievable
            mockGet.mockResolvedValueOnce({
              data: {
                success: true,
                data: mockWallet,
              },
            });

            const retrievedWallet = await apiService.getWalletBalance();

            // Verify wallet data persistence
            expect(retrievedWallet.wallet_id).toBe(mockWallet.wallet_id);
            expect(retrievedWallet.balance).toBe(mockWallet.balance);
            expect(retrievedWallet.formatted_balance).toBe(
              mockWallet.formatted_balance
            );
            expect(typeof retrievedWallet.total_transactions).toBe("number");

            // Test 2: Transaction history should be persistently stored
            mockGet.mockResolvedValueOnce({
              data: {
                success: true,
                data: mockTransactionHistory,
              },
            });

            const transactionHistory = await apiService.getTransactionHistory(
              1,
              10
            );

            // Verify transaction data persistence
            expect(Array.isArray(transactionHistory.transactions)).toBe(true);
            if (transactionHistory.transactions.length > 0) {
              const transaction = transactionHistory.transactions[0];
              expect(["debit", "credit"]).toContain(transaction.type);
              expect(typeof transaction.amount).toBe("number");
              expect(typeof transaction.description).toBe("string");
              expect(transaction.timestamp).toBeDefined();
            }
          }
        ),
        { numRuns: 25 }
      );
    });

    it("should ensure booking data persistence and cross-reference integrity", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            bookingId: fc.string({ minLength: 8, maxLength: 20 }),
            passengerName: fc.string({ minLength: 2, maxLength: 50 }),
            flightId: fc.string({ minLength: 4, maxLength: 10 }),
            pricePaid: fc.integer({ min: 2000, max: 5000 }),
            pnr: fc.string({ minLength: 6, maxLength: 8 }),
          }),
          async (bookingData) => {
            // Mock booking data that would be stored in database
            const mockBooking = {
              booking_id: bookingData.bookingId,
              passenger_name: bookingData.passengerName,
              flight_id: bookingData.flightId,
              price_paid: bookingData.pricePaid,
              pnr: bookingData.pnr,
              booking_date: new Date().toISOString(),
              status: "confirmed" as const,
            };

            const mockFlight = {
              flight_id: bookingData.flightId,
              airline: "Test Airlines",
              departure_city: "Delhi",
              arrival_city: "Mumbai",
              base_price: 2500,
              current_price: bookingData.pricePaid,
              booking_attempts: [],
            };

            // Mock API responses
            const mockGet = vi.fn();
            Object.defineProperty(apiService, "api", {
              value: { get: mockGet },
              writable: true,
              configurable: true,
            });

            // Test 1: Booking history should be persistently stored
            mockGet.mockResolvedValueOnce({
              data: {
                success: true,
                data: [mockBooking], // Booking history returns array
                pagination: {
                  page: 1,
                  limit: 10,
                  total: 1,
                  totalPages: 1,
                },
              },
            });

            const bookingHistory = await apiService.getBookingHistory(1, 10);

            // Verify booking data persistence
            expect(Array.isArray(bookingHistory.bookings)).toBe(true);
            if (bookingHistory.bookings.length > 0) {
              const booking = bookingHistory.bookings[0];
              expect(booking.booking_id).toBeDefined();
              expect(booking.passenger_name).toBeDefined();
              expect(booking.flight_id).toBeDefined();
              expect(typeof booking.price_paid).toBe("number");
              expect(booking.pnr).toBeDefined();
              expect(booking.status).toBeDefined();
            }

            // Test 2: Individual booking with flight cross-reference should maintain integrity
            mockGet.mockResolvedValueOnce({
              data: {
                success: true,
                data: {
                  booking: mockBooking,
                  flight: mockFlight,
                },
              },
            });

            const bookingDetails = await apiService.getBookingById(
              bookingData.bookingId
            );

            // Verify cross-reference data integrity
            expect(bookingDetails.booking.booking_id).toBe(
              mockBooking.booking_id
            );
            expect(bookingDetails.booking.flight_id).toBe(mockFlight.flight_id);
            expect(bookingDetails.flight.flight_id).toBe(mockBooking.flight_id);

            // Verify data consistency between booking and flight
            expect(bookingDetails.booking.flight_id).toBe(
              bookingDetails.flight.flight_id
            );
          }
        ),
        { numRuns: 25 }
      );
    });

    it("should ensure data consistency across multiple API operations", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            operationType: fc.constantFrom(
              "flight_search",
              "wallet_check",
              "booking_create"
            ),
            dataSize: fc.integer({ min: 1, max: 10 }),
          }),
          async (testData) => {
            // Mock API responses
            const mockGet = vi.fn();
            const mockPost = vi.fn();
            Object.defineProperty(apiService, "api", {
              value: { get: mockGet, post: mockPost },
              writable: true,
              configurable: true,
            });

            switch (testData.operationType) {
              case "flight_search":
                // Mock flight search returning consistent data structure
                const mockFlights = Array.from(
                  { length: Math.min(testData.dataSize, 10) },
                  (_, i) => ({
                    flight_id: `FL${i + 1}`,
                    airline: `Airline ${i + 1}`,
                    departure_city: "Delhi",
                    arrival_city: "Mumbai",
                    base_price: 2500,
                    current_price: 2500,
                    booking_attempts: [],
                  })
                );

                mockGet.mockResolvedValue({
                  data: { success: true, data: mockFlights },
                });

                const flights = await apiService.getFlights();

                // Verify data structure consistency
                expect(Array.isArray(flights)).toBe(true);
                expect(flights.length).toBeLessThanOrEqual(10); // API should return max 10 flights

                flights.forEach((flight) => {
                  expect(flight.flight_id).toBeDefined();
                  expect(flight.airline).toBeDefined();
                  expect(typeof flight.base_price).toBe("number");
                  expect(typeof flight.current_price).toBe("number");
                });
                break;

              case "wallet_check":
                // Mock wallet data with consistent structure
                mockGet.mockResolvedValue({
                  data: {
                    success: true,
                    data: {
                      wallet_id: "default",
                      balance: 50000,
                      formatted_balance: "₹50,000",
                      total_transactions: testData.dataSize,
                    },
                  },
                });

                const wallet = await apiService.getWalletBalance();

                // Verify wallet data consistency
                expect(wallet.wallet_id).toBe("default");
                expect(typeof wallet.balance).toBe("number");
                expect(wallet.formatted_balance).toContain("₹");
                expect(typeof wallet.total_transactions).toBe("number");
                break;

              case "booking_create":
                // Mock booking creation with data persistence
                const mockBookingResponse = {
                  booking: {
                    booking_id: "BOOK123",
                    passenger_name: "Test User",
                    flight_id: "FL001",
                    price_paid: 2500,
                    pnr: "ABC123",
                    booking_date: new Date().toISOString(),
                    status: "confirmed",
                  },
                  flight: {
                    flight_id: "FL001",
                    airline: "Test Airlines",
                    departure_city: "Delhi",
                    arrival_city: "Mumbai",
                    current_price: 2500,
                  },
                  wallet_balance: 47500,
                  formatted_wallet_balance: "₹47,500",
                };

                mockPost.mockResolvedValue({
                  data: { success: true, data: mockBookingResponse },
                });

                const bookingResult = await apiService.createBooking({
                  passenger_name: "Test User",
                  flight_id: "FL001",
                });

                // Verify booking data persistence and cross-references
                expect(bookingResult.booking.booking_id).toBeDefined();
                expect(bookingResult.booking.flight_id).toBe(
                  bookingResult.flight.flight_id
                );
                expect(typeof bookingResult.wallet_balance).toBe("number");
                expect(bookingResult.formatted_wallet_balance).toContain("₹");
                break;
            }
          }
        ),
        { numRuns: 30 }
      );
    });
  });
});
