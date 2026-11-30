import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { AuditLog } from '../../types';
import { Alert, EmptyState, Skeleton } from '../ui';
import { ShieldAlert, Search, Filter, History, Clock, UserCheck } from 'lucide-react';

export const AuditTrailView: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [searchTxId, setSearchTxId] = useState('');

  const fetchAuditLogs = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.getAuditLogs({
        action: actionFilter !== 'all' ? actionFilter : undefined,
        transactionId: searchTxId.trim() || undefined
      });
      setLogs(res.auditLogs);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load audit logs. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [actionFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAuditLogs();
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'create':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-success-bg text-success-text">Created</span>;
      case 'edit':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-info-bg text-info-text">Edited</span>;
      case 'void':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-danger-bg text-danger-text">Voided</span>;
      case 'override':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-accent-subtle text-accent-text">Price Override</span>;
      case 'pin_reset':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-warning-bg text-warning-text">PIN Reset</span>;
      case 'pin_setup':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-success-bg text-success-text">PIN Setup</span>;
      case 'login_lockout':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-danger-bg text-danger-text">Account Locked</span>;
      case 'account_unlock':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-info-bg text-info-text">Unlocked</span>;
      case 'staff_create':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-success-bg text-success-text">Staff Added</span>;
      case 'role_change':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-info-bg text-info-text">Role Changed</span>;
      case 'staff_deactivate':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-danger-bg text-danger-text">Deactivated</span>;
      case 'staff_reactivate':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-success-bg text-success-text">Reactivated</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-surface-hover text-secondary">{action}</span>;
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldAlert size={22} className="text-accent-text" />
            <h1 className="text-2xl sm:text-3xl font-bold text-primary tracking-tight">
              Audit Trail & Compliance Log
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Immutable digital ledger tracking every record creation, edit, price override, and void action
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-surface p-3.5 sm:p-4 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <form onSubmit={handleSearch} className="flex items-center space-x-2 w-full sm:w-80">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Filter by Transaction ID (e.g. BC-000210)..."
              value={searchTxId}
              onChange={e => setSearchTxId(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl text-primary focus:outline-none focus:border-accent-border"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 bg-action-primary hover:bg-action-primary-hover text-action-primary-text font-bold rounded-xl transition-all stage-press"
          >
            Filter
          </button>
        </form>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <span className="font-semibold text-muted">Action:</span>
          <select
            value={actionFilter}
            onChange={e => setActionFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-accent-border"
          >
            <option value="all">All Actions</option>
            <option value="create">Sale Creation</option>
            <option value="edit">Edits &amp; Updates</option>
            <option value="void">Voids</option>
            <option value="override">Price Overrides</option>
            <option value="pin_reset">PIN Resets</option>
            <option value="login_lockout">Lockouts</option>
            <option value="account_unlock">Unlocks</option>
            <option value="staff_create">Staff Added</option>
            <option value="role_change">Role Changes</option>
            <option value="staff_deactivate">Staff Deactivated</option>
            <option value="staff_reactivate">Staff Reactivated</option>
          </select>
        </div>
      </div>

      {loadError && (
        <Alert
          variant="danger"
          title="Could not load audit trail"
          message={loadError}
          action={{ label: 'Retry', onClick: fetchAuditLogs }}
        />
      )}

      {loading && logs.length === 0 ? (
        <Skeleton variant="row" count={5} />
      ) : !loading && !loadError && logs.length === 0 ? (
        <EmptyState
          icon={<ShieldAlert size={28} />}
          message="No audit events match your current filter."
        />
      ) : null}

      {/* Audit Logs Timeline */}
      <div className="bg-surface rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  p-4 sm:p-5 space-y-3">
        <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="font-semibold text-primary">
            Audit Records ({logs.length})
          </span>
          <span className="text-xs text-muted font-mono">Chronological order</span>
        </div>

        {logs.length === 0 ? (
          <div className="py-12 text-center text-muted text-xs">
            No audit records match your search filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {logs.map(log => (
              <div key={log.id} className="py-3.5 space-y-2 hover:bg-slate-50/50 dark:hover:bg-white/[0.02] px-2 rounded-xl transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <div className="flex items-center space-x-2.5">
                    {getActionBadge(log.action)}
                    <span className="font-mono font-bold text-primary">
                      {log.transactionId}
                    </span>
                    <span className="text-muted">&bull;</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Logged by {log.changedBy}
                    </span>
                  </div>
                  <span className="text-xs text-muted font-mono">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-white/[0.03] rounded-xl text-xs space-y-1 border border-slate-100 dark:border-white/[0.05]">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Reason: <span className="font-normal text-secondary">{log.reason}</span>
                  </p>

                  {/* Previous / New value comparisons if present */}
                  {log.previousValue && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs font-mono">
                      <div className="bg-rose-500/5 p-2 rounded-lg border border-rose-500/20 text-danger-text">
                        <span className="font-bold block text-xs uppercase">Prior State</span>
                        {typeof log.previousValue === 'object'
                          ? JSON.stringify(log.previousValue, null, 1)
                          : String(log.previousValue)}
                      </div>
                      <div className="bg-emerald-500/5 p-2 rounded-lg border border-emerald-500/20 text-success-text">
                        <span className="font-bold block text-xs uppercase">New State</span>
                        {typeof log.newValue === 'object'
                          ? JSON.stringify(log.newValue, null, 1)
                          : String(log.newValue)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
