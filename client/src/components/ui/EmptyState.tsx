import React from 'react';
import { Button } from './Button';

export interface EmptyStateProps {
  icon: React.ReactNode;
  message: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  message,
  action,
  className = ''
}) => {
  return (
    <div
      className={[
        'p-8 text-center bg-surface border border-dashed border-border-strong rounded-[var(--radius-lg)]',
        'flex flex-col items-center justify-center gap-3',
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="text-muted" aria-hidden="true">
        {icon}
      </div>
      <p className="text-sm text-secondary max-w-sm">{message}</p>
      {action && (
        <Button variant="primary" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
};
