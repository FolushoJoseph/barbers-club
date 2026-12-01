import React, { useId, useState, useRef, useEffect } from 'react';
import { AlertCircle, Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface SelectProps<T extends string = string> {
  label?: string;
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  placeholder?: string;
  helperText?: string;
  error?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

export function Select<T extends string = string>({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  helperText,
  error,
  id,
  disabled,
  className = '',
  'aria-label': ariaLabel
}: SelectProps<T>) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;
  const helperId = `${selectId}-helper`;

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(opt => opt.value === value);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const describedBy = [error ? errorId : null, helperText ? helperId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className="space-y-1.5 relative" ref={containerRef}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-primary">
          {label}
        </label>
      )}
      <button
        id={selectId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-disabled={disabled || undefined}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        className={[
          'bc-input w-full min-h-[44px] px-3 py-2 text-sm bg-surface text-primary',
          'rounded-[var(--radius-md)] border transition-colors duration-[var(--duration-fade)]',
          'flex items-center justify-between gap-2 text-left',
          'disabled:opacity-40 disabled:cursor-not-allowed',
          error
            ? 'border-danger-text'
            : isOpen
            ? 'border-accent-border ring-1 ring-accent-border'
            : 'border-border-strong hover:border-accent-border',
          className
        ].join(' ')}
      >
        <span className={`truncate ${selectedOption ? 'text-primary font-medium' : 'text-muted'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`text-muted shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-labelledby={selectId}
          className="absolute left-0 right-0 top-full mt-1.5 z-[var(--z-overlay)] bg-elevated border border-border-subtle rounded-[var(--radius-lg)] shadow-[var(--elevation-overlay)] divide-y divide-border-subtle max-h-60 overflow-y-auto"
        >
          {options.map(opt => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={opt.disabled}
                onClick={() => {
                  if (opt.disabled) return;
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={[
                  'w-full min-h-[44px] px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors',
                  'disabled:opacity-40 disabled:cursor-not-allowed',
                  isSelected
                    ? 'bg-accent-subtle text-primary'
                    : 'text-primary hover:bg-surface-hover'
                ].join(' ')}
              >
                <div className="min-w-0">
                  <p className={`text-sm truncate ${isSelected ? 'font-bold' : 'font-medium'}`}>
                    {opt.label}
                  </p>
                  {opt.description && (
                    <p className="text-xs text-muted truncate mt-0.5">{opt.description}</p>
                  )}
                </div>
                {isSelected && <Check size={16} className="text-accent-text shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}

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
                  ? 'bg-accent-subtle border-2 border-accent-border text-primary font-bold'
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
