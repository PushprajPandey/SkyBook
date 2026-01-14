const Wallet = require("../models/Wallet");

/**
 * WalletController handles wallet-related operations
 * Manages balance retrieval, payment processing, and transaction history
 */
class WalletController {
  /**
   * Get wallet balance and basic information
   * GET /api/wallet
   */
  static async getWalletBalance(req, res) {
    try {
      const wallet = await Wallet.getDefaultWallet();

      res.status(200).json({
        success: true,
        data: {
          wallet_id: wallet.wallet_id,
          balance: wallet.balance,
          formatted_balance: wallet.formatted_balance,
          total_transactions: wallet.transactions.length,
          total_spent: wallet.getTotalSpent(),
          total_credited: wallet.getTotalCredited(),
          created_at: wallet.created_at,
          updated_at: wallet.updated_at,
        },
      });
    } catch (error) {
      console.error("Error retrieving wallet balance:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve wallet balance",
        message: error.message,
      });
    }
  }

  /**
   * Deduct amount from wallet for payment processing
   * POST /api/wallet/deduct
   */
  static async deductAmount(req, res) {
    try {
      const { amount, description, booking_id } = req.body;

      // Validate required fields
      if (!amount || amount <= 0) {
        return res.status(400).json({
          success: false,
          error: "Invalid amount",
          message: "Amount must be a positive number",
        });
      }

      if (!description || description.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: "Invalid description",
          message: "Description is required",
        });
      }

      const wallet = await Wallet.getDefaultWallet();

      // Check sufficient balance before deduction
      if (!wallet.hasSufficientBalance(amount)) {
        return res.status(400).json({
          success: false,
          error: "Insufficient balance",
          message: `Insufficient balance. Required: ₹${amount}, Available: ₹${wallet.balance}`,
          data: {
            required_amount: amount,
            available_balance: wallet.balance,
            shortfall: amount - wallet.balance,
          },
        });
      }

      // Perform deduction
      await wallet.deductAmount(amount, description.trim(), booking_id);

      // Get the latest transaction
      const latestTransaction =
        wallet.transactions[wallet.transactions.length - 1];

      res.status(200).json({
        success: true,
        message: "Amount deducted successfully",
        data: {
          transaction_id: latestTransaction._id,
          amount_deducted: amount,
          previous_balance: latestTransaction.balance_after + amount,
          new_balance: latestTransaction.balance_after,
          description: description.trim(),
          booking_id: booking_id,
          timestamp: latestTransaction.timestamp,
        },
      });
    } catch (error) {
      console.error("Error deducting amount from wallet:", error);

      // Handle specific wallet errors
      if (error.message.includes("Insufficient balance")) {
        return res.status(400).json({
          success: false,
          error: "Insufficient balance",
          message: error.message,
        });
      }

      res.status(500).json({
        success: false,
        error: "Failed to deduct amount",
        message: error.message,
      });
    }
  }

  /**
   * Add amount to wallet (for refunds or credits)
   * POST /api/wallet/credit
   */
  static async creditAmount(req, res) {
    try {
      const { amount, description, booking_id } = req.body;

      // Validate required fields
      if (!amount || amount <= 0) {
        return res.status(400).json({
          success: false,
          error: "Invalid amount",
          message: "Amount must be a positive number",
        });
      }

      if (!description || description.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: "Invalid description",
          message: "Description is required",
        });
      }

      const wallet = await Wallet.getDefaultWallet();

      // Perform credit
      await wallet.addAmount(amount, description.trim(), booking_id);

      // Get the latest transaction
      const latestTransaction =
        wallet.transactions[wallet.transactions.length - 1];

      res.status(200).json({
        success: true,
        message: "Amount credited successfully",
        data: {
          transaction_id: latestTransaction._id,
          amount_credited: amount,
          previous_balance: latestTransaction.balance_after - amount,
          new_balance: latestTransaction.balance_after,
          description: description.trim(),
          booking_id: booking_id,
          timestamp: latestTransaction.timestamp,
        },
      });
    } catch (error) {
      console.error("Error crediting amount to wallet:", error);
      res.status(500).json({
        success: false,
        error: "Failed to credit amount",
        message: error.message,
      });
    }
  }

  /**
   * Get transaction history with pagination
   * GET /api/wallet/transactions
   */
  static async getTransactionHistory(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const type = req.query.type; // Optional filter by transaction type

      const wallet = await Wallet.getDefaultWallet();

      let transactions;
      let total;

      if (type && (type === "debit" || type === "credit")) {
        // Filter by transaction type
        const filteredTransactions = wallet.getTransactionsByType(type);
        total = filteredTransactions.length;
        const skip = (page - 1) * limit;
        transactions = filteredTransactions.slice(skip, skip + limit);
      } else {
        // Get all transactions with pagination
        const result = wallet.getTransactionHistory(page, limit);
        transactions = result.transactions;
        total = result.total;
      }

      res.status(200).json({
        success: true,
        data: {
          transactions: transactions.map((transaction) => ({
            transaction_id: transaction._id,
            type: transaction.type,
            amount: transaction.amount,
            description: transaction.description,
            booking_id: transaction.booking_id,
            balance_after: transaction.balance_after,
            timestamp: transaction.timestamp,
            formatted_amount: `₹${transaction.amount.toLocaleString("en-IN")}`,
            formatted_balance_after: `₹${transaction.balance_after.toLocaleString(
              "en-IN"
            )}`,
          })),
          pagination: {
            current_page: page,
            total_transactions: total,
            total_pages: Math.ceil(total / limit),
            per_page: limit,
            has_next_page: page < Math.ceil(total / limit),
            has_prev_page: page > 1,
          },
          summary: {
            current_balance: wallet.balance,
            total_spent: wallet.getTotalSpent(),
            total_credited: wallet.getTotalCredited(),
          },
        },
      });
    } catch (error) {
      console.error("Error retrieving transaction history:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve transaction history",
        message: error.message,
      });
    }
  }

  /**
   * Get recent transactions (last N transactions)
   * GET /api/wallet/transactions/recent
   */
  static async getRecentTransactions(req, res) {
    try {
      const count = parseInt(req.query.count) || 5;

      if (count <= 0 || count > 50) {
        return res.status(400).json({
          success: false,
          error: "Invalid count",
          message: "Count must be between 1 and 50",
        });
      }

      const wallet = await Wallet.getDefaultWallet();
      const recentTransactions = wallet.getRecentTransactions(count);

      res.status(200).json({
        success: true,
        data: {
          transactions: recentTransactions.map((transaction) => ({
            transaction_id: transaction._id,
            type: transaction.type,
            amount: transaction.amount,
            description: transaction.description,
            booking_id: transaction.booking_id,
            balance_after: transaction.balance_after,
            timestamp: transaction.timestamp,
            formatted_amount: `₹${transaction.amount.toLocaleString("en-IN")}`,
            formatted_balance_after: `₹${transaction.balance_after.toLocaleString(
              "en-IN"
            )}`,
          })),
          count: recentTransactions.length,
          current_balance: wallet.balance,
        },
      });
    } catch (error) {
      console.error("Error retrieving recent transactions:", error);
      res.status(500).json({
        success: false,
        error: "Failed to retrieve recent transactions",
        message: error.message,
      });
    }
  }

  /**
   * Reset wallet to default balance (for testing purposes)
   * POST /api/wallet/reset
   */
  static async resetWallet(req, res) {
    try {
      const wallet = await Wallet.resetDefaultWallet();

      res.status(200).json({
        success: true,
        message: "Wallet reset to default balance successfully",
        data: {
          wallet_id: wallet.wallet_id,
          balance: wallet.balance,
          formatted_balance: wallet.formatted_balance,
          transactions_cleared: true,
        },
      });
    } catch (error) {
      console.error("Error resetting wallet:", error);
      res.status(500).json({
        success: false,
        error: "Failed to reset wallet",
        message: error.message,
      });
    }
  }
}

module.exports = WalletController;
