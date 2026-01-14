const request = require("supertest");
const app = require("../../server");
const Wallet = require("../../models/Wallet");

describe("WalletController", () => {
  beforeEach(async () => {
    // Reset wallet to default state before each test
    await Wallet.resetDefaultWallet();
  });

  describe("GET /api/wallet", () => {
    test("should get wallet balance and information", async () => {
      const response = await request(app).get("/api/wallet");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("wallet_id", "default");
      expect(response.body.data).toHaveProperty("balance", 50000);
      expect(response.body.data).toHaveProperty("formatted_balance", "₹50,000");
      expect(response.body.data).toHaveProperty("total_transactions", 0);
      expect(response.body.data).toHaveProperty("total_spent", 0);
      expect(response.body.data).toHaveProperty("total_credited", 0);
      expect(response.body.data).toHaveProperty("created_at");
      expect(response.body.data).toHaveProperty("updated_at");
    });

    test("should get wallet balance after transactions", async () => {
      // Add some transactions first
      const wallet = await Wallet.getDefaultWallet();
      await wallet.deductAmount(2500, "Test flight booking", "BOOKING001");
      await wallet.addAmount(1000, "Test refund", "BOOKING002");

      const response = await request(app).get("/api/wallet");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.balance).toBe(48500); // 50000 - 2500 + 1000
      expect(response.body.data.total_transactions).toBe(2);
      expect(response.body.data.total_spent).toBe(2500);
      expect(response.body.data.total_credited).toBe(1000);
    });
  });

  describe("POST /api/wallet/deduct", () => {
    test("should deduct amount successfully", async () => {
      const deductionData = {
        amount: 2500,
        description: "Flight booking payment",
        booking_id: "BOOKING001",
      };

      const response = await request(app)
        .post("/api/wallet/deduct")
        .send(deductionData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe("Amount deducted successfully");
      expect(response.body.data).toHaveProperty("transaction_id");
      expect(response.body.data.amount_deducted).toBe(2500);
      expect(response.body.data.previous_balance).toBe(50000);
      expect(response.body.data.new_balance).toBe(47500);
      expect(response.body.data.description).toBe("Flight booking payment");
      expect(response.body.data.booking_id).toBe("BOOKING001");
      expect(response.body.data).toHaveProperty("timestamp");
    });

    test("should fail with insufficient balance", async () => {
      const deductionData = {
        amount: 60000, // More than available balance
        description: "Expensive flight booking",
        booking_id: "BOOKING002",
      };

      const response = await request(app)
        .post("/api/wallet/deduct")
        .send(deductionData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Insufficient balance");
      expect(response.body.message).toContain("Insufficient balance");
      expect(response.body.data).toHaveProperty("required_amount", 60000);
      expect(response.body.data).toHaveProperty("available_balance", 50000);
      expect(response.body.data).toHaveProperty("shortfall", 10000);
    });

    test("should fail with invalid amount", async () => {
      const deductionData = {
        amount: -100,
        description: "Invalid amount test",
      };

      const response = await request(app)
        .post("/api/wallet/deduct")
        .send(deductionData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid amount value");
      expect(response.body.message).toBe("Amount must be greater than zero");
    });

    test("should fail with missing description", async () => {
      const deductionData = {
        amount: 2500,
        booking_id: "BOOKING003",
      };

      const response = await request(app)
        .post("/api/wallet/deduct")
        .send(deductionData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Missing description");
      expect(response.body.message).toBe("Description is required");
    });

    test("should fail with empty description", async () => {
      const deductionData = {
        amount: 2500,
        description: "   ", // Only whitespace
        booking_id: "BOOKING004",
      };

      const response = await request(app)
        .post("/api/wallet/deduct")
        .send(deductionData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Empty description");
      expect(response.body.message).toBe(
        "Description cannot be empty or contain only whitespace"
      );
    });

    test("should work without booking_id", async () => {
      const deductionData = {
        amount: 1500,
        description: "General expense",
      };

      const response = await request(app)
        .post("/api/wallet/deduct")
        .send(deductionData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.amount_deducted).toBe(1500);
      expect(response.body.data.booking_id).toBeUndefined();
    });
  });

  describe("POST /api/wallet/credit", () => {
    test("should credit amount successfully", async () => {
      const creditData = {
        amount: 1000,
        description: "Refund for cancelled booking",
        booking_id: "BOOKING005",
      };

      const response = await request(app)
        .post("/api/wallet/credit")
        .send(creditData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe("Amount credited successfully");
      expect(response.body.data).toHaveProperty("transaction_id");
      expect(response.body.data.amount_credited).toBe(1000);
      expect(response.body.data.previous_balance).toBe(50000);
      expect(response.body.data.new_balance).toBe(51000);
      expect(response.body.data.description).toBe(
        "Refund for cancelled booking"
      );
      expect(response.body.data.booking_id).toBe("BOOKING005");
      expect(response.body.data).toHaveProperty("timestamp");
    });

    test("should fail with invalid amount", async () => {
      const creditData = {
        amount: 0,
        description: "Invalid credit test",
      };

      const response = await request(app)
        .post("/api/wallet/credit")
        .send(creditData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Invalid amount value");
      expect(response.body.message).toBe("Amount must be greater than zero");
    });

    test("should fail with missing description", async () => {
      const creditData = {
        amount: 1000,
        booking_id: "BOOKING006",
      };

      const response = await request(app)
        .post("/api/wallet/credit")
        .send(creditData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Missing description");
      expect(response.body.message).toBe("Description is required");
    });
  });

  describe("GET /api/wallet/transactions", () => {
    beforeEach(async () => {
      // Add some test transactions
      const wallet = await Wallet.getDefaultWallet();
      await wallet.deductAmount(2500, "Flight booking 1", "BOOKING001");
      await wallet.deductAmount(3000, "Flight booking 2", "BOOKING002");
      await wallet.addAmount(1000, "Refund 1", "BOOKING003");
      await wallet.deductAmount(1500, "Flight booking 3", "BOOKING004");
      await wallet.addAmount(500, "Refund 2", "BOOKING005");
    });

    test("should get transaction history with default pagination", async () => {
      const response = await request(app).get("/api/wallet/transactions");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.transactions).toHaveLength(5); // All 5 transactions
      expect(response.body.data.pagination.current_page).toBe(1);
      expect(response.body.data.pagination.total_transactions).toBe(5);
      expect(response.body.data.pagination.total_pages).toBe(1);
      expect(response.body.data.pagination.per_page).toBe(10);
      expect(response.body.data.summary).toHaveProperty("current_balance");
      expect(response.body.data.summary).toHaveProperty("total_spent");
      expect(response.body.data.summary).toHaveProperty("total_credited");

      // Check transaction format
      const transaction = response.body.data.transactions[0];
      expect(transaction).toHaveProperty("transaction_id");
      expect(transaction).toHaveProperty("type");
      expect(transaction).toHaveProperty("amount");
      expect(transaction).toHaveProperty("description");
      expect(transaction).toHaveProperty("booking_id");
      expect(transaction).toHaveProperty("balance_after");
      expect(transaction).toHaveProperty("timestamp");
      expect(transaction).toHaveProperty("formatted_amount");
      expect(transaction).toHaveProperty("formatted_balance_after");
    });

    test("should get transaction history with custom pagination", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions?page=1&limit=2"
      );

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.transactions).toHaveLength(2);
      expect(response.body.data.pagination.current_page).toBe(1);
      expect(response.body.data.pagination.total_transactions).toBe(5);
      expect(response.body.data.pagination.total_pages).toBe(3);
      expect(response.body.data.pagination.per_page).toBe(2);
      expect(response.body.data.pagination.has_next_page).toBe(true);
      expect(response.body.data.pagination.has_prev_page).toBe(false);
    });

    test("should filter transactions by type", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions?type=debit"
      );

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.transactions).toHaveLength(3); // 3 debit transactions
      expect(
        response.body.data.transactions.every((t) => t.type === "debit")
      ).toBe(true);
    });

    test("should filter transactions by credit type", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions?type=credit"
      );

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.transactions).toHaveLength(2); // 2 credit transactions
      expect(
        response.body.data.transactions.every((t) => t.type === "credit")
      ).toBe(true);
    });
  });

  describe("GET /api/wallet/transactions/recent", () => {
    beforeEach(async () => {
      // Add some test transactions
      const wallet = await Wallet.getDefaultWallet();
      await wallet.deductAmount(2500, "Flight booking 1", "BOOKING001");
      await wallet.deductAmount(3000, "Flight booking 2", "BOOKING002");
      await wallet.addAmount(1000, "Refund 1", "BOOKING003");
    });

    test("should get recent transactions with default count", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions/recent"
      );

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.transactions).toHaveLength(3); // All 3 transactions (less than default 5)
      expect(response.body.data.count).toBe(3);
      expect(response.body.data).toHaveProperty("current_balance");
    });

    test("should get recent transactions with custom count", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions/recent?count=2"
      );

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.transactions).toHaveLength(2);
      expect(response.body.data.count).toBe(2);
    });

    test("should fail with invalid count", async () => {
      const response = await request(app).get(
        "/api/wallet/transactions/recent?count=100"
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe("Count parameter too large");
      expect(response.body.message).toBe("Count cannot exceed 50");
    });
  });

  describe("POST /api/wallet/reset", () => {
    test("should reset wallet to default balance", async () => {
      // First, make some transactions
      const wallet = await Wallet.getDefaultWallet();
      await wallet.deductAmount(2500, "Test transaction", "BOOKING001");

      // Verify wallet has transactions and different balance
      expect(wallet.balance).toBe(47500);
      expect(wallet.transactions.length).toBe(1);

      const response = await request(app).post("/api/wallet/reset");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe(
        "Wallet reset to default balance successfully"
      );
      expect(response.body.data.wallet_id).toBe("default");
      expect(response.body.data.balance).toBe(50000);
      expect(response.body.data.formatted_balance).toBe("₹50,000");
      expect(response.body.data.transactions_cleared).toBe(true);

      // Verify wallet is actually reset
      const resetWallet = await Wallet.getDefaultWallet();
      expect(resetWallet.balance).toBe(50000);
      expect(resetWallet.transactions.length).toBe(0);
    });
  });
});
