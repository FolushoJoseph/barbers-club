import React, { createContext, useContext, useState, useMemo } from 'react';
import { DateRangePreset } from '../types';

function formatYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeDateBounds(
  preset: DateRangePreset,
  customStart?: string,
  customEnd?: string
): { startDate: string; endDate: string; label: string } {
  const now = new Date();
  const todayStr = formatYMD(now);

  switch (preset) {
    case 'yesterday': {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const yStr = formatYMD(y);
      return { startDate: yStr, endDate: yStr, label: 'Yesterday' };
    }
    case 'this_week': {
      const day = now.getDay();
      const diffToMonday = (day === 0 ? -6 : 1) - day;
      const monday = new Date(now);
      monday.setDate(now.getDate() + diffToMonday);
      return { startDate: formatYMD(monday), endDate: todayStr, label: 'This Week' };
    }
    case 'last_week': {
      const day = now.getDay();
      const diffToMonday = (day === 0 ? -6 : 1) - day;
      const thisMonday = new Date(now);
      thisMonday.setDate(now.getDate() + diffToMonday);
      const lastMonday = new Date(thisMonday);
      lastMonday.setDate(thisMonday.getDate() - 7);
      const lastSunday = new Date(lastMonday);
      lastSunday.setDate(lastMonday.getDate() + 6);
      return { startDate: formatYMD(lastMonday), endDate: formatYMD(lastSunday), label: 'Last Week' };
    }
    case 'this_month': {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startDate: formatYMD(first), endDate: todayStr, label: 'This Month' };
    }
    case 'last_month': {
      const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const last = new Date(now.getFullYear(), now.getMonth(), 0);
      return { startDate: formatYMD(first), endDate: formatYMD(last), label: 'Last Month' };
    }
    case 'custom': {
      const s = customStart || todayStr;
      const e = customEnd || todayStr;
      return { startDate: s, endDate: e, label: `${s} – ${e}` };
    }
    case 'today':
    default:
      return { startDate: todayStr, endDate: todayStr, label: 'Today' };
  }
}

interface DateRangeContextValue {
  preset: DateRangePreset;
  customStart?: string;
  customEnd?: string;
  startDate: string;
  endDate: string;
  label: string;
  setDateRange: (preset: DateRangePreset, start?: string, end?: string) => void;
}

const DateRangeContext = createContext<DateRangeContextValue | undefined>(undefined);

export const DateRangeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preset, setPreset] = useState<DateRangePreset>('today');
  const [customStart, setCustomStart] = useState<string | undefined>();
  const [customEnd, setCustomEnd] = useState<string | undefined>();

  const setDateRange = (nextPreset: DateRangePreset, start?: string, end?: string) => {
    setPreset(nextPreset);
    setCustomStart(start);
    setCustomEnd(end);
  };

  const bounds = useMemo(
    () => computeDateBounds(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  return (
    <DateRangeContext.Provider
      value={{
        preset,
        customStart,
        customEnd,
        startDate: bounds.startDate,
        endDate: bounds.endDate,
        label: bounds.label,
        setDateRange
      }}
    >
      {children}
    </DateRangeContext.Provider>
  );
};

export const useDateRange = (): DateRangeContextValue => {
  const ctx = useContext(DateRangeContext);
  if (!ctx) throw new Error('useDateRange must be used within DateRangeProvider');
  return ctx;
};
