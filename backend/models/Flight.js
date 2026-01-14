const mongoose = require("mongoose");

const bookingAttemptSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      default: Date.now,
    },
    count: {
      type: Number,
      default: 1,
    },
  },
  { _id: false }
);

const flightSchema = new mongoose.Schema({
  flight_id: {
    type: String,
    required: [true, "Flight ID is required"],
    unique: true,
    trim: true,
  },
  airline: {
    type: String,
    required: [true, "Airline is required"],
    trim: true,
  },
  departure_city: {
    type: String,
    required: [true, "Departure city is required"],
    trim: true,
  },
  arrival_city: {
    type: String,
    required: [true, "Arrival city is required"],
    trim: true,
  },
  base_price: {
    type: Number,
    required: [true, "Base price is required"],
    min: [2000, "Base price must be at least ₹2000"],
    max: [3000, "Base price must not exceed ₹3000"],
  },
  current_price: {
    type: Number,
    min: [0, "Current price cannot be negative"],
  },
  booking_attempts: [bookingAttemptSchema],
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
flightSchema.pre("save", function (next) {
  this.updated_at = Date.now();
  next();
});

// Ensure current_price is set to base_price if not provided
flightSchema.pre("save", function (next) {
  if (
    this.isNew &&
    (this.current_price === undefined || this.current_price === null)
  ) {
    this.current_price = this.base_price;
  }
  next();
});

// Instance method to add booking attempt and update pricing
flightSchema.methods.addBookingAttempt = async function () {
  // Import PricingService here to avoid circular dependency
  const PricingService = require("../services/PricingService");

  // Check if price should be reset due to inactivity first
  if (PricingService.shouldResetPrice(this)) {
    this.current_price = this.base_price;
    this.booking_attempts = []; // Clear old attempts after reset
    console.log(
      `Price reset for flight ${this.flight_id} due to inactivity: ₹${this.current_price}`
    );
  }

  // Add new booking attempt
  this.booking_attempts.push({
    timestamp: new Date(),
    count: 1,
  });

  // Calculate new price using PricingService
  const oldPrice = this.current_price;
  const newPrice = PricingService.calculateSurgePrice(this);
  const priceChanged = newPrice !== oldPrice;

  // Update current price
  this.current_price = newPrice;

  // Save the flight with updated pricing
  await this.save();

  // Log price changes
  if (priceChanged) {
    const priceIncrease = newPrice > this.base_price;
    const changeType = priceIncrease
      ? "increased to surge price"
      : "reset to base price";
    console.log(
      `Price ${changeType} for flight ${this.flight_id}: ₹${oldPrice} → ₹${newPrice}`
    );
  }

  return {
    flight: this,
    priceChanged,
    oldPrice,
    newPrice,
    surgeActive: newPrice > this.base_price,
    recentAttempts: this.getRecentBookingAttempts().length,
  };
};

// Instance method to get recent booking attempts within time window
flightSchema.methods.getRecentBookingAttempts = function (minutesAgo = 5) {
  const timeThreshold = new Date(Date.now() - minutesAgo * 60 * 1000);
  return this.booking_attempts.filter(
    (attempt) => attempt.timestamp >= timeThreshold
  );
};

// Instance method to check if price should reset (10 minutes of inactivity)
flightSchema.methods.shouldResetPrice = function () {
  if (this.booking_attempts.length === 0) return false;

  const lastAttempt = this.booking_attempts[this.booking_attempts.length - 1];
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

  return lastAttempt.timestamp <= tenMinutesAgo;
};

// Instance method to calculate dynamic price using PricingService
flightSchema.methods.calculateDynamicPrice = function () {
  // Import PricingService here to avoid circular dependency
  const PricingService = require("../services/PricingService");
  return PricingService.calculateSurgePrice(this);
};

// Instance method to update price based on current booking attempts
flightSchema.methods.updatePricing = async function () {
  const PricingService = require("../services/PricingService");

  // Check if price should be reset due to inactivity
  if (PricingService.shouldResetPrice(this)) {
    const oldPrice = this.current_price;
    this.current_price = this.base_price;
    this.booking_attempts = []; // Clear old attempts after reset
    await this.save();

    console.log(
      `Price reset for flight ${this.flight_id} due to inactivity: ₹${oldPrice} → ₹${this.current_price}`
    );

    return {
      flight: this,
      priceChanged: true,
      oldPrice,
      newPrice: this.current_price,
      surgeActive: false,
      resetDueToInactivity: true,
    };
  }

  const oldPrice = this.current_price;
  const newPrice = this.calculateDynamicPrice();
  const priceChanged = newPrice !== oldPrice;

  if (priceChanged) {
    this.current_price = newPrice;
    await this.save();

    const priceIncrease = newPrice > this.base_price;
    const changeType = priceIncrease
      ? "increased to surge price"
      : "reset to base price";
    console.log(
      `Price ${changeType} for flight ${this.flight_id}: ₹${oldPrice} → ₹${newPrice}`
    );
  }

  return {
    flight: this,
    priceChanged,
    oldPrice,
    newPrice,
    surgeActive: newPrice > this.base_price,
    resetDueToInactivity: false,
  };
};

// Static method to find flights with current prices
flightSchema.statics.findWithCurrentPrices = function () {
  return this.find({}).select(
    "flight_id airline departure_city arrival_city current_price"
  );
};

// Static method to reset expired prices for all flights
flightSchema.statics.resetExpiredPrices = async function () {
  const PricingService = require("../services/PricingService");

  const flights = await this.find({});
  const resetResults = [];

  for (const flight of flights) {
    if (
      PricingService.shouldResetPrice(flight) &&
      flight.current_price !== flight.base_price
    ) {
      const oldPrice = flight.current_price;
      flight.current_price = flight.base_price;
      flight.booking_attempts = []; // Clear old attempts
      await flight.save();

      resetResults.push({
        flight_id: flight.flight_id,
        oldPrice,
        newPrice: flight.base_price,
        reset: true,
      });

      console.log(
        `Bulk price reset for flight ${flight.flight_id}: ₹${oldPrice} → ₹${flight.base_price}`
      );
    }
  }

  return resetResults;
};

const Flight = mongoose.model("Flight", flightSchema);

module.exports = Flight;
