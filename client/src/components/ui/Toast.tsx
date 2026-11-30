import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { Button } from './Button';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  message: string;
  variant?: 'success' | 'info';
  action?: ToastAction;
  secondaryAction?: ToastAction;
  durationMs?: number;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => string;
  dismissToast: (id: string) => void;
  activeToast: ToastItem | null;
  toasts: ToastItem[];
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id'>): string => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration = toast.durationMs ?? 8000;
      const item: ToastItem = { ...toast, id };

      setToasts(prev => {
        const next = [...prev, item];
        if (next.length > 3) {
          const evicted = next.shift();
          if (evicted) {
            const oldTimer = timersRef.current.get(evicted.id);
            if (oldTimer !== undefined) {
              window.clearTimeout(oldTimer);
              timersRef.current.delete(evicted.id);
            }
          }
        }
        return next;
      });

      const timer = window.setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
        timersRef.current.delete(id);
      }, duration);
      timersRef.current.set(id, timer);

      return id;
    },
    []
  );

  useEffect(() => {
    return () => {
      timersRef.current.forEach(timer => window.clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  const activeToast = toasts.length > 0 ? toasts[toasts.length - 1] : null;

  return (
    <ToastContext.Provider value={{ showToast, dismissToast, activeToast, toasts }}>
      {children}
      {/* Polite live region for screen readers and stacked visual toasts */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-[var(--z-toast)] w-[calc(100%-2rem)] max-w-md pointer-events-none flex flex-col gap-2"
      >
        {toasts.map(toast => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-center justify-between gap-2 px-4 py-2.5 bg-elevated border border-border-strong rounded-[var(--radius-lg)] shadow-[var(--elevation-overlay)] text-primary animate-slideUp"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.variant === 'info' ? (
                <Info size={18} className="text-info-text shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 size={18} className="text-success-text shrink-0" aria-hidden="true" />
              )}
              <span className="text-sm font-medium text-primary truncate">
                {toast.message}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {toast.action && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    toast.action?.onClick();
                    dismissToast(toast.id);
                  }}
                  className="text-accent-text font-bold px-2.5"
                >
                  {toast.action.label}
                </Button>
              )}
              {toast.secondaryAction && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    toast.secondaryAction?.onClick();
                    dismissToast(toast.id);
                  }}
                  className="text-secondary hover:text-primary font-semibold px-2.5"
                >
                  {toast.secondaryAction.label}
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(toast.id)}
              >
                <X size={16} aria-hidden="true" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
