// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  pagination?: {
    current_page: number;
    total_pages: number;
    total_bookings: number;
    bookings_per_page: number;
    has_next_page: boolean;
    has_previous_page: boolean;
  };
}

// Flight Types
export interface Flight {
  _id: string;
  flight_id: string;
  airline: string;
  departure_city: string;
  arrival_city: string;
  base_price: number;
  current_price: number;
  booking_attempts: BookingAttempt[];
  created_at: string;
  updated_at: string;
}

export interface BookingAttempt {
  timestamp: string;
  _id: string;
}

// Booking Types
export interface Booking {
  _id: string;
  booking_id: string;
  passenger_name: string;
  flight_id: string;
  price_paid: number;
  pnr: string;
  booking_date: string;
  status: string;
  flight?: Flight;
  flight_available?: boolean;
}

export interface CreateBookingRequest {
  passenger_name: string;
  flight_id: string;
}

export interface CreateBookingResponse {
  booking: Booking;
  flight: Flight;
  wallet_balance: number;
  formatted_wallet_balance: string;
  pdf_download_url: string;
  pdf_generated: boolean;
  pricing_info: {
    price_changed: boolean;
    surge_active: boolean;
    old_price?: number;
    new_price?: number;
  };
  pdf_error?: {
    message: string;
    details: string;
    error_code: string;
  };
}

// Wallet Types
export interface Wallet {
  wallet_id: string;
  balance: number;
  formatted_balance: string;
  total_transactions: number;
  total_spent: number;
  total_credited: number;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  transaction_id: string;
  type: "debit" | "credit";
  amount: number;
  description: string;
  booking_id?: string;
  balance_after: number;
  timestamp: string;
  formatted_amount: string;
  formatted_balance_after: string;
}

export interface TransactionHistoryResponse {
  transactions: Transaction[];
  pagination: {
    current_page: number;
    total_transactions: number;
    total_pages: number;
    per_page: number;
    has_next_page: boolean;
    has_prev_page: boolean;
  };
  summary: {
    current_balance: number;
    total_spent: number;
    total_credited: number;
  };
}

// Error Types
export interface ApiError {
  code: string;
  message: string;
  details?: any;
}
