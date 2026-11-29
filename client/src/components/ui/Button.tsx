import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-confirm';
export type ButtonSize = 'default' | 'pos' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  selected?: boolean;
  loading?: boolean;
  disabledReason?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'default',
  selected = false,
  loading = false,
  disabled = false,
  disabledReason,
  leftIcon,
  rightIcon,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const isDisabled = disabled || loading;

  const sizeClasses: Record<ButtonSize, string> = {
    default: 'min-h-[44px] px-4 py-2 text-sm',
    pos: 'min-h-[56px] px-5 py-3 text-sm',
    icon: 'min-h-[44px] min-w-[44px] p-2.5'
  };

  const variantClasses: Record<ButtonVariant, string> = {
    primary:
      'bg-action-primary text-action-primary-text hover:bg-action-primary-hover font-bold border border-transparent',
    secondary:
      'bg-surface text-primary border border-border-subtle hover:bg-surface-hover font-semibold',
    ghost:
      'bg-transparent text-secondary hover:bg-surface-hover hover:text-primary border border-transparent font-medium',
    danger:
      'bg-transparent text-danger-text border border-danger-text hover:bg-danger-bg font-semibold',
    'danger-confirm':
      'bg-danger-text text-action-primary-text border border-transparent hover:opacity-90 font-bold'
  };

  const selectedClasses = selected
    ? 'bg-accent-subtle border-2 border-action-primary text-primary'
    : '';

  return (
    <button
      type={type}
      data-variant={variant}
      disabled={isDisabled}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      aria-pressed={selected || undefined}
      title={isDisabled && disabledReason ? disabledReason : rest.title}
      className={[
        'bc-btn inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] select-none',
        'transition-transform duration-[var(--duration-press)] active:scale-[0.98] motion-reduce:active:scale-100',
        'disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100',
        sizeClasses[size],
        selected ? selectedClasses : variantClasses[variant],
        className
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {loading && <Loader2 size={18} className="animate-spin shrink-0" aria-hidden="true" />}
      {!loading && leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>}
      {size !== 'icon' && <span>{children}</span>}
      {size === 'icon' && !loading && children}
      {!loading && rightIcon && <span className="shrink-0 inline-flex">{rightIcon}</span>}
    </button>
  );
};
