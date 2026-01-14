import { useWallet } from "../../contexts/WalletContext";
import { useState, useEffect, useRef } from "react";

interface WalletBadgeProps {
  compact?: boolean;
}

export default function WalletBadge({ compact = false }: WalletBadgeProps) {
  const { state: walletState } = useWallet();
  const [displayBalance, setDisplayBalance] = useState(walletState.balance);
  const [isAnimating, setIsAnimating] = useState(false);
  const previousBalance = useRef(walletState.balance);

  const isLowBalance = walletState.balance < 5000;

  // Animate balance change
  useEffect(() => {
    if (
      previousBalance.current !== walletState.balance &&
      !walletState.loading
    ) {
      setIsAnimating(true);

      // Animate the number counting
      const startValue = previousBalance.current;
      const endValue = walletState.balance;
      const duration = 600;
      const startTime = Date.now();

      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Easing function for smooth animation
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const currentValue =
          startValue + (endValue - startValue) * easeOutQuart;

        setDisplayBalance(Math.round(currentValue));

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setIsAnimating(false);
          previousBalance.current = endValue;
        }
      };

      requestAnimationFrame(animate);
    }
  }, [walletState.balance, walletState.loading]);

  const formatBalance = (amount: number) => {
    if (compact && amount >= 1000) {
      return `₹${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
    }
    return `₹${amount.toLocaleString("en-IN")}`;
  };

  if (walletState.loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-secondary-100 border border-secondary-200">
        <div className="w-4 h-4 rounded-full border-2 border-secondary-300 border-t-secondary-500 animate-spin"></div>
        <span className="text-sm text-secondary-500">...</span>
      </div>
    );
  }

  return (
    <div
      className={`
        flex items-center gap-2 px-3 py-2 rounded-full transition-all duration-300
        ${
          isLowBalance
            ? "bg-warning-50 border border-warning-200"
            : "bg-secondary-50 border border-secondary-200"
        }
        ${isAnimating ? "scale-105" : ""}
      `}
      role="status"
      aria-label={`Wallet balance: ${formatBalance(walletState.balance)}`}
    >
      {isLowBalance ? (
        <svg
          className="w-4 h-4 text-warning-600"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
            clipRule="evenodd"
          />
        </svg>
      ) : (
        <svg
          className="w-4 h-4 text-primary-600"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
          <path
            fillRule="evenodd"
            d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z"
            clipRule="evenodd"
          />
        </svg>
      )}
      <span
        className={`
          text-sm font-semibold font-display tabular-nums
          ${isLowBalance ? "text-warning-700" : "text-secondary-800"}
          ${isAnimating ? "text-success-600" : ""}
        `}
      >
        {formatBalance(displayBalance)}
      </span>
      {!compact && (
        <span
          className={`text-xs ${
            isLowBalance ? "text-warning-500" : "text-secondary-400"
          }`}
        >
          {isLowBalance ? "Low" : ""}
        </span>
      )}
    </div>
  );
}
