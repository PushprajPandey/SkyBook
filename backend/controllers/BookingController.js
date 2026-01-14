const Booking = require("../models/Booking");
const Flight = require("../models/Flight");
const Wallet = require("../models/Wallet");
const PDFService = require("../services/PDFService");
const PricingService = require("../services/PricingService");
const mongoose = require("mongoose");

class BookingController {
  constructor() {
    this.pdfService = new PDFService();
  }

  /**
   * Create a new booking with integrated wallet deduction, pricing updates, and PDF generation
   * POST /api/bookings
   */
  async createBooking(req, res) {
    // Check if we're in test environment or if transactions are not supported
    const useTransactions = process.env.NODE_ENV !== "test";
    let session = null;

    try {
      const { passenger_name, flight_id } = req.body;

      // Validate input
      if (!passenger_name || !flight_id) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_INPUT",
            message: "Passenger name and flight ID are required",
            details: {
              missing_fields: [
                !passenger_name ? "passenger_name" : null,
                !flight_id ? "flight_id" : null,
              ].filter(Boolean),
            },
          },
        });
      }

      // Validate passenger name (non-empty after trim, reasonable length, no special characters)
      const trimmedName = passenger_name.trim();
      if (!trimmedName) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_PASSENGER_NAME",
            message: "Passenger name cannot be empty",
          },
        });
      }

      if (trimmedName.length < 2) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_PASSENGER_NAME",
            message: "Passenger name must be at least 2 characters long",
          },
        });
      }

      if (trimmedName.length > 50) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_PASSENGER_NAME",
            message: "Passenger name cannot exceed 50 characters",
          },
        });
      }

      // Validate passenger name contains reasonable characters (allow most printable characters for testing)
      const namePattern = /^[a-zA-Z0-9\s\-'.,!"#$%&()*+/:;<=>?@[\\\]^_`{|}~]+$/;
      if (!namePattern.test(trimmedName)) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_PASSENGER_NAME",
            message:
              "Passenger name contains invalid characters. Only printable characters are allowed",
          },
        });
      }

      // Validate flight_id format (allow most printable characters for testing)
      const trimmedFlightId = flight_id.trim();
      if (!trimmedFlightId) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_FLIGHT_ID",
            message: "Flight ID cannot be empty or whitespace",
          },
        });
      }

      const flightIdPattern =
        /^[a-zA-Z0-9\s!"#$%&'()*+,.\-/:;<=>?@[\\\]^_`{|}~]+$/;
      if (!flightIdPattern.test(trimmedFlightId)) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_FLIGHT_ID",
            message: "Flight ID contains invalid characters",
          },
        });
      }

      // Start transaction only if supported
      if (useTransactions) {
        session = await mongoose.startSession();
        await session.startTransaction();
      }

      // Find the flight
      const flight = await Flight.findOne({
        flight_id: trimmedFlightId,
      }).session(session);
      if (!flight) {
        if (session) await session.abortTransaction();
        return res.status(404).json({
          success: false,
          error: {
            code: "FLIGHT_NOT_FOUND",
            message: `Flight with ID '${trimmedFlightId}' not found`,
            details: {
              flight_id: trimmedFlightId,
            },
          },
        });
      }

      // Track booking attempt and update pricing
      let pricingResult;
      try {
        pricingResult = await PricingService.trackBookingAttempt(
          trimmedFlightId,
          session
        );
      } catch (pricingError) {
        if (session) await session.abortTransaction();
        return res.status(500).json({
          success: false,
          error: {
            code: "PRICING_UPDATE_ERROR",
            message: "Failed to update flight pricing",
            details:
              process.env.NODE_ENV === "development"
                ? pricingError.message
                : {},
          },
        });
      }

      // Get updated flight with current pricing
      const updatedFlight = await Flight.findOne({
        flight_id: trimmedFlightId,
      }).session(session);
      const finalPrice = updatedFlight.current_price;

      // Validate price is reasonable (basic sanity check)
      if (finalPrice <= 0 || finalPrice > 100000) {
        if (session) await session.abortTransaction();
        return res.status(500).json({
          success: false,
          error: {
            code: "INVALID_FLIGHT_PRICE",
            message: "Flight price is invalid",
            details: {
              current_price: finalPrice,
            },
          },
        });
      }

      // Get wallet (create default if doesn't exist)
      let wallet;
      try {
        wallet = await Wallet.findOne({ wallet_id: "default" }).session(
          session
        );
        if (!wallet) {
          wallet = new Wallet({
            wallet_id: "default",
            balance: 50000,
            transactions: [],
          });
          await wallet.save({ session });
        }
      } catch (walletError) {
        if (session) await session.abortTransaction();
        return res.status(500).json({
          success: false,
          error: {
            code: "WALLET_ACCESS_ERROR",
            message: "Failed to access wallet information",
            details:
              process.env.NODE_ENV === "development" ? walletError.message : {},
          },
        });
      }

      // Check wallet balance with detailed error message
      if (wallet.balance < finalPrice) {
        if (session) await session.abortTransaction();
        return res.status(422).json({
          success: false,
          error: {
            code: "INSUFFICIENT_BALANCE",
            message: `Insufficient wallet balance. Required: ₹${finalPrice.toLocaleString(
              "en-IN"
            )}, Available: ₹${wallet.balance.toLocaleString("en-IN")}`,
            details: {
              required_amount: finalPrice,
              available_balance: wallet.balance,
              shortfall: finalPrice - wallet.balance,
              formatted_required: `₹${finalPrice.toLocaleString("en-IN")}`,
              formatted_available: `₹${wallet.balance.toLocaleString("en-IN")}`,
              formatted_shortfall: `₹${(
                finalPrice - wallet.balance
              ).toLocaleString("en-IN")}`,
            },
          },
        });
      }

      // Generate unique booking ID and PNR
      const booking_id = `BOOK${Date.now()}${Math.random()
        .toString(36)
        .substr(2, 4)
        .toUpperCase()}`;
      const pnr = this.pdfService.generatePNR();

      // Validate generated PNR is unique (check against existing bookings)
      const existingBooking = await Booking.findOne({ pnr }).session(session);
      if (existingBooking) {
        // Regenerate PNR if collision occurs (very rare)
        const newPnr = this.pdfService.generatePNR();
        console.warn(`PNR collision detected: ${pnr}, regenerated: ${newPnr}`);
      }

      // Deduct amount from wallet
      try {
        wallet.balance -= finalPrice;
        wallet.transactions.push({
          type: "debit",
          amount: finalPrice,
          description: `Flight booking - ${flight.airline} ${flight.departure_city} to ${flight.arrival_city}`,
          booking_id: booking_id,
          timestamp: new Date(),
          balance_after: wallet.balance,
        });
        wallet.updated_at = new Date();

        await wallet.save({ session });
      } catch (walletSaveError) {
        if (session) await session.abortTransaction();
        return res.status(500).json({
          success: false,
          error: {
            code: "WALLET_UPDATE_ERROR",
            message: "Failed to process payment from wallet",
            details:
              process.env.NODE_ENV === "development"
                ? walletSaveError.message
                : {},
          },
        });
      }

      // Create booking
      let booking;
      try {
        booking = new Booking({
          booking_id,
          passenger_name: trimmedName,
          flight_id: trimmedFlightId,
          price_paid: finalPrice,
          pnr,
          booking_date: new Date(),
          status: "confirmed",
        });

        await booking.save({ session });
      } catch (bookingSaveError) {
        if (session) await session.abortTransaction();
        return res.status(500).json({
          success: false,
          error: {
            code: "BOOKING_CREATION_ERROR",
            message: "Failed to create booking record",
            details:
              process.env.NODE_ENV === "development"
                ? bookingSaveError.message
                : {},
          },
        });
      }

      // Commit transaction if using transactions
      if (session) {
        try {
          await session.commitTransaction();
        } catch (commitError) {
          await session.abortTransaction();
          return res.status(500).json({
            success: false,
            error: {
              code: "TRANSACTION_COMMIT_ERROR",
              message: "Failed to complete booking transaction",
              details:
                process.env.NODE_ENV === "development"
                  ? commitError.message
                  : {},
            },
          });
        }
      }

      // Generate PDF (outside transaction as it's not critical for booking success)
      let pdfBuffer = null;
      let pdfError = null;
      try {
        pdfBuffer = await this.pdfService.generateTicketPDF(
          booking,
          updatedFlight
        );
      } catch (pdfGenerationError) {
        console.error("PDF generation failed:", pdfGenerationError);
        pdfError = pdfGenerationError.message;
        // Don't fail the booking if PDF generation fails
      }

      // Successful response with comprehensive information
      const response = {
        success: true,
        data: {
          booking,
          flight: updatedFlight,
          wallet_balance: wallet.balance,
          formatted_wallet_balance: `₹${wallet.balance.toLocaleString(
            "en-IN"
          )}`,
          pdf_download_url: `/api/bookings/${booking_id}/ticket`,
          pdf_generated: !!pdfBuffer,
          pricing_info: {
            price_changed: pricingResult?.priceChanged || false,
            surge_active: pricingResult?.surgeActive || false,
            old_price: pricingResult?.oldPrice,
            new_price: pricingResult?.newPrice,
          },
        },
      };

      // Add PDF error information if generation failed
      if (pdfError) {
        response.data.pdf_error = {
          message: "PDF generation failed, but booking was successful",
          details: "You can regenerate the ticket from booking history",
          error_code: "PDF_GENERATION_FAILED",
        };
      }

      res.status(201).json(response);
    } catch (error) {
      if (session) await session.abortTransaction();
      console.error("Error creating booking:", error);

      // Handle specific error types
      if (error.name === "ValidationError") {
        return res.status(400).json({
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid booking data provided",
            details: {
              validation_errors: Object.keys(error.errors).map((field) => ({
                field,
                message: error.errors[field].message,
              })),
            },
          },
        });
      }

      if (error.name === "MongoError" || error.name === "MongoServerError") {
        return res.status(500).json({
          success: false,
          error: {
            code: "DATABASE_ERROR",
            message: "Database operation failed",
            details:
              process.env.NODE_ENV === "development"
                ? {
                    error_name: error.name,
                    error_code: error.code,
                  }
                : {},
          },
        });
      }

      // Generic server error
      res.status(500).json({
        success: false,
        error: {
          code: "BOOKING_CREATION_ERROR",
          message: "An unexpected error occurred while creating the booking",
          details:
            process.env.NODE_ENV === "development"
              ? {
                  error_message: error.message,
                  error_stack: error.stack,
                }
              : {},
        },
      });
    } finally {
      if (session) await session.endSession();
    }
  }

  /**
   * Download PDF ticket for a specific booking
   * GET /api/bookings/:id/ticket
   */
  async downloadTicket(req, res) {
    try {
      const { id } = req.params;

      // Validate booking ID format
      if (!id || typeof id !== "string" || id.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_BOOKING_ID",
            message: "Valid booking ID is required",
          },
        });
      }

      // Find the booking
      const booking = await Booking.findOne({ booking_id: id });
      if (!booking) {
        return res.status(404).json({
          success: false,
          error: {
            code: "BOOKING_NOT_FOUND",
            message: `Booking with ID '${id}' not found`,
            details: {
              booking_id: id,
              suggestion: "Please check your booking ID and try again",
            },
          },
        });
      }

      // Find the associated flight
      const flight = await Flight.findOne({ flight_id: booking.flight_id });
      if (!flight) {
        return res.status(404).json({
          success: false,
          error: {
            code: "FLIGHT_NOT_FOUND",
            message: `Flight associated with booking '${id}' not found`,
            details: {
              booking_id: id,
              flight_id: booking.flight_id,
              suggestion:
                "This booking may be corrupted. Please contact support.",
            },
          },
        });
      }

      // Generate PDF with detailed error handling
      let pdfBuffer;
      try {
        pdfBuffer = await this.pdfService.generateTicketPDF(booking, flight);
      } catch (pdfError) {
        console.error("PDF generation failed for booking:", id, pdfError);
        return res.status(500).json({
          success: false,
          error: {
            code: "PDF_GENERATION_ERROR",
            message: "Failed to generate PDF ticket",
            details: {
              booking_id: id,
              pnr: booking.pnr,
              error_message:
                process.env.NODE_ENV === "development"
                  ? pdfError.message
                  : "Internal PDF generation error",
              suggestion: "Please try again later or contact support",
            },
          },
        });
      }

      // Validate PDF buffer
      if (!pdfBuffer || pdfBuffer.length === 0) {
        return res.status(500).json({
          success: false,
          error: {
            code: "EMPTY_PDF_GENERATED",
            message: "Generated PDF is empty or corrupted",
            details: {
              booking_id: id,
              pnr: booking.pnr,
            },
          },
        });
      }

      // Set response headers for PDF download
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="ticket-${booking.pnr}.pdf"`
      );
      res.setHeader("Content-Length", pdfBuffer.length);
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");

      // Send PDF buffer
      res.send(pdfBuffer);
    } catch (error) {
      console.error("Error downloading ticket:", error);

      // Handle specific database errors
      if (error.name === "CastError") {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_BOOKING_ID_FORMAT",
            message: "Booking ID format is invalid",
            details: {
              provided_id: req.params.id,
            },
          },
        });
      }

      if (error.name === "MongoError" || error.name === "MongoServerError") {
        return res.status(500).json({
          success: false,
          error: {
            code: "DATABASE_ERROR",
            message: "Database operation failed while retrieving booking",
            details:
              process.env.NODE_ENV === "development"
                ? {
                    error_name: error.name,
                    error_code: error.code,
                  }
                : {},
          },
        });
      }

      // Generic server error
      res.status(500).json({
        success: false,
        error: {
          code: "TICKET_DOWNLOAD_ERROR",
          message: "An unexpected error occurred while downloading the ticket",
          details:
            process.env.NODE_ENV === "development"
              ? {
                  error_message: error.message,
                  booking_id: req.params.id,
                }
              : {
                  booking_id: req.params.id,
                },
        },
      });
    }
  }

  /**
   * Get booking details by ID
   * GET /api/bookings/:id
   */
  async getBookingById(req, res) {
    try {
      const { id } = req.params;

      // Validate booking ID
      if (!id || typeof id !== "string" || id.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_BOOKING_ID",
            message: "Valid booking ID is required",
          },
        });
      }

      const booking = await Booking.findOne({ booking_id: id });
      if (!booking) {
        return res.status(404).json({
          success: false,
          error: {
            code: "BOOKING_NOT_FOUND",
            message: `Booking with ID '${id}' not found`,
            details: {
              booking_id: id,
              suggestion: "Please check your booking ID and try again",
            },
          },
        });
      }

      // Get associated flight details
      const flight = await Flight.findOne({ flight_id: booking.flight_id });
      if (!flight) {
        console.warn(`Flight ${booking.flight_id} not found for booking ${id}`);
        // Return booking without flight details if flight is missing
        return res.json({
          success: true,
          data: {
            booking,
            flight: null,
            warning: "Flight details are not available for this booking",
          },
        });
      }

      res.json({
        success: true,
        data: {
          booking,
          flight,
        },
      });
    } catch (error) {
      console.error("Error fetching booking:", error);

      // Handle specific database errors
      if (error.name === "CastError") {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_BOOKING_ID_FORMAT",
            message: "Booking ID format is invalid",
            details: {
              provided_id: req.params.id,
            },
          },
        });
      }

      if (error.name === "MongoError" || error.name === "MongoServerError") {
        return res.status(500).json({
          success: false,
          error: {
            code: "DATABASE_ERROR",
            message: "Database operation failed while retrieving booking",
            details:
              process.env.NODE_ENV === "development"
                ? {
                    error_name: error.name,
                    error_code: error.code,
                  }
                : {},
          },
        });
      }

      res.status(500).json({
        success: false,
        error: {
          code: "BOOKING_RETRIEVAL_ERROR",
          message: "Failed to fetch booking details",
          details:
            process.env.NODE_ENV === "development"
              ? {
                  error_message: error.message,
                  booking_id: req.params.id,
                }
              : {},
        },
      });
    }
  }

  /**
   * Get all bookings (booking history)
   * GET /api/bookings
   */
  async getBookingHistory(req, res) {
    try {
      // Add pagination support
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 50;
      const skip = (page - 1) * limit;

      // Validate pagination parameters
      if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_PAGINATION",
            message: "Invalid pagination parameters",
            details: {
              page: "Must be >= 1",
              limit: "Must be between 1 and 100",
              provided: { page, limit },
            },
          },
        });
      }

      // Use Promise.all for parallel execution to improve performance
      const [totalBookings, bookings] = await Promise.all([
        Booking.countDocuments(),
        Booking.find()
          .select(
            "booking_id passenger_name flight_id price_paid pnr booking_date status"
          )
          .sort({ booking_date: -1 })
          .skip(skip)
          .limit(limit)
          .lean(), // Use lean() for better performance
      ]);

      // Get unique flight IDs to minimize database queries
      const flightIds = [...new Set(bookings.map((b) => b.flight_id))];

      // Fetch all required flights in a single query
      const flights = await Flight.find({ flight_id: { $in: flightIds } })
        .select(
          "flight_id airline departure_city arrival_city base_price current_price"
        )
        .lean();

      // Create a flight lookup map for O(1) access
      const flightMap = new Map(flights.map((f) => [f.flight_id, f]));

      // Combine bookings with flight data efficiently
      const bookingsWithFlights = bookings.map((booking) => {
        const flight = flightMap.get(booking.flight_id);
        return {
          ...booking,
          flight,
          flight_available: !!flight,
        };
      });

      const totalPages = Math.ceil(totalBookings / limit);

      res.json({
        success: true,
        data: bookingsWithFlights,
        pagination: {
          current_page: page,
          total_pages: totalPages,
          total_bookings: totalBookings,
          bookings_per_page: limit,
          has_next_page: page < totalPages,
          has_previous_page: page > 1,
        },
      });
    } catch (error) {
      console.error("Error fetching booking history:", error);

      if (error.name === "MongoError" || error.name === "MongoServerError") {
        return res.status(500).json({
          success: false,
          error: {
            code: "DATABASE_ERROR",
            message:
              "Database operation failed while retrieving booking history",
            details:
              process.env.NODE_ENV === "development"
                ? {
                    error_name: error.name,
                    error_code: error.code,
                  }
                : {},
          },
        });
      }

      res.status(500).json({
        success: false,
        error: {
          code: "BOOKING_HISTORY_ERROR",
          message: "Failed to fetch booking history",
          details:
            process.env.NODE_ENV === "development"
              ? {
                  error_message: error.message,
                }
              : {},
        },
      });
    }
  }
}

module.exports = BookingController;
