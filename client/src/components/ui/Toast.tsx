import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { Button } from './Button';

export interface ToastItem {
  id: string;
  message: string;
  variant?: 'success' | 'info';
  action?: {
    label: string;
    onClick: () => void;
  };
  durationMs?: number;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => string;
  dismissToast: (id: string) => void;
  activeToast: ToastItem | null;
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
  const [activeToast, setActiveToast] = useState<ToastItem | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismissToast = useCallback((id: string) => {
    setActiveToast(prev => (prev?.id === id ? null : prev));
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id'>): string => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration = toast.durationMs ?? 8000;
      const item: ToastItem = { ...toast, id };
      setActiveToast(item);

      timerRef.current = window.setTimeout(() => {
        setActiveToast(prev => (prev?.id === id ? null : prev));
        timerRef.current = null;
      }, duration);

      return id;
    },
    []
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast, activeToast }}>
      {children}
      {/* Polite live region for screen readers and visual toast */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-[var(--z-toast)] w-[calc(100%-2rem)] max-w-md pointer-events-none"
      >
        {activeToast && (
          <div
            role="status"
            className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 bg-elevated border border-border-strong rounded-[var(--radius-lg)] shadow-[var(--elevation-overlay)] text-primary animate-slideUp"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {activeToast.variant === 'info' ? (
                <Info size={18} className="text-info-text shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 size={18} className="text-success-text shrink-0" aria-hidden="true" />
              )}
              <span className="text-sm font-medium text-primary truncate">
                {activeToast.message}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {activeToast.action && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    activeToast.action?.onClick();
                    dismissToast(activeToast.id);
                  }}
                  className="text-accent-text font-bold px-2.5"
                >
                  {activeToast.action.label}
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(activeToast.id)}
              >
                <X size={16} aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
};
