import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useDateRange } from '../../context/DateRangeContext';
import { User } from '../../types';
import { Naira } from '../common/Naira';
import { useDeviceSimulator } from '../common/DeviceSimulator';
import {
  Alert,
  Button,
  Dialog,
  EmptyState,
  Input,
  Select,
  Skeleton,
  StatusChip,
  useToast
} from '../ui';
import {
  Users,
  ChevronRight,
  ChevronDown,
  Plus,
  Edit2,
  KeyRound,
  Unlock,
  Copy,
  Check,
  FileSpreadsheet,
  UserX,
  UserCheck,
  Trash2
} from 'lucide-react';

function suggestUsernameLocal(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .join('.') || ''
  );
}

interface BarberPerformanceViewProps {
  mode?: 'shop' | 'earnings';
}

export const BarberPerformanceView: React.FC<BarberPerformanceViewProps> = ({ mode = 'earnings' }) => {
  const { user: currentUser, isAdmin, shopCode } = useAuth();
  const { isMobile } = useDeviceSimulator();
  const { startDate, endDate } = useDateRange();
  const { showToast } = useToast();

  const [employees, setEmployees] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Collapsed Commission Simulator
  const [showSimulator, setShowSimulator] = useState(false);
  const [simulationRate, setSimulationRate] = useState<number>(40);

  // Add / Edit Staff Dialog
  const [showAddModal, setShowAddModal] = useState(false);
  const [editEmployee, setEditEmployee] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameManuallyEdited, setUsernameManuallyEdited] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<{
    checking: boolean;
    available?: boolean;
    message?: string;
  }>({ checking: false });
  const [role, setRole] = useState<'admin' | 'barber'>('barber');
  const [commissionRate, setCommissionRate] = useState<number>(40);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // One-time Temporary PIN Dialog
  const [tempPinModal, setTempPinModal] = useState<{
    name: string;
    username: string;
    pin: string;
    isReset?: boolean;
  } | null>(null);
  const [copiedPin, setCopiedPin] = useState(false);

  // Delete deactivated staff confirmation
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchEmployees = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.getEmployees({ startDate, endDate });
      setEmployees(res.employees);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load staff performance. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [startDate, endDate]);

  // Inline username availability check
  useEffect(() => {
    if (!showAddModal && !editEmployee) return;
    const clean = username.trim().toLowerCase();
    if (!clean) {
      setUsernameStatus({ checking: false });
      return;
    }
    if (editEmployee && editEmployee.username?.toLowerCase() === clean) {
      setUsernameStatus({ checking: false, available: true, message: 'Current username' });
      return;
    }

    setUsernameStatus({ checking: true });
    const timer = window.setTimeout(() => {
      api.checkUsername(clean, editEmployee?.id)
        .then(res => {
          setUsernameStatus({
            checking: false,
            available: res.available,
            message: res.available
              ? 'Username available'
              : res.error || 'Username already taken'
          });
        })
        .catch(() => setUsernameStatus({ checking: false }));
    }, 250);

    return () => window.clearTimeout(timer);
  }, [username, showAddModal, editEmployee]);

  const handleNameChange = (nextName: string) => {
    setName(nextName);
    if (!editEmployee && !usernameManuallyEdited) {
      setUsername(suggestUsernameLocal(nextName));
    }
  };

  const handleOpenAdd = () => {
    setEditEmployee(null);
    setName('');
    setUsername('');
    setUsernameManuallyEdited(false);
    setUsernameStatus({ checking: false });
    setRole('barber');
    setCommissionRate(40);
    setFormError('');
    setShowAddModal(true);
  };

  const handleOpenEdit = (emp: User) => {
    setEditEmployee(emp);
    setName(emp.name);
    setUsername(emp.username || '');
    setUsernameManuallyEdited(true);
    setUsernameStatus({ checking: false, available: true });
    setRole(emp.role);
    setCommissionRate(emp.commissionRate ?? 40);
    setFormError('');
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Name is required');
      return;
    }
    if (!username.trim()) {
      setFormError('Username is required');
      return;
    }
    if (usernameStatus.available === false) {
      setFormError(usernameStatus.message || 'Choose an available username');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      if (editEmployee) {
        await api.updateEmployee(editEmployee.id, {
          name: name.trim(),
          username: username.trim().toLowerCase(),
          role,
          commissionRate,
          commissionType: 'percentage'
        });
        setEditEmployee(null);
        showToast({ message: `${name.trim()} updated`, variant: 'success' });
      } else {
        const res = await api.addEmployee({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          role,
          commissionRate,
          commissionType: 'percentage'
        });
        setShowAddModal(false);
        setCopiedPin(false);
        setTempPinModal({
          name: res.employee.name,
          username: res.employee.username,
          pin: res.temporaryPin,
          isReset: false
        });
      }
      fetchEmployees();
    } catch (err: any) {
      setFormError(err.message || 'Could not save staff member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPin = async (emp: User) => {
    try {
      const res = await api.resetEmployeePin(emp.id);
      setCopiedPin(false);
      setTempPinModal({
        name: res.employee.name,
        username: res.employee.username,
        pin: res.temporaryPin,
        isReset: true
      });
      fetchEmployees();
    } catch (err: any) {
      showToast({ message: err.message || 'Could not reset PIN', variant: 'info' });
    }
  };

  const handleUnlock = async (emp: User) => {
    try {
      await api.unlockEmployee(emp.id);
      showToast({ message: `${emp.name} unlocked`, variant: 'success' });
      fetchEmployees();
    } catch (err: any) {
      showToast({ message: err.message || 'Could not unlock account', variant: 'info' });
    }
  };

  const handleToggleStatus = async (emp: User) => {
    const nextStatus = emp.status === 'inactive' ? 'active' : 'inactive';
    try {
      await api.toggleEmployeeStatus(emp.id, nextStatus);
      showToast({
        message: `${emp.name} ${nextStatus === 'inactive' ? 'deactivated' : 'reactivated'}`,
        variant: 'info'
      });
      fetchEmployees();
    } catch (err: any) {
      showToast({ message: err.message || 'Could not update status', variant: 'info' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.deleteEmployee(deleteTarget.id);
      showToast({ message: `${deleteTarget.name} deleted`, variant: 'info' });
      setDeleteTarget(null);
      fetchEmployees();
    } catch (err: any) {
      showToast({ message: err.message || 'Could not delete staff member', variant: 'info' });
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyPin = () => {
    if (!tempPinModal) return;
    const text = shopCode
      ? `Shop Code: ${shopCode}\nUsername: ${tempPinModal.username}\nTemporary PIN: ${tempPinModal.pin}`
      : `Username: ${tempPinModal.username}\nTemporary PIN: ${tempPinModal.pin}`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedPin(true);
    }).catch(() => {});
  };

  const getStatusChip = (status: User['status']) => {
    switch (status) {
      case 'active':
        return <StatusChip variant="success" label="Active" />;
      case 'invited':
        return <StatusChip variant="info" label="Invited" />;
      case 'locked':
        return <StatusChip variant="danger" label="Locked" />;
      case 'inactive':
      default:
        return <StatusChip variant="warning" label="Inactive" />;
    }
  };

  const totalShopRevenue = employees.reduce((sum, e) => sum + (e.totalRevenue || 0), 0);
  const totalEstimatedPayouts = employees.reduce((sum, e) => sum + (e.estimatedEarnings || 0), 0);

  const isShopMode = mode === 'shop';

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div
        className={`flex justify-between gap-3 ${
          isMobile ? 'flex-col items-stretch' : 'flex-col sm:flex-row sm:items-center gap-4'
        }`}
      >
        <div className="min-w-0">
          <h1 className="bc-title-lg text-primary">
            {isShopMode ? 'Barbers & Staff' : 'Staff Earnings & Management'}
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            {isShopMode
              ? 'Add barbers, manage roles, commission rates, and account PINs'
              : 'Actual earnings, commissions, and staff account access'}
          </p>
        </div>

        <div className={`flex gap-2 ${isMobile ? 'flex-col items-stretch' : 'items-center shrink-0'}`}>
          {isAdmin && (
            <Button
              variant="primary"
              leftIcon={<Plus size={16} />}
              onClick={handleOpenAdd}
              className={`whitespace-nowrap ${isMobile ? 'w-full' : 'shrink-0'}`}
            >
              {isShopMode ? 'Add barber' : 'Add staff'}
            </Button>
          )}
          {!isShopMode && (
            <a
              href={api.getExportUrl('barbers', { startDate, endDate })}
              target="_blank"
              rel="noopener noreferrer"
              className={`min-h-[44px] px-4 py-2 bg-surface border border-border-subtle hover:bg-surface-hover text-primary rounded-[var(--radius-md)] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                isMobile ? 'w-full' : 'shrink-0'
              }`}
            >
              <FileSpreadsheet size={16} aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          )}
        </div>
      </div>

      {/* Actual Earnings Summary (Earnings mode only) */}
      {!isShopMode && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-surface p-4 rounded-[var(--radius-lg)] border border-border-subtle">
            <span className="text-xs font-semibold text-muted block">Total Staff Commission</span>
            <p className="bc-metric text-accent-text mt-1">
              <Naira amount={totalEstimatedPayouts} symbolClassName="text-accent-text" />
            </p>
          </div>
          <div className="bg-surface p-4 rounded-[var(--radius-lg)] border border-border-subtle">
            <span className="text-xs font-semibold text-muted block">Gross Staff Revenue</span>
            <p className="bc-metric text-primary mt-1">
              <Naira amount={totalShopRevenue} />
            </p>
          </div>
        </div>
      )}

      {loadError && (
        <Alert
          variant="danger"
          title="Could not load staff"
          message={loadError}
          action={{ label: 'Retry', onClick: fetchEmployees }}
        />
      )}

      {loading && employees.length === 0 ? (
        <Skeleton variant="row" count={4} />
      ) : !loading && !loadError && employees.length === 0 ? (
        <EmptyState
          icon={<Users size={28} />}
          message="No staff members found."
          action={isAdmin ? { label: 'Add staff', onClick: handleOpenAdd } : undefined}
        />
      ) : isMobile ? (
        /* Mobile: Cards */
        <div className="space-y-2.5">
          {employees.map(emp => {
            const simulatedPayout = Math.round(((emp.totalRevenue || 0) * simulationRate) / 100);
            return (
              <article
                key={emp.id}
                className="bg-surface p-4 rounded-[var(--radius-lg)] border border-border-subtle space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-[var(--radius-md)] bg-accent-subtle text-accent-text font-bold flex items-center justify-center shrink-0">
                      {emp.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-primary truncate">{emp.name}</p>
                      <p className="text-xs text-muted truncate">
                        @{emp.username} · {emp.role === 'admin' ? 'Owner' : 'Barber'} · {emp.commissionRate ?? 40}%
                      </p>
                    </div>
                  </div>
                  {getStatusChip(emp.status)}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border-subtle text-xs">
                  <div>
                    <span className="text-muted block">Sales</span>
                    <span className="font-bold text-primary tabular-nums">{emp.salesCount ?? 0}</span>
                  </div>
                  <div>
                    <span className="text-muted block">Revenue</span>
                    <Naira amount={emp.totalRevenue ?? 0} className="font-bold text-primary" />
                  </div>
                  <div>
                    <span className="text-muted block">Earnings</span>
                    <Naira amount={emp.estimatedEarnings ?? 0} className="font-bold text-accent-text" />
                  </div>
                </div>

                {showSimulator && (
                  <p className="text-xs text-secondary">
                    At {simulationRate}% simulation: <Naira amount={simulatedPayout} className="font-semibold text-primary" />
                  </p>
                )}

                {isAdmin && emp.role !== 'admin' && emp.id !== currentUser?.id && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border-subtle">
                    <Button variant="secondary" onClick={() => handleOpenEdit(emp)}>
                      Edit
                    </Button>
                    {emp.status !== 'inactive' && (
                      <Button variant="secondary" onClick={() => handleResetPin(emp)}>
                        Reset PIN
                      </Button>
                    )}
                    {emp.status === 'locked' && (
                      <Button variant="primary" onClick={() => handleUnlock(emp)}>
                        Unlock
                      </Button>
                    )}
                    <Button
                      variant={emp.status === 'inactive' ? 'secondary' : 'danger'}
                      onClick={() => handleToggleStatus(emp)}
                    >
                      {emp.status === 'inactive' ? 'Reactivate' : 'Deactivate'}
                    </Button>
                    {emp.status === 'inactive' && emp.id !== currentUser?.id && (
                      <Button
                        variant="danger"
                        leftIcon={<Trash2 size={15} />}
                        onClick={() => setDeleteTarget(emp)}
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        /* Tablet / Desktop: Single Unified Staff Table */
        <div className="bg-surface rounded-[var(--radius-lg)] border border-border-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border-subtle text-xs text-muted">
                <tr>
                  <th className="py-3 px-4 font-semibold">Staff</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 text-right font-semibold">Sales</th>
                  <th className="py-3 px-4 text-right font-semibold">Revenue</th>
                  <th className="py-3 px-4 text-right font-semibold">Rate</th>
                  <th className="py-3 px-4 text-right font-semibold">Earnings</th>
                  {showSimulator && (
                    <th className="py-3 px-4 text-right font-semibold">Sim ({simulationRate}%)</th>
                  )}
                  {isAdmin && <th className="py-3 px-4 text-right font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {employees.map(emp => {
                  const simulatedPayout = Math.round(((emp.totalRevenue || 0) * simulationRate) / 100);
                  return (
                    <tr key={emp.id} className="hover:bg-surface-hover transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-bold text-primary">{emp.name}</p>
                        <p className="text-xs text-muted">@{emp.username}</p>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-secondary">
                        {emp.role === 'admin' ? 'Owner' : 'Barber'}
                      </td>
                      <td className="py-3 px-4">{getStatusChip(emp.status)}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-primary">
                        {emp.salesCount ?? 0}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-primary">
                        <Naira amount={emp.totalRevenue ?? 0} />
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-secondary">
                        {emp.commissionRate ?? 40}%
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-bold text-accent-text">
                        <Naira amount={emp.estimatedEarnings ?? 0} symbolClassName="text-accent-text" />
                      </td>
                      {showSimulator && (
                        <td className="py-3 px-4 text-right tabular-nums text-secondary">
                          <Naira amount={simulatedPayout} />
                        </td>
                      )}
                      {isAdmin && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {emp.role !== 'admin' && emp.id !== currentUser?.id ? (
                            <div className="inline-flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Edit ${emp.name}`}
                                title="Edit staff"
                                onClick={() => handleOpenEdit(emp)}
                              >
                                <Edit2 size={15} aria-hidden="true" />
                              </Button>
                              {emp.status !== 'inactive' && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Reset PIN for ${emp.name}`}
                                  title="Reset PIN"
                                  onClick={() => handleResetPin(emp)}
                                >
                                  <KeyRound size={15} aria-hidden="true" />
                                </Button>
                              )}
                              {emp.status === 'locked' && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Unlock ${emp.name}`}
                                  title="Unlock account"
                                  onClick={() => handleUnlock(emp)}
                                >
                                  <Unlock size={15} className="text-accent-text" aria-hidden="true" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={emp.status === 'inactive' ? `Reactivate ${emp.name}` : `Deactivate ${emp.name}`}
                                title={emp.status === 'inactive' ? 'Reactivate' : 'Deactivate'}
                                onClick={() => handleToggleStatus(emp)}
                              >
                                {emp.status === 'inactive' ? (
                                  <UserCheck size={15} className="text-success-text" aria-hidden="true" />
                                ) : (
                                  <UserX size={15} className="text-danger-text" aria-hidden="true" />
                                )}
                              </Button>
                              {emp.status === 'inactive' && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Delete ${emp.name}`}
                                  title="Delete permanently"
                                  onClick={() => setDeleteTarget(emp)}
                                >
                                  <Trash2 size={15} className="text-danger-text" aria-hidden="true" />
                                </Button>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted">Owner</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Collapsed Secondary Commission Simulator */}
      <div className="bg-surface rounded-[var(--radius-lg)] border border-border-subtle">
        <button
          type="button"
          onClick={() => setShowSimulator(prev => !prev)}
          aria-expanded={showSimulator}
          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between text-left text-sm font-semibold text-primary hover:bg-surface-hover rounded-[var(--radius-lg)] transition-colors"
        >
          <span className="flex items-center gap-2">
            {showSimulator ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            <span>Commission Simulator</span>
          </span>
          <span className="text-xs text-muted font-normal">
            {showSimulator ? `${simulationRate}% rate` : 'Expand to test payout rates'}
          </span>
        </button>

        {showSimulator && (
          <div className="px-4 pb-4 pt-2 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-secondary">
              Preview payouts across the current date range at a simulated rate:
            </p>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="20"
                max="70"
                step="5"
                value={simulationRate}
                onChange={e => setSimulationRate(Number(e.target.value))}
                aria-label="Simulated commission rate"
                className="accent-action-primary cursor-pointer"
              />
              <span className="text-sm font-bold text-primary tabular-nums w-10 text-right">
                {simulationRate}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Short Add / Edit Staff Dialog */}
      <Dialog
        isOpen={showAddModal || Boolean(editEmployee)}
        onClose={() => {
          setShowAddModal(false);
          setEditEmployee(null);
        }}
        title={editEmployee ? `Edit ${editEmployee.name}` : 'Add Staff Member'}
        subtitle={
          editEmployee
            ? 'Update staff details, role, and commission rate'
            : 'A one-time 4-digit temporary PIN will be generated automatically'
        }
      >
        <form onSubmit={handleSaveEmployee} className="space-y-4">
          {formError && <Alert variant="danger" message={formError} />}

          <Input
            label="Name"
            placeholder="e.g. John Ade"
            required
            value={name}
            onChange={e => handleNameChange(e.target.value)}
            autoFocus
          />

          <div className="space-y-1">
            <Input
              label="Username"
              placeholder="e.g. john.ade"
              required
              autoCapitalize="none"
              autoCorrect="off"
              value={username}
              onChange={e => {
                setUsernameManuallyEdited(true);
                setUsername(e.target.value.toLowerCase().replace(/\s+/g, '.'));
              }}
            />
            {username.trim() && (
              <p
                className={`text-xs font-medium ${
                  usernameStatus.checking
                    ? 'text-muted'
                    : usernameStatus.available
                    ? 'text-success-text'
                    : 'text-danger-text'
                }`}
              >
                {usernameStatus.checking
                  ? 'Checking availability...'
                  : usernameStatus.available
                  ? `✓ ${usernameStatus.message || 'Username available'}`
                  : usernameStatus.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Role"
              value={role}
              onChange={v => setRole(v as 'admin' | 'barber')}
              options={[
                { value: 'barber', label: 'Barber' },
                { value: 'admin', label: 'Owner' }
              ]}
            />
            <Input
              label="Commission (%)"
              type="number"
              min="0"
              max="100"
              value={String(commissionRate)}
              onChange={e => setCommissionRate(Number(e.target.value))}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setShowAddModal(false);
                setEditEmployee(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {editEmployee ? 'Save Changes' : 'Create & Generate PIN'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* One-time Temporary PIN Dialog */}
      <Dialog
        isOpen={Boolean(tempPinModal)}
        onClose={() => setTempPinModal(null)}
        title={tempPinModal?.isReset ? 'Temporary PIN generated' : 'Staff account created'}
        subtitle="Share this temporary PIN once. It cannot be viewed again."
      >
        {tempPinModal && (
          <div className="space-y-4">
            <div className="p-4 rounded-[var(--radius-lg)] bg-page border border-border-subtle space-y-2 text-center">
              <p className="text-xs text-muted">
                {tempPinModal.name} (@{tempPinModal.username})
                {shopCode ? ` · Shop: ${shopCode}` : ''}
              </p>
              <p className="text-3xl font-mono font-bold tracking-[0.25em] text-primary">
                {tempPinModal.pin}
              </p>
              <p className="text-xs text-secondary">
                Account status: <strong>Invited</strong> — they will set a personal 4-digit PIN on first login.
              </p>
            </div>

            <div className="flex justify-between gap-2">
              <Button
                variant="secondary"
                leftIcon={copiedPin ? <Check size={16} /> : <Copy size={16} />}
                onClick={handleCopyPin}
                className="flex-1"
              >
                {copiedPin ? 'Copied' : 'Copy Login Details'}
              </Button>
              <Button variant="primary" onClick={() => setTempPinModal(null)} className="flex-1">
                Done
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Delete Deactivated Staff Confirmation */}
      <Dialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title={deleteTarget ? `Delete ${deleteTarget.name}?` : 'Delete staff member?'}
        subtitle="This permanently removes their account. Past sales history is preserved."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirmDelete} loading={deleting}>
            Delete permanently
          </Button>
        </div>
      </Dialog>
    </div>
  );
};
