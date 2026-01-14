import React, { createContext, useContext, useReducer } from "react";

// Loading state interface
interface LoadingState {
  isLoading: boolean;
  loadingMessage: string;
  loadingOperations: Set<string>;
}

// Loading actions
type LoadingAction =
  | { type: "START_LOADING"; payload: { operation: string; message?: string } }
  | { type: "STOP_LOADING"; payload: { operation: string } }
  | { type: "CLEAR_ALL_LOADING" };

// Initial state
const initialState: LoadingState = {
  isLoading: false,
  loadingMessage: "Loading...",
  loadingOperations: new Set(),
};

// Loading reducer
function loadingReducer(
  state: LoadingState,
  action: LoadingAction
): LoadingState {
  switch (action.type) {
    case "START_LOADING": {
      const newOperations = new Set(state.loadingOperations);
      newOperations.add(action.payload.operation);

      return {
        ...state,
        isLoading: true,
        loadingMessage: action.payload.message || "Loading...",
        loadingOperations: newOperations,
      };
    }

    case "STOP_LOADING": {
      const newOperations = new Set(state.loadingOperations);
      newOperations.delete(action.payload.operation);

      return {
        ...state,
        isLoading: newOperations.size > 0,
        loadingOperations: newOperations,
      };
    }

    case "CLEAR_ALL_LOADING":
      return {
        ...state,
        isLoading: false,
        loadingOperations: new Set(),
      };

    default:
      return state;
  }
}

// Context interface
interface LoadingContextType {
  state: LoadingState;
  startLoading: (operation: string, message?: string) => void;
  stopLoading: (operation: string) => void;
  clearAllLoading: () => void;
}

// Create context
const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

// Loading provider component
export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(loadingReducer, initialState);

  const startLoading = (operation: string, message?: string) => {
    dispatch({ type: "START_LOADING", payload: { operation, message } });
  };

  const stopLoading = (operation: string) => {
    dispatch({ type: "STOP_LOADING", payload: { operation } });
  };

  const clearAllLoading = () => {
    dispatch({ type: "CLEAR_ALL_LOADING" });
  };

  const contextValue: LoadingContextType = {
    state,
    startLoading,
    stopLoading,
    clearAllLoading,
  };

  return (
    <LoadingContext.Provider value={contextValue}>
      {children}
    </LoadingContext.Provider>
  );
}

// Custom hook to use loading context
export function useLoading() {
  const context = useContext(LoadingContext);
  if (context === undefined) {
    throw new Error("useLoading must be used within a LoadingProvider");
  }
  return context;
}

export default LoadingContext;
