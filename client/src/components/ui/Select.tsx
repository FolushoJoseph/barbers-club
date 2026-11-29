import React, { useId } from 'react';
import { AlertCircle, Check } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface SelectProps<T extends string = string>
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  helperText?: string;
  error?: string;
}

export function Select<T extends string = string>({
  label,
  value,
  onChange,
  options,
  helperText,
  error,
  id,
  disabled,
  className = '',
  ...rest
}: SelectProps<T>) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;
  const helperId = `${selectId}-helper`;

  const describedBy = [error ? errorId : null, helperText ? helperId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={selectId} className="block text-sm font-medium text-primary">
        {label}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={e => onChange(e.target.value as T)}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={[
          'bc-input w-full min-h-[44px] px-3 py-2 text-sm bg-surface text-primary',
          'rounded-[var(--radius-md)] border transition-colors duration-[var(--duration-fade)]',
          'disabled:opacity-40 disabled:cursor-not-allowed',
          error ? 'border-danger-text' : 'border-border-strong',
          className
        ].join(' ')}
        {...rest}
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
      {helperText && !error && (
        <p id={helperId} className="text-xs text-muted">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs text-danger-text font-medium flex items-center gap-1.5" role="alert">
          <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export interface SegmentedControlProps<T extends string = string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  size?: 'default' | 'pos';
  disabled?: boolean;
}

export function SegmentedControl<T extends string = string>({
  label,
  value,
  onChange,
  options,
  size = 'default',
  disabled = false
}: SegmentedControlProps<T>) {
  const heightClass = size === 'pos' ? 'min-h-[56px]' : 'min-h-[44px]';

  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-primary">{label}</span>
      <div
        role="radiogroup"
        aria-label={label}
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${Math.min(options.length, 4)}, minmax(0, 1fr))` }}
      >
        {options.map(opt => {
          const isSelected = value === opt.value;
          const isOptDisabled = disabled || opt.disabled;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={isOptDisabled}
              aria-disabled={isOptDisabled || undefined}
              onClick={() => onChange(opt.value)}
              className={[
                heightClass,
                'px-3 py-2 rounded-[var(--radius-md)] text-sm font-semibold inline-flex items-center justify-center gap-2',
                'transition-transform duration-[var(--duration-press)] active:scale-[0.98] motion-reduce:active:scale-100',
                'disabled:opacity-40 disabled:cursor-not-allowed',
                isSelected
                  ? 'bg-accent-subtle border-2 border-action-primary text-primary font-bold'
                  : 'bg-surface border border-border-subtle text-secondary hover:bg-surface-hover'
              ].join(' ')}
            >
              {opt.icon && <span className="shrink-0">{opt.icon}</span>}
              <span>{opt.label}</span>
              {isSelected && <Check size={14} className="text-accent-text shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
