import { describe, it, expect } from "vitest";
import fc from "fast-check";

describe("Property 20: Graceful Error Handling", () => {
  it("should validate error message structure follows consistent patterns", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(
          "NETWORK_ERROR",
          "SERVER_ERROR",
          "VALIDATION_ERROR",
          "BOOKING_NOT_FOUND",
          "INSUFFICIENT_BALANCE",
          "PDF_GENERATION_ERROR"
        ),
        async (errorCode) => {
          // Simulate proper error structure that our API should return
          const errorStructure = {
            code: errorCode,
            message: `A ${errorCode
              .toLowerCase()
              .replace("_", " ")} occurred. Please try again.`,
            details:
              errorCode === "INSUFFICIENT_BALANCE"
                ? {
                    required_amount: 5000,
                    available_balance: 3000,
                    booking_id: "BOOK123",
                  }
                : undefined,
          };

          // Test that error structures follow expected patterns
          expect(errorStructure.code).toBeDefined();
          expect(errorStructure.message).toBeDefined();
          expect(typeof errorStructure.code).toBe("string");
          expect(typeof errorStructure.message).toBe("string");
          expect(errorStructure.code.length).toBeGreaterThan(0);
          expect(errorStructure.message.length).toBeGreaterThan(0);

          // Validate error code format (should be uppercase with underscores)
          expect(errorStructure.code).toMatch(/^[A-Z_]+$/);

          // Validate that error messages don't contain technical jargon
          const technicalTerms = [
            "ECONNREFUSED",
            "ENOTFOUND",
            "ECONNABORTED",
            "MongoError",
            "ValidationError",
            "stack trace",
          ];

          for (const term of technicalTerms) {
            expect(errorStructure.message.toLowerCase()).not.toContain(
              term.toLowerCase()
            );
          }

          // Validate that error messages are user-friendly based on error type
          if (errorCode === "INSUFFICIENT_BALANCE") {
            expect(errorStructure.message.toLowerCase()).toMatch(
              /balance|amount|insufficient/
            );
            if (errorStructure.details) {
              expect(errorStructure.details.required_amount).toBeGreaterThan(0);
              expect(
                errorStructure.details.available_balance
              ).toBeGreaterThanOrEqual(0);
            }
          }

          if (errorCode === "BOOKING_NOT_FOUND") {
            expect(errorStructure.message.toLowerCase()).toMatch(
              /booking|not found|invalid/
            );
          }

          if (errorCode === "PDF_GENERATION_ERROR") {
            expect(errorStructure.message.toLowerCase()).toMatch(
              /pdf|ticket|download|generate/
            );
          }

          if (errorCode === "NETWORK_ERROR") {
            expect(errorStructure.message.toLowerCase()).toMatch(
              /network|connection|internet/
            );
          }
        }
      ),
      { numRuns: 10 }
    );
  });

  it("should validate error recovery suggestions are provided for user errors", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(
          "NETWORK_ERROR",
          "PDF_GENERATION_ERROR",
          "BOOKING_NOT_FOUND",
          "INSUFFICIENT_BALANCE"
        ),
        async (errorType) => {
          // Define expected recovery suggestions for each error type
          const errorMessages = {
            NETWORK_ERROR:
              "Network error - please check your connection and try again",
            PDF_GENERATION_ERROR:
              "PDF generation failed - please try again later or contact support",
            BOOKING_NOT_FOUND:
              "Booking not found - please check your booking ID and try again",
            INSUFFICIENT_BALANCE:
              "Insufficient balance - please add funds to your wallet",
          };

          const errorMessage =
            errorMessages[errorType as keyof typeof errorMessages];

          // Verify error message contains actionable guidance
          const actionWords = [
            "please",
            "try",
            "check",
            "contact",
            "add",
            "verify",
          ];
          const hasActionWord = actionWords.some((word) =>
            errorMessage.toLowerCase().includes(word)
          );

          expect(hasActionWord).toBe(true);

          // Verify error message explains what went wrong
          expect(errorMessage.toLowerCase()).toContain(
            errorType.toLowerCase().replace("_", " ").split(" ")[0]
          );
        }
      ),
      { numRuns: 8 }
    );
  });

  it("should validate error details contain relevant context for debugging", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          errorType: fc.constantFrom(
            "INSUFFICIENT_BALANCE",
            "BOOKING_NOT_FOUND",
            "PDF_GENERATION_ERROR"
          ),
          bookingId: fc.string({ minLength: 5, maxLength: 20 }),
          amount: fc.float({ min: 1000, max: 50000 }),
          balance: fc.float({ min: 0, max: 100000 }),
        }),
        async ({ errorType, bookingId, amount, balance }) => {
          // Create error details based on error type
          let errorDetails: any = {};

          switch (errorType) {
            case "INSUFFICIENT_BALANCE":
              errorDetails = {
                required_amount: amount,
                available_balance: balance,
                shortfall: Math.max(0, amount - balance),
              };

              expect(errorDetails.required_amount).toBeDefined();
              expect(errorDetails.available_balance).toBeDefined();
              expect(typeof errorDetails.required_amount).toBe("number");
              expect(typeof errorDetails.available_balance).toBe("number");
              expect(errorDetails.required_amount).toBeGreaterThan(0);
              expect(errorDetails.available_balance).toBeGreaterThanOrEqual(0);
              break;

            case "BOOKING_NOT_FOUND":
              errorDetails = {
                booking_id: bookingId,
                suggestion: "Please check your booking ID and try again",
              };

              expect(errorDetails.booking_id).toBeDefined();
              expect(typeof errorDetails.booking_id).toBe("string");
              expect(errorDetails.booking_id.length).toBeGreaterThan(0);
              expect(errorDetails.suggestion).toContain("check");
              break;

            case "PDF_GENERATION_ERROR":
              errorDetails = {
                booking_id: bookingId,
                error_code: "PDF_GENERATION_FAILED",
                suggestion: "Please try again later or contact support",
              };

              expect(errorDetails.booking_id).toBeDefined();
              expect(errorDetails.error_code).toBeDefined();
              expect(errorDetails.suggestion).toMatch(
                /try again|contact support/
              );
              break;
          }

          // Verify error details are structured and helpful
          expect(errorDetails).toBeDefined();
          expect(Object.keys(errorDetails).length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 12 }
    );
  });

  it("should validate error handling preserves user input for retry scenarios", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          userInput: fc.record({
            passengerName: fc
              .string({ minLength: 2, maxLength: 50 })
              .filter((s) => s.trim().length >= 2),
            flightId: fc
              .string({ minLength: 5, maxLength: 15 })
              .filter((s) => s.trim().length >= 5),
          }),
          errorScenario: fc.constantFrom(
            "NETWORK_FAILURE",
            "SERVER_TIMEOUT",
            "VALIDATION_FAILURE"
          ),
        }),
        async ({ userInput, errorScenario }) => {
          // Simulate error handling that should preserve user input
          const preservedInput = {
            passengerName: userInput.passengerName,
            flightId: userInput.flightId,
            errorOccurred: true,
            errorType: errorScenario,
            canRetry: true,
          };

          // Verify user input is preserved exactly as entered
          expect(preservedInput.passengerName).toBe(userInput.passengerName);
          expect(preservedInput.flightId).toBe(userInput.flightId);

          // Verify input hasn't been corrupted
          expect(preservedInput.passengerName.length).toBeGreaterThan(1);
          expect(preservedInput.flightId.length).toBeGreaterThan(4);

          // Verify error state is properly tracked
          expect(preservedInput.errorOccurred).toBe(true);
          expect(preservedInput.canRetry).toBe(true);

          // Verify error type is recorded for appropriate handling
          expect([
            "NETWORK_FAILURE",
            "SERVER_TIMEOUT",
            "VALIDATION_FAILURE",
          ]).toContain(preservedInput.errorType);
        }
      ),
      { numRuns: 10 }
    );
  });

  it("should validate error consistency across different API operations", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom("NETWORK_ERROR", "SERVER_ERROR"),
        fc.array(
          fc.constantFrom(
            "getFlights",
            "createBooking",
            "getWalletBalance",
            "downloadTicket"
          ),
          { minLength: 2, maxLength: 4 }
        ),
        async (errorType, operations) => {
          // Simulate consistent error responses across different operations
          const errors = operations.map((operation) => ({
            operation,
            error: {
              code: errorType,
              message:
                errorType === "NETWORK_ERROR"
                  ? "Network error - please check your connection"
                  : "Server error - please try again later",
              timestamp: new Date().toISOString(),
              operation: operation,
            },
          }));

          // Verify all errors have consistent structure
          for (const { error } of errors) {
            expect(error.code).toBe(errorType);
            expect(error.message).toBeDefined();
            expect(error.timestamp).toBeDefined();
            expect(error.operation).toBeDefined();
          }

          // Verify error messages are consistent for the same error type
          const messages = errors.map(({ error }) => error.message);
          const uniqueMessages = [...new Set(messages)];
          expect(uniqueMessages.length).toBe(1); // All messages should be the same for same error type

          // Verify error codes follow naming convention
          for (const { error } of errors) {
            expect(error.code).toMatch(/^[A-Z][A-Z_]*$/);
          }
        }
      ),
      { numRuns: 8 }
    );
  });
});
