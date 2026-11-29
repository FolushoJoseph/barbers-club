import React, { useState } from 'react';
import { DateRangePreset } from '../../types';
import { Calendar, ChevronDown } from 'lucide-react';

interface DateRangeSelectorProps {
  value: DateRangePreset;
  onChange: (preset: DateRangePreset, customStart?: string, customEnd?: string) => void;
  periodLabel?: string;
  startDate?: string;
  endDate?: string;
}

export const DateRangeSelector: React.FC<DateRangeSelectorProps> = ({
  value,
  onChange,
  periodLabel,
  startDate,
  endDate
}) => {
  const [showCustom, setShowCustom] = useState(value === 'custom');
  const [customStart, setCustomStart] = useState(startDate || new Date().toISOString().split('T')[0]);
  const [customEnd, setCustomEnd] = useState(endDate || new Date().toISOString().split('T')[0]);

  const presets: { id: DateRangePreset; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'this_week', label: 'This Week' },
    { id: 'last_week', label: 'Last Week' },
    { id: 'this_month', label: 'This Month' },
    { id: 'last_month', label: 'Last Month' },
    { id: 'custom', label: 'Custom' }
  ];

  const handleSelect = (presetId: DateRangePreset) => {
    if (presetId === 'custom') {
      setShowCustom(true);
      onChange('custom', customStart, customEnd);
    } else {
      setShowCustom(false);
      onChange(presetId);
    }
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    onChange('custom', customStart, customEnd);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface p-2 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08] ">
      {/* Scrollable preset pills */}
      <div className="flex items-center space-x-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
        {presets.map(p => {
          const isSelected = value === p.id;
          return (
            <button
              key={p.id}
              onClick={() => handleSelect(p.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all stage-press ${
                isSelected
                  ? 'bg-action-primary text-action-primary-text font-bold '
                  : 'bg-slate-100 dark:bg-white/[0.04] text-secondary hover:bg-slate-200 dark:hover:bg-white/[0.08]'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Date display & custom picker trigger */}
      <div className="flex items-center space-x-2 text-xs font-medium text-muted pl-1 sm:pl-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 dark:border-white/[0.06]">
        <Calendar size={14} className="text-accent-text" />
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {startDate && endDate ? `${startDate} – ${endDate}` : periodLabel || 'Selected Range'}
        </span>
      </div>

      {/* Custom range picker form */}
      {showCustom && (
        <form onSubmit={handleApplyCustom} className="flex items-center space-x-2 w-full sm:w-auto pt-2 sm:pt-0">
          <input
            type="date"
            value={customStart}
            onChange={e => setCustomStart(e.target.value)}
            className="px-2.5 py-1 text-xs bg-slate-50 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.1] rounded-lg text-slate-800 dark:text-slate-200"
          />
          <span className="text-xs text-muted">to</span>
          <input
            type="date"
            value={customEnd}
            onChange={e => setCustomEnd(e.target.value)}
            className="px-2.5 py-1 text-xs bg-slate-50 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.1] rounded-lg text-slate-800 dark:text-slate-200"
          />
          <button
            type="submit"
            className="px-3 py-1 text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-bold transition-all stage-press"
          >
            Apply
          </button>
        </form>
      )}
    </div>
  );
};
