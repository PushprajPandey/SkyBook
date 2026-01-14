import React, { createContext, useContext, useReducer, useEffect } from "react";
import { apiService } from "../services/api";

// Wallet state interface
interface WalletState {
  balance: number;
  formattedBalance: string;
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
}

// Transaction interface
interface Transaction {
  type: "debit" | "credit";
  amount: number;
  description: string;
  booking_id?: string;
  timestamp: string;
}

// Wallet actions
type WalletAction =
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | {
      type: "SET_WALLET_DATA";
      payload: { balance: number; formattedBalance: string };
    }
  | { type: "SET_TRANSACTIONS"; payload: Transaction[] }
  | {
      type: "DEDUCT_BALANCE";
      payload: { amount: number; description: string; booking_id?: string };
    }
  | { type: "RESET_WALLET" };

// Initial state
const initialState: WalletState = {
  balance: 50000,
  formattedBalance: "₹50,000",
  transactions: [],
  loading: false,
  error: null,
};

// Wallet reducer
function walletReducer(state: WalletState, action: WalletAction): WalletState {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload };

    case "SET_ERROR":
      return { ...state, error: action.payload, loading: false };

    case "SET_WALLET_DATA":
      return {
        ...state,
        balance: action.payload.balance,
        formattedBalance: action.payload.formattedBalance,
        loading: false,
        error: null,
      };

    case "SET_TRANSACTIONS":
      return { ...state, transactions: action.payload };

    case "DEDUCT_BALANCE":
      const newBalance = state.balance - action.payload.amount;
      const newTransaction: Transaction = {
        type: "debit",
        amount: action.payload.amount,
        description: action.payload.description,
        booking_id: action.payload.booking_id,
        timestamp: new Date().toISOString(),
      };

      return {
        ...state,
        balance: newBalance,
        formattedBalance: `₹${newBalance.toLocaleString("en-IN")}`,
        transactions: [newTransaction, ...state.transactions],
      };

    case "RESET_WALLET":
      return initialState;

    default:
      return state;
  }
}

// Context interface
interface WalletContextType {
  state: WalletState;
  fetchWalletBalance: () => Promise<void>;
  fetchTransactionHistory: () => Promise<void>;
  deductBalance: (
    amount: number,
    description: string,
    booking_id?: string
  ) => void;
  refreshWallet: () => Promise<void>;
}

// Create context
const WalletContext = createContext<WalletContextType | undefined>(undefined);

// Wallet provider component
export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(walletReducer, initialState);

  // Fetch wallet balance from API
  const fetchWalletBalance = async () => {
    try {
      dispatch({ type: "SET_LOADING", payload: true });
      const walletData = await apiService.getWalletBalance();

      dispatch({
        type: "SET_WALLET_DATA",
        payload: {
          balance: walletData.balance,
          formattedBalance: `₹${walletData.balance.toLocaleString("en-IN")}`,
        },
      });
    } catch (error) {
      console.error("Failed to fetch wallet balance:", error);
      dispatch({
        type: "SET_ERROR",
        payload:
          error instanceof Error
            ? error.message
            : "Failed to fetch wallet balance",
      });
    }
  };

  // Fetch transaction history from API
  const fetchTransactionHistory = async () => {
    try {
      const transactionData = await apiService.getTransactionHistory(1, 20);
      dispatch({
        type: "SET_TRANSACTIONS",
        payload: transactionData.transactions,
      });
    } catch (error) {
      console.error("Failed to fetch transaction history:", error);
      dispatch({
        type: "SET_ERROR",
        payload:
          error instanceof Error
            ? error.message
            : "Failed to fetch transaction history",
      });
    }
  };

  // Deduct balance (optimistic update)
  const deductBalance = (
    amount: number,
    description: string,
    booking_id?: string
  ) => {
    dispatch({
      type: "DEDUCT_BALANCE",
      payload: { amount, description, booking_id },
    });
  };

  // Refresh wallet data
  const refreshWallet = async () => {
    await Promise.all([fetchWalletBalance(), fetchTransactionHistory()]);
  };

  // Load wallet data on mount
  useEffect(() => {
    refreshWallet();
  }, []);

  const contextValue: WalletContextType = {
    state,
    fetchWalletBalance,
    fetchTransactionHistory,
    deductBalance,
    refreshWallet,
  };

  return (
    <WalletContext.Provider value={contextValue}>
      {children}
    </WalletContext.Provider>
  );
}

// Custom hook to use wallet context
export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
}

export default WalletContext;
