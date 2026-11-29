import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';
import { Settings } from '../../types';
import { Alert, Skeleton } from '../ui';
import {
  Settings as SettingsIcon,
  Store,
  DollarSign,
  Percent,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Wifi,
  Database,
  CheckCircle,
  HelpCircle
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { isAdmin } = useAuth();
  const { isOnline, queuedSales, syncQueue, clearQueue, isSyncing } = useOffline();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [shopName, setShopName] = useState("Barber's Club");
  const [currency, setCurrency] = useState('₦');
  const [defaultCommissionRate, setDefaultCommissionRate] = useState(40);
  const [requireOverrideReason, setRequireOverrideReason] = useState(true);

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [resetting, setResetting] = useState(false);

  const loadSettings = () => {
    setLoading(true);
    setLoadError('');
    api.getSettings()
      .then(res => {
        setSettings(res.settings);
        setShopName(res.settings.shopName);
        setCurrency(res.settings.currency);
        setDefaultCommissionRate(res.settings.defaultCommissionRate);
        setRequireOverrideReason(res.settings.requireOverrideReason);
      })
      .catch(err => setLoadError(err.message || 'Could not load settings. Check your connection and retry.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    setSaveSuccess('');
    try {
      await api.updateSettings({
        shopName,
        currency,
        defaultCommissionRate,
        requireOverrideReason
      });
      setSaveSuccess('Shop settings saved successfully.');
      setTimeout(() => setSaveSuccess(''), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const handleResetData = async () => {
    if (!window.confirm('Reset all transaction and financial data back to original seed records? This will restore initial test state.')) {
      return;
    }
    setResetting(true);
    try {
      await api.resetData();
      alert('Database successfully reset to seed data with initial barbers, services, and transactions.');
      window.location.reload();
    } catch (err: any) {
      alert(err.message || 'Reset failed');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-primary tracking-tight">
          System & Shop Settings
        </h1>
        <p className="text-xs sm:text-sm text-muted">
          Configure business rules, default commission rates, and offline queue behavior
        </p>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-success-bg border border-emerald-500/30 text-success-text rounded-[var(--radius-lg)] text-xs font-bold flex items-center space-x-2">
          <CheckCircle size={16} />
          <span>{saveSuccess}</span>
        </div>
      )}

      {loadError && (
        <Alert
          variant="danger"
          title="Could not load settings"
          message={loadError}
          action={{ label: 'Retry', onClick: loadSettings }}
        />
      )}

      {loading && !settings && <Skeleton variant="card" count={2} />}

      {/* Main Settings Form */}
      <form onSubmit={handleSave} className="bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-5 text-xs">
        <div className="pb-2 border-b border-slate-100 dark:border-white/[0.06]">
          <h2 className="text-sm font-bold text-primary">
            General Shop Profile
          </h2>
          <p className="text-xs text-muted mt-0.5">Basic brand configuration and default commission rates</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Shop Name
            </label>
            <input
              type="text"
              required
              disabled={!isAdmin}
              value={shopName}
              onChange={e => setShopName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-bold text-primary focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Currency Symbol
            </label>
            <input
              type="text"
              required
              disabled={!isAdmin}
              value={currency}
              onChange={e => setCurrency(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-bold text-primary focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Default Barber Commission Rate (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              required
              disabled={!isAdmin}
              value={defaultCommissionRate}
              onChange={e => setDefaultCommissionRate(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-bold text-primary focus:outline-none focus:border-amber-500"
            />
            <p className="text-xs text-muted mt-1">
              Applied automatically to newly created staff accounts unless customized
            </p>
          </div>

          <div className="flex flex-col justify-center">
            <label className="flex items-center space-x-2.5 cursor-pointer mt-3">
              <input
                type="checkbox"
                checked={requireOverrideReason}
                disabled={!isAdmin}
                onChange={e => setRequireOverrideReason(e.target.checked)}
                className="w-4 h-4 rounded text-accent-text focus:ring-amber-500"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Require Mandatory Reason for Price Overrides
              </span>
            </label>
            <p className="text-xs text-muted mt-1">
              Ensures complete financial auditability per business governance
            </p>
          </div>
        </div>

        {isAdmin && (
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-bold rounded-xl  disabled:opacity-50 transition-all stage-press"
            >
              {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        )}
      </form>

      {/* Offline Diagnostics & Storage Queue */}
      <div className="bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-3.5 text-xs">
        <div>
          <h2 className="text-sm font-bold text-primary">
            Offline Resilience & Network Sync
          </h2>
          <p className="text-xs text-muted mt-0.5">Local offline queue status and manual synchronization</p>
        </div>

        <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-white/[0.03] rounded-xl border border-slate-100 dark:border-white/[0.05]">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-xl ${isOnline ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>
              <Wifi size={18} />
            </div>
            <div>
              <p className="font-bold text-primary">
                {isOnline ? 'Network Online' : 'Network Disconnected'}
              </p>
              <p className="text-muted text-xs">
                {queuedSales.length} transactions stored in local offline queue
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {queuedSales.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={clearQueue}
                  className="px-3 py-1.5 text-danger-text hover:underline font-semibold"
                >
                  Discard Queue
                </button>
                <button
                  type="button"
                  onClick={syncQueue}
                  disabled={isSyncing || !isOnline}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-bold flex items-center space-x-1.5 transition-all stage-press"
                >
                  <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
                  <span>Sync Now</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Database Maintenance & Reset (Admin only) */}
      {isAdmin && (
        <div className="bg-rose-500/[0.05] border border-rose-500/20 p-5 sm:p-6 rounded-[var(--radius-lg)] space-y-3 text-xs">
          <div className="flex items-center space-x-2 text-danger-text">
            <ShieldAlert size={18} />
            <h2 className="font-bold text-sm">
              Data Reset & Demo Restoration
            </h2>
          </div>
          <p className="text-secondary">
            Reset the database back to standard Barber's Club initial seed state (Anthony, Samuel, Chidi, Emmanuel, standard 6 price sheet services, and baseline historical records).
          </p>
          <button
            type="button"
            onClick={handleResetData}
            disabled={resetting}
            className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl  flex items-center space-x-1.5 transition-all stage-press"
          >
            <RotateCcw size={14} className={resetting ? 'animate-spin' : ''} />
            <span>Reset Database to Seed State</span>
          </button>
        </div>
      )}
    </div>
  );
};
