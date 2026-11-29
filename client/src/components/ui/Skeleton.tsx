import React, { useEffect, useState } from 'react';

export interface SkeletonProps {
  variant?: 'text' | 'card' | 'row' | 'tile';
  count?: number;
  delayMs?: number;
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  variant = 'card',
  count = 1,
  delayMs = 300,
  className = ''
}) => {
  const [visible, setVisible] = useState(delayMs === 0);

  useEffect(() => {
    if (delayMs === 0) {
      setVisible(true);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  if (!visible) return null;

  const shapeClasses: Record<NonNullable<SkeletonProps['variant']>, string> = {
    text: 'h-4 w-3/4 rounded-[var(--radius-sm)]',
    card: 'h-28 w-full rounded-[var(--radius-lg)]',
    row: 'h-12 w-full rounded-[var(--radius-md)]',
    tile: 'h-24 w-full rounded-[var(--radius-md)]'
  };

  return (
    <div className={`space-y-3 ${className}`} aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className={[
            'bg-surface-hover border border-border-subtle animate-pulse motion-reduce:animate-none',
            shapeClasses[variant]
          ].join(' ')}
        />
      ))}
    </div>
  );
};
