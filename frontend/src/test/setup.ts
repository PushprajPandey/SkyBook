import "@testing-library/jest-dom";

// Mock environment variables
Object.defineProperty(import.meta, "env", {
  value: {
    VITE_API_URL: "http://localhost:5000/api",
    VITE_NODE_ENV: "test",
  },
  writable: true,
});
