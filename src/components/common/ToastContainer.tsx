import React from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { useLore } from '../../context/LoreContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useLore();

  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-20 md:bottom-6 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-2 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#27272F] bg-[#191920]/95 backdrop-blur-xl p-3.5 shadow-2xl"
        >
          <div className="mt-0.5 shrink-0">
            {toast.tone === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
            ) : (
              <Sparkles className="h-4 w-4 text-[#9D7CFF]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#F5F5F7]">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-[#A1A1AA] truncate">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="text-[#A1A1AA] hover:text-[#F5F5F7] p-0.5"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
