import React, { useState } from 'react';
import { DateRangePreset } from '../../types';
import { Calendar } from 'lucide-react';
import { Button, Dialog, Input } from '../ui';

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
  const [showPicker, setShowPicker] = useState(false);
  const [customStart, setCustomStart] = useState(startDate || new Date().toISOString().split('T')[0]);
  const [customEnd, setCustomEnd] = useState(endDate || new Date().toISOString().split('T')[0]);

  const presets: { id: DateRangePreset; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'this_week', label: 'This Week' },
    { id: 'last_week', label: 'Last Week' },
    { id: 'this_month', label: 'This Month' },
    { id: 'last_month', label: 'Last Month' }
  ];

  const handleSelect = (presetId: DateRangePreset) => {
    setShowPicker(false);
    onChange(presetId);
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    onChange('custom', customStart, customEnd);
    setShowPicker(false);
  };

  const rangeTitle =
    startDate && endDate ? `${startDate} – ${endDate}` : periodLabel || 'Choose date range';

  return (
    <>
      <div className="w-full min-w-0 overflow-hidden flex items-center gap-2 bg-surface p-2 rounded-[var(--radius-lg)] border border-border-subtle">
        {/* Scrollable preset pills filling available width */}
        <div className="min-w-0 flex-1 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {presets.map(p => {
            const isSelected = value === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelect(p.id)}
                className={`min-h-[44px] px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors stage-press ${
                  isSelected
                    ? 'bg-accent-subtle border-2 border-accent-border text-primary font-bold'
                    : 'bg-page border border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Icon-only Calendar button */}
        <Button
          variant="secondary"
          size="icon"
          selected={value === 'custom'}
          onClick={() => setShowPicker(true)}
          aria-label={`Choose date range (${rangeTitle})`}
          title={rangeTitle}
          className="shrink-0"
        >
          <Calendar size={18} className="text-accent-text" aria-hidden="true" />
        </Button>
      </div>

      {/* Custom Date Range Calendar Dialog */}
      <Dialog
        isOpen={showPicker}
        onClose={() => setShowPicker(false)}
        title="Choose date range"
        subtitle={rangeTitle}
      >
        <form onSubmit={handleApplyCustom} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Start date"
              type="date"
              value={customStart}
              onChange={e => setCustomStart(e.target.value)}
              required
            />
            <Input
              label="End date"
              type="date"
              value={customEnd}
              onChange={e => setCustomEnd(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setShowPicker(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Apply range
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
};
