import React, { useState, useEffect, useMemo, useRef } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Transaction, Service, User, AuditLog } from '../../types';
import { Naira } from '../common/Naira';
import { ReceiptModal } from '../common/ReceiptModal';
import { useDeviceSimulator } from '../common/DeviceSimulator';
import {
  Button,
  Input,
  Textarea,
  Select,
  StatusChip,
  Alert,
  Dialog,
  Sheet,
  EmptyState,
  Skeleton,
  useToast
} from '../ui';
import {
  Search,
  Filter,
  Eye,
  Edit2,
  Ban,
  ChevronLeft,
  ChevronRight,
  Receipt,
  FileSpreadsheet,
  ArrowUpDown,
  X
} from 'lucide-react';

interface SalesHistoryViewProps {
  onInspectTransaction?: (tx: Transaction) => void;
}

type SortKey = 'date' | 'barber' | 'amount';
type SortDir = 'asc' | 'desc';

const VOID_REASON_PRESETS = [
  { value: 'Wrong service selected', label: 'Wrong service selected' },
  { value: 'Wrong payment method', label: 'Wrong payment method' },
  { value: 'Duplicate entry', label: 'Duplicate entry' },
  { value: 'Customer cancelled', label: 'Customer cancelled' },
  { value: 'Other', label: 'Other' }
];

export const SalesHistoryView: React.FC<SalesHistoryViewProps> = () => {
  const { user, isAdmin } = useAuth();
  const { isMobile } = useDeviceSimulator();
  const { showToast } = useToast();

  const [sales, setSales] = useState<Transaction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Table controls
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [voidWindowMins, setVoidWindowMins] = useState<number>(15);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);

  // Filter states
  const [search, setSearch] = useState('');
  const [selectedBarber, setSelectedBarber] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [selectedPayment, setSelectedPayment] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFilterSheet, setShowFilterSheet] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);

  // Dropdown options
  const [barbers, setBarbers] = useState<User[]>([]);
  const [services, setServices] = useState<Service[]>([]);

  // Modals / Dialogs
  const [viewTx, setViewTx] = useState<Transaction | null>(null);
  const [viewAuditTrail, setViewAuditTrail] = useState<AuditLog[]>([]);
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [voidTx, setVoidTx] = useState<Transaction | null>(null);

  // Edit form state
  const [editPayment, setEditPayment] = useState<'cash' | 'transfer'>('cash');
  const [editBarberId, setEditBarberId] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editTotal, setEditTotal] = useState<number>(0);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');

  // Void form state
  const [voidPreset, setVoidPreset] = useState('Wrong service selected');
  const [voidNote, setVoidNote] = useState('');
  const [voidSubmitting, setVoidSubmitting] = useState(false);
  const [voidError, setVoidError] = useState('');

  const fetchSales = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.getSales({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        barberId: selectedBarber || undefined,
        serviceId: selectedService || undefined,
        paymentMethod: selectedPayment,
        status: selectedStatus,
        search: search.trim() || undefined,
        page: currentPage,
        limit: 50
      });
      setSales(res.sales);
      setTotalCount(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load sales history. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.getServices().then(res => setServices(res.services)).catch(() => {});
    api.getSettings()
      .then(res => {
        if (typeof res?.settings?.allowBarberVoidRecentMinutes === 'number') {
          setVoidWindowMins(res.settings.allowBarberVoidRecentMinutes);
        }
      })
      .catch(() => {});
    if (isAdmin) {
      api.getEmployees().then(res => setBarbers(res.employees)).catch(() => {});
    }
  }, [isAdmin]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchSales();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [currentPage, selectedBarber, selectedService, selectedPayment, selectedStatus, startDate, endDate, search]);

  const sortedSales = useMemo(() => {
    const copy = [...sales];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'amount') {
        cmp = a.totalAmount - b.totalAmount;
      } else if (sortKey === 'barber') {
        cmp = a.employeeName.localeCompare(b.employeeName);
      } else {
        cmp = `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [sales, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'amount' || key === 'date' ? 'desc' : 'asc');
    }
  };

  const handleOpenDetails = async (tx: Transaction) => {
    setViewTx(tx);
    try {
      const res = await api.getSaleById(tx.id);
      setViewAuditTrail(res.auditTrail);
    } catch {
      setViewAuditTrail([]);
    }
  };

  const handleOpenEdit = (tx: Transaction) => {
    setEditTx(tx);
    setEditPayment(tx.paymentMethod);
    setEditBarberId(tx.employeeId);
    setEditTotal(tx.totalAmount);
    setEditReason('');
    setEditError('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTx) return;
    if (!editReason.trim()) {
      setEditError('A reason is required when correcting a sale');
      return;
    }

    setEditSubmitting(true);
    setEditError('');
    try {
      await api.editSale(editTx.id, {
        paymentMethod: editPayment,
        barberId: editBarberId,
        totalAmount: editTotal,
        reason: editReason.trim()
      });
      setEditTx(null);
      showToast({ message: `Sale ${editTx.id} updated`, variant: 'success' });
      fetchSales();
    } catch (err: any) {
      setEditError(err.message || 'Could not update sale');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleVoidSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTx) return;
    const reasonText =
      voidPreset === 'Other'
        ? voidNote.trim()
        : voidNote.trim()
        ? `${voidPreset}: ${voidNote.trim()}`
        : voidPreset;

    if (!reasonText) {
      setVoidError('Select or enter a reason for voiding this sale');
      return;
    }

    setVoidSubmitting(true);
    setVoidError('');
    const targetTx = voidTx;

    try {
      await api.voidSale(targetTx.id, reasonText);
      setVoidTx(null);
      fetchSales();
      showToast({
        message: `Sale ${targetTx.id} voided · ₦${targetTx.totalAmount.toLocaleString('en-US')}`,
        variant: 'info',
        durationMs: 8000,
        action: {
          label: 'Undo',
          onClick: async () => {
            await api.unvoidSale(targetTx.id).catch(() => {});
            fetchSales();
            showToast({ message: `Sale ${targetTx.id} restored`, variant: 'success' });
          }
        }
      });
    } catch (err: any) {
      setVoidError(err.message || 'Could not void sale');
    } finally {
      setVoidSubmitting(false);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setSelectedBarber('');
    setSelectedService('');
    setSelectedPayment('all');
    setSelectedStatus('all');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  const activeFilterChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (selectedBarber) {
    const bName = barbers.find(b => b.id === selectedBarber)?.name || selectedBarber;
    activeFilterChips.push({
      key: 'barber',
      label: `Barber: ${bName}`,
      onRemove: () => { setSelectedBarber(''); setCurrentPage(1); }
    });
  }
  if (selectedService) {
    const sName = services.find(s => s.id === selectedService)?.name || selectedService;
    activeFilterChips.push({
      key: 'service',
      label: `Service: ${sName}`,
      onRemove: () => { setSelectedService(''); setCurrentPage(1); }
    });
  }
  if (selectedPayment !== 'all') {
    activeFilterChips.push({
      key: 'payment',
      label: `Payment: ${selectedPayment === 'cash' ? 'Cash' : 'Transfer'}`,
      onRemove: () => { setSelectedPayment('all'); setCurrentPage(1); }
    });
  }
  if (selectedStatus !== 'all') {
    activeFilterChips.push({
      key: 'status',
      label: `Status: ${selectedStatus}`,
      onRemove: () => { setSelectedStatus('all'); setCurrentPage(1); }
    });
  }
  if (startDate || endDate) {
    activeFilterChips.push({
      key: 'dates',
      label: `Dates: ${startDate || '...'} to ${endDate || '...'}`,
      onRemove: () => { setStartDate(''); setEndDate(''); setCurrentPage(1); }
    });
  }

  const getVoidState = (tx: Transaction): { visible: boolean; disabled: boolean; reason?: string } => {
    if (tx.status === 'voided') return { visible: false, disabled: true };
    if (isAdmin) return { visible: true, disabled: false };
    const isOwn = tx.employeeId === user?.id || tx.createdById === user?.id;
    if (!isOwn) return { visible: false, disabled: true };
    if (voidWindowMins <= 0) {
      return { visible: true, disabled: true, reason: 'Only the owner can void recorded sales' };
    }
    const elapsedMins = (Date.now() - new Date(tx.createdAt).getTime()) / 60000;
    if (elapsedMins > voidWindowMins) {
      return {
        visible: true,
        disabled: true,
        reason: `Void window (${voidWindowMins} min) expired. Ask the owner to void.`
      };
    }
    return { visible: true, disabled: false };
  };

  const cellPad = 'py-3 px-4';

  const filterControls = (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      {isAdmin && (
        <Select
          label="Barber"
          value={selectedBarber}
          onChange={v => { setSelectedBarber(v); setCurrentPage(1); }}
          options={[
            { value: '', label: 'All barbers' },
            ...barbers.map(b => ({ value: b.id, label: b.name }))
          ]}
        />
      )}
      <Select
        label="Service"
        value={selectedService}
        onChange={v => { setSelectedService(v); setCurrentPage(1); }}
        options={[
          { value: '', label: 'All services' },
          ...services.map(s => ({ value: s.id, label: s.name }))
        ]}
      />
      <Select
        label="Payment"
        value={selectedPayment}
        onChange={v => { setSelectedPayment(v); setCurrentPage(1); }}
        options={[
          { value: 'all', label: 'All methods' },
          { value: 'cash', label: 'Cash' },
          { value: 'transfer', label: 'Transfer' }
        ]}
      />
      <Select
        label="Status"
        value={selectedStatus}
        onChange={v => { setSelectedStatus(v); setCurrentPage(1); }}
        options={[
          { value: 'all', label: 'All statuses' },
          { value: 'completed', label: 'Completed' },
          { value: 'voided', label: 'Voided' }
        ]}
      />
      <div className="grid grid-cols-2 gap-2">
        <Input
          label="From"
          type="date"
          value={startDate}
          onChange={e => { setStartDate(e.target.value); setCurrentPage(1); }}
        />
        <Input
          label="To"
          type="date"
          value={endDate}
          onChange={e => { setEndDate(e.target.value); setCurrentPage(1); }}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="bc-title-lg text-primary">Sales</h1>
          <p className="text-sm text-secondary">
            {isAdmin ? 'All shop transactions and audit records' : 'Your recorded sales'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <a
              href={api.getExportUrl('sales', { startDate, endDate })}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 bg-surface border border-border-subtle hover:bg-surface-hover text-primary rounded-[var(--radius-md)] text-sm font-semibold inline-flex items-center gap-2"
            >
              <FileSpreadsheet size={16} aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-surface p-4 rounded-[var(--radius-lg)] border border-border-subtle space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              placeholder="Search by ID (e.g. BC-000210), barber, or service..."
              aria-label="Search sales"
              value={search}
              onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
              className="bc-input w-full min-h-[44px] pl-9 pr-9 py-2 text-sm bg-page text-primary border border-border-strong rounded-[var(--radius-md)]"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => { setSearch(''); setCurrentPage(1); }}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-primary"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {isMobile && (
            <Button
              variant="secondary"
              leftIcon={<Filter size={16} />}
              onClick={() => setShowFilterSheet(true)}
            >
              Filter{activeFilterChips.length > 0 ? ` (${activeFilterChips.length})` : ''}
            </Button>
          )}
        </div>

        {!isMobile && filterControls}

        {/* Removable Filter Chips */}
        {activeFilterChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {activeFilterChips.map(chip => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove filter ${chip.label}`}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] bg-accent-subtle border border-action-primary text-xs font-semibold text-primary"
              >
                <span>{chip.label}</span>
                <X size={12} aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-[36px] px-2 text-xs font-semibold text-accent-text hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {loadError && (
        <Alert
          variant="danger"
          title="Could not load sales"
          message={loadError}
          action={{ label: 'Retry', onClick: fetchSales }}
        />
      )}

      {loading && sales.length === 0 ? (
        <Skeleton variant="row" count={6} />
      ) : !loading && !loadError && sortedSales.length === 0 ? (
        <EmptyState
          icon={<Receipt size={28} />}
          message="No sales match your current search or filters."
          action={
            activeFilterChips.length > 0 || search
              ? { label: 'Clear filters', onClick: handleResetFilters }
              : undefined
          }
        />
      ) : (
        <div className="bg-surface rounded-[var(--radius-lg)] border border-border-subtle overflow-hidden">
          <div className="px-4 py-3 border-b border-border-subtle flex justify-between items-center text-xs text-muted">
            <span className="font-semibold text-secondary">
              Showing {sortedSales.length} of {totalCount} records
            </span>
            <span className="font-mono">
              Page {currentPage} of {totalPages || 1}
            </span>
          </div>

          {/* Desktop / Tablet Table */}
          {!isMobile && (
            <div className="overflow-x-auto max-h-[65vh]">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-[var(--z-sticky)] bg-surface border-b border-border-subtle text-xs text-muted">
                  <tr>
                    <th className={cellPad}>ID</th>
                    <th className={cellPad}>
                      <button
                        type="button"
                        onClick={() => toggleSort('date')}
                        className="inline-flex items-center gap-1 font-semibold text-secondary hover:text-primary"
                      >
                        <span>Date & time</span>
                        <ArrowUpDown size={14} aria-hidden="true" />
                      </button>
                    </th>
                    <th className={cellPad}>
                      <button
                        type="button"
                        onClick={() => toggleSort('barber')}
                        className="inline-flex items-center gap-1 font-semibold text-secondary hover:text-primary"
                      >
                        <span>Barber</span>
                        <ArrowUpDown size={14} aria-hidden="true" />
                      </button>
                    </th>
                    <th className={cellPad}>Services</th>
                    <th className={cellPad}>Payment</th>
                    <th className={cellPad}>Status</th>
                    <th className={`${cellPad} text-right`}>
                      <button
                        type="button"
                        onClick={() => toggleSort('amount')}
                        className="inline-flex items-center gap-1 font-semibold text-secondary hover:text-primary ml-auto"
                      >
                        <span>Amount</span>
                        <ArrowUpDown size={14} aria-hidden="true" />
                      </button>
                    </th>
                    <th className={`${cellPad} text-right`}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {sortedSales.map(tx => {
                    const isVoided = tx.status === 'voided';
                    return (
                      <tr
                        key={tx.id}
                        className={`hover:bg-surface-hover transition-colors ${isVoided ? 'bg-danger-bg/30' : ''}`}
                      >
                        <td className={`${cellPad} font-mono text-xs font-semibold text-primary whitespace-nowrap`}>
                          {tx.id}
                        </td>
                        <td className={`${cellPad} text-secondary whitespace-nowrap`}>
                          {tx.date} · {tx.time}
                        </td>
                        <td className={`${cellPad} font-medium text-primary whitespace-nowrap`}>
                          {tx.employeeName}
                        </td>
                        <td className={`${cellPad} text-secondary max-w-xs truncate`}>
                          {tx.items.map(i => `${i.serviceName}${i.quantity > 1 ? ` (×${i.quantity})` : ''}`).join(', ')}
                        </td>
                        <td className={cellPad}>
                          <StatusChip
                            variant={tx.paymentMethod === 'cash' ? 'success' : 'info'}
                            label={tx.paymentMethod === 'cash' ? 'Cash' : 'Transfer'}
                          />
                        </td>
                        <td className={cellPad}>
                          <StatusChip
                            variant={isVoided ? 'danger' : 'success'}
                            label={isVoided ? 'Voided' : 'Completed'}
                          />
                        </td>
                        <td className={`${cellPad} text-right font-bold tabular-nums whitespace-nowrap ${isVoided ? 'line-through text-danger-text' : 'text-primary'}`}>
                          <Naira amount={tx.totalAmount} />
                        </td>
                        <td className={`${cellPad} text-right whitespace-nowrap`}>
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Inspect sale ${tx.id}`}
                              title="Inspect sale"
                              onClick={() => handleOpenDetails(tx)}
                            >
                              <Eye size={16} aria-hidden="true" />
                            </Button>
                            {isAdmin && !isVoided && (
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Correct sale ${tx.id}`}
                                title="Correct sale"
                                onClick={() => handleOpenEdit(tx)}
                              >
                                <Edit2 size={16} aria-hidden="true" />
                              </Button>
                            )}
                            {(() => {
                              const voidState = getVoidState(tx);
                              if (!voidState.visible) return null;
                              return (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  disabled={voidState.disabled}
                                  disabledReason={voidState.reason}
                                  aria-label={`Void sale ${tx.id}`}
                                  title={voidState.disabled ? voidState.reason : 'Void sale'}
                                  onClick={() => {
                                    setVoidTx(tx);
                                    setVoidPreset('Wrong service selected');
                                    setVoidNote('');
                                    setVoidError('');
                                  }}
                                >
                                  <Ban size={16} className="text-danger-text" aria-hidden="true" />
                                </Button>
                              );
                            })()}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Phone Stacked RecordCards (< 640px) */}
          {isMobile && (
            <div className="p-3 space-y-2">
              {sortedSales.map(tx => {
                const isVoided = tx.status === 'voided';
                return (
                  <article
                    key={tx.id}
                    className="p-3.5 rounded-[var(--radius-lg)] border border-border-subtle bg-page space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-primary block">
                          {tx.id}
                        </span>
                        <span className="text-xs text-muted">
                          {tx.date} · {tx.time} · {tx.employeeName}
                        </span>
                      </div>
                      <Naira
                        amount={tx.totalAmount}
                        className={`text-base font-bold ${isVoided ? 'line-through text-danger-text' : 'text-primary'}`}
                      />
                    </div>

                    <p className="text-sm text-secondary truncate">
                      {tx.items.map(i => i.serviceName).join(', ')}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle">
                      <div className="flex items-center gap-1.5">
                        <StatusChip
                          variant={tx.paymentMethod === 'cash' ? 'success' : 'info'}
                          label={tx.paymentMethod === 'cash' ? 'Cash' : 'Transfer'}
                        />
                        <StatusChip
                          variant={isVoided ? 'danger' : 'success'}
                          label={isVoided ? 'Voided' : 'Completed'}
                        />
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Inspect sale ${tx.id}`}
                          onClick={() => handleOpenDetails(tx)}
                        >
                          <Eye size={16} aria-hidden="true" />
                        </Button>
                        {isAdmin && !isVoided && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Correct sale ${tx.id}`}
                            onClick={() => handleOpenEdit(tx)}
                          >
                            <Edit2 size={16} aria-hidden="true" />
                          </Button>
                        )}
                        {(() => {
                          const voidState = getVoidState(tx);
                          if (!voidState.visible) return null;
                          return (
                            <Button
                              variant="danger"
                              disabled={voidState.disabled}
                              disabledReason={voidState.reason}
                              onClick={() => {
                                setVoidTx(tx);
                                setVoidPreset('Wrong service selected');
                                setVoidNote('');
                                setVoidError('');
                              }}
                            >
                              {voidState.disabled ? 'Void expired' : 'Void'}
                            </Button>
                          );
                        })()}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination Bar */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-border-subtle flex items-center justify-between text-xs">
              <Button
                variant="secondary"
                disabled={currentPage <= 1}
                leftIcon={<ChevronLeft size={14} />}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="font-semibold text-secondary">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="secondary"
                disabled={currentPage >= totalPages}
                rightIcon={<ChevronRight size={14} />}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Full-Height Mobile Filter Sheet */}
      <Sheet
        isOpen={isMobile && showFilterSheet}
        onClose={() => setShowFilterSheet(false)}
        title="Filter sales"
        fullHeight
      >
        <div className="space-y-4">
          {filterControls}
          <div className="flex items-center gap-2 pt-4 border-t border-border-subtle">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                handleResetFilters();
                setShowFilterSheet(false);
              }}
            >
              Clear all
            </Button>
            <Button
              variant="primary"
              className="flex-1"
              onClick={() => setShowFilterSheet(false)}
            >
              Apply filters
            </Button>
          </div>
        </div>
      </Sheet>

      {/* Dialog 1: Transaction Details & Audit Trail */}
      <Dialog
        isOpen={Boolean(viewTx)}
        onClose={() => setViewTx(null)}
        title={`Sale ${viewTx?.id || ''}`}
        subtitle={`${viewTx?.date || ''} · ${viewTx?.time || ''}`}
      >
        {viewTx && (
          <div className="space-y-4 text-sm">
            <div className="flex justify-between items-center p-3.5 bg-page rounded-[var(--radius-lg)] border border-border-subtle">
              <div className="space-y-1">
                <span className="text-xs text-muted block">Status</span>
                <StatusChip
                  variant={viewTx.status === 'voided' ? 'danger' : 'success'}
                  label={viewTx.status === 'voided' ? 'Voided' : 'Completed'}
                />
                {viewTx.voidReason && (
                  <p className="text-xs text-danger-text pt-1">
                    Reason: {viewTx.voidReason} ({viewTx.voidedBy})
                  </p>
                )}
              </div>
              <div className="text-right">
                <span className="text-xs text-muted block">Total</span>
                <Naira amount={viewTx.totalAmount} className="bc-metric text-primary" />
              </div>
            </div>

            <div className="border border-border-subtle rounded-[var(--radius-lg)] divide-y divide-border-subtle">
              {viewTx.items.map((item, idx) => (
                <div key={idx} className="flex justify-between p-3">
                  <span>
                    <strong className="text-primary">{item.serviceName}</strong>{' '}
                    <span className="text-muted">×{item.quantity}</span>
                  </span>
                  <Naira amount={item.total} className="font-semibold text-primary" />
                </div>
              ))}
            </div>

            {viewAuditTrail.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-muted">Audit trail</h3>
                <div className="space-y-1.5">
                  {viewAuditTrail.map(log => (
                    <div
                      key={log.id}
                      className="p-2.5 rounded-[var(--radius-md)] bg-page border border-border-subtle text-xs text-secondary"
                    >
                      <span className="font-semibold text-primary capitalize">{log.action}</span> by{' '}
                      {log.changedBy}: {log.reason}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-border-subtle flex justify-end">
              <Button
                variant="secondary"
                leftIcon={<Receipt size={16} />}
                onClick={() => {
                  const target = viewTx;
                  setViewTx(null);
                  setReceiptTx(target);
                }}
              >
                View receipt
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Dialog 2: Correct Sale (Admin) with Before/After Preview */}
      <Dialog
        isOpen={Boolean(editTx)}
        onClose={() => setEditTx(null)}
        title={`Correct sale ${editTx?.id || ''}`}
        subtitle="Review changes before saving to the audit trail."
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          {editError && <Alert variant="danger" message={editError} />}
          <Select
            label="Payment method"
            value={editPayment}
            onChange={v => setEditPayment(v as 'cash' | 'transfer')}
            options={[
              { value: 'cash', label: 'Cash' },
              { value: 'transfer', label: 'Transfer' }
            ]}
          />
          <Select
            label="Barber"
            value={editBarberId}
            onChange={setEditBarberId}
            options={barbers.map(b => ({ value: b.id, label: b.name }))}
          />
          <Input
            label="Amount (₦)"
            type="number"
            value={String(editTotal)}
            onChange={e => setEditTotal(Number(e.target.value))}
          />

          {editTx && (
            <div className="p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle text-xs space-y-1.5">
              <span className="font-semibold text-muted block">Before &rarr; After</span>
              <div className="flex justify-between text-secondary">
                <span>Amount</span>
                <span className="font-mono font-semibold text-primary">
                  ₦{editTx.totalAmount.toLocaleString('en-US')} &rarr; ₦{editTotal.toLocaleString('en-US')}
                </span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Payment</span>
                <span className="font-semibold text-primary capitalize">
                  {editTx.paymentMethod} &rarr; {editPayment}
                </span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Barber</span>
                <span className="font-semibold text-primary">
                  {editTx.employeeName} &rarr; {barbers.find(b => b.id === editBarberId)?.name || editTx.employeeName}
                </span>
              </div>
            </div>
          )}

          <Textarea
            label="Reason for correction"
            placeholder="e.g. Customer paid by transfer instead of cash"
            value={editReason}
            onChange={e => setEditReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditTx(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={editSubmitting}>
              Confirm correction
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Dialog 3: Void Sale (Reason + Confirmation required) */}
      <Dialog
        isOpen={Boolean(voidTx)}
        onClose={() => setVoidTx(null)}
        title="Void this sale?"
        subtitle="This sale will be marked as void and recorded in the audit trail."
      >
        <form onSubmit={handleVoidSale} className="space-y-4">
          {voidError && <Alert variant="danger" message={voidError} />}

          {voidTx && (
            <div className="p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle flex items-center justify-between text-sm">
              <div>
                <p className="font-mono text-xs font-bold text-primary">{voidTx.id}</p>
                <p className="text-xs text-muted">Barber: {voidTx.employeeName}</p>
              </div>
              <Naira amount={voidTx.totalAmount} className="font-bold text-danger-text" symbolClassName="text-danger-text" />
            </div>
          )}

          <Select
            label="Why are you voiding this sale?"
            value={voidPreset}
            onChange={setVoidPreset}
            options={VOID_REASON_PRESETS}
          />
          <Textarea
            label={voidPreset === 'Other' ? 'Details (required)' : 'Note (optional)'}
            placeholder="Add context for the audit log"
            value={voidNote}
            onChange={e => setVoidNote(e.target.value)}
            required={voidPreset === 'Other'}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setVoidTx(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger-confirm" loading={voidSubmitting}>
              Void Sale
            </Button>
          </div>
        </form>
      </Dialog>

      <ReceiptModal
        isOpen={Boolean(receiptTx)}
        onClose={() => setReceiptTx(null)}
        sale={receiptTx}
        onRecordAnother={() => setReceiptTx(null)}
      />
    </div>
  );
};
