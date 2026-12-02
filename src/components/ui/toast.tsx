"use client";

import * as React from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";

type ToastItem = {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
};

type ToastContextValue = {
  toast: (input: Omit<ToastItem, "id">) => void;
};

const ToastContext = React.createContext<ToastContextValue | null>(null);

const TONE: Record<
  ToastTone,
  { icon: typeof Info; accent: string; ring: string }
> = {
  success: {
    icon: CheckCircle2,
    accent: "text-success",
    ring: "border-success/25",
  },
  error: { icon: XCircle, accent: "text-error", ring: "border-error/25" },
  info: { icon: Info, accent: "text-fg", ring: "border-line" },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const counter = React.useRef(0);

  const dismiss = React.useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback(
    (input: Omit<ToastItem, "id">) => {
      counter.current += 1;
      const id = counter.current;
      setItems((current) => [...current, { ...input, id }].slice(-3));
      window.setTimeout(() => dismiss(id), 4200);
    },
    [dismiss],
  );

  const value = React.useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full max-w-[640px] flex-col gap-2 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]"
      >
        {items.map((item) => {
          const tone = TONE[item.tone];
          const Icon = tone.icon;
          return (
            <div
              key={item.id}
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-card border bg-elevated/95 px-3.5 py-3 shadow-sheet backdrop-blur",
                "animate-toast-in",
                tone.ring,
              )}
            >
              <Icon className={cn("mt-0.5 size-4 shrink-0", tone.accent)} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-5 text-fg">
                  {item.title}
                </p>
                {item.description ? (
                  <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() => dismiss(item.id)}
                className="-m-1.5 flex size-8 items-center justify-center rounded text-muted transition-colors hover:text-fg"
              >
                <X className="size-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast harus dipakai di dalam <ToastProvider>");
  }
  return context;
}
