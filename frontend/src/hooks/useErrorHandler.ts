import { useCallback } from "react";
import { formatErrorForUser, getErrorCode } from "../utils/errorHandler";

interface ErrorHandlerOptions {
  showToast?: boolean;
  logError?: boolean;
  fallbackMessage?: string;
}

export function useErrorHandler() {
  const handleError = useCallback(
    (error: unknown, options: ErrorHandlerOptions = {}) => {
      const {
        showToast = false,
        logError = true,
        fallbackMessage = "An unexpected error occurred",
      } = options;

      // Log error to console (in development) or error service (in production)
      if (logError) {
        console.error("Error handled by useErrorHandler:", error);

        // In production, you might want to send errors to a logging service
        if (import.meta.env.PROD) {
          // Example: logErrorToService(error);
        }
      }

      // Get user-friendly error message
      const userMessage = formatErrorForUser(error) || fallbackMessage;
      const errorCode = getErrorCode(error);

      // Show toast notification if requested
      if (showToast) {
        // You could integrate with a toast library here
        // For now, we'll use a simple alert (in a real app, use a proper toast library)
        console.warn("Toast notification:", userMessage);
      }

      return {
        message: userMessage,
        code: errorCode,
        originalError: error,
      };
    },
    []
  );

  const handleAsyncError = useCallback(
    async (
      asyncOperation: () => Promise<any>,
      options: ErrorHandlerOptions = {}
    ) => {
      try {
        return await asyncOperation();
      } catch (error) {
        const errorInfo = handleError(error, options);
        throw errorInfo; // Re-throw the processed error info
      }
    },
    [handleError]
  );

  return {
    handleError,
    handleAsyncError,
  };
}
