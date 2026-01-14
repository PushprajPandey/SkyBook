import SurgeCountdownTimer from "./SurgeCountdownTimer";
import type { Flight } from "../../types/api";

interface SurgePriceIndicatorProps {
  surgeAmount: number;
  basePrice: number;
  showPercentage?: boolean;
  size?: "sm" | "md";
  flight?: Flight; // Optional flight object for countdown timer
}

export default function SurgePriceIndicator({
  surgeAmount,
  basePrice,
  showPercentage = true,
  size = "md",
  flight,
}: SurgePriceIndicatorProps) {
  const percentage = Math.round((surgeAmount / basePrice) * 100);
  const isHighSurge = percentage > 15;

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-xs px-2.5 py-1",
  };

  return (
    <div className="inline-flex items-center gap-2 flex-wrap">
      {isHighSurge ? (
        <div
          className={`
            inline-flex items-center gap-1.5 rounded-full font-medium
            bg-error-50 text-error-700 border border-error-200
            animate-pulse-subtle
            ${sizeClasses[size]}
          `}
          role="status"
          aria-label={`High demand pricing: ${formatAmount(
            surgeAmount
          )} additional charge, ${percentage}% increase`}
        >
          <span className="text-sm">🔥</span>
          <span>+{formatAmount(surgeAmount)}</span>
          {showPercentage && (
            <span className="text-error-500">High Demand</span>
          )}
        </div>
      ) : (
        <div
          className={`
            inline-flex items-center gap-1.5 rounded-full font-medium
            bg-warning-50 text-warning-700 border border-warning-200
            ${sizeClasses[size]}
          `}
          role="status"
          aria-label={`Surge pricing: ${formatAmount(
            surgeAmount
          )} additional charge`}
        >
          <span className="text-sm">⚡</span>
          <span>+{formatAmount(surgeAmount)}</span>
          {showPercentage && <span className="text-warning-600">Surge</span>}
        </div>
      )}

      {/* Countdown Timer */}
      {flight && <SurgeCountdownTimer flight={flight} size={size} />}
    </div>
  );
}
