/**
 * Performance monitoring middleware
 * Tracks response times and logs slow queries
 */

const Logger = require("../utils/logger");

const performanceMonitor = (req, res, next) => {
  const startTime = Date.now();

  // Override res.json to capture response time
  const originalJson = res.json;
  res.json = function (data) {
    const endTime = Date.now();
    const responseTime = endTime - startTime;

    // Log slow requests (> 1000ms)
    if (responseTime > 1000) {
      Logger.warn(
        `Slow request detected: ${req.method} ${req.path} - ${responseTime}ms`,
        {
          method: req.method,
          path: req.path,
          responseTime,
          statusCode: res.statusCode,
        }
      );
    }

    // Add performance headers
    res.set("X-Response-Time", `${responseTime}ms`);

    // Log API usage for monitoring
    if (process.env.NODE_ENV === "development") {
      Logger.debug(
        `API Request: ${req.method} ${req.path} - ${responseTime}ms - ${res.statusCode}`,
        {
          method: req.method,
          path: req.path,
          responseTime,
          statusCode: res.statusCode,
        }
      );
    }

    return originalJson.call(this, data);
  };

  next();
};

module.exports = performanceMonitor;
