import { createContext, useContext, useState, useCallback, useMemo } from "react";

const ToastContext = createContext(null);

let idSeq = 0;
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((type, message, opts = {}) => {
    const id = ++idSeq;
    const toast = { id, type, message, title: opts.title };
    setToasts((prev) => [...prev.slice(-4), toast]);
    setTimeout(() => remove(id), opts.duration ?? 3500);
    return id;
  }, [remove]);

  const api = useMemo(() => ({
    success: (msg, opts) => push("success", msg, opts),
    error: (msg, opts) => push("error", msg, opts),
    info: (msg, opts) => push("info", msg, opts),
    warning: (msg, opts) => push("warning", msg, opts),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed top-4 right-4 z-[100] flex w-[min(92vw,360px)] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-card border px-4 py-3 shadow-card text-sm animate-[fadeIn_.2s_ease-out] ${
              t.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" :
              t.type === "error" ? "border-red-200 bg-red-50 text-red-800" :
              t.type === "warning" ? "border-amber-200 bg-amber-50 text-amber-800" :
              "border-brand-200 bg-white text-ink"
            }`}
            role="status"
            aria-live="polite"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="font-medium leading-5">{t.message}</p>
              <button onClick={() => remove(t.id)} className="text-xs opacity-70 hover:opacity-100" aria-label="Tutup">?</button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
