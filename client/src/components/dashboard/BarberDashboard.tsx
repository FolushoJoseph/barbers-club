import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { DashboardData, Transaction } from '../../types';
import { Naira } from '../common/Naira';
import { Alert, Button, EmptyState, Skeleton } from '../ui';
import {
  PlusCircle,
  Scissors
} from 'lucide-react';

interface BarberDashboardProps {
  onNavigateToRecordSale: () => void;
  onViewTransaction: (tx: Transaction) => void;
}

export const BarberDashboard: React.FC<BarberDashboardProps> = ({
  onNavigateToRecordSale,
  onViewTransaction
}) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadData = () => {
    setLoading(true);
    setLoadError('');
    api.getDashboard({ range: 'this_month' })
      .then(res => setData(res))
      .catch(err => setLoadError(err.message || 'Could not load today’s summary. Check your connection and retry.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const today = data?.today;
  const period = data?.periodSummary;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Banner: Today Summary & Primary "Record sale" Action */}
      <div className="bg-surface border border-border-subtle p-5 rounded-[var(--radius-lg)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-semibold text-muted">Today</span>
          <h1 className="bc-title-lg text-primary">
            {data?.user?.name || 'Barber'}
          </h1>
          <p className="text-sm text-secondary">
            Your cuts, totals, and recent sales for today.
          </p>
        </div>

        <Button
          variant="primary"
          size="pos"
          onClick={onNavigateToRecordSale}
          leftIcon={<PlusCircle size={18} />}
        >
          Record sale
        </Button>
      </div>

      {loadError && (
        <Alert
          variant="danger"
          title="Could not load today's summary"
          message={loadError}
          action={{ label: 'Retry', onClick: loadData }}
        />
      )}

      {loading && !data ? (
        <Skeleton variant="card" count={2} />
      ) : !loading && !loadError && (today?.salesCount ?? 0) === 0 ? (
        <EmptyState
          icon={<Scissors size={28} />}
          message="No sales yet today. Start a sale."
          action={{ label: 'Record sale', onClick: onNavigateToRecordSale }}
        />
      ) : null}

      {/* Hero KPI: My Earnings + Secondary Personal Metrics */}
      <div className="bg-surface p-5 rounded-[var(--radius-lg)] border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-muted block">
            My Earnings (This Month)
          </span>
          <p className="bc-display text-accent-text tabular-nums">
            <Naira amount={period?.estimatedEarnings ?? 0} symbolClassName="text-accent-text" className="bc-display text-accent-text" />
          </p>
          <p className="text-xs text-muted font-medium">
            {data?.user?.commissionRate || 40}% commission rate
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-border-subtle">
          <div>
            <span className="text-xs font-medium text-muted block">Today&apos;s Cuts</span>
            <span className="text-lg font-bold text-primary tabular-nums">{today?.salesCount ?? 0}</span>
          </div>
          <div>
            <span className="text-xs font-medium text-muted block">Today&apos;s Sales</span>
            <span className="text-lg font-bold text-success-text tabular-nums">
              <Naira amount={today?.revenue ?? 0} symbolClassName="text-success-text" />
            </span>
          </div>
          <div>
            <span className="text-xs font-medium text-muted block">Month Cuts</span>
            <span className="text-lg font-bold text-primary tabular-nums">{period?.salesCount ?? 0}</span>
          </div>
        </div>
      </div>

      {/* Recent Personal Sales */}
      <div className="bg-surface p-4 sm:p-5 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-3.5">
        <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-white/[0.06]">
          <div>
            <h2 className="text-sm font-bold text-primary">
              My Recent Transactions
            </h2>
            <p className="text-xs text-muted">Latest cuts recorded</p>
          </div>
          <span className="text-xs text-muted font-mono">Personal Ledger</span>
        </div>

        {data?.recentSales && data.recentSales.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-white/[0.04]">
            {data.recentSales.map(tx => (
              <div
                key={tx.id}
                onClick={() => onViewTransaction(tx)}
                className="py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-white/[0.02] px-2 rounded-xl cursor-pointer transition-colors"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {tx.id}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                        tx.paymentMethod === 'cash'
                          ? 'bg-emerald-500/15 text-success-text'
                          : 'bg-blue-500/15 text-info-text'
                      }`}
                    >
                      {tx.paymentMethod}
                    </span>
                  </div>
                  <p className="text-xs text-secondary">
                    {tx.items.map(i => `${i.serviceName} x${i.quantity}`).join(', ')}
                  </p>
                  <p className="text-xs text-muted">
                    {tx.date} at {tx.time}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-base font-bold text-primary tabular-nums">
                    <Naira amount={tx.totalAmount} />
                  </span>
                  <span className="block text-xs text-accent-text font-semibold">
                    Inspect &rarr;
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-muted text-xs">
            No sales recorded yet. Tap "Record New Sale" above to log a cut.
          </div>
        )}
      </div>
    </div>
  );
};
