import { useLoading } from "../contexts/LoadingContext";
import LoadingSpinner from "./LoadingSpinner";

export default function GlobalLoadingOverlay() {
  const { state } = useLoading();

  if (!state.isLoading) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in-up">
      <div className="bg-white rounded-2xl shadow-elevated p-8 max-w-sm w-full mx-4">
        <div className="flex items-center justify-center mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-accent/20 rounded-full animate-ping" />
            <div className="relative bg-gradient-to-br from-primary to-primary-light p-4 rounded-full">
              <LoadingSpinner size="lg" color="white" />
            </div>
          </div>
        </div>
        <div className="text-center">
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            Please wait
          </h3>
          <p className="text-sm text-slate-600">{state.loadingMessage}</p>
          <div className="mt-4 flex justify-center gap-1">
            <span className="w-2 h-2 bg-accent rounded-full animate-bounce [animation-delay:-0.3s]" />
            <span className="w-2 h-2 bg-accent rounded-full animate-bounce [animation-delay:-0.15s]" />
            <span className="w-2 h-2 bg-accent rounded-full animate-bounce" />
          </div>
        </div>
      </div>
    </div>
  );
}
