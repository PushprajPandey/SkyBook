const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

const bookingSchema = new mongoose.Schema({
  booking_id: {
    type: String,
    required: [true, "Booking ID is required"],
    unique: true,
    default: () =>
      `BK${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`,
  },
  passenger_name: {
    type: String,
    required: [true, "Passenger name is required"],
    trim: true,
    minlength: [2, "Passenger name must be at least 2 characters"],
    maxlength: [100, "Passenger name cannot exceed 100 characters"],
  },
  flight_id: {
    type: String,
    required: [true, "Flight ID is required"],
    ref: "Flight",
  },
  price_paid: {
    type: Number,
    required: [true, "Price paid is required"],
    min: [0, "Price paid cannot be negative"],
  },
  pnr: {
    type: String,
    required: [true, "PNR is required"],
    unique: true,
    default: () => generatePNR(),
  },
  booking_date: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: {
      values: ["confirmed", "cancelled"],
      message: "Status must be either confirmed or cancelled",
    },
    default: "confirmed",
  },
  pdf_path: {
    type: String,
    default: null,
  },
});

// Function to generate unique PNR (Passenger Name Record)
function generatePNR() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let pnr = "";
  for (let i = 0; i < 6; i++) {
    pnr += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pnr;
}

// Index for faster queries
bookingSchema.index({ flight_id: 1 });
bookingSchema.index({ passenger_name: 1 });
bookingSchema.index({ booking_date: -1 }); // Most recent first
bookingSchema.index({ pnr: 1 }, { unique: true });
bookingSchema.index({ booking_id: 1 }, { unique: true });

// Virtual for formatted booking date
bookingSchema.virtual("formatted_booking_date").get(function () {
  return this.booking_date.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
});

// Instance method to cancel booking
bookingSchema.methods.cancelBooking = function () {
  this.status = "cancelled";
  return this.save();
};

// Instance method to confirm booking
bookingSchema.methods.confirmBooking = function () {
  this.status = "confirmed";
  return this.save();
};

// Instance method to check if booking is active
bookingSchema.methods.isActive = function () {
  return this.status === "confirmed";
};

// Static method to find bookings by passenger
bookingSchema.statics.findByPassenger = function (passengerName) {
  return this.find({
    passenger_name: new RegExp(passengerName, "i"),
    status: "confirmed",
  }).sort({ booking_date: -1 });
};

// Static method to find bookings by flight
bookingSchema.statics.findByFlight = function (flightId) {
  return this.find({
    flight_id: flightId,
    status: "confirmed",
  }).sort({ booking_date: -1 });
};

// Static method to get booking history with pagination
bookingSchema.statics.getBookingHistory = function (page = 1, limit = 10) {
  const skip = (page - 1) * limit;
  return this.find({ status: "confirmed" })
    .sort({ booking_date: -1 })
    .skip(skip)
    .limit(limit)
    .populate("flight_id", "airline departure_city arrival_city");
};

// Pre-save middleware to ensure PNR uniqueness
bookingSchema.pre("save", async function (next) {
  if (this.isNew && !this.pnr) {
    let pnr;
    let isUnique = false;

    // Keep generating PNR until we find a unique one
    while (!isUnique) {
      pnr = generatePNR();
      const existingBooking = await this.constructor.findOne({ pnr });
      if (!existingBooking) {
        isUnique = true;
        this.pnr = pnr;
      }
    }
  }
  next();
});

// Pre-save middleware to ensure booking_id uniqueness
bookingSchema.pre("save", async function (next) {
  if (this.isNew && !this.booking_id) {
    let bookingId;
    let isUnique = false;

    // Keep generating booking_id until we find a unique one
    while (!isUnique) {
      bookingId = `BK${Date.now()}${Math.random()
        .toString(36)
        .substr(2, 4)
        .toUpperCase()}`;
      const existingBooking = await this.constructor.findOne({
        booking_id: bookingId,
      });
      if (!existingBooking) {
        isUnique = true;
        this.booking_id = bookingId;
      }
    }
  }
  next();
});

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;
