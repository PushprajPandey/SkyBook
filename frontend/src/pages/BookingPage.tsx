import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import BookingComponent from "../components/BookingComponent";
import type { Flight, CreateBookingResponse } from "../types/api";

export default function BookingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const selectedFlight = location.state?.selectedFlight as Flight;

  // Redirect to search if no flight is selected
  useEffect(() => {
    if (!selectedFlight) {
      navigate("/", { replace: true });
    }
  }, [selectedFlight, navigate]);

  const handleBookingComplete = (booking: CreateBookingResponse) => {
    // Navigate back to search page with booking success state
    navigate("/", {
      state: { bookingComplete: booking },
      replace: true,
    });
  };

  const handleBookingCancel = () => {
    navigate("/", { replace: true });
  };

  if (!selectedFlight) {
    return null; // Will redirect in useEffect
  }

  return (
    <BookingComponent
      selectedFlight={selectedFlight}
      onBookingComplete={handleBookingComplete}
      onCancel={handleBookingCancel}
    />
  );
}
