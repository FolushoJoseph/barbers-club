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
  FileSpreadsheet,
  UserX,
  UserCheck,
  Trash2
} from 'lucide-react';

interface BarberPerformanceViewProps {
  mode?: 'shop' | 'earnings';
}

export const BarberPerformanceView: React.FC<BarberPerformanceViewProps> = ({ mode = 'earnings' }) => {
  const { user: currentUser, isAdmin } = useAuth();
  const { isMobile } = useDeviceSimulator();
  const { startDate, endDate } = useDateRange();
  const { showToast } = useToast();

  const [employees, setEmployees] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Collapsed Commission Simulator
  const [showSimulator, setShowSimulator] = useState(false);
  const [simulationRate, setSimulationRate] = useState<number>(40);

  // Add / Edit Barber Dialog (Name + Role + Commission only)
  const [showAddModal, setShowAddModal] = useState(false);
  const [editEmployee, setEditEmployee] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [roleLabel, setRoleLabel] = useState('Barber');
  const [commissionRate, setCommissionRate] = useState<number>(40);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const handleOpenAdd = () => {
    setEditEmployee(null);
    setName('');
    setRoleLabel('Barber');
    setCommissionRate(40);
    setFormError('');
    setShowAddModal(true);
  };

  const handleOpenEdit = (emp: User) => {
    setEditEmployee(emp);
    setName(emp.name);
    setRoleLabel(emp.roleLabel || 'Barber');
    setCommissionRate(emp.commissionRate ?? 40);
    setFormError('');
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Barber name is required');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      if (editEmployee) {
        await api.updateEmployee(editEmployee.id, {
          name: name.trim(),
          roleLabel,
          commissionRate,
          commissionType: 'percentage'
        });
        setEditEmployee(null);
        showToast({ message: `${name.trim()} updated`, variant: 'success' });
      } else {
        await api.addEmployee({
          name: name.trim(),
          roleLabel,
          commissionRate,
          commissionType: 'percentage'
        });
        setShowAddModal(false);
        showToast({ message: `${name.trim()} added`, variant: 'success' });
      }
      fetchEmployees();
    } catch (err: any) {
      setFormError(err.message || 'Could not save barber');
    } finally {
      setSubmitting(false);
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
                    <Button
                      variant={emp.status === 'inactive' ? 'secondary' : 'danger'}
                      onClick={() => handleToggleStatus(emp)}
                    >
                      {emp.status === 'inactive' ? 'Reactivate' : 'Deactivate'}
                    </Button>
                    {emp.status === 'inactive' && (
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
                                title="Edit barber"
                                onClick={() => handleOpenEdit(emp)}
                              >
                                <Edit2 size={15} aria-hidden="true" />
                              </Button>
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

      {/* Add / Edit Barber Dialog */}
      <Dialog
        isOpen={showAddModal || Boolean(editEmployee)}
        onClose={() => {
          setShowAddModal(false);
          setEditEmployee(null);
        }}
        title={editEmployee ? `Edit ${editEmployee.name}` : 'Add Barber'}
        subtitle={
          editEmployee
            ? 'Update barber name, role, and commission rate'
            : 'Add a barber so they can be selected when recording sales'
        }
      >
        <form onSubmit={handleSaveEmployee} className="space-y-4">
          {formError && <Alert variant="danger" message={formError} />}

          <Input
            label="Name"
            placeholder="e.g. John Ade"
            required
            value={name}
            onChange={e => setName(e.target.value)}
            autoFocus
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Role"
              value={roleLabel}
              onChange={setRoleLabel}
              options={[
                { value: 'Barber', label: 'Barber' },
                { value: 'Senior Barber', label: 'Senior Barber' },
                { value: 'Junior Barber', label: 'Junior Barber' },
                { value: 'Stylist', label: 'Stylist' }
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
              {editEmployee ? 'Save Changes' : 'Add Barber'}
            </Button>
          </div>
        </form>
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
