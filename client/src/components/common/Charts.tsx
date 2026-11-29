import React, { useState } from 'react';
import { Naira } from './Naira';

interface RevenueTrendChartProps {
  data: Array<{ date: string; revenue: number; salesCount: number }>;
}

export const RevenueTrendChart: React.FC<RevenueTrendChartProps> = ({ data }) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-xs text-muted">
        No sales data in this date range
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map(d => d.revenue), 1000);
  const chartHeight = 160;
  const chartWidth = 500;
  const paddingX = 20;
  const paddingY = 20;

  const points = data.map((d, idx) => {
    const x = paddingX + (idx / Math.max(data.length - 1, 1)) * (chartWidth - paddingX * 2);
    const y = chartHeight - paddingY - (d.revenue / maxRevenue) * (chartHeight - paddingY * 2);
    return { x, y, ...d };
  });

  const pathD = points.reduce((acc, p, idx) => {
    return idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`;

  return (
    <div className="space-y-3">
      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-44 overflow-visible"
        >
          <defs>
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-action-primary-bg)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--color-action-primary-bg)" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line
            x1={paddingX}
            y1={chartHeight - paddingY}
            x2={chartWidth - paddingX}
            y2={chartHeight - paddingY}
            stroke="var(--color-text-muted)"
            strokeOpacity="0.2"
            strokeDasharray="4 4"
          />
          <line
            x1={paddingX}
            y1={paddingY}
            x2={chartWidth - paddingX}
            y2={paddingY}
            stroke="var(--color-text-muted)"
            strokeOpacity="0.2"
            strokeDasharray="4 4"
          />

          {/* Area fill */}
          <path d={areaD} fill="url(#revenueGradient)" />

          {/* Line */}
          <path
            d={pathD}
            fill="none"
            stroke="var(--color-action-primary-bg)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data Points */}
          {points.map((p, idx) => (
            <g key={idx} className="cursor-pointer">
              <circle
                cx={p.x}
                cy={p.y}
                r={hoverIndex === idx ? 6 : 4}
                className="fill-amber-600 dark:fill-amber-400 stroke-surface transition-all"
                strokeWidth="2"
                onMouseEnter={() => setHoverIndex(idx)}
                onMouseLeave={() => setHoverIndex(null)}
              />
            </g>
          ))}
        </svg>

        {/* Floating Tooltip */}
        {hoverIndex !== null && points[hoverIndex] && (
          <div
            className="absolute top-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs px-3 py-1.5 rounded-xl  border border-slate-700 pointer-events-none flex items-center space-x-3"
          >
            <span className="font-semibold text-slate-300">{points[hoverIndex].date}</span>
            <span className="font-bold text-amber-400">
              <Naira amount={points[hoverIndex].revenue} symbolClassName="text-amber-400" />
            </span>
            <span className="text-muted">
              ({points[hoverIndex].salesCount} sales)
            </span>
          </div>
        )}
      </div>

      {/* Accessible summary label */}
      <div className="flex justify-between items-center text-xs text-muted font-mono px-2">
        <span>{data[0]?.date}</span>
        <span>Peak: <Naira amount={maxRevenue} /></span>
        <span>{data[data.length - 1]?.date}</span>
      </div>
    </div>
  );
};

interface PaymentDonutChartProps {
  cash: { amount: number; percentage: number; count: number };
  transfer: { amount: number; percentage: number; count: number };
}

export const PaymentBreakdownMeter: React.FC<PaymentDonutChartProps> = ({ cash, transfer }) => {
  return (
    <div className="space-y-4">
      {/* Proportion Bar */}
      <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
        <div
          style={{ width: `${cash.percentage}%` }}
          className="bg-emerald-500 h-full transition-all duration-500"
          title={`Cash: ${cash.percentage}%`}
        />
        <div
          style={{ width: `${transfer.percentage}%` }}
          className="bg-blue-500 h-full transition-all duration-500"
          title={`Transfer: ${transfer.percentage}%`}
        />
      </div>

      {/* Legend cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 bg-success-bg border border-emerald-500/20 rounded-[var(--radius-lg)]">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Cash</span>
          </div>
          <p className="text-lg font-bold text-primary tabular-nums mt-1">
            <Naira amount={cash.amount} />
          </p>
          <p className="text-xs font-semibold text-success-text">
            {cash.percentage}% &bull; {cash.count} sales
          </p>
        </div>

        <div className="p-3 bg-info-bg border border-blue-500/20 rounded-[var(--radius-lg)]">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            <span className="text-xs font-bold text-blue-800 dark:text-blue-300">Bank Transfer</span>
          </div>
          <p className="text-lg font-bold text-primary tabular-nums mt-1">
            <Naira amount={transfer.amount} />
          </p>
          <p className="text-xs font-semibold text-info-text">
            {transfer.percentage}% &bull; {transfer.count} sales
          </p>
        </div>
      </div>
    </div>
  );
};
