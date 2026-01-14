const request = require("supertest");
const app = require("../../server");

describe("Wallet Validation Middleware", () => {
  describe("Amount Validation", () => {
    test("should reject missing amount", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        description: "Test transaction",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Missing amount");
      expect(response.body.validation_errors).toContain(
        "amount field is required"
      );
    });

    test("should reject non-numeric amount", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: "invalid",
        description: "Test transaction",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid amount type");
      expect(response.body.validation_errors).toContain(
        "amount must be a number"
      );
    });

    test("should reject zero amount", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 0,
        description: "Test transaction",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid amount value");
      expect(response.body.validation_errors).toContain(
        "amount must be positive"
      );
    });

    test("should reject negative amount", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: -100,
        description: "Test transaction",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid amount value");
      expect(response.body.validation_errors).toContain(
        "amount must be positive"
      );
    });

    test("should reject amount exceeding maximum limit", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 150000, // Exceeds ₹1,00,000 limit
        description: "Test transaction",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Amount too large");
      expect(response.body.validation_errors).toContain(
        "amount exceeds maximum limit"
      );
      expect(response.body.data.maximum_allowed).toBe(100000);
    });

    test("should reject amount below minimum limit", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 0.5, // Below ₹1 minimum
        description: "Test transaction",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Amount too small");
      expect(response.body.validation_errors).toContain(
        "amount below minimum limit"
      );
      expect(response.body.data.minimum_required).toBe(1);
    });

    test("should accept valid amount", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "Valid test transaction",
      });

      // Should pass validation and reach the controller
      // (might fail at controller level due to insufficient balance, but that's expected)
      expect(response.status).not.toBe(400);
    });
  });

  describe("Description Validation", () => {
    test("should reject missing description", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Missing description");
      expect(response.body.validation_errors).toContain(
        "description field is required"
      );
    });

    test("should reject non-string description", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: 12345,
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid description type");
      expect(response.body.validation_errors).toContain(
        "description must be a string"
      );
    });

    test("should reject empty description", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Empty description");
      expect(response.body.validation_errors).toContain(
        "description cannot be empty"
      );
    });

    test("should reject whitespace-only description", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "   ",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Empty description");
      expect(response.body.validation_errors).toContain(
        "description cannot be empty"
      );
    });

    test("should reject description too short", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "Hi", // Only 2 characters
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Description too short");
      expect(response.body.validation_errors).toContain(
        "description too short"
      );
      expect(response.body.data.minimum_required).toBe(3);
    });

    test("should reject description too long", async () => {
      const longDescription = "A".repeat(201); // 201 characters
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: longDescription,
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Description too long");
      expect(response.body.validation_errors).toContain("description too long");
      expect(response.body.data.maximum_allowed).toBe(200);
    });

    test("should accept valid description", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "Valid flight booking payment",
      });

      // Should pass validation and reach the controller
      expect(response.status).not.toBe(400);
    });
  });

  describe("Booking ID Validation", () => {
    test("should accept missing booking_id (optional field)", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "Test transaction without booking ID",
      });

      // Should pass validation (booking_id is optional)
      expect(response.status).not.toBe(400);
    });

    test("should reject non-string booking_id", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "Test transaction",
        booking_id: 12345,
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid booking_id type");
      expect(response.body.validation_errors).toContain(
        "booking_id must be a string"
      );
    });

    test("should reject booking_id with invalid characters", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "Test transaction",
        booking_id: "BOOKING@123!", // Contains invalid characters
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid booking_id format");
      expect(response.body.validation_errors).toContain(
        "booking_id format invalid"
      );
    });

    test("should reject booking_id too short", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "Test transaction",
        booking_id: "AB", // Only 2 characters
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid booking_id length");
      expect(response.body.data.minimum_required).toBe(3);
    });

    test("should reject booking_id too long", async () => {
      const longBookingId = "A".repeat(51); // 51 characters
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "Test transaction",
        booking_id: longBookingId,
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid booking_id length");
      expect(response.body.data.maximum_allowed).toBe(50);
    });

    test("should accept valid booking_id", async () => {
      const response = await request(app).post("/api/wallet/deduct").send({
        amount: 2500,
        description: "Test transaction",
        booking_id: "BOOKING_123-ABC",
      });

      // Should pass validation
      expect(response.status).not.toBe(400);
    });
  });

  describe("Pagination Validation", () => {
    test("should reject invalid page parameter", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions?page=0"
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid page parameter");
      expect(response.body.validation_errors).toContain("page must be >= 1");
    });

    test("should reject page parameter too large", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions?page=1001"
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Page parameter too large");
      expect(response.body.data.maximum_allowed).toBe(1000);
    });

    test("should reject invalid limit parameter", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions?limit=0"
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid limit parameter");
      expect(response.body.validation_errors).toContain("limit must be >= 1");
    });

    test("should reject limit parameter too large", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions?limit=101"
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Limit parameter too large");
      expect(response.body.data.maximum_allowed).toBe(100);
    });

    test("should accept valid pagination parameters", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions?page=1&limit=10"
      );

      // Should pass validation
      expect(response.status).not.toBe(400);
    });
  });

  describe("Transaction Type Validation", () => {
    test("should reject invalid transaction type", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions?type=invalid"
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid transaction type");
      expect(response.body.data.valid_types).toEqual(["debit", "credit"]);
    });

    test("should accept valid transaction types", async () => {
      const debitResponse = await request(app).get(
        "/api/wallet/transactions?type=debit"
      );
      const creditResponse = await request(app).get(
        "/api/wallet/transactions?type=credit"
      );

      // Should pass validation
      expect(debitResponse.status).not.toBe(400);
      expect(creditResponse.status).not.toBe(400);
    });
  });

  describe("Count Validation", () => {
    test("should reject invalid count parameter", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions/recent?count=0"
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid count parameter");
      expect(response.body.validation_errors).toContain("count must be >= 1");
    });

    test("should reject count parameter too large", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions/recent?count=51"
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Count parameter too large");
      expect(response.body.data.maximum_allowed).toBe(50);
    });

    test("should accept valid count parameter", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions/recent?count=10"
      );

      // Should pass validation
      expect(response.status).not.toBe(400);
    });
  });
});
