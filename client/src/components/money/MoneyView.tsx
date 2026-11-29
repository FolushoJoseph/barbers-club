import React, { useState } from 'react';
import { ExpensesView } from '../expenses/ExpensesView';
import { ReportsView } from '../reports/ReportsView';
import { BarberPerformanceView } from '../performance/BarberPerformanceView';

type MoneyTab = 'expenses' | 'reports' | 'staff';

export const MoneyView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MoneyTab>('expenses');

  const tabs: { id: MoneyTab; label: string }[] = [
    { id: 'expenses', label: 'Expenses' },
    { id: 'reports', label: 'Reconciliation & Reports' },
    { id: 'staff', label: 'Staff Earnings' }
  ];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Money sections"
        className="inline-flex flex-wrap gap-2 p-1 bg-surface border border-border-subtle rounded-[var(--radius-lg)]"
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
                'min-h-[44px] px-4 py-2 rounded-[var(--radius-md)] text-sm transition-colors',
                selected
                  ? 'bg-accent-subtle border-2 border-action-primary text-primary font-bold'
                  : 'text-secondary hover:bg-surface-hover hover:text-primary font-medium border border-transparent'
              ].join(' ')}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'expenses' && <ExpensesView />}
      {activeTab === 'reports' && <ReportsView />}
      {activeTab === 'staff' && <BarberPerformanceView />}
    </div>
  );
};
