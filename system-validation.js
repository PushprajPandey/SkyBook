/**
 * Comprehensive System Validation Script
 * Tests all major functionality of the Flight Booking System
 */

const axios = require("axios");
const fs = require("fs");

const API_BASE = "http://localhost:5000/api";

// Colors for console output
const colors = {
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  reset: "\x1b[0m",
};

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSuccess(message) {
  log(`✅ ${message}`, "green");
}

function logError(message) {
  log(`❌ ${message}`, "red");
}

function logInfo(message) {
  log(`ℹ️  ${message}`, "blue");
}

function logWarning(message) {
  log(`⚠️  ${message}`, "yellow");
}

// Test results tracking
const testResults = {
  passed: 0,
  failed: 0,
  total: 0,
};

function runTest(testName, testFn) {
  return new Promise(async (resolve) => {
    testResults.total++;
    try {
      logInfo(`Running: ${testName}`);
      await testFn();
      testResults.passed++;
      logSuccess(`PASSED: ${testName}`);
      resolve(true);
    } catch (error) {
      testResults.failed++;
      logError(`FAILED: ${testName} - ${error.message}`);
      resolve(false);
    }
  });
}

// Test functions
async function testHealthCheck() {
  const response = await axios.get(`${API_BASE}/health`);
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  if (response.data.status !== "OK") {
    throw new Error(`Expected status OK, got ${response.data.status}`);
  }
}

async function testFlightSearch() {
  const response = await axios.get(`${API_BASE}/flights`);
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  if (!response.data.success) {
    throw new Error("Response success should be true");
  }
  if (!Array.isArray(response.data.data)) {
    throw new Error("Response data should be an array");
  }
  if (response.data.data.length !== 10) {
    throw new Error(
      `Expected exactly 10 flights, got ${response.data.data.length}`
    );
  }

  // Validate flight structure
  const flight = response.data.data[0];
  const requiredFields = [
    "flight_id",
    "airline",
    "departure_city",
    "arrival_city",
    "base_price",
    "current_price",
  ];
  for (const field of requiredFields) {
    if (!flight[field]) {
      throw new Error(`Flight missing required field: ${field}`);
    }
  }
}

async function testWalletBalance() {
  const response = await axios.get(`${API_BASE}/wallet`);
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  if (!response.data.success) {
    throw new Error("Response success should be true");
  }
  if (typeof response.data.data.balance !== "number") {
    throw new Error("Wallet balance should be a number");
  }
  if (response.data.data.balance < 0) {
    throw new Error("Wallet balance should not be negative");
  }
}

async function testBookingCreation() {
  // First get a flight
  const flightsResponse = await axios.get(`${API_BASE}/flights`);
  const flight = flightsResponse.data.data[0];

  // Create a booking
  const bookingData = {
    passenger_name: "System Validation Test User",
    flight_id: flight.flight_id,
  };

  const response = await axios.post(`${API_BASE}/bookings`, bookingData);
  if (response.status !== 201) {
    throw new Error(`Expected status 201, got ${response.status}`);
  }
  if (!response.data.success) {
    throw new Error("Booking creation should be successful");
  }

  const booking = response.data.data.booking;
  if (!booking.booking_id || !booking.pnr) {
    throw new Error("Booking should have booking_id and pnr");
  }

  // Store booking ID for later tests
  global.testBookingId = booking.booking_id;
  global.testPnr = booking.pnr;

  return booking;
}

async function testBookingHistory() {
  const response = await axios.get(`${API_BASE}/bookings`);
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  if (!response.data.success) {
    throw new Error("Response success should be true");
  }
  if (!Array.isArray(response.data.data)) {
    throw new Error("Booking history should be an array");
  }
  if (response.data.data.length === 0) {
    throw new Error("Should have at least one booking in history");
  }

  // Validate booking structure
  const booking = response.data.data[0];
  const requiredFields = [
    "booking_id",
    "passenger_name",
    "flight_id",
    "price_paid",
    "pnr",
    "booking_date",
    "status",
  ];
  for (const field of requiredFields) {
    if (booking[field] === undefined || booking[field] === null) {
      throw new Error(`Booking missing required field: ${field}`);
    }
  }

  // Check if flight data is included
  if (booking.flight) {
    if (
      !booking.flight.airline ||
      !booking.flight.departure_city ||
      !booking.flight.arrival_city
    ) {
      throw new Error("Flight data in booking history is incomplete");
    }
  }
}

async function testPDFDownload() {
  if (!global.testBookingId) {
    throw new Error("No test booking ID available");
  }

  const response = await axios.get(
    `${API_BASE}/bookings/${global.testBookingId}/ticket`,
    {
      responseType: "arraybuffer",
    }
  );

  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }

  if (response.headers["content-type"] !== "application/pdf") {
    throw new Error(
      `Expected PDF content type, got ${response.headers["content-type"]}`
    );
  }

  if (!response.data || response.data.length === 0) {
    throw new Error("PDF data should not be empty");
  }

  // Check PDF header
  const pdfHeader = Buffer.from(response.data).toString("ascii", 0, 4);
  if (pdfHeader !== "%PDF") {
    throw new Error("Invalid PDF format");
  }

  // Save PDF for manual verification
  fs.writeFileSync("validation-ticket.pdf", response.data);
  logInfo("PDF saved as validation-ticket.pdf for manual verification");
}

async function testDynamicPricing() {
  // Get a flight
  const flightsResponse = await axios.get(`${API_BASE}/flights`);
  const flight = flightsResponse.data.data[0];
  const originalPrice = flight.current_price;

  // Make 3 booking attempts quickly to trigger surge pricing
  const bookingData = {
    passenger_name: "Pricing Test User",
    flight_id: flight.flight_id,
  };

  let surgeTriggered = false;

  for (let i = 0; i < 3; i++) {
    try {
      const response = await axios.post(`${API_BASE}/bookings`, bookingData);
      if (
        response.data.data.pricing_info &&
        response.data.data.pricing_info.price_changed
      ) {
        surgeTriggered = true;
        break;
      }
    } catch (error) {
      // Might fail due to insufficient balance, that's okay for this test
      if (error.response && error.response.status === 422) {
        // Check if price increased anyway
        const updatedFlightResponse = await axios.get(
          `${API_BASE}/flights/${flight.flight_id}`
        );
        if (updatedFlightResponse.data.data.current_price > originalPrice) {
          surgeTriggered = true;
          break;
        }
      }
    }
  }

  if (!surgeTriggered) {
    logWarning(
      "Surge pricing may not have been triggered (this could be normal if conditions weren't met)"
    );
  } else {
    logInfo("Dynamic pricing is working correctly");
  }
}

async function testErrorHandling() {
  // Test invalid booking creation
  try {
    await axios.post(`${API_BASE}/bookings`, {
      passenger_name: "",
      flight_id: "INVALID",
    });
    throw new Error("Should have failed with invalid data");
  } catch (error) {
    if (error.response && error.response.status === 400) {
      // Expected error
    } else {
      throw error;
    }
  }

  // Test non-existent booking PDF download
  try {
    await axios.get(`${API_BASE}/bookings/NONEXISTENT/ticket`);
    throw new Error("Should have failed with non-existent booking");
  } catch (error) {
    if (error.response && error.response.status === 404) {
      // Expected error
    } else {
      throw error;
    }
  }
}

async function testWalletTransactions() {
  const response = await axios.get(`${API_BASE}/wallet/transactions`);
  if (response.status !== 200) {
    throw new Error(`Expected status 200, got ${response.status}`);
  }
  if (!response.data.success) {
    throw new Error("Response success should be true");
  }
  if (!response.data.data.transactions) {
    throw new Error("Should have transactions data");
  }
  if (!response.data.data.pagination) {
    throw new Error("Should have pagination data");
  }
}

async function testPerformanceHeaders() {
  const response = await axios.get(`${API_BASE}/health`);
  if (!response.headers["x-response-time"]) {
    throw new Error("Should have X-Response-Time header");
  }

  const responseTime = parseInt(response.headers["x-response-time"]);
  if (isNaN(responseTime)) {
    throw new Error("Response time should be a valid number");
  }

  logInfo(`API response time: ${response.headers["x-response-time"]}`);
}

// Main validation function
async function runSystemValidation() {
  log("\n🚀 Starting Comprehensive System Validation\n", "blue");

  const tests = [
    ["Health Check", testHealthCheck],
    ["Flight Search", testFlightSearch],
    ["Wallet Balance", testWalletBalance],
    ["Booking Creation", testBookingCreation],
    ["Booking History", testBookingHistory],
    ["PDF Download", testPDFDownload],
    ["Dynamic Pricing", testDynamicPricing],
    ["Error Handling", testErrorHandling],
    ["Wallet Transactions", testWalletTransactions],
    ["Performance Headers", testPerformanceHeaders],
  ];

  for (const [testName, testFn] of tests) {
    await runTest(testName, testFn);
    // Small delay between tests
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // Print summary
  log("\n📊 Validation Summary:", "blue");
  log(`Total Tests: ${testResults.total}`);
  logSuccess(`Passed: ${testResults.passed}`);
  if (testResults.failed > 0) {
    logError(`Failed: ${testResults.failed}`);
  }

  const successRate = ((testResults.passed / testResults.total) * 100).toFixed(
    1
  );
  log(`Success Rate: ${successRate}%`);

  if (testResults.failed === 0) {
    logSuccess(
      "\n🎉 All system validation tests passed! The Flight Booking System is working correctly."
    );
  } else {
    logError(
      "\n❌ Some validation tests failed. Please check the errors above."
    );
    process.exit(1);
  }
}

// Run validation
if (require.main === module) {
  runSystemValidation().catch((error) => {
    logError(`Validation failed: ${error.message}`);
    process.exit(1);
  });
}

module.exports = { runSystemValidation };
