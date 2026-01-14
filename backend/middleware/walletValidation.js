/**
 * Wallet validation middleware
 * Provides comprehensive validation for wallet operations
 */

/**
 * Validate amount parameter for wallet operations
 */
const validateAmount = (req, res, next) => {
  const { amount } = req.body;

  // Check if amount exists
  if (amount === undefined || amount === null) {
    return res.status(400).json({
      success: false,
      error: "Missing amount",
      message: "Amount is required",
      validation_errors: ["amount field is required"],
    });
  }

  // Check if amount is a number
  if (typeof amount !== "number" || isNaN(amount)) {
    return res.status(400).json({
      success: false,
      error: "Invalid amount type",
      message: "Amount must be a valid number",
      validation_errors: ["amount must be a number"],
    });
  }

  // Check if amount is positive
  if (amount <= 0) {
    return res.status(400).json({
      success: false,
      error: "Invalid amount value",
      message: "Amount must be greater than zero",
      validation_errors: ["amount must be positive"],
    });
  }

  // Check maximum amount limit (₹1,00,000)
  if (amount > 100000) {
    return res.status(400).json({
      success: false,
      error: "Amount too large",
      message: "Amount cannot exceed ₹1,00,000 per transaction",
      validation_errors: ["amount exceeds maximum limit"],
      data: {
        provided_amount: amount,
        maximum_allowed: 100000,
      },
    });
  }

  // Check minimum amount (₹1)
  if (amount < 1) {
    return res.status(400).json({
      success: false,
      error: "Amount too small",
      message: "Amount must be at least ₹1",
      validation_errors: ["amount below minimum limit"],
      data: {
        provided_amount: amount,
        minimum_required: 1,
      },
    });
  }

  next();
};

/**
 * Validate description parameter for wallet operations
 */
const validateDescription = (req, res, next) => {
  const { description } = req.body;

  // Check if description exists
  if (description === undefined || description === null) {
    return res.status(400).json({
      success: false,
      error: "Missing description",
      message: "Description is required",
      validation_errors: ["description field is required"],
    });
  }

  // Check if description is a string
  if (typeof description !== "string") {
    return res.status(400).json({
      success: false,
      error: "Invalid description type",
      message: "Description must be a string",
      validation_errors: ["description must be a string"],
    });
  }

  // Check if description is not empty after trimming
  if (description.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: "Empty description",
      message: "Description cannot be empty or contain only whitespace",
      validation_errors: ["description cannot be empty"],
    });
  }

  // Check description length limits
  if (description.trim().length < 3) {
    return res.status(400).json({
      success: false,
      error: "Description too short",
      message: "Description must be at least 3 characters long",
      validation_errors: ["description too short"],
      data: {
        provided_length: description.trim().length,
        minimum_required: 3,
      },
    });
  }

  if (description.trim().length > 200) {
    return res.status(400).json({
      success: false,
      error: "Description too long",
      message: "Description cannot exceed 200 characters",
      validation_errors: ["description too long"],
      data: {
        provided_length: description.trim().length,
        maximum_allowed: 200,
      },
    });
  }

  next();
};

/**
 * Validate booking_id parameter (optional)
 */
const validateBookingId = (req, res, next) => {
  const { booking_id } = req.body;

  // booking_id is optional, so skip validation if not provided
  if (!booking_id) {
    return next();
  }

  // Check if booking_id is a string
  if (typeof booking_id !== "string") {
    return res.status(400).json({
      success: false,
      error: "Invalid booking_id type",
      message: "Booking ID must be a string",
      validation_errors: ["booking_id must be a string"],
    });
  }

  // Check booking_id format (alphanumeric with optional underscores/hyphens)
  const bookingIdPattern = /^[A-Za-z0-9_-]+$/;
  if (!bookingIdPattern.test(booking_id)) {
    return res.status(400).json({
      success: false,
      error: "Invalid booking_id format",
      message:
        "Booking ID can only contain letters, numbers, underscores, and hyphens",
      validation_errors: ["booking_id format invalid"],
    });
  }

  // Check booking_id length
  if (booking_id.length < 3 || booking_id.length > 50) {
    return res.status(400).json({
      success: false,
      error: "Invalid booking_id length",
      message: "Booking ID must be between 3 and 50 characters",
      validation_errors: ["booking_id length invalid"],
      data: {
        provided_length: booking_id.length,
        minimum_required: 3,
        maximum_allowed: 50,
      },
    });
  }

  next();
};

/**
 * Validate pagination parameters for transaction history
 */
const validatePagination = (req, res, next) => {
  const { page, limit } = req.query;

  // Validate page parameter
  if (page !== undefined) {
    const pageNum = parseInt(page);
    if (isNaN(pageNum) || pageNum < 1) {
      return res.status(400).json({
        success: false,
        error: "Invalid page parameter",
        message: "Page must be a positive integer",
        validation_errors: ["page must be >= 1"],
      });
    }

    if (pageNum > 1000) {
      return res.status(400).json({
        success: false,
        error: "Page parameter too large",
        message: "Page cannot exceed 1000",
        validation_errors: ["page exceeds maximum"],
        data: {
          provided_page: pageNum,
          maximum_allowed: 1000,
        },
      });
    }
  }

  // Validate limit parameter
  if (limit !== undefined) {
    const limitNum = parseInt(limit);
    if (isNaN(limitNum) || limitNum < 1) {
      return res.status(400).json({
        success: false,
        error: "Invalid limit parameter",
        message: "Limit must be a positive integer",
        validation_errors: ["limit must be >= 1"],
      });
    }

    if (limitNum > 100) {
      return res.status(400).json({
        success: false,
        error: "Limit parameter too large",
        message: "Limit cannot exceed 100 records per page",
        validation_errors: ["limit exceeds maximum"],
        data: {
          provided_limit: limitNum,
          maximum_allowed: 100,
        },
      });
    }
  }

  next();
};

/**
 * Validate transaction type filter
 */
const validateTransactionType = (req, res, next) => {
  const { type } = req.query;

  if (type !== undefined) {
    const validTypes = ["debit", "credit"];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        error: "Invalid transaction type",
        message: "Transaction type must be either 'debit' or 'credit'",
        validation_errors: ["invalid transaction type"],
        data: {
          provided_type: type,
          valid_types: validTypes,
        },
      });
    }
  }

  next();
};

/**
 * Validate count parameter for recent transactions
 */
const validateCount = (req, res, next) => {
  const { count } = req.query;

  if (count !== undefined) {
    const countNum = parseInt(count);
    if (isNaN(countNum) || countNum < 1) {
      return res.status(400).json({
        success: false,
        error: "Invalid count parameter",
        message: "Count must be a positive integer",
        validation_errors: ["count must be >= 1"],
      });
    }

    if (countNum > 50) {
      return res.status(400).json({
        success: false,
        error: "Count parameter too large",
        message: "Count cannot exceed 50",
        validation_errors: ["count exceeds maximum"],
        data: {
          provided_count: countNum,
          maximum_allowed: 50,
        },
      });
    }
  }

  next();
};

/**
 * Combined validation for wallet deduction
 */
const validateWalletDeduction = [
  validateAmount,
  validateDescription,
  validateBookingId,
];

/**
 * Combined validation for wallet credit
 */
const validateWalletCredit = [
  validateAmount,
  validateDescription,
  validateBookingId,
];

/**
 * Combined validation for transaction history
 */
const validateTransactionHistory = [
  validatePagination,
  validateTransactionType,
];

/**
 * Combined validation for recent transactions
 */
const validateRecentTransactions = [validateCount];

module.exports = {
  validateAmount,
  validateDescription,
  validateBookingId,
  validatePagination,
  validateTransactionType,
  validateCount,
  validateWalletDeduction,
  validateWalletCredit,
  validateTransactionHistory,
  validateRecentTransactions,
};
