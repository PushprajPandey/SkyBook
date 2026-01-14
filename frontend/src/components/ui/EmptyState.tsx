import { Link } from "react-router-dom";

interface EmptyStateProps {
  icon?: "flights" | "bookings" | "wallet" | "search" | "error";
  title: string;
  description: string;
  actionLabel?: string;
  actionLink?: string;
  onAction?: () => void;
}

export default function EmptyState({
  icon = "flights",
  title,
  description,
  actionLabel,
  actionLink,
  onAction,
}: EmptyStateProps) {
  const icons = {
    flights: (
      <div className="relative">
        <div className="w-20 h-20 mx-auto mb-2 bg-primary-50 rounded-full flex items-center justify-center">
          <svg
            className="w-10 h-10 text-primary-300"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
            />
          </svg>
        </div>
        <div className="absolute top-0 right-1/4 w-3 h-3 bg-primary-200 rounded-full opacity-60" />
        <div className="absolute bottom-4 left-1/4 w-2 h-2 bg-primary-200 rounded-full opacity-40" />
      </div>
    ),
    bookings: (
      <div className="w-20 h-20 mx-auto mb-2 bg-secondary-100 rounded-full flex items-center justify-center">
        <svg
          className="w-10 h-10 text-secondary-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      </div>
    ),
    wallet: (
      <div className="w-20 h-20 mx-auto mb-2 bg-accent-50 rounded-full flex items-center justify-center">
        <svg
          className="w-10 h-10 text-accent-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
          />
        </svg>
      </div>
    ),
    search: (
      <div className="w-20 h-20 mx-auto mb-2 bg-primary-50 rounded-full flex items-center justify-center">
        <svg
          className="w-10 h-10 text-primary-300"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>
    ),
    error: (
      <div className="w-20 h-20 mx-auto mb-2 bg-error-50 rounded-full flex items-center justify-center">
        <svg
          className="w-10 h-10 text-error-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
    ),
  };

  return (
    <div className="text-center py-12 px-4">
      {icons[icon]}

      <h3 className="text-xl font-semibold text-secondary-900 mt-4 mb-2">
        {title}
      </h3>

      <p className="text-secondary-500 max-w-sm mx-auto mb-6">{description}</p>

      {actionLabel &&
        (actionLink || onAction) &&
        (actionLink ? (
          <Link
            to={actionLink}
            className="btn-primary inline-flex items-center gap-2"
          >
            {actionLabel}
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
                d="M13 7l5 5m0 0l-5 5m5-5H6"
              />
            </svg>
          </Link>
        ) : (
          <button
            onClick={onAction}
            className="btn-primary inline-flex items-center gap-2"
          >
            {actionLabel}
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
                d="M13 7l5 5m0 0l-5 5m5-5H6"
              />
            </svg>
          </button>
        ))}
    </div>
  );
}
