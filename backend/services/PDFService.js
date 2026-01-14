const PDFDocument = require("pdfkit");
const { v4: uuidv4 } = require("uuid");

class PDFService {
  /**
   * Generate a PDF ticket for a booking
   * @param {Object} bookingData - Complete booking information
   * @param {Object} flightData - Flight details
   * @returns {Buffer} PDF buffer
   */
  generateTicketPDF(bookingData, flightData) {
    const doc = new PDFDocument({ margin: 50 });
    const buffers = [];

    // Collect PDF data
    doc.on("data", buffers.push.bind(buffers));

    // Add content to PDF
    this.addHeader(doc);
    this.addFlightDetails(doc, flightData);
    this.addPassengerDetails(doc, bookingData);
    this.addPricingDetails(doc, bookingData);
    this.addBookingDetails(doc, bookingData);
    this.addFooter(doc);

    // Finalize the PDF
    doc.end();

    return new Promise((resolve) => {
      doc.on("end", () => {
        const pdfBuffer = Buffer.concat(buffers);
        resolve(pdfBuffer);
      });
    });
  }

  /**
   * Generate a unique PNR (Passenger Name Record)
   * @returns {string} Unique PNR
   */
  generatePNR() {
    // Generate a 6-character alphanumeric PNR
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let pnr = "";
    for (let i = 0; i < 6; i++) {
      pnr += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pnr;
  }

  /**
   * Add header section to PDF
   * @param {PDFDocument} doc - PDF document instance
   */
  addHeader(doc) {
    doc
      .fontSize(24)
      .font("Helvetica-Bold")
      .text("FLIGHT TICKET", { align: "center" })
      .moveDown(0.5);

    doc
      .fontSize(12)
      .font("Helvetica")
      .text("Electronic Ticket Confirmation", { align: "center" })
      .moveDown(1);

    // Add a line separator
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke().moveDown(1);
  }

  /**
   * Add flight details section to PDF
   * @param {PDFDocument} doc - PDF document instance
   * @param {Object} flightData - Flight information
   */
  addFlightDetails(doc, flightData) {
    doc
      .fontSize(16)
      .font("Helvetica-Bold")
      .text("FLIGHT DETAILS", { underline: true })
      .moveDown(0.5);

    doc
      .fontSize(12)
      .font("Helvetica")
      .text(`Flight ID: ${flightData.flight_id}`, { continued: true })
      .text(`    Airline: ${flightData.airline}`, { align: "right" })
      .moveDown(0.3);

    doc
      .text(`Route: ${flightData.departure_city} → ${flightData.arrival_city}`)
      .moveDown(1);
  }

  /**
   * Add passenger details section to PDF
   * @param {PDFDocument} doc - PDF document instance
   * @param {Object} bookingData - Booking information
   */
  addPassengerDetails(doc, bookingData) {
    doc
      .fontSize(16)
      .font("Helvetica-Bold")
      .text("PASSENGER DETAILS", { underline: true })
      .moveDown(0.5);

    doc
      .fontSize(12)
      .font("Helvetica")
      .text(`Passenger Name: ${bookingData.passenger_name}`, {
        continued: true,
      })
      .text(`    PNR: ${bookingData.pnr}`, { align: "right" })
      .moveDown(1);
  }

  /**
   * Add pricing details section to PDF
   * @param {PDFDocument} doc - PDF document instance
   * @param {Object} bookingData - Booking information
   */
  addPricingDetails(doc, bookingData) {
    doc
      .fontSize(16)
      .font("Helvetica-Bold")
      .text("PRICING DETAILS", { underline: true })
      .moveDown(0.5);

    doc
      .fontSize(12)
      .font("Helvetica")
      .text(`Amount Paid: ₹${bookingData.price_paid}`)
      .moveDown(1);
  }

  /**
   * Add booking details section to PDF
   * @param {PDFDocument} doc - PDF document instance
   * @param {Object} bookingData - Booking information
   */
  addBookingDetails(doc, bookingData) {
    doc
      .fontSize(16)
      .font("Helvetica-Bold")
      .text("BOOKING DETAILS", { underline: true })
      .moveDown(0.5);

    const bookingDate = new Date(bookingData.booking_date);
    const formattedDate = bookingDate.toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    doc
      .fontSize(12)
      .font("Helvetica")
      .text(`Booking ID: ${bookingData.booking_id}`)
      .text(`Booking Date: ${formattedDate}`)
      .text(`Status: ${bookingData.status || "Confirmed"}`)
      .moveDown(1);
  }

  /**
   * Add footer section to PDF
   * @param {PDFDocument} doc - PDF document instance
   */
  addFooter(doc) {
    // Add a line separator
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke().moveDown(0.5);

    doc
      .fontSize(10)
      .font("Helvetica")
      .text("Terms and Conditions:", { continued: true })
      .text(
        " This is an electronic ticket. Please carry a valid ID for travel.",
        { align: "left" }
      )
      .moveDown(0.3)
      .text(
        "For support, contact customer service at support@flightbooking.com"
      )
      .moveDown(0.3)
      .text(`Generated on: ${new Date().toLocaleString("en-IN")}`, {
        align: "center",
      });
  }
}

module.exports = PDFService;
