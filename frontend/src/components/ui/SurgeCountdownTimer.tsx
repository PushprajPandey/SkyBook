import { useState, useEffect } from "react";
import type { Flight } from "../../types/api";

interface SurgeCountdownTimerProps {
  flight: Flight;
  size?: "sm" | "md";
}

export default function SurgeCountdownTimer({
  flight,
  size = "md",
}: SurgeCountdownTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    // Check for prefers-reduced-motion
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = () => setPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    // Calculate time remaining until price reset (10 minutes after last booking attempt)
    const calculateTimeRemaining = () => {
      if (!flight.booking_attempts || flight.booking_attempts.length === 0) {
        setTimeRemaining(null);
        return;
      }

      // Get the most recent booking attempt
      const lastAttempt =
        flight.booking_attempts[flight.booking_attempts.length - 1];
      const lastAttemptTime = new Date(lastAttempt.timestamp).getTime();
      const resetTime = lastAttemptTime + 10 * 60 * 1000; // 10 minutes
      const now = Date.now();
      const remaining = resetTime - now;

      if (remaining <= 0) {
        setTimeRemaining(null);
      } else {
        setTimeRemaining(remaining);
      }
    };

    calculateTimeRemaining();

    // Update every second
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [flight.booking_attempts]);

  // Only show timer if surge pricing is active
  const hasSurge = flight.current_price > flight.base_price;
  if (!hasSurge || timeRemaining === null) {
    return null;
  }

  const minutes = Math.floor(timeRemaining / 60000);
  const seconds = Math.floor((timeRemaining % 60000) / 1000);

  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-3 py-1.5",
  };

  const iconSize = size === "sm" ? "w-3 h-3" : "w-4 h-4";

  return (
    <div
      className={`
        inline-flex items-center gap-2 rounded-full font-medium
        bg-warning-50 text-warning-700 border border-warning-200
        ${sizeClasses[size]}
        ${!prefersReducedMotion && minutes < 2 ? "animate-pulse-subtle" : ""}
      `}
      role="timer"
      aria-label={`Price resets in ${minutes} minutes and ${seconds} seconds`}
      aria-live="polite"
    >
      <svg
        className={`${iconSize} ${
          !prefersReducedMotion ? "animate-spin-slow" : ""
        }`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      <span className="font-mono">
        {minutes}:{seconds.toString().padStart(2, "0")}
      </span>
      <span className="hidden sm:inline text-xs">until reset</span>
    </div>
  );
}
