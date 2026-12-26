"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

type ToastType = "success" | "error" | "warning" | "info";

type ToastItem = {
  id: number;
  message: string;
  type: ToastType;
};

type ToastContextType = {
  showToast: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextType | null>(null);

const toastStyles = {
  success: {
    icon: "✓",
    iconBg: "bg-emerald-50 text-emerald-700",
    border: "border-emerald-100",
    title: "Success",
  },
  error: {
    icon: "✕",
    iconBg: "bg-red-50 text-red-600",
    border: "border-red-100",
    title: "Something went wrong",
  },
  warning: {
    icon: "!",
    iconBg: "bg-amber-50 text-amber-700",
    border: "border-amber-100",
    title: "Attention",
  },
  info: {
    icon: "i",
    iconBg: "bg-blue-50 text-blue-700",
    border: "border-blue-100",
    title: "Information",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback(
    (message: string, type: ToastType = "success") => {
      const id = Date.now() + Math.random();

      setToasts((current) => [...current.slice(-2), { id, message, type }]);

      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 4000);
    },
    [],
  );

  const dismissToast = (id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 top-4 z-[200] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3 sm:right-6 sm:top-6"
      >
        {toasts.map((toast) => {
          const style = toastStyles[toast.type];

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border ${style.border} bg-white p-4 shadow-xl shadow-[#49372f]/10 animate-in slide-in-from-right-4 fade-in duration-300`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${style.iconBg}`}
              >
                {style.icon}
              </span>

              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-sm font-semibold text-[#49372f]">
                  {style.title}
                </p>
                <p className="mt-1 break-words text-sm leading-5 text-[#806f68]">
                  {toast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-lg text-[#a28d83] transition hover:bg-[#faf1f3] hover:text-[#a45f78]"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used inside ToastProvider.");
  }

  return context;
}
