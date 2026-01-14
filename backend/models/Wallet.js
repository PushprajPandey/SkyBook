const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: {
        values: ["debit", "credit"],
        message: "Transaction type must be either debit or credit",
      },
      required: [true, "Transaction type is required"],
    },
    amount: {
      type: Number,
      required: [true, "Transaction amount is required"],
      min: [0, "Transaction amount cannot be negative"],
    },
    description: {
      type: String,
      required: [true, "Transaction description is required"],
      trim: true,
      maxlength: [200, "Description cannot exceed 200 characters"],
    },
    booking_id: {
      type: String,
      ref: "Booking",
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    balance_after: {
      type: Number,
      required: [true, "Balance after transaction is required"],
      min: [0, "Balance cannot be negative"],
    },
  },
  { _id: true }
);

const walletSchema = new mongoose.Schema({
  wallet_id: {
    type: String,
    required: [true, "Wallet ID is required"],
    unique: true,
    default: "default",
  },
  balance: {
    type: Number,
    required: [true, "Wallet balance is required"],
    default: 50000,
    min: [0, "Wallet balance cannot be negative"],
  },
  transactions: [transactionSchema],
  created_at: {
    type: Date,
    default: Date.now,
  },
  updated_at: {
    type: Date,
    default: Date.now,
  },
});

// Update the updated_at field before saving
walletSchema.pre("save", function (next) {
  this.updated_at = Date.now();
  next();
});

// Instance method to deduct amount from wallet
walletSchema.methods.deductAmount = function (
  amount,
  description,
  bookingId = null
) {
  if (amount <= 0) {
    throw new Error("Deduction amount must be positive");
  }

  if (this.balance < amount) {
    throw new Error(
      `Insufficient balance. Required: ₹${amount}, Available: ₹${this.balance}`
    );
  }

  this.balance -= amount;

  // Add transaction record
  this.transactions.push({
    type: "debit",
    amount: amount,
    description: description,
    booking_id: bookingId,
    balance_after: this.balance,
    timestamp: new Date(),
  });

  return this.save();
};

// Instance method to add amount to wallet
walletSchema.methods.addAmount = function (
  amount,
  description,
  bookingId = null
) {
  if (amount <= 0) {
    throw new Error("Credit amount must be positive");
  }

  this.balance += amount;

  // Add transaction record
  this.transactions.push({
    type: "credit",
    amount: amount,
    description: description,
    booking_id: bookingId,
    balance_after: this.balance,
    timestamp: new Date(),
  });

  return this.save();
};

// Instance method to check if sufficient balance exists
walletSchema.methods.hasSufficientBalance = function (amount) {
  return this.balance >= amount;
};

// Instance method to get transaction history with pagination
walletSchema.methods.getTransactionHistory = function (page = 1, limit = 10) {
  const skip = (page - 1) * limit;
  const transactions = this.transactions
    .sort((a, b) => b.timestamp - a.timestamp) // Most recent first
    .slice(skip, skip + limit);

  return {
    transactions,
    total: this.transactions.length,
    page,
    totalPages: Math.ceil(this.transactions.length / limit),
  };
};

// Instance method to get recent transactions (last N transactions)
walletSchema.methods.getRecentTransactions = function (count = 5) {
  return this.transactions
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, count);
};

// Instance method to get transactions by type
walletSchema.methods.getTransactionsByType = function (type) {
  return this.transactions
    .filter((transaction) => transaction.type === type)
    .sort((a, b) => b.timestamp - a.timestamp);
};

// Instance method to get total spent amount
walletSchema.methods.getTotalSpent = function () {
  return this.transactions
    .filter((transaction) => transaction.type === "debit")
    .reduce((total, transaction) => total + transaction.amount, 0);
};

// Instance method to get total credited amount
walletSchema.methods.getTotalCredited = function () {
  return this.transactions
    .filter((transaction) => transaction.type === "credit")
    .reduce((total, transaction) => total + transaction.amount, 0);
};

// Static method to get or create default wallet
walletSchema.statics.getDefaultWallet = async function () {
  let wallet = await this.findOne({ wallet_id: "default" });

  if (!wallet) {
    wallet = new this({
      wallet_id: "default",
      balance: 50000,
      transactions: [],
    });
    await wallet.save();
  }

  return wallet;
};

// Static method to reset wallet to default balance
walletSchema.statics.resetDefaultWallet = async function () {
  let wallet = await this.findOne({ wallet_id: "default" });

  if (wallet) {
    wallet.balance = 50000;
    wallet.transactions = [];
    await wallet.save();
  } else {
    wallet = new this({
      wallet_id: "default",
      balance: 50000,
      transactions: [],
    });
    await wallet.save();
  }

  return wallet;
};

// Virtual for formatted balance
walletSchema.virtual("formatted_balance").get(function () {
  return `₹${this.balance.toLocaleString("en-IN")}`;
});

// Index for faster queries
walletSchema.index({ wallet_id: 1 }, { unique: true });
walletSchema.index({ "transactions.timestamp": -1 });
walletSchema.index({ "transactions.type": 1 });

const Wallet = mongoose.model("Wallet", walletSchema);

module.exports = Wallet;
