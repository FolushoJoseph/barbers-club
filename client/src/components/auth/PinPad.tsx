import React, { useEffect, useRef } from 'react';
import { Delete } from 'lucide-react';

interface PinPadProps {
  value: string;
  onChange: (next: string) => void;
  onComplete?: (pin: string) => void;
  disabled?: boolean;
  error?: boolean;
  autoFocusKeyboard?: boolean;
  label?: string;
}

export const PinPad: React.FC<PinPadProps> = ({
  value,
  onChange,
  onComplete,
  disabled = false,
  error = false,
  autoFocusKeyboard = true,
  label = 'Enter 6-digit PIN'
}) => {
  const submittedRef = useRef<string>('');

  useEffect(() => {
    if (value.length < 6) {
      submittedRef.current = '';
    } else if (value.length === 6 && onComplete && submittedRef.current !== value && !disabled) {
      submittedRef.current = value;
      onComplete(value);
    }
  }, [value, onComplete, disabled]);

  useEffect(() => {
    if (!autoFocusKeyboard || disabled) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        if (value.length < 6) {
          onChange(value + e.key);
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        if (value.length > 0) {
          onChange(value.slice(0, -1));
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [value, onChange, disabled, autoFocusKeyboard]);

  const handleDigit = (digit: string) => {
    if (disabled || value.length >= 6) return;
    onChange(value + digit);
  };

  const handleBackspace = () => {
    if (disabled || value.length === 0) return;
    onChange(value.slice(0, -1));
  };

  const handleClear = () => {
    if (disabled) return;
    onChange('');
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="space-y-4 select-none" aria-label={label}>
      {/* 6 PIN Dots */}
      <div
        className={`flex items-center justify-center gap-3 py-2 ${error ? 'animate-shake' : ''}`}
        role="status"
        aria-live="polite"
        aria-label={`${value.length} of 6 digits entered`}
      >
        {[0, 1, 2, 3, 4, 5].map(idx => {
          const filled = idx < value.length;
          return (
            <span
              key={idx}
              className={[
                'w-3.5 h-3.5 rounded-full transition-all duration-150',
                error
                  ? 'bg-danger-text ring-2 ring-danger-text/30'
                  : filled
                  ? 'bg-action-primary scale-110'
                  : 'bg-surface-hover border border-border-strong'
              ].join(' ')}
            />
          );
        })}
      </div>

      {/* Large Touch Keypad */}
      <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
        {keys.map(d => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => handleDigit(d)}
            className="min-h-[56px] rounded-[var(--radius-md)] bg-surface border border-border-subtle hover:bg-surface-hover active:scale-[0.97] text-xl font-bold text-primary transition-all disabled:opacity-40"
          >
            {d}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={handleClear}
          className="min-h-[56px] rounded-[var(--radius-md)] bg-page border border-border-subtle hover:bg-surface-hover active:scale-[0.97] text-xs font-semibold text-secondary transition-all disabled:opacity-30"
        >
          Clear
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => handleDigit('0')}
          className="min-h-[56px] rounded-[var(--radius-md)] bg-surface border border-border-subtle hover:bg-surface-hover active:scale-[0.97] text-xl font-bold text-primary transition-all disabled:opacity-40"
        >
          0
        </button>

        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={handleBackspace}
          aria-label="Delete last digit"
          className="min-h-[56px] rounded-[var(--radius-md)] bg-page border border-border-subtle hover:bg-surface-hover active:scale-[0.97] flex items-center justify-center text-secondary transition-all disabled:opacity-30"
        >
          <Delete size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
