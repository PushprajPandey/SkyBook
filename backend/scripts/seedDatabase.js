const mongoose = require("mongoose");
const Flight = require("../models/Flight");
const Wallet = require("../models/Wallet");
require("dotenv").config();

// Sample flight data with realistic airline names and city pairs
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
    flight_id: "SG201",
    airline: "SpiceJet",
    departure_city: "Bangalore",
    arrival_city: "Chennai",
    base_price: 2200,
    current_price: 2200,
  },
  {
    flight_id: "UK301",
    airline: "Vistara",
    departure_city: "Mumbai",
    arrival_city: "Kolkata",
    base_price: 2800,
    current_price: 2800,
  },
  {
    flight_id: "AI102",
    airline: "Air India",
    departure_city: "Delhi",
    arrival_city: "Bangalore",
    base_price: 2600,
    current_price: 2600,
  },
  {
    flight_id: "IG401",
    airline: "IndiGo",
    departure_city: "Chennai",
    arrival_city: "Hyderabad",
    base_price: 2100,
    current_price: 2100,
  },
  {
    flight_id: "SG202",
    airline: "SpiceJet",
    departure_city: "Pune",
    arrival_city: "Goa",
    base_price: 2300,
    current_price: 2300,
  },
  {
    flight_id: "UK302",
    airline: "Vistara",
    departure_city: "Delhi",
    arrival_city: "Kolkata",
    base_price: 2700,
    current_price: 2700,
  },
  {
    flight_id: "AI103",
    airline: "Air India",
    departure_city: "Mumbai",
    arrival_city: "Ahmedabad",
    base_price: 2400,
    current_price: 2400,
  },
  {
    flight_id: "IG402",
    airline: "IndiGo",
    departure_city: "Bangalore",
    arrival_city: "Kochi",
    base_price: 2900,
    current_price: 2900,
  },
  {
    flight_id: "SG203",
    airline: "SpiceJet",
    departure_city: "Jaipur",
    arrival_city: "Mumbai",
    base_price: 2800,
    current_price: 2800,
  },
  {
    flight_id: "UK303",
    airline: "Vistara",
    departure_city: "Chennai",
    arrival_city: "Delhi",
    base_price: 2950,
    current_price: 2950,
  },
  {
    flight_id: "AI104",
    airline: "Air India",
    departure_city: "Hyderabad",
    arrival_city: "Pune",
    base_price: 2350,
    current_price: 2350,
  },
  {
    flight_id: "IG403",
    airline: "IndiGo",
    departure_city: "Kolkata",
    arrival_city: "Bhubaneswar",
    base_price: 2150,
    current_price: 2150,
  },
  {
    flight_id: "SG204",
    airline: "SpiceJet",
    departure_city: "Ahmedabad",
    arrival_city: "Bangalore",
    base_price: 2750,
    current_price: 2750,
  },
  {
    flight_id: "UK304",
    airline: "Vistara",
    departure_city: "Goa",
    arrival_city: "Chennai",
    base_price: 2650,
    current_price: 2650,
  },
  {
    flight_id: "AI105",
    airline: "Air India",
    departure_city: "Kochi",
    arrival_city: "Mumbai",
    base_price: 2850,
    current_price: 2850,
  },
  {
    flight_id: "IG404",
    airline: "IndiGo",
    departure_city: "Delhi",
    arrival_city: "Jaipur",
    base_price: 2000,
    current_price: 2000,
  },
  {
    flight_id: "SG205",
    airline: "SpiceJet",
    departure_city: "Bhubaneswar",
    arrival_city: "Kolkata",
    base_price: 2050,
    current_price: 2050,
  },
  {
    flight_id: "UK305",
    airline: "Vistara",
    departure_city: "Pune",
    arrival_city: "Delhi",
    base_price: 2550,
    current_price: 2550,
  },
  {
    flight_id: "AI106",
    airline: "Air India",
    departure_city: "Chennai",
    arrival_city: "Bangalore",
    base_price: 2250,
    current_price: 2250,
  },
];

// Function to connect to database
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("MongoDB Connected for seeding...");
  } catch (error) {
    console.error("Database connection error:", error.message);
    process.exit(1);
  }
};

// Function to seed flights
const seedFlights = async () => {
  try {
    console.log("Starting flight seeding process...");

    // Check if flights already exist
    const existingFlights = await Flight.countDocuments();
    if (existingFlights > 0) {
      console.log(
        `Found ${existingFlights} existing flights. Skipping flight seeding to prevent duplicates.`
      );
      console.log(
        "To re-seed flights, please clear the flights collection first."
      );
      return false;
    }

    // Insert flight data
    const flights = await Flight.insertMany(flightData);
    console.log(`✅ Successfully seeded ${flights.length} flights`);

    // Verify seeded data meets requirements
    const priceValidation = await Flight.find({
      $or: [{ base_price: { $lt: 2000 } }, { base_price: { $gt: 3000 } }],
    });

    if (priceValidation.length > 0) {
      console.error(
        "❌ Error: Some flights have prices outside the ₹2000-₹3000 range"
      );
      return false;
    }

    // Verify current_price is set correctly
    const priceConsistency = await Flight.find({
      $expr: { $ne: ["$base_price", "$current_price"] },
    });

    if (priceConsistency.length > 0) {
      console.error(
        "❌ Error: Some flights have current_price different from base_price"
      );
      return false;
    }

    console.log("✅ All flights meet price requirements (₹2000-₹3000)");
    console.log("✅ All flights have current_price set to base_price");

    return true;
  } catch (error) {
    console.error("❌ Error seeding flights:", error.message);
    return false;
  }
};

// Function to seed default wallet
const seedWallet = async () => {
  try {
    console.log("Setting up default wallet...");

    // Get or create default wallet
    const wallet = await Wallet.getDefaultWallet();
    console.log(
      `✅ Default wallet ready with balance: ₹${wallet.balance.toLocaleString(
        "en-IN"
      )}`
    );

    return true;
  } catch (error) {
    console.error("❌ Error setting up wallet:", error.message);
    return false;
  }
};

// Function to display seeded data summary
const displaySummary = async () => {
  try {
    console.log("\n📊 Database Seeding Summary:");
    console.log("================================");

    const flightCount = await Flight.countDocuments();
    const walletCount = await Wallet.countDocuments();

    console.log(`Flights: ${flightCount}`);
    console.log(`Wallets: ${walletCount}`);

    if (flightCount > 0) {
      const priceRange = await Flight.aggregate([
        {
          $group: {
            _id: null,
            minPrice: { $min: "$base_price" },
            maxPrice: { $max: "$base_price" },
            avgPrice: { $avg: "$base_price" },
          },
        },
      ]);

      if (priceRange.length > 0) {
        const { minPrice, maxPrice, avgPrice } = priceRange[0];
        console.log(`Price Range: ₹${minPrice} - ₹${maxPrice}`);
        console.log(`Average Price: ₹${Math.round(avgPrice)}`);
      }

      // Show sample flights
      console.log("\n✈️  Sample Flights:");
      const sampleFlights = await Flight.find()
        .limit(5)
        .select("flight_id airline departure_city arrival_city base_price");
      sampleFlights.forEach((flight) => {
        console.log(
          `  ${flight.flight_id} - ${flight.airline}: ${flight.departure_city} → ${flight.arrival_city} (₹${flight.base_price})`
        );
      });
    }

    if (walletCount > 0) {
      const defaultWallet = await Wallet.findOne({ wallet_id: "default" });
      if (defaultWallet) {
        console.log(
          `\n💰 Default Wallet Balance: ₹${defaultWallet.balance.toLocaleString(
            "en-IN"
          )}`
        );
      }
    }

    console.log("\n🎉 Database seeding completed successfully!");
    console.log(
      "You can now start the server and begin testing the flight booking system."
    );
  } catch (error) {
    console.error("❌ Error displaying summary:", error.message);
  }
};

// Main seeding function
const seedDatabase = async () => {
  try {
    console.log("🌱 Starting database seeding process...\n");

    await connectDB();

    const flightSuccess = await seedFlights();
    const walletSuccess = await seedWallet();

    if (flightSuccess && walletSuccess) {
      await displaySummary();
    } else {
      console.log(
        "\n❌ Seeding completed with some errors. Please check the logs above."
      );
    }
  } catch (error) {
    console.error("❌ Fatal error during seeding:", error.message);
  } finally {
    await mongoose.connection.close();
    console.log("\n📝 Database connection closed.");
    process.exit(0);
  }
};

// Function to clear all data (useful for development)
const clearDatabase = async () => {
  try {
    console.log("🧹 Clearing database...");

    await connectDB();

    await Flight.deleteMany({});
    await Wallet.deleteMany({});

    console.log("✅ Database cleared successfully");
  } catch (error) {
    console.error("❌ Error clearing database:", error.message);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

// Check command line arguments
const args = process.argv.slice(2);

if (args.includes("--clear")) {
  clearDatabase();
} else {
  seedDatabase();
}

module.exports = {
  seedDatabase,
  clearDatabase,
  flightData,
};
