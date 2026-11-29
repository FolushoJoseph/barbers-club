import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { Button } from './Button';

export type AlertVariant = 'info' | 'warning' | 'danger' | 'success';

export interface AlertProps {
  variant: AlertVariant;
  title?: string;
  message: string;
  action?: {
    label: string;
    onClick: () => void;
    loading?: boolean;
  };
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({
  variant,
  title,
  message,
  action,
  className = ''
}) => {
  const styles: Record<AlertVariant, { bg: string; text: string; border: string; icon: React.ReactNode }> = {
    info: {
      bg: 'bg-info-bg',
      text: 'text-info-text',
      border: 'border-info-text/30',
      icon: <Info size={18} aria-hidden="true" />
    },
    warning: {
      bg: 'bg-warning-bg',
      text: 'text-warning-text',
      border: 'border-warning-text/30',
      icon: <AlertTriangle size={18} aria-hidden="true" />
    },
    danger: {
      bg: 'bg-danger-bg',
      text: 'text-danger-text',
      border: 'border-danger-text/30',
      icon: <XCircle size={18} aria-hidden="true" />
    },
    success: {
      bg: 'bg-success-bg',
      text: 'text-success-text',
      border: 'border-success-text/30',
      icon: <CheckCircle2 size={18} aria-hidden="true" />
    }
  };

  const s = styles[variant];
  const role = variant === 'danger' || variant === 'warning' ? 'alert' : 'status';

  return (
    <div
      role={role}
      data-variant={variant}
      className={[
        'flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-[var(--radius-lg)] border',
        s.bg,
        s.border,
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <span className={`${s.text} shrink-0 mt-0.5`}>{s.icon}</span>
        <div className="text-sm text-primary space-y-0.5">
          {title && <p className={`font-semibold ${s.text}`}>{title}</p>}
          <p className="text-sm text-primary">{message}</p>
        </div>
      </div>
      {action && (
        <Button
          variant="secondary"
          onClick={action.onClick}
          loading={action.loading}
          className="shrink-0"
        >
          {action.label}
        </Button>
      )}
    </div>
  );
};
