import axios from "axios";
import type { AxiosInstance, AxiosResponse, AxiosError } from "axios";
import type {
  ApiResponse,
  Flight,
  Booking,
  CreateBookingRequest,
  CreateBookingResponse,
  Wallet,
  TransactionHistoryResponse,
  ApiError,
} from "../types/api";

class ApiService {
  private api: AxiosInstance;

  constructor() {
    // Automatically detect the correct API URL
    const getApiUrl = () => {
      // If VITE_API_URL is explicitly set, use it
      if (import.meta.env.VITE_API_URL) {
        return import.meta.env.VITE_API_URL;
      }

      // In production (Vercel), use relative path
      if (import.meta.env.PROD) {
        return "/api";
      }

      // In development, use localhost
      return "http://localhost:5000/api";
    };

    this.api = axios.create({
      baseURL: getApiUrl(),
      timeout: 30000, // Increased timeout for serverless functions
      headers: {
        "Content-Type": "application/json",
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.api.interceptors.request.use(
      (config) => {
        console.log(
          `🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`
        );

        // You can add global loading start here if needed
        // Example: window.dispatchEvent(new CustomEvent('api-request-start'));

        return config;
      },
      (error) => {
        console.error("❌ API Request Error:", error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.api.interceptors.response.use(
      (response: AxiosResponse) => {
        console.log(
          `✅ API Response: ${response.status} ${response.config.url}`
        );

        // You can add global loading stop here if needed
        // Example: window.dispatchEvent(new CustomEvent('api-request-end'));

        return response;
      },
      (error: AxiosError) => {
        console.error(
          "❌ API Response Error:",
          error.response?.status,
          error.response?.data
        );

        // You can add global loading stop here if needed
        // Example: window.dispatchEvent(new CustomEvent('api-request-end'));

        return Promise.reject(this.handleError(error));
      }
    );
  }

  private handleError(error: AxiosError): ApiError {
    if (error.response) {
      // Server responded with error status
      const responseData = error.response.data as any;
      return {
        code: responseData?.error?.code || "SERVER_ERROR",
        message:
          responseData?.error?.message ||
          responseData?.message ||
          "Server error occurred",
        details: responseData?.error?.details || responseData?.details,
      };
    } else if (error.request) {
      // Request was made but no response received
      return {
        code: "NETWORK_ERROR",
        message: "Network error - please check your connection",
        details: { originalError: error.message },
      };
    } else {
      // Something else happened
      return {
        code: "UNKNOWN_ERROR",
        message: error.message || "An unexpected error occurred",
        details: { originalError: error.message },
      };
    }
  }

  // Flight API methods
  async getFlights(filters?: {
    departure_city?: string;
    arrival_city?: string;
  }): Promise<Flight[]> {
    let url = "/flights";
    const params = new URLSearchParams();

    if (filters?.departure_city) {
      params.append("departure_city", filters.departure_city);
    }
    if (filters?.arrival_city) {
      params.append("arrival_city", filters.arrival_city);
    }

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const response = await this.api.get<ApiResponse<Flight[]>>(url);
    if (!response.data.success || !response.data.data) {
      throw new Error(
        response.data.error?.message || "Failed to fetch flights"
      );
    }
    return response.data.data;
  }

  async getFlightById(flightId: string): Promise<Flight> {
    const response = await this.api.get<ApiResponse<Flight>>(
      `/flights/${flightId}`
    );
    if (!response.data.success || !response.data.data) {
      throw new Error(response.data.error?.message || "Failed to fetch flight");
    }
    return response.data.data;
  }

  // Booking API methods
  async createBooking(
    bookingData: CreateBookingRequest
  ): Promise<CreateBookingResponse> {
    const response = await this.api.post<ApiResponse<CreateBookingResponse>>(
      "/bookings",
      bookingData
    );
    if (!response.data.success || !response.data.data) {
      throw new Error(
        response.data.error?.message || "Failed to create booking"
      );
    }
    return response.data.data;
  }

  async getBookingHistory(
    page: number = 1,
    limit: number = 10
  ): Promise<{ bookings: Booking[]; pagination: any }> {
    const response = await this.api.get<ApiResponse<Booking[]>>(
      `/bookings?page=${page}&limit=${limit}`
    );
    if (!response.data.success || !response.data.data) {
      throw new Error(
        response.data.error?.message || "Failed to fetch booking history"
      );
    }
    return {
      bookings: response.data.data,
      pagination: response.data.pagination,
    };
  }

  async getBookingById(
    bookingId: string
  ): Promise<{ booking: Booking; flight: Flight }> {
    const response = await this.api.get<
      ApiResponse<{ booking: Booking; flight: Flight }>
    >(`/bookings/${bookingId}`);
    if (!response.data.success || !response.data.data) {
      throw new Error(
        response.data.error?.message || "Failed to fetch booking"
      );
    }
    return response.data.data;
  }

  async downloadTicket(bookingId: string): Promise<Blob> {
    const response = await this.api.get(`/bookings/${bookingId}/ticket`, {
      responseType: "blob",
    });
    return response.data;
  }

  // Wallet API methods
  async getWalletBalance(): Promise<Wallet> {
    const response = await this.api.get<ApiResponse<Wallet>>("/wallet");
    if (!response.data.success || !response.data.data) {
      throw new Error(
        response.data.error?.message || "Failed to fetch wallet balance"
      );
    }
    return response.data.data;
  }

  async getTransactionHistory(
    page: number = 1,
    limit: number = 10,
    type?: "debit" | "credit"
  ): Promise<TransactionHistoryResponse> {
    let url = `/wallet/transactions?page=${page}&limit=${limit}`;
    if (type) {
      url += `&type=${type}`;
    }

    const response = await this.api.get<
      ApiResponse<TransactionHistoryResponse>
    >(url);
    if (!response.data.success || !response.data.data) {
      throw new Error(
        response.data.error?.message || "Failed to fetch transaction history"
      );
    }
    return response.data.data;
  }

  async getRecentTransactions(
    count: number = 5
  ): Promise<{ transactions: any[]; count: number; current_balance: number }> {
    const response = await this.api.get<
      ApiResponse<{
        transactions: any[];
        count: number;
        current_balance: number;
      }>
    >(`/wallet/transactions/recent?count=${count}`);
    if (!response.data.success || !response.data.data) {
      throw new Error(
        response.data.error?.message || "Failed to fetch recent transactions"
      );
    }
    return response.data.data;
  }

  // Health check
  async healthCheck(): Promise<{
    status: string;
    message: string;
    timestamp: string;
  }> {
    const response = await this.api.get<{
      status: string;
      message: string;
      timestamp: string;
    }>("/health");
    return response.data;
  }
}

// Create and export a singleton instance
export const apiService = new ApiService();
export default apiService;
