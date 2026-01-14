import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../contexts/WalletContext";
import { apiService } from "../services/api";
import { formatErrorForUser } from "../utils/errorHandler";
import { SurgePriceIndicator, SuccessModal } from "./ui";
import LoadingSpinner from "./LoadingSpinner";
import type { Flight, CreateBookingResponse } from "../types/api";

interface BookingComponentProps {
  selectedFlight: Flight;
  onBookingComplete?: (booking: CreateBookingResponse) => void;
  onCancel?: () => void;
}

export default function BookingComponent({
  selectedFlight,
  onBookingComplete,
  onCancel,
}: BookingComponentProps) {
  const navigate = useNavigate();
  const { state: walletState, deductBalance, refreshWallet } = useWallet();
  const [passengerName, setPassengerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<CreateBookingResponse | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  const hasSurge = selectedFlight.current_price > selectedFlight.base_price;
  const surgeAmount = selectedFlight.current_price - selectedFlight.base_price;
  const balanceAfterBooking = walletState.balance - selectedFlight.current_price;
  const hasInsufficientBalance = walletState.balance < selectedFlight.current_price;

  const validateField = (field: string, value: string) => {
    const errors: Record<string, string> = { ...fieldErrors };

    switch (field) {
      case "passengerName":
        if (!value.trim()) {
          errors.passengerName = "Passenger name is required";
        } else if (value.trim().length < 2) {
          errors.passengerName = "Name must be at least 2 characters";
        } else if (value.trim().length > 50) {
          errors.passengerName = "Name must be less than 50 characters";
        } else {
          delete errors.passengerName;
        }
        break;
      case "email":
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!value.trim()) {
          errors.email = "Email is required";
        } else if (!emailRegex.test(value)) {
          errors.email = "Please enter a valid email";
        } else {
          delete errors.email;
        }
        break;
      case "phone":
        const phoneRegex = /^[6-9]\d{9}$/;
        if (!value.trim()) {
          errors.phone = "Phone number is required";
        } else if (!phoneRegex.test(value.replace(/\D/g, ""))) {
          errors.phone = "Please enter a valid 10-digit phone number";
        } else {
          delete errors.phone;
        }
        break;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateBooking = () => {
    let isValid = true;
    const errors: Record<string, string> = {};

    if (!passengerName.trim()) {
      errors.passengerName = "Passenger name is required";
      isValid = false;
    } else if (passengerName.trim().length < 2) {
      errors.passengerName = "Name must be at least 2 characters";
      isValid = false;
    }

    if (!email.trim()) {
      errors.email = "Email is required";
      isValid = false;
    }

    if (!phone.trim()) {
      errors.phone = "Phone number is required";
      isValid = false;
    }

    if (!agreedToTerms) {
      errors.terms = "You must agree to the terms";
      isValid = false;
    }

    if (hasInsufficientBalance) {
      setError(`Insufficient balance. You need ${formatPrice(selectedFlight.current_price - walletState.balance)} more.`);
      isValid = false;
    }

    setFieldErrors(errors);
    return isValid;
  };

  const handleBooking = async () => {
    setError(null);

    if (!validateBooking()) {
      return;
    }

    setLoading(true);

    try {
      const bookingData = {
        passenger_name: passengerName.trim(),
        flight_id: selectedFlight.flight_id,
      };

      const result = await apiService.createBooking(bookingData);

      deductBalance(
        result.booking.price_paid,
        `Flight booking - ${selectedFlight.airline} ${selectedFlight.flight_id}`,
        result.booking.booking_id
      );

      setBookingResult(result);
      setShowSuccessModal(true);

      await refreshWallet();

    } catch (err) {
      const errorMessage = formatErrorForUser(err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTicket = async () => {
    if (!bookingResult) return;

    try {
      const pdfBlob = await apiService.downloadTicket(bookingResult.booking.booking_id);
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ticket-${bookingResult.booking.pnr}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download ticket:", err);
      setError("Failed to download ticket. Please try again.");
    }
  };

  const handleViewHistory = () => {
    navigate("/history");
  };

  const handleCloseModal = () => {
    setShowSuccessModal(false);
    if (onBookingComplete && bookingResult) {
      onBookingComplete(bookingResult);
    }
  };

  // Generate pseudo-random flight time based on flight_id
  const getFlightTime = () => {
    const hash = selectedFlight.flight_id.split("").reduce((a, b) => a + b.charCodeAt(0), 0);
    const departureHour = 6 + (hash % 12);
    const departureMin = (hash * 7) % 60;
    const durationHours = 1 + (hash % 3);
    const durationMins = 15 + ((hash * 3) % 45);

    const depTime = `${departureHour.toString().padStart(2, "0")}:${departureMin.toString().padStart(2, "0")}`;
    const arrHour = departureHour + durationHours + Math.floor((departureMin + durationMins) / 60);
    const arrMin = (departureMin + durationMins) % 60;
    const arrTime = `${arrHour.toString().padStart(2, "0")}:${arrMin.toString().padStart(2, "0")}`;

    return { depTime, arrTime };
  };

  const { depTime, arrTime } = getFlightTime();

  return (
    <>
      <div className="max-w-5xl mx-auto">
        {/* Back Button */}
        <button
          onClick={onCancel}
          className="flex items-center gap-2 text-secondary-600 hover:text-primary-900 font-medium mb-6 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Search
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header */}
            <div>
              <h1 className="text-2xl font-bold text-secondary-900 mb-1">Complete Your Booking</h1>
              <p className="text-secondary-500">Enter passenger details to confirm your flight</p>
            </div>

            {/* Passenger Details Card */}
            <div className="bg-white rounded-xl border border-secondary-200 shadow-[var(--shadow-subtle)] overflow-hidden">
              <div className="border-b border-secondary-100 px-6 py-4">
                <h2 className="font-semibold text-secondary-900 flex items-center gap-2">
                  <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Passenger Details
                </h2>
              </div>

              <div className="p-6 space-y-5">
                {/* Passenger Name */}
                <div>
                  <label htmlFor="passengerName" className="block text-sm font-medium text-secondary-700 mb-2">
                    Full Name <span className="text-error-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="passengerName"
                    value={passengerName}
                    onChange={(e) => {
                      setPassengerName(e.target.value);
                      validateField("passengerName", e.target.value);
                    }}
                    onBlur={(e) => validateField("passengerName", e.target.value)}
                    placeholder="Enter full name as per ID"
                    className={`input-field ${fieldErrors.passengerName ? "input-error" : ""}`}
                    disabled={loading}
                    maxLength={50}
                  />
                  {fieldErrors.passengerName ? (
                    <p className="text-error-600 text-sm mt-1.5 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {fieldErrors.passengerName}
                    </p>
                  ) : (
                    <p className="text-secondary-400 text-sm mt-1.5">Name should match your government-issued ID</p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-secondary-700 mb-2">
                    Email Address <span className="text-error-500">*</span>
                  </label>
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      validateField("email", e.target.value);
                    }}
                    onBlur={(e) => validateField("email", e.target.value)}
                    placeholder="your@email.com"
                    className={`input-field ${fieldErrors.email ? "input-error" : ""}`}
                    disabled={loading}
                  />
                  {fieldErrors.email ? (
                    <p className="text-error-600 text-sm mt-1.5 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {fieldErrors.email}
                    </p>
                  ) : (
                    <p className="text-secondary-400 text-sm mt-1.5">Ticket will be sent to this email</p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-secondary-700 mb-2">
                    Phone Number <span className="text-error-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-400 font-medium">+91</span>
                    <input
                      type="tel"
                      id="phone"
                      value={phone}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, "").slice(0, 10);
                        setPhone(value);
                        validateField("phone", value);
                      }}
                      onBlur={(e) => validateField("phone", e.target.value)}
                      placeholder="9876543210"
                      className={`input-field pl-12 ${fieldErrors.phone ? "input-error" : ""}`}
                      disabled={loading}
                    />
                  </div>
                  {fieldErrors.phone && (
                    <p className="text-error-600 text-sm mt-1.5 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                {/* Terms Checkbox */}
                <div className="pt-2">
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="mt-0.5 w-5 h-5 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                      disabled={loading}
                    />
                    <span className="text-sm text-secondary-600 group-hover:text-secondary-900 transition-colors">
                      I agree to the <a href="#" className="text-accent-600 hover:underline">terms and conditions</a> and confirm that the information provided is accurate.
                    </span>
                  </label>
                  {fieldErrors.terms && (
                    <p className="text-error-600 text-sm mt-1.5 ml-8">{fieldErrors.terms}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-error-50 border border-error-200 rounded-xl p-4 animate-fade-in-up">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-error-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 text-error-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-error-800">Booking Error</h3>
                    <p className="text-error-700 text-sm mt-0.5">{error}</p>
                  </div>
                  <button
                    onClick={() => setError(null)}
                    className="text-error-500 hover:text-error-700"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar - Flight Summary & Payment */}
          <div className="lg:col-span-1 space-y-6">
            {/* Flight Summary Card */}
            <div className="bg-white rounded-xl border border-secondary-200 shadow-[var(--shadow-subtle)] overflow-hidden sticky top-24">
              <div className="border-b border-secondary-100 px-5 py-4 bg-secondary-50">
                <h2 className="font-semibold text-secondary-900">Your Flight</h2>
              </div>

              <div className="p-5 space-y-4">
                {/* Airline Info */}
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-primary-100 to-primary-200 rounded-xl flex items-center justify-center">
                    <span className="text-xl">✈️</span>
                  </div>
                  <div>
                    <p className="font-semibold text-secondary-900">{selectedFlight.airline}</p>
                    <p className="text-sm text-secondary-500">{selectedFlight.flight_id}</p>
                  </div>
                </div>

                {/* Route */}
                <div className="flex items-center justify-between pt-2">
                  <div className="text-center">
                    <p className="text-lg font-semibold text-secondary-900">{depTime}</p>
                    <p className="text-sm text-secondary-500">{selectedFlight.departure_city}</p>
                  </div>
                  <div className="flex-1 flex items-center px-4">
                    <div className="w-2 h-2 rounded-full bg-secondary-300"></div>
                    <div className="flex-1 border-t border-dashed border-secondary-300"></div>
                    <svg className="w-4 h-4 text-secondary-400 mx-1" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                    </svg>
                    <div className="flex-1 border-t border-dashed border-secondary-300"></div>
                    <div className="w-2 h-2 rounded-full bg-secondary-300"></div>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-semibold text-secondary-900">{arrTime}</p>
                    <p className="text-sm text-secondary-500">{selectedFlight.arrival_city}</p>
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="border-t border-secondary-100 pt-4 mt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-secondary-500">Base fare</span>
                    <span className="text-secondary-700">{formatPrice(selectedFlight.base_price)}</span>
                  </div>
                  {hasSurge && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-secondary-500">Surge pricing</span>
                      <SurgePriceIndicator surgeAmount={surgeAmount} basePrice={selectedFlight.base_price} showPercentage={false} size="sm" />
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-secondary-100">
                    <span className="font-semibold text-secondary-900">Total</span>
                    <span className="text-xl font-bold font-display text-primary-900">{formatPrice(selectedFlight.current_price)}</span>
                  </div>
                </div>
              </div>

              {/* Wallet Section */}
              <div className={`mx-5 mb-5 rounded-xl p-4 ${hasInsufficientBalance ? "bg-error-50 border border-error-200" : "bg-accent-50 border border-accent-200"}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <svg className={`w-5 h-5 ${hasInsufficientBalance ? "text-error-600" : "text-accent-600"}`} fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                      <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                    </svg>
                    <span className={`font-medium ${hasInsufficientBalance ? "text-error-800" : "text-accent-800"}`}>Wallet</span>
                  </div>
                  <span className={`font-semibold font-display ${hasInsufficientBalance ? "text-error-700" : "text-accent-700"}`}>
                    {walletState.formattedBalance}
                  </span>
                </div>
                {!hasInsufficientBalance && (
                  <p className="text-sm text-accent-600 mt-1">
                    After booking: {formatPrice(balanceAfterBooking)}
                  </p>
                )}
                {hasInsufficientBalance && (
                  <p className="text-sm text-error-600 mt-1">
                    You need {formatPrice(selectedFlight.current_price - walletState.balance)} more
                  </p>
                )}
              </div>

              {/* Pay Button */}
              <div className="p-5 pt-0">
                <button
                  onClick={handleBooking}
                  disabled={loading || hasInsufficientBalance || !passengerName.trim() || !agreedToTerms}
                  className="w-full btn-primary py-4 text-base flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <LoadingSpinner size="sm" color="white" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      Pay {formatPrice(selectedFlight.current_price)}
                    </>
                  )}
                </button>
                <p className="text-xs text-secondary-400 text-center mt-3">
                  Amount will be deducted from your wallet
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      <SuccessModal
        isOpen={showSuccessModal}
        onClose={handleCloseModal}
        booking={bookingResult}
        flight={selectedFlight}
        onDownloadTicket={handleDownloadTicket}
        onViewHistory={handleViewHistory}
      />
    </>
  );
}
