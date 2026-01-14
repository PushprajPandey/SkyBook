import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 animate-fade-in-up">
      <div className="text-center max-w-lg">
        {/* Decorative illustration */}
        <div className="mb-8 relative">
          <div className="absolute inset-0 bg-gradient-to-br from-accent/10 to-primary/10 rounded-full blur-3xl" />
          <div className="relative">
            <div className="text-[10rem] font-bold bg-gradient-to-br from-primary to-primary-light bg-clip-text text-transparent leading-none">
              404
            </div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <svg
                className="w-24 h-24 text-accent/30"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0011.5 2 1.5 1.5 0 0010 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
              </svg>
            </div>
          </div>
        </div>

        <h1 className="text-3xl font-bold text-slate-900 mb-3">
          Page Not Found
        </h1>
        <p className="text-lg text-slate-600 mb-8">
          Looks like this flight path doesn't exist. Let's get you back on
          track.
        </p>

        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/"
              className="btn-primary inline-flex items-center justify-center gap-2"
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
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              Search Flights
            </Link>
            <Link
              to="/wallet"
              className="btn-secondary inline-flex items-center justify-center gap-2"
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
                  d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                />
              </svg>
              View Wallet
            </Link>
          </div>

          <p className="text-sm text-slate-500">
            Need help? Our support team is always ready to assist you.
          </p>
        </div>
      </div>
    </div>
  );
}
