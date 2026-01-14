const Flight = require("../models/Flight");

/**
 * PricingService handles dynamic pricing logic for flights
 * Implements surge pricing based on booking attempts within time windows
 */
class PricingService {
  /**
   * Calculate surge price based on booking attempts
   * @param {Object} flight - Flight document from database
   * @param {Array} bookingAttempts - Array of booking attempts with timestamps
   * @returns {number} - Calculated price (base_price or surge price)
   */
  static calculateSurgePrice(flight, bookingAttempts = null) {
    const attempts = bookingAttempts || flight.booking_attempts;
    const now = new Date();
    const fiveMinutesAgo = new Date(now - 5 * 60 * 1000);

    // Count booking attempts within the last 5 minutes
    const recentAttempts = attempts.filter(
      (attempt) => attempt.timestamp >= fiveMinutesAgo
    ).length;

    // Apply surge pricing if 3 or more attempts in 5 minutes
    if (recentAttempts >= 3) {
      return Math.round(flight.base_price * 1.1); // 10% increase, rounded
    }

    return flight.base_price;
  }

  /**
   * Check if price should be reset due to inactivity
   * @param {Object} flight - Flight document from database
   * @returns {boolean} - True if price should reset to base_price
   */
  static shouldResetPrice(flight) {
    if (!flight.booking_attempts || flight.booking_attempts.length === 0) {
      return true; // No attempts, should be at base price
    }

    const now = new Date();
    const tenMinutesAgo = new Date(now - 10 * 60 * 1000);
    const lastAttempt =
      flight.booking_attempts[flight.booking_attempts.length - 1];

    // Reset if last attempt was more than 10 minutes ago
    return lastAttempt.timestamp <= tenMinutesAgo;
  }

  /**
   * Reset flight price to base price if expired
   * @param {string} flightId - Flight ID to reset
   * @returns {Promise<Object>} - Updated flight document
   */
  static async resetPriceIfExpired(flightId) {
    const flight = await Flight.findOne({ flight_id: flightId });

    if (!flight) {
      throw new Error(`Flight ${flightId} not found`);
    }

    if (this.shouldResetPrice(flight)) {
      flight.current_price = flight.base_price;
      flight.updated_at = new Date();
      await flight.save();

      console.log(
        `Price reset for flight ${flightId} to ₹${flight.base_price}`
      );
    }

    return flight;
  }

  /**
   * Track a booking attempt for a flight
   * @param {string} flightId - Flight ID to track attempt for
   * @param {Object} session - MongoDB session for transactions (optional)
   * @returns {Promise<Object>} - Updated flight with new pricing and metadata
   */
  static async trackBookingAttempt(flightId, session = null) {
    const flight = await Flight.findOne({ flight_id: flightId }).session(
      session
    );

    if (!flight) {
      throw new Error(`Flight ${flightId} not found`);
    }

    // First check if price should be reset due to inactivity
    if (this.shouldResetPrice(flight)) {
      flight.current_price = flight.base_price;
      flight.booking_attempts = []; // Clear old attempts after reset
    }

    // Add new booking attempt
    const newAttempt = {
      timestamp: new Date(),
      count: 1,
    };

    flight.booking_attempts.push(newAttempt);

    // Calculate new price based on updated attempts
    const newPrice = this.calculateSurgePrice(flight);
    const oldPrice = flight.current_price;

    flight.current_price = newPrice;
    flight.updated_at = new Date();

    await flight.save({ session });

    // Log price changes
    if (newPrice !== oldPrice) {
      console.log(
        `Price updated for flight ${flightId}: ₹${oldPrice} → ₹${newPrice}`
      );
    }

    // Return structured response with flight and metadata
    return {
      flight: flight,
      priceChanged: newPrice !== oldPrice,
      surgeActive: this.shouldApplySurge(flight.booking_attempts),
      oldPrice: oldPrice,
      newPrice: newPrice,
    };
  }

  /**
   * Check if surge pricing should be applied
   * @param {Array} bookingAttempts - Array of booking attempts
   * @param {number} timeWindowMinutes - Time window in minutes (default: 5)
   * @returns {boolean} - True if surge pricing should apply
   */
  static shouldApplySurge(bookingAttempts, timeWindowMinutes = 5) {
    const now = new Date();
    const timeWindow = new Date(now - timeWindowMinutes * 60 * 1000);

    const recentAttempts = bookingAttempts.filter(
      (attempt) => attempt.timestamp >= timeWindow
    ).length;

    return recentAttempts >= 3;
  }

  /**
   * Get current price for a flight (with automatic reset check)
   * @param {string} flightId - Flight ID to get price for
   * @returns {Promise<number>} - Current price for the flight
   */
  static async getCurrentPrice(flightId) {
    const flight = await this.resetPriceIfExpired(flightId);
    return flight.current_price;
  }

  /**
   * Get pricing statistics for a flight
   * @param {string} flightId - Flight ID to get stats for
   * @returns {Promise<Object>} - Pricing statistics
   */
  static async getPricingStats(flightId) {
    const flight = await Flight.findOne({ flight_id: flightId });

    if (!flight) {
      throw new Error(`Flight ${flightId} not found`);
    }

    const now = new Date();
    const fiveMinutesAgo = new Date(now - 5 * 60 * 1000);
    const recentAttempts = flight.booking_attempts.filter(
      (attempt) => attempt.timestamp >= fiveMinutesAgo
    ).length;

    const priceIncrease = flight.current_price - flight.base_price;
    const priceIncreasePercent =
      flight.base_price > 0
        ? ((priceIncrease / flight.base_price) * 100).toFixed(1)
        : "0.0";

    return {
      flightId: flight.flight_id,
      basePrice: flight.base_price,
      currentPrice: flight.current_price,
      totalAttempts: flight.booking_attempts.length,
      recentAttempts: recentAttempts,
      surgeActive: recentAttempts >= 3,
      priceIncrease: priceIncrease,
      priceIncreasePercent: priceIncreasePercent,
      should_reset: this.shouldResetPrice(flight),
      last_attempt:
        flight.booking_attempts.length > 0
          ? flight.booking_attempts[flight.booking_attempts.length - 1]
              .timestamp
          : null,
    };
  }
}

module.exports = PricingService;
