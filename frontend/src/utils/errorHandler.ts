import type { ApiError } from "../types/api";

export const getErrorMessage = (error: unknown): string => {
  if (typeof error === "string") {
    return error;
  }

  if (error && typeof error === "object") {
    const apiError = error as ApiError;
    if (apiError.message) {
      return apiError.message;
    }

    const genericError = error as Error;
    if (genericError.message) {
      return genericError.message;
    }
  }

  return "An unexpected error occurred";
};

export const getErrorCode = (error: unknown): string => {
  if (error && typeof error === "object") {
    const apiError = error as ApiError;
    if (apiError.code) {
      return apiError.code;
    }
  }

  return "UNKNOWN_ERROR";
};

export const isNetworkError = (error: unknown): boolean => {
  return getErrorCode(error) === "NETWORK_ERROR";
};

export const isServerError = (error: unknown): boolean => {
  const code = getErrorCode(error);
  return code === "SERVER_ERROR" || code === "DATABASE_ERROR";
};

export const isValidationError = (error: unknown): boolean => {
  const code = getErrorCode(error);
  return code.includes("INVALID_") || code === "VALIDATION_ERROR";
};

export const formatErrorForUser = (error: unknown): string => {
  const message = getErrorMessage(error);
  const code = getErrorCode(error);

  switch (code) {
    case "NETWORK_ERROR":
      return "Unable to connect to the server. Please check your internet connection and try again.";
    case "INSUFFICIENT_BALANCE":
      return message; // This already has a user-friendly format from the backend
    case "FLIGHT_NOT_FOUND":
      return "The selected flight is no longer available. Please search for other flights.";
    case "BOOKING_NOT_FOUND":
      return "Booking not found. Please check your booking ID and try again.";
    case "INVALID_INPUT":
    case "INVALID_PASSENGER_NAME":
    case "INVALID_FLIGHT_ID":
      return message; // Backend provides specific validation messages
    default:
      return message;
  }
};
