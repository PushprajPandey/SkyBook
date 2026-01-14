const request = require("supertest");
const app = require("../server");

describe("Server Setup", () => {
  test("should respond to health check", async () => {
    const response = await request(app).get("/api/health").expect(200);

    expect(response.body).toHaveProperty("status", "OK");
    expect(response.body).toHaveProperty(
      "message",
      "Flight Booking System API is running"
    );
    expect(response.body).toHaveProperty("timestamp");
  });

  test("should handle 404 routes", async () => {
    const response = await request(app).get("/api/nonexistent").expect(404);

    expect(response.body).toHaveProperty("success", false);
    expect(response.body.error).toHaveProperty("code", "ROUTE_NOT_FOUND");
  });
});
