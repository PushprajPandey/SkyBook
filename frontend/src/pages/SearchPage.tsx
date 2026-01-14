import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import FlightSearchComponent from "../components/FlightSearchComponent";
import type { Flight, CreateBookingResponse } from "../types/api";

export default function SearchPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [bookingComplete, setBookingComplete] =
    useState<CreateBookingResponse | null>(null);

  // Check if we have booking success state from navigation
  useEffect(() => {
    if (location.state?.bookingComplete) {
      setBookingComplete(location.state.bookingComplete);
      // Clear the state to prevent showing the banner on refresh
      navigate("/", { replace: true, state: {} });
    }
  }, [location.state, navigate]);

  const handleFlightSelect = (flight: Flight) => {
    // Navigate to booking page with flight data
    navigate("/booking", { state: { selectedFlight: flight } });
  };

  return (
    <div className="space-y-6">
      {/* Booking Success Banner */}
      {bookingComplete && (
        <div className="bg-gradient-to-r from-success-50 to-success-100 border border-success-200 rounded-xl p-5 animate-fade-in-up shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-success-500 rounded-xl flex items-center justify-center shadow-[var(--shadow-glow-success)]">
                <svg
                  className="w-6 h-6 text-white"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-success-800 font-semibold text-lg">
                  Booking Confirmed! 🎉
                </h3>
                <p className="text-success-700">
                  {bookingComplete.booking.passenger_name} • PNR:{" "}
                  <span className="font-mono font-semibold">
                    {bookingComplete.booking.pnr}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/history" className="btn-secondary text-sm py-2">
                View Bookings
              </Link>
              <button
                onClick={() => setBookingComplete(null)}
                className="p-2 rounded-lg text-success-600 hover:bg-success-200 transition-colors"
                aria-label="Dismiss notification"
              >
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      <FlightSearchComponent onFlightSelect={handleFlightSelect} />
    </div>
  );
}
