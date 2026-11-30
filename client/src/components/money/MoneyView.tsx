import React, { useState } from 'react';
import { ExpensesView } from '../expenses/ExpensesView';
import { ReportsView } from '../reports/ReportsView';
import { BarberPerformanceView } from '../performance/BarberPerformanceView';
import { DateRangeSelector } from '../common/DateRangeSelector';
import { useDateRange } from '../../context/DateRangeContext';
import { useDeviceSimulator } from '../common/DeviceSimulator';

type MoneyTab = 'expenses' | 'reports' | 'staff';

export const MoneyView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MoneyTab>('expenses');
  const { preset, startDate, endDate, label, setDateRange } = useDateRange();
  const { isMobile, isTablet } = useDeviceSimulator();

  const tabs: { id: MoneyTab; label: string }[] = [
    { id: 'expenses', label: 'Expenses' },
    { id: 'reports', label: 'Reconciliation & Reports' },
    { id: 'staff', label: 'Staff Earnings' }
  ];

  return (
    <div className="space-y-4">
      <div
        className={`flex justify-between gap-3 ${
          isMobile || isTablet ? 'flex-col items-stretch' : 'flex-col lg:flex-row lg:items-center'
        }`}
      >
        <div
          role="tablist"
          aria-label="Money sections"
          className={`${
            isMobile || isTablet ? 'w-full' : 'w-full lg:w-auto shrink-0'
          } flex items-center gap-1.5 p-1 bg-surface border border-border-subtle rounded-[var(--radius-lg)] overflow-x-auto scrollbar-none`}
        >
          {tabs.map(tab => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'shrink-0 min-h-[44px] px-3.5 sm:px-4 py-2 rounded-[var(--radius-md)] text-xs sm:text-sm whitespace-nowrap transition-colors',
                  selected
                    ? 'bg-accent-subtle border-2 border-accent-border text-primary font-bold'
                    : 'text-secondary hover:bg-surface-hover hover:text-primary font-medium border border-transparent'
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <DateRangeSelector
          value={preset}
          onChange={setDateRange}
          periodLabel={label}
          startDate={startDate}
          endDate={endDate}
        />
      </div>

      {activeTab === 'expenses' && <ExpensesView />}
      {activeTab === 'reports' && <ReportsView />}
      {activeTab === 'staff' && <BarberPerformanceView />}
    </div>
  );
};
