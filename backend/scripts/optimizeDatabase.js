const mongoose = require("mongoose");
const Flight = require("../models/Flight");
const Booking = require("../models/Booking");
const Wallet = require("../models/Wallet");

async function optimizeDatabase() {
  try {
    console.log("🔧 Starting database optimization...");

    // Connect to database
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/flight-booking"
    );
    console.log("✅ Connected to MongoDB");

    // Create indexes for Flight collection
    console.log("📊 Creating indexes for Flight collection...");
    await Flight.collection.createIndex({ flight_id: 1 }, { unique: true });
    await Flight.collection.createIndex({ created_at: 1 });
    await Flight.collection.createIndex({ airline: 1 });
    await Flight.collection.createIndex({ departure_city: 1, arrival_city: 1 });
    await Flight.collection.createIndex({ current_price: 1 });
    await Flight.collection.createIndex({ "booking_attempts.timestamp": 1 });
    console.log("✅ Flight indexes created");

    // Create indexes for Booking collection
    console.log("📊 Creating indexes for Booking collection...");
    await Booking.collection.createIndex({ booking_id: 1 }, { unique: true });
    await Booking.collection.createIndex({ pnr: 1 }, { unique: true });
    await Booking.collection.createIndex({ flight_id: 1 });
    await Booking.collection.createIndex({ booking_date: -1 }); // Descending for recent bookings first
    await Booking.collection.createIndex({ passenger_name: 1 });
    await Booking.collection.createIndex({ status: 1 });
    console.log("✅ Booking indexes created");

    // Create indexes for Wallet collection
    console.log("📊 Creating indexes for Wallet collection...");
    await Wallet.collection.createIndex({ wallet_id: 1 }, { unique: true });
    await Wallet.collection.createIndex({ "transactions.timestamp": -1 });
    await Wallet.collection.createIndex({ "transactions.booking_id": 1 });
    await Wallet.collection.createIndex({ "transactions.type": 1 });
    console.log("✅ Wallet indexes created");

    // Analyze collection statistics
    console.log("📈 Analyzing collection statistics...");

    const flightStats = await Flight.collection.stats();
    const bookingStats = await Booking.collection.stats();
    const walletStats = await Wallet.collection.stats();

    console.log(`📊 Collection Statistics:`);
    console.log(
      `   Flights: ${flightStats.count} documents, ${(
        flightStats.size / 1024
      ).toFixed(2)} KB`
    );
    console.log(
      `   Bookings: ${bookingStats.count} documents, ${(
        bookingStats.size / 1024
      ).toFixed(2)} KB`
    );
    console.log(
      `   Wallets: ${walletStats.count} documents, ${(
        walletStats.size / 1024
      ).toFixed(2)} KB`
    );

    // List all indexes
    console.log("📋 Current indexes:");
    const flightIndexes = await Flight.collection.listIndexes().toArray();
    const bookingIndexes = await Booking.collection.listIndexes().toArray();
    const walletIndexes = await Wallet.collection.listIndexes().toArray();

    console.log(
      "   Flight indexes:",
      flightIndexes.map((idx) => idx.name).join(", ")
    );
    console.log(
      "   Booking indexes:",
      bookingIndexes.map((idx) => idx.name).join(", ")
    );
    console.log(
      "   Wallet indexes:",
      walletIndexes.map((idx) => idx.name).join(", ")
    );

    console.log("✅ Database optimization completed successfully!");
  } catch (error) {
    console.error("❌ Database optimization failed:", error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log("🔌 Database connection closed");
  }
}

// Run optimization if called directly
if (require.main === module) {
  require("dotenv").config();
  optimizeDatabase();
}

module.exports = optimizeDatabase;
