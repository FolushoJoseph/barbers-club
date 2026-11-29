import React from 'react';

interface NairaProps {
  amount: number | string;
  className?: string;
  symbolClassName?: string;
}

export const Naira: React.FC<NairaProps> = ({
  amount,
  className = '',
  symbolClassName = ''
}) => {
  const numericAmount = typeof amount === 'number' ? amount : Number(amount) || 0;
  const formatted = numericAmount.toLocaleString('en-US');

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`}>
      <span
        className={`font-semibold mr-1 select-none ${symbolClassName || 'text-accent-text'}`}
        aria-hidden="true"
      >
        ₦
      </span>
      <span>{formatted}</span>
    </span>
  );
};
