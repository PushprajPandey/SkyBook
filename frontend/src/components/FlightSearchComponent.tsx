import { useState, useMemo } from "react";
import { apiService } from "../services/api";
import { formatErrorForUser } from "../utils/errorHandler";
import { FlightCard, SkeletonLoader, EmptyState } from "./ui";
import type { Flight } from "../types/api";

interface FlightSearchComponentProps {
  onFlightSelect?: (flight: Flight) => void;
}

export default function FlightSearchComponent({
  onFlightSelect,
}: FlightSearchComponentProps) {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [selectedFlightId, setSelectedFlightId] = useState<string | null>(null);
  const [departureCity, setDepartureCity] = useState<string>("");
  const [arrivalCity, setArrivalCity] = useState<string>("");
  const [allFlights, setAllFlights] = useState<Flight[]>([]); // for city options

  // Fetch all flights for city dropdowns on mount
  useState(() => {
    (async () => {
      try {
        const flightData = await apiService.getFlights();
        setAllFlights(flightData);
      } catch {
        // ignore, handled in search
      }
    })();
  }, []);

  const searchFlights = async () => {
    setLoading(true);
    setError(null);
    setSearchPerformed(true);
    setSelectedFlightId(null);

    try {
      const filters: { departure_city?: string; arrival_city?: string } = {};
      if (departureCity) filters.departure_city = departureCity;
      if (arrivalCity) filters.arrival_city = arrivalCity;

      const flightData = await apiService.getFlights(filters);

      // Client-side filtering to ensure we respect the filters
      let filtered = flightData;
      if (departureCity) {
        filtered = filtered.filter((f) => f.departure_city === departureCity);
      }
      if (arrivalCity) {
        filtered = filtered.filter((f) => f.arrival_city === arrivalCity);
      }

      setFlights(filtered);
    } catch (err) {
      const errorMessage = formatErrorForUser(err);
      setError(errorMessage);
      setFlights([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFlightSelect = (flight: Flight) => {
    setSelectedFlightId(flight._id);

    setTimeout(() => {
      if (onFlightSelect) {
        onFlightSelect(flight);
      }
    }, 150);
  };

  // Memoized city options
  const departureCities = useMemo(
    () => Array.from(new Set(allFlights.map((f) => f.departure_city))).sort(),
    [allFlights]
  );
  const arrivalCities = useMemo(
    () => Array.from(new Set(allFlights.map((f) => f.arrival_city))).sort(),
    [allFlights]
  );

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Hero Search Section */}
      <div className="relative bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 rounded-2xl overflow-hidden shadow-[var(--shadow-elevated)]">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg
            className="w-full h-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id="grid"
                width="10"
                height="10"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 10 0 L 0 0 0 10"
                  fill="none"
                  stroke="white"
                  strokeWidth="0.5"
                />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#grid)" />
          </svg>
        </div>

        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="relative px-6 py-10 sm:px-10 sm:py-14">
          <div className="text-center max-w-2xl mx-auto">
            {/* Icon */}
            <div className="inline-flex items-center justify-center w-16 h-16 bg-white/10 rounded-2xl mb-6 backdrop-blur-sm">
              <svg
                className="w-8 h-8 text-white"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
              </svg>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">
              Find Your Perfect Flight
            </h1>
            <p className="text-primary-200 text-lg mb-8">
              Search available flights with real-time dynamic pricing
            </p>

            {/* Search Filters */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 mb-6">
              <div className="flex flex-col sm:flex-row gap-4 items-end justify-center">
                <div className="flex-1 w-full sm:w-auto text-left">
                  <label
                    htmlFor="departure-city"
                    className="block text-sm font-medium text-white mb-2"
                  >
                    From
                  </label>
                  <select
                    id="departure-city"
                    className="w-full px-4 py-3 rounded-lg bg-white text-secondary-900 border-0 focus:ring-2 focus:ring-white/50 transition-all"
                    value={departureCity}
                    onChange={(e) => setDepartureCity(e.target.value)}
                  >
                    <option value="">All Cities</option>
                    {departureCities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="hidden sm:flex items-center justify-center pb-3">
                  <svg
                    className="w-6 h-6 text-white/70"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M14 5l7 7m0 0l-7 7m7-7H3"
                    />
                  </svg>
                </div>

                <div className="flex-1 w-full sm:w-auto text-left">
                  <label
                    htmlFor="arrival-city"
                    className="block text-sm font-medium text-white mb-2"
                  >
                    To
                  </label>
                  <select
                    id="arrival-city"
                    className="w-full px-4 py-3 rounded-lg bg-white text-secondary-900 border-0 focus:ring-2 focus:ring-white/50 transition-all"
                    value={arrivalCity}
                    onChange={(e) => setArrivalCity(e.target.value)}
                  >
                    <option value="">All Cities</option>
                    {arrivalCities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <button
              onClick={searchFlights}
              disabled={loading}
              className="inline-flex items-center gap-3 bg-white text-primary-900 font-semibold px-8 py-4 rounded-xl
                       shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200
                       disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-lg
                       focus:outline-none focus:ring-2 focus:ring-white/50 focus:ring-offset-2 focus:ring-offset-primary-900"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-primary-900/30 border-t-primary-900 rounded-full animate-spin" />
                  Searching Flights...
                </>
              ) : (
                <>
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  Search Available Flights
                </>
              )}
            </button>

            {/* Info badges */}
            <div className="flex flex-wrap justify-center gap-4 mt-8">
              <div className="flex items-center gap-2 text-primary-200 text-sm">
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                Real-time pricing
              </div>
              <div className="flex items-center gap-2 text-primary-200 text-sm">
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                Instant PDF tickets
              </div>
              <div className="flex items-center gap-2 text-primary-200 text-sm">
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                Wallet payment
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-error-50 border border-error-200 rounded-xl p-4 animate-fade-in-up">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-error-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <svg
                className="w-5 h-5 text-error-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-error-800">Search Failed</h3>
              <p className="text-error-700 text-sm mt-0.5">{error}</p>
            </div>
            <button
              onClick={searchFlights}
              className="text-sm font-medium text-error-700 hover:text-error-800 underline"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="skeleton h-6 w-40" />
            <div className="skeleton h-4 w-32" />
          </div>
          <SkeletonLoader type="flight-card" count={3} />
        </div>
      )}

      {/* No Results */}
      {searchPerformed && !loading && flights.length === 0 && !error && (
        <EmptyState
          icon="flights"
          title="No Flights Found"
          description="We couldn't find any flights. Try searching again or check back later for available options."
          actionLabel="Search Again"
          onAction={searchFlights}
        />
      )}

      {/* Flight Results */}
      {flights.length > 0 && !loading && (
        <div className="space-y-4 animate-fade-in-up">
          {/* Results Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-secondary-900">
                Available Flights
              </h2>
              <p className="text-secondary-500 text-sm">
                {flights.length} flights found • Prices update with demand
              </p>
            </div>
            <button
              onClick={searchFlights}
              className="btn-ghost flex items-center gap-2 text-sm"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Refresh
            </button>
          </div>

          {/* Flight Cards */}
          <div className="space-y-4">
            {flights.map((flight, index) => (
              <div
                key={flight._id}
                className="animate-fade-in-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <FlightCard
                  flight={flight}
                  onSelect={handleFlightSelect}
                  isSelected={selectedFlightId === flight._id}
                />
              </div>
            ))}
          </div>

          {/* Footer Info */}
          <div className="bg-secondary-50 rounded-xl p-4 border border-secondary-200">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-accent-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg
                  className="w-4 h-4 text-accent-600"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <p className="font-medium text-secondary-700">
                  Dynamic Pricing Active
                </p>
                <p className="text-sm text-secondary-500">
                  Prices may increase based on demand. Book early to get the
                  best rates!
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
