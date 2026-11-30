import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';
import { Settings } from '../../types';
import { Alert, Button, Dialog, Input, Select, Skeleton, useToast } from '../ui';
import {
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Wifi
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { isAdmin, setIdleTimeoutMinutes } = useAuth();
  const { isOnline, queuedSales, syncQueue, clearQueue, isSyncing } = useOffline();
  const { showToast } = useToast();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [shopName, setShopName] = useState("Barber's Club");
  const [currency, setCurrency] = useState('₦');
  const [defaultCommissionRate, setDefaultCommissionRate] = useState(40);
  const [requireOverrideReason, setRequireOverrideReason] = useState(true);
  const [idleTimeout, setIdleTimeout] = useState('5');
  const [voidWindow, setVoidWindow] = useState('15');

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Danger Zone Reset Dialog
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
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
        setIdleTimeout(String(res.settings.idleTimeoutMinutes ?? 5));
        setVoidWindow(String(res.settings.allowBarberVoidRecentMinutes ?? 15));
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
    try {
      const nextIdle = Number(idleTimeout) || 0;
      const nextVoid = Number(voidWindow) || 0;
      await api.updateSettings({
        shopName,
        currency,
        defaultCommissionRate,
        requireOverrideReason,
        idleTimeoutMinutes: nextIdle,
        allowBarberVoidRecentMinutes: nextVoid
      });
      setIdleTimeoutMinutes(nextIdle);
      showToast({ message: 'Settings saved', variant: 'success' });
    } catch (err: any) {
      showToast({ message: err.message || 'Failed to update settings', variant: 'info' });
    } finally {
      setSaving(false);
    }
  };

  const handleResetData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetConfirmText.trim() !== 'RESET') return;
    setResetting(true);
    try {
      await api.resetData();
      setShowResetDialog(false);
      window.location.reload();
    } catch (err: any) {
      showToast({ message: err.message || 'Reset failed', variant: 'info' });
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="bc-title-lg text-primary">Settings</h1>
        <p className="text-xs sm:text-sm text-muted">
          Shop profile, security lock, void rules, and offline sync
        </p>
      </div>

      {loadError && (
        <Alert
          variant="danger"
          title="Could not load settings"
          message={loadError}
          action={{ label: 'Retry', onClick: loadSettings }}
        />
      )}

      {loading && !settings && <Skeleton variant="card" count={2} />}

      {/* General Shop Profile & Rules */}
      <form
        onSubmit={handleSave}
        className="bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-border-subtle space-y-5"
      >
        <div className="pb-2 border-b border-border-subtle">
          <h2 className="text-sm font-bold text-primary">Shop &amp; Security Configuration</h2>
          <p className="text-xs text-muted mt-0.5">
            Defaults applied across POS, commissions, and idle lock
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Shop Name"
            required
            disabled={!isAdmin}
            value={shopName}
            onChange={e => setShopName(e.target.value)}
          />

          <Input
            label="Currency Symbol"
            required
            disabled={!isAdmin}
            value={currency}
            onChange={e => setCurrency(e.target.value)}
          />

          <Input
            label="Default Barber Commission (%)"
            type="number"
            min="0"
            max="100"
            required
            disabled={!isAdmin}
            value={String(defaultCommissionRate)}
            onChange={e => setDefaultCommissionRate(Number(e.target.value))}
          />

          <Select
            label="Idle Lock Timeout"
            value={idleTimeout}
            onChange={setIdleTimeout}
            disabled={!isAdmin}
            options={[
              { value: '0', label: 'Off (never auto-lock)' },
              { value: '1', label: '1 minute' },
              { value: '3', label: '3 minutes' },
              { value: '5', label: '5 minutes' },
              { value: '10', label: '10 minutes' },
              { value: '15', label: '15 minutes' }
            ]}
          />

          <Select
            label="Barber Void Window"
            value={voidWindow}
            onChange={setVoidWindow}
            disabled={!isAdmin}
            options={[
              { value: '0', label: 'Owner only (barbers cannot void)' },
              { value: '5', label: '5 minutes after sale' },
              { value: '15', label: '15 minutes after sale' },
              { value: '30', label: '30 minutes after sale' }
            ]}
          />

          <div className="flex flex-col justify-center">
            <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={requireOverrideReason}
                disabled={!isAdmin}
                onChange={e => setRequireOverrideReason(e.target.checked)}
                className="w-4 h-4 rounded text-accent-text"
              />
              <span className="text-sm font-medium text-primary">
                Require reason for price overrides
              </span>
            </label>
          </div>
        </div>

        {isAdmin && (
          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="primary" loading={saving}>
              Save Settings
            </Button>
          </div>
        )}
      </form>

      {/* Offline Queue */}
      <div className="bg-surface p-5 sm:p-6 rounded-[var(--radius-lg)] border border-border-subtle space-y-3.5">
        <div>
          <h2 className="text-sm font-bold text-primary">Offline Queue &amp; Sync</h2>
          <p className="text-xs text-muted mt-0.5">
            Local queue status when connection drops
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-page rounded-[var(--radius-md)] border border-border-subtle">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-[var(--radius-md)] ${isOnline ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>
              <Wifi size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-primary">
                {isOnline ? 'Online' : 'Offline'}
              </p>
              <p className="text-muted text-xs">
                {queuedSales.length} {queuedSales.length === 1 ? 'sale' : 'sales'} queued locally
              </p>
            </div>
          </div>

          {queuedSales.length > 0 && (
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={clearQueue}>
                Discard Queue
              </Button>
              <Button
                variant="primary"
                onClick={syncQueue}
                loading={isSyncing}
                disabled={!isOnline}
                leftIcon={<RefreshCw size={14} />}
              >
                Sync Now
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Isolated Danger Zone */}
      {isAdmin && (
        <section
          aria-label="Danger Zone"
          className="bg-danger-bg/40 border border-danger-text/30 p-5 sm:p-6 rounded-[var(--radius-lg)] space-y-3"
        >
          <div className="flex items-center gap-2 text-danger-text">
            <ShieldAlert size={18} aria-hidden="true" />
            <h2 className="font-bold text-sm uppercase tracking-wider">Danger Zone</h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div>
              <p className="text-sm font-bold text-primary">Database Reset</p>
              <p className="text-xs text-secondary mt-0.5">
                Permanently removes recorded transactions, expenses, and custom staff accounts, restoring initial seed data.
              </p>
            </div>
            <Button
              variant="danger"
              leftIcon={<RotateCcw size={14} />}
              onClick={() => {
                setResetConfirmText('');
                setShowResetDialog(true);
              }}
              className="shrink-0"
            >
              Reset Database
            </Button>
          </div>
        </section>
      )}

      {/* Type-to-confirm Database Reset Dialog */}
      <Dialog
        isOpen={showResetDialog}
        onClose={() => setShowResetDialog(false)}
        title="Reset database?"
        subtitle="This removes all recorded sales, expenses, and custom staff."
      >
        <form onSubmit={handleResetData} className="space-y-4">
          <Input
            label="Type RESET to continue"
            placeholder="RESET"
            value={resetConfirmText}
            onChange={e => setResetConfirmText(e.target.value)}
            autoFocus
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setShowResetDialog(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger-confirm"
              loading={resetting}
              disabled={resetConfirmText.trim() !== 'RESET'}
            >
              Reset Database
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
