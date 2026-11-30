import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { DashboardData, DateRangePreset, Transaction } from '../../types';
import { DateRangeSelector } from '../common/DateRangeSelector';
import { RevenueTrendChart, PaymentBreakdownMeter } from '../common/Charts';
import { Naira } from '../common/Naira';
import { useDateRange } from '../../context/DateRangeContext';
import { useDeviceSimulator } from '../common/DeviceSimulator';
import { Alert, EmptyState, Skeleton } from '../ui';
import {
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Eye,
  Wallet,
  Award,
  Scissors
} from 'lucide-react';

interface OwnerDashboardProps {
  onNavigateToSale: () => void;
  onNavigateToSalesHistory: () => void;
  onNavigateToExpenses: () => void;
  onViewTransaction: (tx: Transaction) => void;
}

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  onNavigateToSale,
  onNavigateToSalesHistory,
  onNavigateToExpenses,
  onViewTransaction
}) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const { preset: rangePreset, customStart, customEnd, setDateRange } = useDateRange();
  const { isMobile } = useDeviceSimulator();

  const loadDashboard = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.getDashboard({
        range: rangePreset,
        customStart,
        customEnd
      });
      setData(res);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load dashboard metrics. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [rangePreset, customStart, customEnd]);

  const handleRangeChange = (preset: DateRangePreset, start?: string, end?: string) => {
    setDateRange(preset, start, end);
  };

  const kpis = data?.kpis;
  const payment = data?.paymentBreakdown;
  const expenses = data?.expensesSummary;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header & Date Controls */}
      <div className="flex flex-col gap-3 min-w-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary tracking-tight whitespace-nowrap">
            Business Dashboard
          </h1>
          <p className="text-xs text-muted mt-0.5">
            Real-time revenue, staff performance, and operating margins
          </p>
        </div>

        <DateRangeSelector
          value={rangePreset}
          onChange={handleRangeChange}
          periodLabel={data?.period?.label}
          startDate={data?.period?.startDate}
          endDate={data?.period?.endDate}
        />
      </div>

      {loadError && (
        <Alert
          variant="danger"
          title="Could not load dashboard"
          message={loadError}
          action={{ label: 'Retry', onClick: loadDashboard }}
        />
      )}

      {loading && !data ? (
        <Skeleton variant="card" count={3} />
      ) : null}

      {/* LEVEL 1: Hero Revenue Card + Secondary KPIs */}
      <div className="space-y-3">
        {/* Hero Metric */}
        <div
          className={`bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-border-subtle flex justify-between gap-4 ${
            isMobile ? 'flex-col' : 'flex-col sm:flex-row sm:items-center'
          }`}
        >
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-muted block whitespace-nowrap">
              {data?.period?.label || 'Today'}&apos;s Revenue
            </span>
            <p className="bc-display text-primary tabular-nums">
              <Naira amount={kpis?.revenue ?? 0} className="bc-display text-primary" />
            </p>
            {kpis?.comparison?.revenueChangePct !== null && kpis?.comparison?.revenueChangePct !== undefined ? (
              <div className="flex items-center gap-1.5 text-sm font-semibold pt-0.5">
                {kpis.comparison.revenueChangePct >= 0 ? (
                  <span className="text-success-text inline-flex items-center font-bold">
                    <TrendingUp size={14} className="mr-1" /> +{kpis.comparison.revenueChangePct}%
                  </span>
                ) : (
                  <span className="text-danger-text inline-flex items-center font-bold">
                    <TrendingDown size={14} className="mr-1" /> {kpis.comparison.revenueChangePct}%
                  </span>
                )}
                <span className="text-muted">vs {data?.period?.prevLabel?.toLowerCase() || 'prior period'}</span>
              </div>
            ) : !loading && !loadError && (kpis?.salesCount ?? 0) === 0 ? (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onNavigateToSale}
                  className="text-xs font-bold text-accent-text hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>No sales yet · Record a sale</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            ) : null}
          </div>

          <div
            className={`grid grid-cols-3 gap-3 sm:gap-6 ${
              isMobile ? 'pt-3 border-t border-border-subtle w-full' : 'pt-3 sm:pt-0 border-t sm:border-t-0 border-border-subtle'
            }`}
          >
            <div className="min-w-0">
              <span className="text-xs font-medium text-muted block whitespace-nowrap">Sales</span>
              <span className="text-lg font-bold text-primary tabular-nums">{kpis?.salesCount ?? 0}</span>
            </div>
            <div className="min-w-0">
              <span className="text-xs font-medium text-muted block whitespace-nowrap">Avg. Ticket</span>
              <span className="text-lg font-bold text-accent-text tabular-nums">
                <Naira amount={kpis?.avgTransactionValue ?? 0} />
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-xs font-medium text-muted block whitespace-nowrap">Customers</span>
              <span className="text-lg font-bold text-primary tabular-nums">{kpis?.customersCount ?? 0}</span>
            </div>
          </div>
        </div>

        {/* Secondary Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-surface px-4 py-3 rounded-[var(--radius-lg)] border border-border-subtle flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-xs font-medium text-muted block">Top Barber</span>
              <p className="text-sm font-bold text-primary truncate">
                {kpis?.topBarber?.name || 'N/A'}
              </p>
            </div>
            <Naira amount={kpis?.topBarber?.revenue ?? 0} className="text-sm font-bold text-accent-text shrink-0" />
          </div>

          <div className="bg-surface px-4 py-3 rounded-[var(--radius-lg)] border border-border-subtle flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-xs font-medium text-muted block">Top Service</span>
              <p className="text-sm font-bold text-primary truncate">
                {kpis?.topService?.name || 'N/A'}
              </p>
            </div>
            <span className="text-xs font-bold text-success-text tabular-nums shrink-0">
              {kpis?.topService?.salesCount ?? 0} sold
            </span>
          </div>
        </div>
      </div>

      {/* LEVEL 2 & 3: Breakdown Grids */}
      <div className={isMobile ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 lg:grid-cols-12 gap-5"}>
        {/* Sales Trend Chart */}
        <div className={`${isMobile ? "" : "lg:col-span-8"} bg-surface p-5 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08] space-y-4`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-primary">
                Revenue & Sales Trend
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Volume across {data?.period?.label || 'selected range'}
              </p>
            </div>
            <span className="px-2.5 py-1 text-xs font-bold bg-accent-subtle text-accent-text rounded-xl">
              Daily Distribution
            </span>
          </div>

          <RevenueTrendChart data={data?.salesTrends || []} />
        </div>

        {/* Payment Breakdown */}
        <div className={`${isMobile ? "" : "lg:col-span-4"} bg-surface p-5 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08] space-y-4`}>
          <div>
            <h2 className="text-sm font-bold text-primary">
              Payment Breakdown
            </h2>
            <p className="text-xs text-muted mt-0.5">Cash drawers vs. direct bank transfer</p>
          </div>

          {payment && (
            <PaymentBreakdownMeter
              cash={payment.cash}
              transfer={payment.transfer}
            />
          )}
        </div>
      </div>

      {/* Operating Profit & Expenses Summary */}
      <div className="bg-gradient-to-r from-amber-600/[0.06] via-amber-500/[0.02] to-transparent dark:from-amber-500/[0.08] border border-accent-border rounded-[var(--radius-lg)] p-5 sm:p-6 ">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <Wallet size={17} className="text-accent-text" />
              <h2 className="text-sm font-bold text-primary">
                Operating Profit Overview
              </h2>
            </div>
            <p className="text-xs text-muted mt-0.5">
              Net operating profit derived from recorded expenses in {data?.period?.label}
            </p>
          </div>

          <button
            onClick={onNavigateToExpenses}
            className="px-3.5 py-2 bg-action-primary hover:bg-action-primary-hover text-action-primary-text rounded-xl text-xs font-bold transition-all  flex items-center space-x-1.5 self-start sm:self-auto stage-press"
          >
            <span>Manage Expenses</span>
            <ArrowRight size={13} />
          </button>
        </div>

        <div className={isMobile ? "grid grid-cols-2 gap-2.5 mt-4" : "grid grid-cols-2 md:grid-cols-4 gap-3 mt-4"}>
          <div className="p-3 bg-surface rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
            <span className="text-xs font-semibold text-muted block">Total Revenue</span>
            <span className="text-base sm:text-lg font-bold text-primary tabular-nums">
              <Naira amount={kpis?.revenue ?? 0} />
            </span>
          </div>

          <div className="p-3 bg-surface rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
            <span className="text-xs font-semibold text-muted block">Recorded Expenses</span>
            <span className="text-base sm:text-lg font-bold text-danger-text tabular-nums flex items-center">
              -<Naira amount={expenses?.totalExpenses ?? 0} symbolClassName="text-danger-text" />
            </span>
          </div>

          <div className="p-3 bg-surface rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
            <span className="text-xs font-semibold text-muted block">Operating Profit</span>
            <span className="text-base sm:text-lg font-bold text-success-text tabular-nums">
              <Naira amount={expenses?.operatingProfit ?? 0} symbolClassName="text-success-text" />
            </span>
          </div>

          <div className="p-3 bg-surface rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
            <span className="text-xs font-semibold text-muted block">Profit Margin</span>
            <span className="text-base sm:text-lg font-bold text-accent-text tabular-nums">
              {expenses?.profitMargin ?? 0}%
            </span>
          </div>
        </div>
      </div>

      {/* LEVEL 2: Barber Performance & Service Demand Leaderboards */}
      <div className={isMobile ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 lg:grid-cols-12 gap-5"}>
        {/* Barber Performance Leaderboard */}
        <div className={`${isMobile ? "" : "lg:col-span-7"} bg-surface p-5 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08] space-y-4`}>
          <div className="pb-1 border-b border-slate-100 dark:border-white/[0.06]">
            <h2 className="text-sm font-bold text-primary">
              Barber Performance Leaderboard
            </h2>
            <p className="text-xs text-muted">Ranked by gross sales volume</p>
          </div>

          {isMobile ? (
            <div className="grid grid-cols-2 gap-2.5">
              {data?.barberPerformance?.map((b, idx) => (
                <div
                  key={b.id}
                  className="p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? 'bg-action-primary text-action-primary-text'
                        : 'bg-surface border border-border-subtle text-secondary'
                    }`}>
                      {idx + 1}
                    </span>
                    <p className="text-sm font-bold text-primary truncate">{b.name}</p>
                  </div>
                  <div className="space-y-0.5">
                    <Naira amount={b.revenue} className="text-sm font-bold text-primary block" />
                    <p className="text-xs text-muted">{b.salesCount} sales · {b.revenueSharePct}%</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-muted font-semibold text-xs">
                    <th className="pb-2.5 font-semibold">Barber</th>
                    <th className="pb-2.5 text-right font-semibold">Sales</th>
                    <th className="pb-2.5 text-right font-semibold">Revenue</th>
                    <th className="pb-2.5 text-right font-semibold">Avg. Ticket</th>
                    <th className="pb-2.5 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                  {data?.barberPerformance?.map((b, idx) => (
                    <tr key={b.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-2.5 flex items-center space-x-2">
                        <span className={`w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center ${
                          idx === 0
                            ? 'bg-action-primary text-action-primary-text font-bold'
                            : 'bg-slate-100 dark:bg-white/[0.08] text-secondary'
                        }`}>
                          {idx + 1}
                        </span>
                        <span className="font-bold text-primary">
                          {b.name}
                        </span>
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {b.salesCount}
                      </td>
                      <td className="py-2.5 text-right tabular-nums font-bold text-primary">
                        <Naira amount={b.revenue} />
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-accent-text">
                        <Naira amount={b.avgSale} />
                      </td>
                      <td className="py-2.5 text-right tabular-nums font-semibold text-muted">
                        {b.revenueSharePct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Service Popularity Breakdown */}
        <div className={`${isMobile ? "" : "lg:col-span-5"} bg-surface p-5 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08] space-y-4`}>
          <div className="pb-1 border-b border-slate-100 dark:border-white/[0.06]">
            <h2 className="text-sm font-bold text-primary">
              Service Popularity
            </h2>
            <p className="text-xs text-muted">Volume sold per haircut & treatment</p>
          </div>

          <div className={isMobile ? "grid grid-cols-2 gap-2.5" : "space-y-3"}>
            {data?.servicePerformance?.slice(0, 6).map(s => (
              <div
                key={s.id}
                className={isMobile ? "p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle space-y-1.5" : "space-y-1"}
              >
                <div className={isMobile ? "space-y-0.5 text-xs" : "flex justify-between items-center text-xs"}>
                  <span className="font-semibold text-primary block truncate">
                    {s.name}
                  </span>
                  <span className="font-bold text-primary tabular-nums block">
                    {s.quantity} cuts &bull; <Naira amount={s.revenue} />
                  </span>
                </div>
                <div className="w-full bg-surface-hover rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-action-primary h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(5, s.sharePct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions List with 1-click Details View */}
      <div className="bg-surface p-5 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-4">
        <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-white/[0.06]">
          <div>
            <h2 className="text-sm font-bold text-primary">
              Recent Transactions
            </h2>
            <p className="text-xs text-muted">Latest recorded sales in this period</p>
          </div>
          <button
            onClick={onNavigateToSalesHistory}
            className="text-xs font-semibold text-accent-text hover:underline flex items-center space-x-1"
          >
            <span>View Ledger</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {!data?.recentTransactions || data.recentTransactions.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted">
            No transactions recorded in this period.
          </p>
        ) : isMobile ? (
          <div className="space-y-2">
            {data?.recentTransactions?.map(tx => (
              <button
                key={tx.id}
                type="button"
                onClick={() => onViewTransaction(tx)}
                className="w-full text-left p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle hover:bg-surface-hover flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">{tx.id}</span>
                    <span className="text-xs text-muted">{tx.employeeName}</span>
                  </div>
                  <p className="text-xs text-secondary truncate mt-0.5">
                    {tx.items.map(i => `${i.serviceName}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(', ')}
                  </p>
                  <p className="text-xs text-muted mt-0.5">{tx.date} · {tx.time}</p>
                </div>
                <div className="text-right shrink-0">
                  <Naira amount={tx.totalAmount} className="text-sm font-bold text-primary block" />
                  <span className="text-xs font-semibold capitalize text-muted">{tx.paymentMethod}</span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-muted font-semibold text-xs">
                  <th className="pb-2.5 font-semibold">ID</th>
                  <th className="pb-2.5 font-semibold">Date & Time</th>
                  <th className="pb-2.5 font-semibold">Barber</th>
                  <th className="pb-2.5 font-semibold">Services</th>
                  <th className="pb-2.5 font-semibold">Payment</th>
                  <th className="pb-2.5 text-right font-semibold">Amount</th>
                  <th className="pb-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                {data?.recentTransactions?.map(tx => (
                  <tr key={tx.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="py-2.5 font-mono font-bold text-primary">
                      {tx.id}
                    </td>
                    <td className="py-2.5 text-secondary whitespace-nowrap">
                      {tx.date} <span className="text-xs text-muted">&bull; {tx.time}</span>
                    </td>
                    <td className="py-2.5 font-semibold text-slate-800 dark:text-slate-200">
                      {tx.employeeName}
                    </td>
                    <td className="py-2.5 text-secondary max-w-xs truncate">
                      {tx.items.map(i => `${i.serviceName} (x${i.quantity})`).join(', ')}
                    </td>
                    <td className="py-2.5 capitalize">
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs font-bold ${
                          tx.paymentMethod === 'cash'
                            ? 'bg-emerald-500/15 text-success-text'
                            : 'bg-blue-500/15 text-info-text'
                        }`}
                      >
                        {tx.paymentMethod}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-bold text-primary tabular-nums">
                      <Naira amount={tx.totalAmount} />
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => onViewTransaction(tx)}
                        className="p-1.5 text-muted hover:text-accent-text rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                        title="Inspect Transaction"
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
