"use client";

import { useEffect } from "react";

export type ToastData = {
  id: number;
  message: string;
  type?: "error" | "success";
};

export default function Toast({
  toasts,
  onDismiss,
}: {
  toasts: ToastData[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastData;
  onDismiss: (id: number) => void;
}) {
  const isSuccess = toast.type === "success";

  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      className={`px-4 py-3 rounded-lg shadow-lg text-sm flex items-start gap-2 animate-slide-in border ${
        isSuccess
          ? "bg-green-50 border-green-200 text-green-800"
          : "bg-red-50 border-red-200 text-red-800"
      }`}
    >
      <span className="shrink-0 mt-0.5">{isSuccess ? "✓" : "⚠"}</span>
      <span className="flex-1">{toast.message}</span>
      <button
        onClick={() => onDismiss(toast.id)}
        className={`shrink-0 ${
          isSuccess
            ? "text-green-400 hover:text-green-600"
            : "text-red-400 hover:text-red-600"
        }`}
      >
        ✕
      </button>
    </div>
  );
}
