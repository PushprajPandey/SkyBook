const express = require("express");
const WalletController = require("../controllers/WalletController");
const {
  validateWalletDeduction,
  validateWalletCredit,
  validateTransactionHistory,
  validateRecentTransactions,
} = require("../middleware/walletValidation");

const router = express.Router();

/**
 * Wallet Routes
 * All routes are prefixed with /api/wallet
 */

// GET /api/wallet - Get wallet balance and basic information
router.get("/", WalletController.getWalletBalance);

// POST /api/wallet/deduct - Deduct amount from wallet for payment processing
router.post("/deduct", validateWalletDeduction, WalletController.deductAmount);

// POST /api/wallet/credit - Add amount to wallet (for refunds or credits)
router.post("/credit", validateWalletCredit, WalletController.creditAmount);

// GET /api/wallet/transactions - Get transaction history with pagination
router.get(
  "/transactions",
  validateTransactionHistory,
  WalletController.getTransactionHistory
);

// GET /api/wallet/transactions/recent - Get recent transactions
router.get(
  "/transactions/recent",
  validateRecentTransactions,
  WalletController.getRecentTransactions
);

// POST /api/wallet/reset - Reset wallet to default balance (for testing)
router.post("/reset", WalletController.resetWallet);

module.exports = router;
