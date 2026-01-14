import { useState, useEffect } from "react";
import { apiService } from "../services/api";
import { useLoading } from "../contexts/LoadingContext";
import { useErrorHandler } from "../hooks/useErrorHandler";
import { SkeletonLoader, EmptyState } from "../components/ui";
import type { Booking } from "../types/api";

export default function BookingHistoryPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPrevPage, setHasPrevPage] = useState(false);
  const [downloadingTickets, setDownloadingTickets] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);

  const { startLoading, stopLoading } = useLoading();
  const { handleError } = useErrorHandler();

  const loadBookingHistory = async (page: number = 1) => {
    try {
      setIsLoading(true);
      startLoading("bookingHistory", "Loading booking history...");
      const response = await apiService.getBookingHistory(page, 10);
      setBookings(response.bookings);

      if (response.pagination) {
        setCurrentPage(response.pagination.current_page);
        setTotalPages(response.pagination.total_pages);
        setHasNextPage(response.pagination.has_next_page);
        setHasPrevPage(response.pagination.has_previous_page);
      }
    } catch (error) {
      handleError(error, "Failed to load booking history");
    } finally {
      stopLoading("bookingHistory");
      setIsLoading(false);
    }
  };

  const handleDownloadTicket = async (bookingId: string, pnr: string) => {
    try {
      setDownloadingTickets((prev) => new Set(prev).add(bookingId));

      const pdfBlob = await apiService.downloadTicket(bookingId);

      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ticket-${pnr}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      handleError(error, "Failed to download ticket");
    } finally {
      setDownloadingTickets((prev) => {
        const newSet = new Set(prev);
        newSet.delete(bookingId);
        return newSet;
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  useEffect(() => {
    loadBookingHistory(1);
  }, []);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      loadBookingHistory(newPage);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return (
          <span className="badge badge-success">
            <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            Confirmed
          </span>
        );
      case "cancelled":
        return (
          <span className="badge badge-error">
            <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            Cancelled
          </span>
        );
      default:
        return (
          <span className="badge badge-warning">
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        );
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">My Bookings</h1>
          <p className="text-secondary-500">View and manage your flight bookings</p>
        </div>
        <button
          onClick={() => loadBookingHistory(currentPage)}
          disabled={isLoading}
          className="btn-secondary flex items-center gap-2 self-start"
        >
          <svg className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-4">
          <SkeletonLoader type="booking-card" count={3} />
        </div>
      )}

      {/* Empty State */}
      {!isLoading && bookings.length === 0 && (
        <EmptyState
          icon="bookings"
          title="No Bookings Yet"
          description="You haven't made any flight bookings yet. Start by searching for available flights."
          actionLabel="Search Flights"
          actionLink="/"
        />
      )}

      {/* Bookings List */}
      {!isLoading && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking, index) => (
            <div
              key={booking._id}
              className="bg-white rounded-xl border border-secondary-200 shadow-[var(--shadow-subtle)] hover:shadow-[var(--shadow-card)] transition-all duration-200 overflow-hidden animate-fade-in-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between px-5 py-3 bg-secondary-50 border-b border-secondary-100">
                <div className="flex items-center gap-3">
                  {getStatusBadge(booking.status)}
                  {!booking.flight_available && (
                    <span className="badge badge-warning">
                      <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      Flight Data Unavailable
                    </span>
                  )}
                </div>
                <span className="text-sm text-secondary-500">
                  {formatDate(booking.booking_date)} at {formatTime(booking.booking_date)}
                </span>
              </div>

              {/* Card Body */}
              <div className="p-5">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                  {/* Flight Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-primary-100 to-primary-200 rounded-lg flex items-center justify-center">
                        <span className="text-lg">✈️</span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-secondary-900">
                          {booking.flight?.airline || "Unknown Airline"}
                        </h3>
                        <p className="text-sm text-secondary-500">{booking.flight_id}</p>
                      </div>
                    </div>

                    {/* Route */}
                    <div className="flex items-center gap-2 text-secondary-700 mb-4">
                      <span className="font-medium">{booking.flight?.departure_city || "Unknown"}</span>
                      <svg className="w-4 h-4 text-secondary-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                      <span className="font-medium">{booking.flight?.arrival_city || "Unknown"}</span>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-secondary-400 text-xs uppercase tracking-wide mb-0.5">Passenger</p>
                        <p className="font-medium text-secondary-800">{booking.passenger_name}</p>
                      </div>
                      <div>
                        <p className="text-secondary-400 text-xs uppercase tracking-wide mb-0.5">PNR</p>
                        <p className="font-mono font-semibold text-primary-700">{booking.pnr}</p>
                      </div>
                      <div>
                        <p className="text-secondary-400 text-xs uppercase tracking-wide mb-0.5">Amount Paid</p>
                        <p className="font-display font-bold text-secondary-900">{formatPrice(booking.price_paid)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex lg:flex-col gap-3 lg:items-end">
                    <button
                      onClick={() => handleDownloadTicket(booking.booking_id, booking.pnr)}
                      disabled={downloadingTickets.has(booking.booking_id)}
                      className="btn-primary flex items-center gap-2 text-sm py-2.5"
                    >
                      {downloadingTickets.has(booking.booking_id) ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Downloading...
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          Download Ticket
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-secondary-200">
              <p className="text-sm text-secondary-500">
                Page {currentPage} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={!hasPrevPage}
                  className="btn-secondary py-2 px-4 text-sm flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Previous
                </button>
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={!hasNextPage}
                  className="btn-secondary py-2 px-4 text-sm flex items-center gap-1"
                >
                  Next
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
