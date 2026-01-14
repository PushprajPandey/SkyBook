const mongoose = require("mongoose");
const Flight = require("../backend/models/Flight");
const Wallet = require("../backend/models/Wallet");
require("dotenv").config();

// Serverless function for database seeding
module.exports = async (req, res) => {
  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: { message: "Method not allowed" },
    });
  }

  try {
    // Connect to MongoDB
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
    }

    // Check if flights already exist
    const existingFlights = await Flight.countDocuments();
    if (existingFlights > 0) {
      return res.json({
        success: true,
        message: `Database already seeded with ${existingFlights} flights`,
        data: { flights: existingFlights },
      });
    }

    // Sample flight data
    const flightData = [
      {
        flight_id: "AI101",
        airline: "Air India",
        departure_city: "Delhi",
        arrival_city: "Mumbai",
        base_price: 2500,
        current_price: 2500,
      },
      {
        flight_id: "6E202",
        airline: "IndiGo",
        departure_city: "Mumbai",
        arrival_city: "Bangalore",
        base_price: 2200,
        current_price: 2200,
      },
      {
        flight_id: "SG303",
        airline: "SpiceJet",
        departure_city: "Delhi",
        arrival_city: "Chennai",
        base_price: 2800,
        current_price: 2800,
      },
      {
        flight_id: "UK404",
        airline: "Vistara",
        departure_city: "Bangalore",
        arrival_city: "Hyderabad",
        base_price: 2100,
        current_price: 2100,
      },
      {
        flight_id: "AI505",
        airline: "Air India",
        departure_city: "Chennai",
        arrival_city: "Kolkata",
        base_price: 2600,
        current_price: 2600,
      },
      {
        flight_id: "6E606",
        airline: "IndiGo",
        departure_city: "Mumbai",
        arrival_city: "Delhi",
        base_price: 2400,
        current_price: 2400,
      },
      {
        flight_id: "SG707",
        airline: "SpiceJet",
        departure_city: "Hyderabad",
        arrival_city: "Mumbai",
        base_price: 2300,
        current_price: 2300,
      },
      {
        flight_id: "UK808",
        airline: "Vistara",
        departure_city: "Kolkata",
        arrival_city: "Delhi",
        base_price: 2700,
        current_price: 2700,
      },
      {
        flight_id: "AI909",
        airline: "Air India",
        departure_city: "Pune",
        arrival_city: "Bangalore",
        base_price: 2000,
        current_price: 2000,
      },
      {
        flight_id: "6E010",
        airline: "IndiGo",
        departure_city: "Ahmedabad",
        arrival_city: "Chennai",
        base_price: 2900,
        current_price: 2900,
      },
      {
        flight_id: "SG111",
        airline: "SpiceJet",
        departure_city: "Jaipur",
        arrival_city: "Mumbai",
        base_price: 2350,
        current_price: 2350,
      },
      {
        flight_id: "UK212",
        airline: "Vistara",
        departure_city: "Goa",
        arrival_city: "Delhi",
        base_price: 2750,
        current_price: 2750,
      },
      {
        flight_id: "AI313",
        airline: "Air India",
        departure_city: "Kochi",
        arrival_city: "Bangalore",
        base_price: 2450,
        current_price: 2450,
      },
      {
        flight_id: "6E414",
        airline: "IndiGo",
        departure_city: "Lucknow",
        arrival_city: "Mumbai",
        base_price: 2650,
        current_price: 2650,
      },
      {
        flight_id: "SG515",
        airline: "SpiceJet",
        departure_city: "Bhubaneswar",
        arrival_city: "Delhi",
        base_price: 2550,
        current_price: 2550,
      },
    ];

    // Insert flights
    const flights = await Flight.insertMany(flightData);

    // Create default wallet if it doesn't exist
    let wallet = await Wallet.findOne({ wallet_id: "default" });
    if (!wallet) {
      wallet = new Wallet({
        wallet_id: "default",
        balance: 50000,
        transactions: [],
      });
      await wallet.save();
    }

    res.json({
      success: true,
      message: "Database seeded successfully",
      data: {
        flights: flights.length,
        wallet_balance: wallet.balance,
      },
    });
  } catch (error) {
    console.error("Seeding error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "SEEDING_ERROR",
        message: "Failed to seed database",
        details: error.message,
      },
    });
  }
};
