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

      {/* Today's Quick Performance Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-surface p-4 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08] ">
          <span className="text-xs font-semibold text-muted block">
            Today's Cuts
          </span>
          <p className="text-2xl font-bold text-primary tabular-nums tracking-tight mt-1">
            {today?.salesCount ?? 0}
          </p>
          <p className="text-xs text-muted font-medium">completed today</p>
        </div>

        <div className="bg-surface p-4 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08] ">
          <span className="text-xs font-semibold text-muted block">
            Today's Revenue
          </span>
          <p className="text-2xl font-bold text-success-text tabular-nums tracking-tight mt-1">
            <Naira amount={today?.revenue ?? 0} symbolClassName="text-success-text" />
          </p>
          <p className="text-xs text-muted font-medium">sales logged</p>
        </div>

        <div className="bg-surface p-4 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08] ">
          <span className="text-xs font-semibold text-muted block">
            Month Total Cuts
          </span>
          <p className="text-2xl font-bold text-primary tabular-nums tracking-tight mt-1">
            {period?.salesCount ?? 0}
          </p>
          <p className="text-xs text-muted font-medium">cuts this month</p>
        </div>

        <div className="bg-surface p-4 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08] ">
          <span className="text-xs font-semibold text-muted block">
            Est. Commission
          </span>
          <p className="text-2xl font-bold text-accent-text tabular-nums tracking-tight mt-1">
            <Naira amount={period?.estimatedEarnings ?? 0} symbolClassName="text-accent-text" />
          </p>
          <p className="text-xs text-muted font-medium">
            at {data?.user?.commissionRate || 40}% rate
          </p>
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
