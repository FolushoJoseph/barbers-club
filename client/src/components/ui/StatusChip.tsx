import React from 'react';
import { AlertTriangle } from 'lucide-react';

export type StatusChipVariant = 'success' | 'danger' | 'info' | 'warning' | 'neutral';

export interface StatusChipProps {
  variant: StatusChipVariant;
  label: string;
  icon?: React.ReactNode;
  className?: string;
}

export const StatusChip: React.FC<StatusChipProps> = ({
  variant,
  label,
  icon,
  className = ''
}) => {
  const variantClasses: Record<StatusChipVariant, string> = {
    success: 'bg-success-bg text-success-text',
    danger: 'bg-danger-bg text-danger-text',
    info: 'bg-info-bg text-info-text',
    warning: 'bg-warning-bg text-warning-text',
    neutral: 'bg-surface-hover text-secondary border border-border-subtle'
  };

  const resolvedIcon =
    icon !== undefined
      ? icon
      : variant === 'warning'
      ? <AlertTriangle size={14} aria-hidden="true" />
      : null;

  return (
    <span
      data-variant={variant}
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)]',
        'text-xs font-medium leading-4 whitespace-nowrap',
        variantClasses[variant],
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {resolvedIcon && <span className="shrink-0 inline-flex">{resolvedIcon}</span>}
      <span>{label}</span>
    </span>
  );
};
