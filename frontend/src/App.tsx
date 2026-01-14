import "./index.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { WalletProvider } from "./contexts/WalletContext";
import { LoadingProvider } from "./contexts/LoadingContext";
import ErrorBoundary from "./components/ErrorBoundary";
import GlobalLoadingOverlay from "./components/GlobalLoadingOverlay";
import Layout from "./components/Layout";
import SearchPage from "./pages/SearchPage";
import BookingPage from "./pages/BookingPage";
import WalletPage from "./pages/WalletPage";
import BookingHistoryPage from "./pages/BookingHistoryPage";
import NotFoundPage from "./pages/NotFoundPage";

function App() {
  return (
    <ErrorBoundary>
      <LoadingProvider>
        <WalletProvider>
          <Router>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<SearchPage />} />
                <Route path="booking" element={<BookingPage />} />
                <Route path="wallet" element={<WalletPage />} />
                <Route path="history" element={<BookingHistoryPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
            <GlobalLoadingOverlay />
          </Router>
        </WalletProvider>
      </LoadingProvider>
    </ErrorBoundary>
  );
}

export default App;
