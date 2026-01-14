const fc = require("fast-check");
const Wallet = require("../../models/Wallet");

describe("Wallet Model", () => {
  describe("Unit Tests", () => {
    test("should create a wallet with default balance of ₹50,000", async () => {
      const wallet = new Wallet({
        wallet_id: "test_wallet",
      });

      const savedWallet = await wallet.save();

      expect(savedWallet.wallet_id).toBe("test_wallet");
      expect(savedWallet.balance).toBe(50000);
      expect(savedWallet.transactions).toEqual([]);
      expect(savedWallet.created_at).toBeDefined();
      expect(savedWallet.updated_at).toBeDefined();
    });

    test("should deduct amount correctly", async () => {
      const wallet = new Wallet({
        wallet_id: "test_wallet_2",
        balance: 50000,
      });

      await wallet.save();
      await wallet.deductAmount(2500, "Flight booking payment", "BK123");

      expect(wallet.balance).toBe(47500);
      expect(wallet.transactions).toHaveLength(1);
      expect(wallet.transactions[0].type).toBe("debit");
      expect(wallet.transactions[0].amount).toBe(2500);
      expect(wallet.transactions[0].description).toBe("Flight booking payment");
      expect(wallet.transactions[0].booking_id).toBe("BK123");
      expect(wallet.transactions[0].balance_after).toBe(47500);
    });

    test("should reject deduction when insufficient balance", async () => {
      const wallet = new Wallet({
        wallet_id: "test_wallet_3",
        balance: 1000,
      });

      await wallet.save();

      try {
        await wallet.deductAmount(2500, "Flight booking payment");
        // If we reach here, the test should fail
        expect(true).toBe(false);
      } catch (error) {
        expect(error.message).toBe(
          "Insufficient balance. Required: ₹2500, Available: ₹1000"
        );
        expect(wallet.balance).toBe(1000); // Balance should remain unchanged
      }
    });

    test("should add amount correctly", async () => {
      const wallet = new Wallet({
        wallet_id: "test_wallet_4",
        balance: 50000,
      });

      await wallet.save();
      await wallet.addAmount(5000, "Wallet top-up");

      expect(wallet.balance).toBe(55000);
      expect(wallet.transactions).toHaveLength(1);
      expect(wallet.transactions[0].type).toBe("credit");
      expect(wallet.transactions[0].amount).toBe(5000);
      expect(wallet.transactions[0].description).toBe("Wallet top-up");
      expect(wallet.transactions[0].balance_after).toBe(55000);
    });

    test("should check sufficient balance correctly", async () => {
      const wallet = new Wallet({
        wallet_id: "test_wallet_5",
        balance: 50000,
      });

      expect(wallet.hasSufficientBalance(30000)).toBe(true);
      expect(wallet.hasSufficientBalance(50000)).toBe(true);
      expect(wallet.hasSufficientBalance(60000)).toBe(false);
    });

    test("should get or create default wallet", async () => {
      const wallet = await Wallet.getDefaultWallet();

      expect(wallet.wallet_id).toBe("default");
      expect(wallet.balance).toBe(50000);
      expect(wallet.transactions).toEqual([]);

      // Should return the same wallet on second call
      const sameWallet = await Wallet.getDefaultWallet();
      expect(sameWallet._id.toString()).toBe(wallet._id.toString());
    });

    test("should calculate total spent and credited correctly", async () => {
      const wallet = new Wallet({
        wallet_id: "test_wallet_6",
        balance: 50000,
      });

      await wallet.save();
      await wallet.deductAmount(2000, "Flight 1");
      await wallet.deductAmount(3000, "Flight 2");
      await wallet.addAmount(1000, "Refund");

      expect(wallet.getTotalSpent()).toBe(5000);
      expect(wallet.getTotalCredited()).toBe(1000);
    });
  });

  describe("Property-Based Tests", () => {
    /**
     * Feature: flight-booking-system, Property: Wallet Initialization
     * Validates: Requirements 3.1
     */
    test("Property: Wallet initialization - For any new wallet, it should start with ₹50,000 balance", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 1, max: 1000000 }),
          async (randomSeed) => {
            const walletId = `test_wallet_init_${Date.now()}_${randomSeed}`;

            const wallet = new Wallet({
              wallet_id: walletId,
            });

            const savedWallet = await wallet.save();

            // Verify wallet starts with default balance
            expect(savedWallet.balance).toBe(50000);
            expect(savedWallet.wallet_id).toBe(walletId);
            expect(Array.isArray(savedWallet.transactions)).toBe(true);
            expect(savedWallet.transactions.length).toBe(0);
            expect(savedWallet.created_at).toBeInstanceOf(Date);
            expect(savedWallet.updated_at).toBeInstanceOf(Date);
          }
        ),
        { numRuns: 50 }
      );
    });

    /**
     * Feature: flight-booking-system, Property 7: Wallet Balance Deduction
     * Validates: Requirements 3.2
     */
    test("Property 7: Wallet Balance Deduction - For any wallet with sufficient balance, deducting an amount should reduce the balance by exactly that amount and record the transaction", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            randomSeed: fc.integer({ min: 1, max: 1000000 }),
            initialBalance: fc.integer({ min: 10000, max: 100000 }),
            deductionAmount: fc.integer({ min: 1000, max: 8000 }),
            description: fc.constantFrom(
              "Flight booking",
              "Hotel payment",
              "Car rental",
              "Service fee",
              "Transaction fee"
            ),
          }),
          async ({
            randomSeed,
            initialBalance,
            deductionAmount,
            description,
          }) => {
            // Only test cases where deduction is possible
            if (deductionAmount > initialBalance) return;

            const walletId = `test_wallet_prop7_${Date.now()}_${randomSeed}`;
            const wallet = new Wallet({
              wallet_id: walletId,
              balance: initialBalance,
            });

            await wallet.save();
            const originalBalance = wallet.balance;
            const originalTransactionCount = wallet.transactions.length;

            // Perform deduction
            await wallet.deductAmount(deductionAmount, description);

            // Verify balance decreased by exact amount
            expect(wallet.balance).toBe(originalBalance - deductionAmount);

            // Verify transaction was recorded correctly
            expect(wallet.transactions.length).toBe(
              originalTransactionCount + 1
            );
            const newTransaction =
              wallet.transactions[wallet.transactions.length - 1];
            expect(newTransaction.type).toBe("debit");
            expect(newTransaction.amount).toBe(deductionAmount);
            expect(newTransaction.description).toBe(description);
            expect(newTransaction.balance_after).toBe(wallet.balance);
            expect(newTransaction.timestamp).toBeInstanceOf(Date);

            // Verify balance consistency
            expect(newTransaction.balance_after).toBe(
              originalBalance - deductionAmount
            );
          }
        ),
        { numRuns: 100 }
      );
    });

    test("Property: Balance deduction consistency - For any valid deduction, balance should decrease by exact amount", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            randomSeed: fc.integer({ min: 1, max: 1000000 }),
            initialBalance: fc.integer({ min: 10000, max: 100000 }),
            deductionAmount: fc.integer({ min: 1000, max: 5000 }),
          }),
          async ({ randomSeed, initialBalance, deductionAmount }) => {
            // Only test cases where deduction is possible
            if (deductionAmount > initialBalance) return;

            const walletId = `test_wallet_deduct_${Date.now()}_${randomSeed}`;
            const wallet = new Wallet({
              wallet_id: walletId,
              balance: initialBalance,
            });

            await wallet.save();
            const originalBalance = wallet.balance;

            await wallet.deductAmount(deductionAmount, "Test deduction");

            // Verify balance decreased by exact amount
            expect(wallet.balance).toBe(originalBalance - deductionAmount);

            // Verify transaction was recorded
            expect(wallet.transactions.length).toBe(1);
            expect(wallet.transactions[0].type).toBe("debit");
            expect(wallet.transactions[0].amount).toBe(deductionAmount);
            expect(wallet.transactions[0].balance_after).toBe(wallet.balance);
          }
        ),
        { numRuns: 50 }
      );
    });

    /**
     * Feature: flight-booking-system, Property 8: Insufficient Balance Rejection
     * Validates: Requirements 3.3
     */
    test("Property 8: Insufficient Balance Rejection - For any wallet, attempting to deduct more than the available balance should be rejected with a detailed error message", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            randomSeed: fc.integer({ min: 1, max: 1000000 }),
            balance: fc.integer({ min: 1000, max: 10000 }),
            excessAmount: fc.integer({ min: 1, max: 50000 }),
            description: fc.constantFrom(
              "Flight booking",
              "Hotel payment",
              "Car rental",
              "Service fee"
            ),
          }),
          async ({ randomSeed, balance, excessAmount, description }) => {
            const deductionAmount = balance + excessAmount; // Always greater than balance
            const walletId = `test_wallet_prop8_${Date.now()}_${randomSeed}`;

            const wallet = new Wallet({
              wallet_id: walletId,
              balance: balance,
            });

            await wallet.save();
            const originalBalance = wallet.balance;
            const originalTransactionCount = wallet.transactions.length;

            // Should throw error for insufficient balance
            try {
              await wallet.deductAmount(deductionAmount, description);
              // If we reach here, the test should fail
              expect(true).toBe(false);
            } catch (error) {
              // Verify error message contains required information
              expect(error.message).toMatch(/Insufficient balance/);
              expect(error.message).toContain(`Required: ₹${deductionAmount}`);
              expect(error.message).toContain(`Available: ₹${balance}`);

              // Balance and transactions should remain unchanged
              expect(wallet.balance).toBe(originalBalance);
              expect(wallet.transactions.length).toBe(originalTransactionCount);

              // Verify hasSufficientBalance method consistency
              expect(wallet.hasSufficientBalance(deductionAmount)).toBe(false);
              expect(wallet.hasSufficientBalance(balance)).toBe(true);
              expect(wallet.hasSufficientBalance(balance - 1)).toBe(true);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    test("Property: Insufficient balance rejection - For any deduction amount greater than balance, operation should be rejected", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            randomSeed: fc.integer({ min: 1, max: 1000000 }),
            balance: fc.integer({ min: 1000, max: 10000 }),
            excessAmount: fc.integer({ min: 1, max: 50000 }),
          }),
          async ({ randomSeed, balance, excessAmount }) => {
            const deductionAmount = balance + excessAmount; // Always greater than balance
            const walletId = `test_wallet_insufficient_${Date.now()}_${randomSeed}`;

            const wallet = new Wallet({
              wallet_id: walletId,
              balance: balance,
            });

            await wallet.save();
            const originalBalance = wallet.balance;
            const originalTransactionCount = wallet.transactions.length;

            // Should throw error for insufficient balance
            try {
              await wallet.deductAmount(deductionAmount, "Test deduction");
              // If we reach here, the test should fail
              expect(true).toBe(false);
            } catch (error) {
              expect(error.message).toMatch(/Insufficient balance/);
              // Balance and transactions should remain unchanged
              expect(wallet.balance).toBe(originalBalance);
              expect(wallet.transactions.length).toBe(originalTransactionCount);
            }
          }
        ),
        { numRuns: 50 }
      );
    });

    test("Property: Balance addition consistency - For any valid addition, balance should increase by exact amount", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            randomSeed: fc.integer({ min: 1, max: 1000000 }),
            initialBalance: fc.integer({ min: 10000, max: 100000 }),
            additionAmount: fc.integer({ min: 100, max: 10000 }),
          }),
          async ({ randomSeed, initialBalance, additionAmount }) => {
            const walletId = `test_wallet_add_${Date.now()}_${randomSeed}`;
            const wallet = new Wallet({
              wallet_id: walletId,
              balance: initialBalance,
            });

            await wallet.save();
            const originalBalance = wallet.balance;

            await wallet.addAmount(additionAmount, "Test addition");

            // Verify balance increased by exact amount
            expect(wallet.balance).toBe(originalBalance + additionAmount);

            // Verify transaction was recorded
            expect(wallet.transactions.length).toBe(1);
            expect(wallet.transactions[0].type).toBe("credit");
            expect(wallet.transactions[0].amount).toBe(additionAmount);
            expect(wallet.transactions[0].balance_after).toBe(wallet.balance);
          }
        ),
        { numRuns: 50 }
      );
    });

    /**
     * Feature: flight-booking-system, Property 9: Wallet Balance Persistence
     * Validates: Requirements 3.4, 3.5
     */
    test("Property 9: Wallet Balance Persistence - For any wallet operations, all balance changes and transactions should be persisted correctly in the database", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            randomSeed: fc.integer({ min: 1, max: 1000000 }),
            initialBalance: fc.integer({ min: 20000, max: 80000 }),
            operations: fc.array(
              fc.record({
                type: fc.constantFrom("debit", "credit"),
                amount: fc.integer({ min: 500, max: 5000 }),
                description: fc.constantFrom(
                  "Flight booking",
                  "Refund",
                  "Service fee",
                  "Credit adjustment"
                ),
              }),
              { minLength: 1, maxLength: 5 }
            ),
          }),
          async ({ randomSeed, initialBalance, operations }) => {
            const walletId = `test_wallet_prop9_${Date.now()}_${randomSeed}`;

            // Create and save wallet
            const wallet = new Wallet({
              wallet_id: walletId,
              balance: initialBalance,
            });
            await wallet.save();

            let expectedBalance = initialBalance;
            let expectedTransactionCount = 0;

            // Perform operations
            for (const operation of operations) {
              if (
                operation.type === "debit" &&
                wallet.balance >= operation.amount
              ) {
                await wallet.deductAmount(
                  operation.amount,
                  operation.description
                );
                expectedBalance -= operation.amount;
                expectedTransactionCount++;
              } else if (operation.type === "credit") {
                await wallet.addAmount(operation.amount, operation.description);
                expectedBalance += operation.amount;
                expectedTransactionCount++;
              }
            }

            // Reload wallet from database to verify persistence
            const reloadedWallet = await Wallet.findOne({
              wallet_id: walletId,
            });

            // Verify wallet was found
            expect(reloadedWallet).not.toBeNull();

            // Verify balance persistence
            expect(reloadedWallet.balance).toBe(expectedBalance);
            expect(reloadedWallet.balance).toBe(wallet.balance);

            // Verify transaction count persistence
            expect(reloadedWallet.transactions.length).toBe(
              expectedTransactionCount
            );
            expect(reloadedWallet.transactions.length).toBe(
              wallet.transactions.length
            );

            // Verify transaction details persistence
            for (let i = 0; i < reloadedWallet.transactions.length; i++) {
              const originalTx = wallet.transactions[i];
              const reloadedTx = reloadedWallet.transactions[i];

              expect(reloadedTx.type).toBe(originalTx.type);
              expect(reloadedTx.amount).toBe(originalTx.amount);
              expect(reloadedTx.description).toBe(originalTx.description);
              expect(reloadedTx.balance_after).toBe(originalTx.balance_after);
              expect(reloadedTx.timestamp.getTime()).toBe(
                originalTx.timestamp.getTime()
              );
            }

            // Verify calculated totals match
            expect(reloadedWallet.getTotalSpent()).toBe(wallet.getTotalSpent());
            expect(reloadedWallet.getTotalCredited()).toBe(
              wallet.getTotalCredited()
            );

            // Verify updated_at field was updated
            expect(reloadedWallet.updated_at).toBeInstanceOf(Date);
            expect(reloadedWallet.updated_at.getTime()).toBeGreaterThanOrEqual(
              reloadedWallet.created_at.getTime()
            );
          }
        ),
        { numRuns: 50 }
      );
    });

    test("Property: Transaction history integrity - For any sequence of transactions, total balance should equal initial + credits - debits", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            randomSeed: fc.integer({ min: 1, max: 1000000 }),
            initialBalance: fc.integer({ min: 50000, max: 100000 }),
            transactions: fc.array(
              fc.record({
                type: fc.constantFrom("credit", "debit"),
                amount: fc.integer({ min: 100, max: 5000 }),
              }),
              { minLength: 1, maxLength: 10 }
            ),
          }),
          async ({ randomSeed, initialBalance, transactions }) => {
            const walletId = `test_wallet_history_${Date.now()}_${randomSeed}`;
            const wallet = new Wallet({
              wallet_id: walletId,
              balance: initialBalance,
            });

            await wallet.save();

            let expectedBalance = initialBalance;
            let totalCredits = 0;
            let totalDebits = 0;

            // Process each transaction
            for (const transaction of transactions) {
              if (transaction.type === "credit") {
                await wallet.addAmount(
                  transaction.amount,
                  `Test ${transaction.type}`
                );
                expectedBalance += transaction.amount;
                totalCredits += transaction.amount;
              } else if (
                transaction.type === "debit" &&
                wallet.balance >= transaction.amount
              ) {
                await wallet.deductAmount(
                  transaction.amount,
                  `Test ${transaction.type}`
                );
                expectedBalance -= transaction.amount;
                totalDebits += transaction.amount;
              }
            }

            // Verify final balance matches expected calculation
            expect(wallet.balance).toBe(expectedBalance);
            expect(wallet.balance).toBe(
              initialBalance + totalCredits - totalDebits
            );

            // Verify transaction totals
            expect(wallet.getTotalCredited()).toBe(totalCredits);
            expect(wallet.getTotalSpent()).toBe(totalDebits);
          }
        ),
        { numRuns: 30 }
      );
    });
  });
});
