interface SkeletonLoaderProps {
  type?: "flight-card" | "booking-card" | "wallet" | "text" | "button";
  count?: number;
}

export default function SkeletonLoader({
  type = "flight-card",
  count = 1,
}: SkeletonLoaderProps) {
  const renderFlightCardSkeleton = () => (
    <div className="bg-white rounded-xl border border-secondary-200 p-5 sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="skeleton w-10 h-10 rounded-lg" />
          <div>
            <div className="skeleton h-5 w-24 mb-1" />
            <div className="skeleton h-4 w-16" />
          </div>
        </div>
        <div className="skeleton h-4 w-12" />
      </div>

      {/* Route */}
      <div className="flex items-center gap-4 mb-5">
        <div className="flex-1">
          <div className="skeleton h-6 w-14 mb-1" />
          <div className="skeleton h-4 w-20" />
        </div>
        <div className="flex-1 flex items-center">
          <div className="skeleton w-2 h-2 rounded-full" />
          <div className="flex-1 h-0.5 mx-2 skeleton" />
          <div className="skeleton w-2 h-2 rounded-full" />
        </div>
        <div className="flex-1 text-right">
          <div className="skeleton h-6 w-14 mb-1 ml-auto" />
          <div className="skeleton h-4 w-20 ml-auto" />
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-secondary-100 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="skeleton h-7 w-20" />
            <div className="skeleton h-6 w-24 rounded-full" />
          </div>
          <div className="skeleton h-11 w-32 rounded-lg" />
        </div>
      </div>
    </div>
  );

  const renderBookingCardSkeleton = () => (
    <div className="bg-white rounded-xl border border-secondary-200 p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="skeleton h-6 w-32 mb-2" />
              <div className="skeleton h-4 w-24" />
            </div>
            <div className="text-right">
              <div className="skeleton h-6 w-20 mb-1" />
              <div className="skeleton h-4 w-28" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-3">
            <div>
              <div className="skeleton h-3 w-16 mb-1" />
              <div className="skeleton h-4 w-24" />
            </div>
            <div>
              <div className="skeleton h-3 w-16 mb-1" />
              <div className="skeleton h-4 w-28" />
            </div>
            <div>
              <div className="skeleton h-3 w-16 mb-1" />
              <div className="skeleton h-4 w-20" />
            </div>
          </div>
          <div className="skeleton h-5 w-20 rounded-full" />
        </div>
        <div className="skeleton h-10 w-36 rounded-lg" />
      </div>
    </div>
  );

  const renderWalletSkeleton = () => (
    <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-secondary-100 border border-secondary-200">
      <div className="skeleton w-4 h-4 rounded-full" />
      <div className="skeleton h-4 w-16" />
    </div>
  );

  const renderTextSkeleton = () => <div className="skeleton h-4 w-full" />;

  const renderButtonSkeleton = () => (
    <div className="skeleton h-11 w-full rounded-lg" />
  );

  const renderSkeleton = () => {
    switch (type) {
      case "flight-card":
        return renderFlightCardSkeleton();
      case "booking-card":
        return renderBookingCardSkeleton();
      case "wallet":
        return renderWalletSkeleton();
      case "text":
        return renderTextSkeleton();
      case "button":
        return renderButtonSkeleton();
      default:
        return renderFlightCardSkeleton();
    }
  };

  return (
    <div className="space-y-4" role="status" aria-label="Loading...">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="animate-fade-in-up"
          style={{ animationDelay: `${index * 100}ms` }}
        >
          {renderSkeleton()}
        </div>
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}
