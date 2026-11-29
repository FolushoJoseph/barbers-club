import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  helperText?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  error,
  id,
  disabled,
  className = '',
  ...rest
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const describedBy = [error ? errorId : null, helperText ? helperId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-primary"
      >
        {label}
      </label>
      <input
        id={inputId}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={[
          'bc-input w-full min-h-[44px] px-3 py-2 text-sm bg-surface text-primary',
          'rounded-[var(--radius-md)] border transition-colors duration-[var(--duration-fade)]',
          'placeholder:text-muted disabled:opacity-40 disabled:cursor-not-allowed',
          error ? 'border-danger-text' : 'border-border-strong',
          className
        ].join(' ')}
        {...rest}
      />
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
};

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  helperText?: string;
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  helperText,
  error,
  id,
  disabled,
  className = '',
  rows = 3,
  ...rest
}) => {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const errorId = `${textareaId}-error`;
  const helperId = `${textareaId}-helper`;

  const describedBy = [error ? errorId : null, helperText ? helperId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={textareaId}
        className="block text-sm font-medium text-primary"
      >
        {label}
      </label>
      <textarea
        id={textareaId}
        rows={rows}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={[
          'bc-input w-full min-h-[88px] px-3 py-2 text-sm bg-surface text-primary',
          'rounded-[var(--radius-md)] border transition-colors duration-[var(--duration-fade)]',
          'placeholder:text-muted disabled:opacity-40 disabled:cursor-not-allowed',
          error ? 'border-danger-text' : 'border-border-strong',
          className
        ].join(' ')}
        {...rest}
      />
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
};

export interface MoneyInputProps {
  label: string;
  value: string;
  onChange: (rawNumericString: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  id?: string;
  required?: boolean;
}

export const MoneyInput: React.FC<MoneyInputProps> = ({
  label,
  value,
  onChange,
  placeholder = '0',
  helperText,
  error,
  disabled,
  id,
  required
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const describedBy = [error ? errorId : null, helperText ? helperId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  const numericValue = value.replace(/[^0-9]/g, '');
  const formattedDisplay = numericValue
    ? Number(numericValue).toLocaleString('en-US')
    : '';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/[^0-9]/g, '');
    onChange(digits);
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-primary">
        {label}
      </label>
      <div className="relative flex items-center">
        <span
          className="absolute left-3 text-sm font-semibold text-accent-text select-none pointer-events-none"
          aria-hidden="true"
        >
          ₦
        </span>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          value={formattedDisplay}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          aria-disabled={disabled || undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={[
            'bc-input w-full min-h-[44px] pl-8 pr-3 py-2 text-sm tabular-nums bg-surface text-primary',
            'rounded-[var(--radius-md)] border transition-colors duration-[var(--duration-fade)]',
            'placeholder:text-muted disabled:opacity-40 disabled:cursor-not-allowed',
            error ? 'border-danger-text' : 'border-border-strong'
          ].join(' ')}
        />
      </div>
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
};
