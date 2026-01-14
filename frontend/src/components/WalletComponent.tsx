import { useWallet } from "../contexts/WalletContext";
import { EmptyState } from "./ui";
import LoadingSpinner from "./LoadingSpinner";

interface WalletComponentProps {
  showTransactions?: boolean;
  compact?: boolean;
}

export default function WalletComponent({
  showTransactions = true,
  compact = false,
}: WalletComponentProps) {
  const { state, refreshWallet } = useWallet();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (compact) {
    return (
      <div className="bg-white rounded-xl border border-secondary-200 shadow-[var(--shadow-subtle)] p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-primary-100 to-primary-200 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-primary-600" fill="currentColor" viewBox="0 0 20 20">
                <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-secondary-500">Wallet Balance</p>
              {state.loading ? (
                <div className="flex items-center gap-2">
                  <LoadingSpinner size="sm" color="primary" />
                  <span className="text-secondary-400">Loading...</span>
                </div>
              ) : (
                <p className="text-2xl font-bold font-display text-primary-900">
                  {state.formattedBalance}
                </p>
              )}
            </div>
          </div>
        </div>

        {state.error && (
          <div className="mt-4 p-3 bg-error-50 border border-error-200 rounded-lg">
            <p className="text-sm text-error-700">{state.error}</p>
            <button
              onClick={refreshWallet}
              className="text-sm font-medium text-error-600 hover:text-error-800 mt-1"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Wallet Balance Card */}
      <div className="relative bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 rounded-2xl overflow-hidden shadow-[var(--shadow-elevated)]">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="wallet-grid" width="8" height="8" patternUnits="userSpaceOnUse">
                <circle cx="4" cy="4" r="1" fill="white" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#wallet-grid)" />
          </svg>
        </div>

        {/* Decorative circles */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="relative px-6 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                    <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="text-primary-200 font-medium">Available Balance</span>
              </div>

              {state.loading ? (
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span className="text-primary-200">Loading balance...</span>
                </div>
              ) : (
                <div>
                  <p className="text-4xl sm:text-5xl font-bold font-display text-white mb-1">
                    {state.formattedBalance}
                  </p>
                  <p className="text-primary-200 text-sm">Ready for your next booking</p>
                </div>
              )}
            </div>

            <button
              onClick={refreshWallet}
              disabled={state.loading}
              className="self-start sm:self-auto flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white px-5 py-3 rounded-xl transition-all duration-200 disabled:opacity-50"
            >
              <svg className={`w-5 h-5 ${state.loading ? "animate-spin" : ""}`} fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
              </svg>
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {state.error && (
        <div className="bg-error-50 border border-error-200 rounded-xl p-4 animate-fade-in-up">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-error-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-error-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-error-800">Wallet Error</h3>
              <p className="text-error-700 text-sm mt-0.5">{state.error}</p>
            </div>
            <button
              onClick={refreshWallet}
              className="text-sm font-medium text-error-700 hover:text-error-800 underline"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Transaction History */}
      {showTransactions && (
        <div className="bg-white rounded-xl border border-secondary-200 shadow-[var(--shadow-subtle)] overflow-hidden">
          <div className="px-6 py-4 border-b border-secondary-100 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-secondary-900">Transaction History</h2>
              <p className="text-sm text-secondary-500">{state.transactions.length} transactions</p>
            </div>
          </div>

          <div className="p-6">
            {state.transactions.length === 0 ? (
              <EmptyState
                icon="wallet"
                title="No Transactions Yet"
                description="Your transaction history will appear here after you make your first flight booking."
                actionLabel="Search Flights"
                actionLink="/"
              />
            ) : (
              <div className="space-y-3">
                {state.transactions.map((transaction, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 bg-secondary-50 hover:bg-secondary-100 rounded-xl transition-colors duration-150 animate-fade-in-up"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="flex items-center gap-4">
                      {/* Transaction Icon */}
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        transaction.type === "debit" 
                          ? "bg-error-100" 
                          : "bg-success-100"
                      }`}>
                        {transaction.type === "debit" ? (
                          <svg className="w-5 h-5 text-error-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                          </svg>
                        )}
                      </div>

                      {/* Transaction Details */}
                      <div>
                        <p className="font-medium text-secondary-900">{transaction.description}</p>
                        <div className="flex items-center gap-2 text-sm text-secondary-500">
                          <span>{formatDate(transaction.timestamp)}</span>
                          <span>•</span>
                          <span>{formatTime(transaction.timestamp)}</span>
                        </div>
                        {transaction.booking_id && (
                          <p className="text-xs text-secondary-400 mt-0.5">
                            Booking: {transaction.booking_id}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="text-right">
                      <p className={`font-display font-bold ${
                        transaction.type === "debit" 
                          ? "text-error-600" 
                          : "text-success-600"
                      }`}>
                        {transaction.type === "debit" ? "-" : "+"}
                        {formatAmount(transaction.amount)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Info Card */}
      <div className="bg-accent-50 border border-accent-200 rounded-xl p-5">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 bg-accent-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-accent-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <h3 className="font-medium text-accent-800">About Your Wallet</h3>
            <p className="text-sm text-accent-700 mt-1">
              Your wallet is used to pay for flight bookings. The default balance is ₹50,000. 
              All transactions are recorded and can be viewed in your transaction history.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
