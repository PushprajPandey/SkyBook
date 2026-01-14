import SurgePriceIndicator from "./SurgePriceIndicator";
import type { Flight } from "../../types/api";

interface FlightCardProps {
  flight: Flight;
  onSelect?: (flight: Flight) => void;
  isSelected?: boolean;
  isLoading?: boolean;
}

export default function FlightCard({
  flight,
  onSelect,
  isSelected = false,
  isLoading = false,
}: FlightCardProps) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  const hasSurge = flight.current_price > flight.base_price;
  const surgeAmount = flight.current_price - flight.base_price;

  // Generate a pseudo-random departure time based on flight_id
  const getFlightTime = () => {
    const hash = flight.flight_id
      .split("")
      .reduce((a, b) => a + b.charCodeAt(0), 0);
    const departureHour = 6 + (hash % 12);
    const departureMin = (hash * 7) % 60;
    const durationHours = 1 + (hash % 3);
    const durationMins = 15 + ((hash * 3) % 45);

    const depTime = `${departureHour.toString().padStart(2, "0")}:${departureMin
      .toString()
      .padStart(2, "0")}`;
    const arrHour =
      departureHour +
      durationHours +
      Math.floor((departureMin + durationMins) / 60);
    const arrMin = (departureMin + durationMins) % 60;
    const arrTime = `${arrHour.toString().padStart(2, "0")}:${arrMin
      .toString()
      .padStart(2, "0")}`;
    const duration = `${durationHours}h ${durationMins}m`;

    return { depTime, arrTime, duration };
  };

  const { depTime, arrTime, duration } = getFlightTime();

  return (
    <div
      className={`
        bg-white rounded-xl border transition-all duration-200 overflow-hidden
        ${
          isSelected
            ? "border-accent-500 shadow-[var(--shadow-card)] ring-2 ring-accent-500/20"
            : "border-secondary-200 shadow-[var(--shadow-subtle)] hover:shadow-[var(--shadow-card)] hover:-translate-y-0.5"
        }
      `}
    >
      <div className="p-5 sm:p-6">
        {/* Top Row: Airline & Flight Number */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {/* Airline Logo Placeholder */}
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
              <span className="text-lg">✈️</span>
            </div>
            <div>
              <h3 className="font-semibold text-secondary-900">
                {flight.airline}
              </h3>
              <p className="text-sm text-secondary-500">{flight.flight_id}</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-sm text-secondary-500">{duration}</span>
          </div>
        </div>

        {/* Route Timeline */}
        <div className="flex items-center gap-4 mb-5">
          {/* Departure */}
          <div className="flex-1">
            <p className="text-xl font-semibold text-secondary-900">
              {depTime}
            </p>
            <p className="text-sm font-medium text-secondary-700">
              {flight.departure_city}
            </p>
          </div>

          {/* Timeline */}
          <div className="flex-1 flex items-center">
            <div className="w-2 h-2 rounded-full bg-primary-900"></div>
            <div className="flex-1 h-0.5 bg-secondary-200 relative">
              <div className="absolute inset-0 flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-primary-900"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                </svg>
              </div>
            </div>
            <div className="w-2 h-2 rounded-full bg-primary-900"></div>
          </div>

          {/* Arrival */}
          <div className="flex-1 text-right">
            <p className="text-xl font-semibold text-secondary-900">
              {arrTime}
            </p>
            <p className="text-sm font-medium text-secondary-700">
              {flight.arrival_city}
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-secondary-100 pt-4">
          {/* Bottom Row: Price & CTA */}
          <div className="flex items-center justify-between flex-wrap gap-4">
            {/* Pricing */}
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-2xl font-bold font-display text-primary-900">
                {formatPrice(flight.current_price)}
              </span>
              {hasSurge ? (
                <SurgePriceIndicator
                  surgeAmount={surgeAmount}
                  basePrice={flight.base_price}
                  flight={flight}
                />
              ) : (
                <span className="badge badge-success">
                  <svg
                    className="w-3 h-3 mr-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Best Price
                </span>
              )}
            </div>

            {/* Book Button */}
            <button
              onClick={() => onSelect?.(flight)}
              disabled={isLoading || isSelected}
              className={`
                btn-primary min-w-[140px] flex items-center justify-center gap-2
                ${isSelected ? "bg-success-600 hover:bg-success-600" : ""}
              `}
            >
              {isSelected ? (
                <>
                  <svg
                    className="w-5 h-5"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Selected
                </>
              ) : (
                <>
                  Book Now
                  <svg
                    className="w-4 h-4 transition-transform group-hover:translate-x-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
