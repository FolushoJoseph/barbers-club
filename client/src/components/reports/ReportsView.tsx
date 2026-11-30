import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useDateRange } from '../../context/DateRangeContext';
import { Naira } from '../common/Naira';
import { useDeviceSimulator } from '../common/DeviceSimulator';
import { Alert, EmptyState, Skeleton } from '../ui';
import {
  FileBarChart,
  FileSpreadsheet,
  Download,
  Users,
  Scissors,
  CreditCard,
  Wallet,
  TrendingUp,
  Percent
} from 'lucide-react';

export const ReportsView: React.FC = () => {
  const { isAdmin } = useAuth();
  const { isMobile } = useDeviceSimulator();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState<'sales' | 'barbers' | 'services' | 'payments' | 'expenses' | 'profit'>('sales');
  const { startDate, endDate } = useDateRange();

  const fetchReports = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.getReports({
        startDate: startDate || undefined,
        endDate: endDate || undefined
      });
      setData(res);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load reports. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [startDate, endDate]);

  const tabs = [
    { id: 'sales', label: 'Sales Report', icon: FileBarChart },
    { id: 'barbers', label: 'Barber Performance', icon: Users },
    { id: 'services', label: 'Service Volume', icon: Scissors },
    { id: 'payments', label: 'Payment Breakdown', icon: CreditCard },
    { id: 'expenses', label: 'Expense Outflows', icon: Wallet },
    { id: 'profit', label: 'Operating Profit', icon: TrendingUp }
  ];

  const summary = data?.summary;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div
        className={`flex justify-between gap-3 ${
          isMobile ? 'flex-col items-stretch' : 'flex-col sm:flex-row sm:items-center gap-4'
        }`}
      >
        <div className="min-w-0">
          <h1 className="bc-title-lg text-primary">
            Financial & Performance Reports
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Audit-grade business records, barber commissions, and operating statements
          </p>
        </div>

        {/* Global CSV Export for selected report */}
        <a
          href={api.getExportUrl(
            activeTab === 'expenses' ? 'expenses' : activeTab === 'barbers' ? 'barbers' : activeTab === 'services' ? 'services' : 'sales',
            { startDate, endDate }
          )}
          target="_blank"
          rel="noopener noreferrer"
          className={`min-h-[44px] px-4 py-2 bg-action-primary hover:bg-action-primary-hover text-action-primary-text rounded-[var(--radius-md)] text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap stage-press ${
            isMobile ? 'w-full' : 'shrink-0'
          }`}
        >
          <Download size={16} aria-hidden="true" />
          <span>Export {activeTab} CSV</span>
        </a>
      </div>

      {loadError && (
        <Alert
          variant="danger"
          title="Could not load reports"
          message={loadError}
          action={{ label: 'Retry', onClick: fetchReports }}
        />
      )}

      {loading && !data ? (
        <Skeleton variant="card" count={3} />
      ) : !loading && !loadError && !data ? (
        <EmptyState
          icon={<FileBarChart size={28} />}
          message="No report data available for this date range."
        />
      ) : null}

      {/* Segmented Report Tabs */}
      <div className="flex space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all stage-press ${
                isActive
                  ? 'bg-action-primary text-action-primary-text font-bold '
                  : 'bg-surface text-secondary hover:bg-slate-100 dark:hover:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06]'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}
      {/* 1. SALES REPORT */}
      {activeTab === 'sales' && (
        <div className="bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-6">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <div>
              <h2 className="text-base font-bold text-primary">Sales Report Summary</h2>
              <p className="text-xs text-muted mt-0.5">Total gross revenue and customer transaction frequency</p>
            </div>
          </div>

          <div className={isMobile ? 'grid grid-cols-2 gap-2.5' : 'grid grid-cols-1 sm:grid-cols-3 gap-3.5'}>
            <div className="p-4 bg-page rounded-[var(--radius-md)] border border-border-subtle">
              <span className="text-xs font-semibold text-muted block">Total Revenue</span>
              <span className="text-2xl font-bold text-primary tabular-nums block mt-1">
                <Naira amount={summary?.totalRevenue ?? 0} />
              </span>
            </div>
            <div className="p-4 bg-page rounded-[var(--radius-md)] border border-border-subtle">
              <span className="text-xs font-semibold text-muted block">Total Transactions</span>
              <span className="text-2xl font-bold text-primary tabular-nums block mt-1">
                {summary?.totalTransactions ?? 0}
              </span>
            </div>
            <div className={`p-4 bg-page rounded-[var(--radius-md)] border border-border-subtle ${isMobile ? 'col-span-2' : ''}`}>
              <span className="text-xs font-semibold text-muted block">Average Ticket (ATV)</span>
              <span className="text-2xl font-bold text-accent-text tabular-nums block mt-1">
                <Naira amount={summary?.avgSale ?? 0} className="text-accent-text" />
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 2. BARBER PERFORMANCE REPORT */}
      {activeTab === 'barbers' && (
        <div className="bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <div>
              <h2 className="text-base font-bold text-primary">Barber Performance & Commission Statement</h2>
              <p className="text-xs text-muted mt-0.5">Calculated commissions and volume by staff member</p>
            </div>
          </div>
          {isMobile ? (
            <div className="space-y-2">
              {data?.barberReport?.map((b: any) => (
                <div key={b.id} className="p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-primary">{b.name}</span>
                    <span className="text-muted">{b.salesCount} sales · {b.commissionRate}%</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-border-subtle">
                    <span className="text-muted">Revenue: <strong className="text-primary"><Naira amount={b.revenue} /></strong></span>
                    <span className="text-muted">Payout: <strong className="text-success-text"><Naira amount={b.estimatedEarnings} symbolClassName="text-success-text" /></strong></span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-muted font-semibold text-xs">
                    <th className="pb-3 font-semibold">Barber Name</th>
                    <th className="pb-3 text-right font-semibold">Transactions</th>
                    <th className="pb-3 text-right font-semibold">Gross Revenue</th>
                    <th className="pb-3 text-right font-semibold">Avg. Ticket</th>
                    <th className="pb-3 text-right font-semibold">Commission Rate</th>
                    <th className="pb-3 text-right font-semibold">Estimated Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                  {data?.barberReport?.map((b: any) => (
                    <tr key={b.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 font-bold text-primary">{b.name}</td>
                      <td className="py-3.5 text-right tabular-nums">{b.salesCount}</td>
                      <td className="py-3.5 text-right tabular-nums font-bold text-primary">
                        <Naira amount={b.revenue} />
                      </td>
                      <td className="py-3.5 text-right tabular-nums text-accent-text">
                        <Naira amount={b.avgSale} />
                      </td>
                      <td className="py-3.5 text-right tabular-nums">{b.commissionRate}%</td>
                      <td className="py-3.5 text-right tabular-nums font-bold text-success-text">
                        <Naira amount={b.estimatedEarnings} symbolClassName="text-success-text" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 3. SERVICE VOLUME REPORT */}
      {activeTab === 'services' && (
        <div className="bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <div>
              <h2 className="text-base font-bold text-primary">Service Popularity & Demand Report</h2>
              <p className="text-xs text-muted mt-0.5">Quantity sold and revenue share per service catalog item</p>
            </div>
          </div>
          {isMobile ? (
            <div className="space-y-2">
              {data?.serviceReport?.map((s: any) => (
                <div key={s.id} className="p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-primary truncate">{s.name}</p>
                    <p className="text-muted">{s.quantitySold} sold · {s.sharePct}% share</p>
                  </div>
                  <Naira amount={s.revenue} className="text-sm font-bold text-primary shrink-0" />
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-muted font-semibold text-xs">
                    <th className="pb-3 font-semibold">Service Name</th>
                    <th className="pb-3 text-right font-semibold">Standard Price</th>
                    <th className="pb-3 text-right font-semibold">Quantity Sold</th>
                    <th className="pb-3 text-right font-semibold">Total Revenue</th>
                    <th className="pb-3 text-right font-semibold">% of Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                  {data?.serviceReport?.map((s: any) => (
                    <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 font-bold text-primary">{s.name}</td>
                      <td className="py-3.5 text-right tabular-nums"><Naira amount={s.unitPrice} /></td>
                      <td className="py-3.5 text-right tabular-nums font-bold text-slate-800 dark:text-slate-200">
                        {s.quantitySold}
                      </td>
                      <td className="py-3.5 text-right tabular-nums font-bold text-primary">
                        <Naira amount={s.revenue} />
                      </td>
                      <td className="py-3.5 text-right tabular-nums font-bold text-accent-text">
                        {s.sharePct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 4. PAYMENT REPORT */}
      {activeTab === 'payments' && (
        <div className="bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-5">
          <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <h2 className="text-base font-bold text-primary">Payment Method Audit Report</h2>
            <p className="text-xs text-muted mt-0.5">Cash drawers vs. direct bank transfer collections</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-4 bg-success-bg border border-emerald-500/20 rounded-[var(--radius-lg)] space-y-1">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                Cash Collections
              </span>
              <p className="text-2xl font-bold text-primary tabular-nums">
                <Naira amount={data?.paymentReport?.cash?.amount ?? 0} />
              </p>
              <p className="text-xs font-medium text-success-text">
                {data?.paymentReport?.cash?.pct}% of gross revenue &bull; {data?.paymentReport?.cash?.count} sales
              </p>
            </div>

            <div className="p-4 bg-info-bg border border-blue-500/20 rounded-[var(--radius-lg)] space-y-1">
              <span className="text-xs font-bold text-blue-800 dark:text-blue-300">
                Bank Transfer Receipts
              </span>
              <p className="text-2xl font-bold text-primary tabular-nums">
                <Naira amount={data?.paymentReport?.transfer?.amount ?? 0} />
              </p>
              <p className="text-xs font-medium text-info-text">
                {data?.paymentReport?.transfer?.pct}% of gross revenue &bull; {data?.paymentReport?.transfer?.count} sales
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 5. EXPENSES REPORT */}
      {activeTab === 'expenses' && (
        <div className="bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <div>
              <h2 className="text-base font-bold text-primary">Expenses Outflow Summary</h2>
              <p className="text-xs text-muted mt-0.5">Itemized operational costs for this date range</p>
            </div>
            <p className="text-sm font-bold text-danger-text flex items-center">
              Total:&nbsp;<Naira amount={data?.expenseReport?.totalExpenses ?? 0} symbolClassName="text-danger-text" />
            </p>
          </div>
          {isMobile ? (
            <div className="space-y-2">
              {data?.expenseReport?.items?.map((e: any) => (
                <div key={e.id} className="p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-primary truncate">{e.title}</p>
                    <p className="text-muted capitalize">{e.date} · {e.category}</p>
                  </div>
                  <Naira amount={e.amount} symbolClassName="text-danger-text" className="text-sm font-bold text-danger-text shrink-0" />
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-muted font-semibold text-xs">
                    <th className="pb-3 font-semibold">Date</th>
                    <th className="pb-3 font-semibold">Title</th>
                    <th className="pb-3 font-semibold">Category</th>
                    <th className="pb-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                  {data?.expenseReport?.items?.map((e: any) => (
                    <tr key={e.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 text-secondary">{e.date}</td>
                      <td className="py-3 font-bold text-primary">{e.title}</td>
                      <td className="py-3 capitalize text-secondary">{e.category}</td>
                      <td className="py-3 text-right font-bold text-danger-text tabular-nums">
                        <Naira amount={e.amount} symbolClassName="text-danger-text" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 6. OPERATING PROFIT REPORT */}
      {activeTab === 'profit' && (
        <div className="bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-5">
          <div className="pb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <h2 className="text-base font-bold text-primary">Operating Profit Statement</h2>
            <p className="text-xs text-muted mt-0.5">Sales revenue minus recorded business expenses in this period</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="p-3.5 bg-slate-50 dark:bg-white/[0.03] rounded-xl border border-slate-200/80 dark:border-white/[0.06]">
              <span className="text-xs font-semibold text-muted block">Gross Revenue</span>
              <span className="text-xl sm:text-2xl font-bold text-primary tabular-nums block mt-1">
                <Naira amount={summary?.totalRevenue ?? 0} />
              </span>
            </div>
            <div className="p-3.5 bg-slate-50 dark:bg-white/[0.03] rounded-xl border border-slate-200/80 dark:border-white/[0.06]">
              <span className="text-xs font-semibold text-muted block">Recorded Expenses</span>
              <span className="text-xl sm:text-2xl font-bold text-danger-text tabular-nums block mt-1 flex items-center">
                -<Naira amount={summary?.totalExpenses ?? 0} symbolClassName="text-danger-text" />
              </span>
            </div>
            <div className="p-3.5 bg-success-bg border border-emerald-500/20 rounded-xl">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block">
                Operating Profit
              </span>
              <span className="text-xl sm:text-2xl font-bold text-success-text tabular-nums block mt-1">
                <Naira amount={summary?.estimatedProfit ?? 0} symbolClassName="text-success-text" />
              </span>
            </div>
            <div className="p-3.5 bg-accent-subtle border border-accent-border rounded-xl">
              <span className="text-xs font-bold text-amber-800 dark:text-amber-300 block">
                Profit Margin
              </span>
              <span className="text-xl sm:text-2xl font-bold text-accent-text tabular-nums block mt-1">
                {summary?.profitMargin ?? 0}%
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
