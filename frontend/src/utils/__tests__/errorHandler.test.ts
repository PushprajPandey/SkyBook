import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { formatErrorForUser } from "../errorHandler";

describe("Error Handler", () => {
  /**
   * Property 18: Error Message Completeness
   * Tests that insufficient balance errors include both current balance and required amount.
   * Validates: Requirements 7.1
   */
  describe("Property 18: Error Message Completeness", () => {
    it("should include both current balance and required amount in insufficient balance errors", async () => {
      await fc.assert(
        fc.property(
          fc.record({
            currentBalance: fc.integer({ min: 0, max: 100000 }),
            requiredAmount: fc.integer({ min: 1000, max: 50000 }),
          }),
          (testData) => {
            // Only test cases where balance is insufficient
            if (testData.currentBalance >= testData.requiredAmount) {
              return; // Skip this test case
            }

            // Create a mock ApiError object that represents an insufficient balance error
            const mockApiError = {
              code: "INSUFFICIENT_BALANCE",
              message: `Insufficient wallet balance. Required: ₹${testData.requiredAmount.toLocaleString(
                "en-IN"
              )}, Available: ₹${testData.currentBalance.toLocaleString(
                "en-IN"
              )}`,
              details: {
                required_amount: testData.requiredAmount,
                available_balance: testData.currentBalance,
              },
            };

            // Format the error for user display
            const formattedError = formatErrorForUser(mockApiError);

            // Verify error message contains both amounts
            const containsRequiredAmount =
              formattedError.includes(testData.requiredAmount.toString()) ||
              formattedError.includes(
                `₹${testData.requiredAmount.toLocaleString("en-IN")}`
              );
            const containsAvailableAmount =
              formattedError.includes(testData.currentBalance.toString()) ||
              formattedError.includes(
                `₹${testData.currentBalance.toLocaleString("en-IN")}`
              );

            expect(containsRequiredAmount).toBe(true);
            expect(containsAvailableAmount).toBe(true);

            // Should contain key terms indicating insufficient balance
            const lowerMessage = formattedError.toLowerCase();
            expect(
              lowerMessage.includes("insufficient") ||
                lowerMessage.includes("balance") ||
                lowerMessage.includes("required") ||
                lowerMessage.includes("available")
            ).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it("should provide specific error messages for different error types", async () => {
      await fc.assert(
        fc.property(
          fc.record({
            errorType: fc.constantFrom(
              "INVALID_INPUT",
              "FLIGHT_NOT_FOUND",
              "BOOKING_FAILED",
              "NETWORK_ERROR"
            ),
            errorMessage: fc.string({ minLength: 10, maxLength: 200 }),
          }),
          (testData) => {
            // Create a mock ApiError object
            const mockApiError = {
              code: testData.errorType,
              message: testData.errorMessage,
              details: {},
            };

            // Format the error for user display
            const formattedError = formatErrorForUser(mockApiError);

            // Error message should not be empty
            expect(formattedError.length).toBeGreaterThan(0);

            // Error message should be informative based on error type
            switch (testData.errorType) {
              case "NETWORK_ERROR":
                expect(formattedError.toLowerCase()).toContain("connect");
                break;
              case "FLIGHT_NOT_FOUND":
                expect(formattedError.toLowerCase()).toContain("flight");
                break;
              case "INVALID_INPUT":
                // Should contain the original message or be informative
                expect(
                  formattedError.includes(testData.errorMessage) ||
                    formattedError.toLowerCase().includes("invalid")
                ).toBe(true);
                break;
              default:
                // Should contain the original error message
                expect(formattedError.includes(testData.errorMessage)).toBe(
                  true
                );
                break;
            }
          }
        ),
        { numRuns: 50 }
      );
    });

    it("should handle edge cases gracefully", async () => {
      await fc.assert(
        fc.property(
          fc.oneof(
            fc.constant(null),
            fc.constant(undefined),
            fc.constant({}),
            fc.record({
              message: fc.string(),
            }),
            fc.record({
              code: fc.string(),
              message: fc.string(),
            })
          ),
          (errorInput) => {
            // Should not throw when formatting any error input
            expect(() => {
              const result = formatErrorForUser(errorInput);
              // Result should always be a non-empty string
              expect(typeof result).toBe("string");
              expect(result.length).toBeGreaterThan(0);
            }).not.toThrow();
          }
        ),
        { numRuns: 30 }
      );
    });
  });
});
