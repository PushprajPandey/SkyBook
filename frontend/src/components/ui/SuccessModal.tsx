import { useEffect, useRef } from "react";
import type { CreateBookingResponse, Flight } from "../../types/api";

interface SuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: CreateBookingResponse | null;
  flight: Flight;
  onDownloadTicket: () => void;
  onViewHistory: () => void;
}

export default function SuccessModal({
  isOpen,
  onClose,
  booking,
  flight,
  onDownloadTicket,
  onViewHistory,
}: SuccessModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  // Handle focus trap and escape key
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement;
      modalRef.current?.focus();

      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          onClose();
        }
      };

      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";

      return () => {
        document.removeEventListener("keydown", handleEscape);
        document.body.style.overflow = "";
        previousActiveElement.current?.focus();
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen || !booking) return null;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative w-full max-w-md bg-white rounded-2xl shadow-[var(--shadow-modal)] animate-scale-in overflow-hidden"
      >
        {/* Success Header */}
        <div className="relative bg-gradient-to-br from-success-500 to-success-600 px-6 py-8 text-center text-white overflow-hidden">
          {/* Decorative circles */}
          <div className="absolute -top-10 -left-10 w-32 h-32 bg-white/10 rounded-full" />
          <div className="absolute -bottom-8 -right-8 w-24 h-24 bg-white/10 rounded-full" />

          {/* Animated Checkmark */}
          <div className="relative mx-auto w-20 h-20 mb-4">
            <div className="absolute inset-0 bg-white/20 rounded-full animate-ping" />
            <div className="relative w-full h-full bg-white rounded-full flex items-center justify-center shadow-[var(--shadow-glow-success)]">
              <svg
                className="w-10 h-10 text-success-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  className="animate-checkmark"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
          </div>

          <h2 id="success-modal-title" className="text-2xl font-bold mb-1">
            Booking Confirmed!
          </h2>
          <p className="text-success-100">
            Your flight has been successfully booked
          </p>
        </div>

        {/* Booking Details */}
        <div className="px-6 py-6">
          {/* Flight Info */}
          <div className="flex items-center justify-between p-4 bg-secondary-50 rounded-xl mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                <span className="text-lg">✈️</span>
              </div>
              <div>
                <p className="font-semibold text-secondary-900">
                  {flight.airline}
                </p>
                <p className="text-sm text-secondary-500">{flight.flight_id}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-secondary-500">
                {flight.departure_city} → {flight.arrival_city}
              </p>
            </div>
          </div>

          {/* Booking Details Grid */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-xs text-secondary-500 uppercase tracking-wide mb-1">
                Passenger
              </p>
              <p className="font-medium text-secondary-900">
                {booking.booking.passenger_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-secondary-500 uppercase tracking-wide mb-1">
                PNR
              </p>
              <p className="font-mono font-semibold text-primary-900">
                {booking.booking.pnr}
              </p>
            </div>
            <div>
              <p className="text-xs text-secondary-500 uppercase tracking-wide mb-1">
                Amount Paid
              </p>
              <p className="font-display font-bold text-success-600">
                {formatPrice(booking.booking.price_paid)}
              </p>
            </div>
            <div>
              <p className="text-xs text-secondary-500 uppercase tracking-wide mb-1">
                Wallet Balance
              </p>
              <p className="font-display font-semibold text-secondary-700">
                {booking.formatted_wallet_balance}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onDownloadTicket}
              className="flex-1 btn-primary flex items-center justify-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Download Ticket
            </button>
            <button
              onClick={onViewHistory}
              className="flex-1 btn-secondary flex items-center justify-center gap-2"
            >
              View Bookings
            </button>
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
          aria-label="Close modal"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
