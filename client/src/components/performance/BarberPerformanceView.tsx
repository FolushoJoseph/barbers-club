import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { User, DateRangePreset } from '../../types';
import { DateRangeSelector } from '../common/DateRangeSelector';
import { Modal } from '../common/Modal';
import { Naira } from '../common/Naira';
import { useDeviceSimulator } from '../common/DeviceSimulator';
import { Alert, EmptyState, Skeleton } from '../ui';
import {
  Users,
  Award,
  DollarSign,
  TrendingUp,
  Percent,
  Plus,
  Edit2,
  CheckCircle,
  XCircle,
  FileSpreadsheet
} from 'lucide-react';

export const BarberPerformanceView: React.FC = () => {
  const { isAdmin } = useAuth();
  const { isMobile } = useDeviceSimulator();
  const [employees, setEmployees] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [rangePreset, setRangePreset] = useState<DateRangePreset>('this_month');
  const [startDate, setStartDate] = useState<string | undefined>();
  const [endDate, setEndDate] = useState<string | undefined>();

  // Add / Edit Employee modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [editEmployee, setEditEmployee] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [pin, setPin] = useState('1234');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'admin' | 'barber'>('barber');
  const [commissionRate, setCommissionRate] = useState<number>(40);
  const [commissionType, setCommissionType] = useState<'percentage' | 'fixed'>('percentage');
  const [formError, setFormError] = useState('');

  // Interactive Commission simulation test
  const [simulationRate, setSimulationRate] = useState<number>(40);

  const fetchEmployees = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.getEmployees();
      setEmployees(res.employees);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load staff performance. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [rangePreset, startDate, endDate]);

  const handleOpenAdd = () => {
    setName('');
    setPin('1234');
    setPhone('');
    setRole('barber');
    setCommissionRate(40);
    setCommissionType('percentage');
    setFormError('');
    setShowAddModal(true);
  };

  const handleOpenEdit = (emp: User) => {
    setEditEmployee(emp);
    setName(emp.name);
    setPin(emp.pin || '1234');
    setPhone(emp.phone || '');
    setRole(emp.role);
    setCommissionRate(emp.commissionRate || 40);
    setCommissionType(emp.commissionType || 'percentage');
    setFormError('');
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Employee name is required');
      return;
    }

    try {
      if (editEmployee) {
        await api.updateEmployee(editEmployee.id, {
          name,
          pin,
          phone,
          role,
          commissionRate,
          commissionType
        });
        setEditEmployee(null);
      } else {
        await api.addEmployee({
          name,
          pin,
          phone,
          role,
          commissionRate,
          commissionType
        });
        setShowAddModal(false);
      }
      fetchEmployees();
    } catch (err: any) {
      setFormError(err.message || 'Operation failed');
    }
  };

  const handleToggleStatus = async (emp: User) => {
    const nextStatus = emp.status === 'active' ? 'inactive' : 'active';
    try {
      await api.toggleEmployeeStatus(emp.id, nextStatus);
      fetchEmployees();
    } catch (err: any) {
      alert(err.message || 'Could not update status');
    }
  };

  // Only barbers for comparison
  const barbers = employees.filter(e => e.role === 'barber');
  const totalShopRevenue = employees.reduce((sum, e) => sum + (e.totalRevenue || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary tracking-tight">
            Barber Performance & Payroll
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Compare staff sales volume, revenue generated, average ticket, and estimated commissions
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          {isAdmin && (
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold transition-all  flex items-center space-x-1.5 stage-press"
            >
              <Plus size={16} />
              <span>Add Staff</span>
            </button>
          )}

          <a
            href={api.getExportUrl('barbers')}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2.5 bg-white dark:bg-white/[0.05] hover:bg-slate-100 dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs font-semibold transition-all  flex items-center space-x-1.5 stage-press"
          >
            <FileSpreadsheet size={14} />
            <span>Export CSV</span>
          </a>
        </div>
      </div>

      {/* Commission Architecture Banner */}
      <div className="bg-surface p-4 sm:p-5 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <Percent size={17} className="text-accent-text" />
              <h2 className="text-sm font-bold text-primary">
                Commission Architecture
              </h2>
            </div>
            <p className="text-xs text-muted mt-0.5">
              Revenue Generated is shop gross sales. Employee Earnings is payout calculated by commission policy.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-slate-50 dark:bg-white/[0.04] p-2 px-3 rounded-xl border border-slate-200/80 dark:border-white/[0.06]">
            <span className="text-xs font-semibold text-secondary">
              Simulate: {simulationRate}%
            </span>
            <input
              type="range"
              min="20"
              max="70"
              step="5"
              value={simulationRate}
              onChange={e => setSimulationRate(Number(e.target.value))}
              className="accent-amber-500 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {loadError && (
        <Alert
          variant="danger"
          title="Could not load staff performance"
          message={loadError}
          action={{ label: 'Retry', onClick: fetchEmployees }}
        />
      )}

      {loading && employees.length === 0 ? (
        <Skeleton variant="card" count={3} />
      ) : !loading && !loadError && employees.length === 0 ? (
        <EmptyState
          icon={<Users size={28} />}
          message="No staff members found."
          action={isAdmin ? { label: 'Add barber', onClick: handleOpenAdd } : undefined}
        />
      ) : null}

      {/* Comparison Leaderboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {barbers.map((b, idx) => {
          const simulatedPayout = Math.round(((b.totalRevenue || 0) * simulationRate) / 100);
          const share = totalShopRevenue > 0
            ? Number((((b.totalRevenue || 0) / totalShopRevenue) * 100).toFixed(1))
            : 0;

          return (
            <div
              key={b.id}
              className="bg-surface p-4 sm:p-5 rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  space-y-3.5 relative overflow-hidden"
            >
              {idx === 0 && (
                <div className="absolute top-0 right-0 bg-action-primary text-action-primary-text text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-bl-xl  flex items-center space-x-1">
                  <Award size={12} />
                  <span>Leader</span>
                </div>
              )}

              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-accent-text font-bold flex items-center justify-center text-base">
                  {b.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-base text-primary">
                    {b.name}
                  </h3>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-0.5 text-xs font-bold rounded capitalize ${
                        b.status === 'active'
                          ? 'bg-emerald-500/15 text-success-text'
                          : 'bg-rose-500/15 text-danger-text'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="text-xs text-muted font-medium">
                      Rate: {b.commissionRate || 40}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div className="p-3 bg-slate-50 dark:bg-white/[0.03] rounded-xl border border-slate-100 dark:border-white/[0.04]">
                  <span className="text-xs font-semibold text-muted block">Total Sales</span>
                  <span className="text-lg font-bold text-primary tabular-nums">
                    {b.salesCount ?? 0}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-white/[0.03] rounded-xl border border-slate-100 dark:border-white/[0.04]">
                  <span className="text-xs font-semibold text-muted block">Avg. Ticket</span>
                  <span className="text-lg font-bold text-accent-text tabular-nums">
                    <Naira amount={b.avgSale ?? 0} />
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-white/[0.03] rounded-xl border border-slate-100 dark:border-white/[0.04] col-span-2">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs font-semibold text-muted">Revenue Generated</span>
                    <span className="text-xs font-bold text-muted">{share}% share</span>
                  </div>
                  <span className="text-xl font-bold text-primary tabular-nums block mt-0.5">
                    <Naira amount={b.totalRevenue ?? 0} />
                  </span>
                </div>

                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl col-span-2">
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-300 block">
                    Calculated Payout ({b.commissionRate || 40}%)
                  </span>
                  <span className="text-xl font-bold text-accent-text tabular-nums block mt-0.5">
                    <Naira amount={b.estimatedEarnings ?? 0} />
                  </span>
                  {simulationRate !== (b.commissionRate || 40) && (
                    <span className="text-xs text-secondary flex items-center mt-1">
                      At {simulationRate}% simulation:&nbsp;<Naira amount={simulatedPayout} />
                    </span>
                  )}
                </div>
              </div>

              {isAdmin && (
                <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex justify-between items-center text-xs">
                  <button
                    onClick={() => handleOpenEdit(b)}
                    className="text-accent-text font-semibold hover:underline flex items-center space-x-1"
                  >
                    <Edit2 size={13} />
                    <span>Edit Profile</span>
                  </button>

                  <button
                    onClick={() => handleToggleStatus(b)}
                    className={`font-semibold text-xs ${
                      b.status === 'active' ? 'text-danger-text hover:underline' : 'text-success-text hover:underline'
                    }`}
                  >
                    {b.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Full Employees Ledger */}
      <div className="bg-surface rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  overflow-hidden p-4 sm:p-5 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-bold text-primary">
            All Staff Accounts
          </h2>
          <span className="text-xs text-muted font-medium">{employees.length} team members</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-muted font-semibold text-xs">
                <th className="pb-3 font-semibold">Name</th>
                <th className="pb-3 font-semibold">Role</th>
                <th className="pb-3 font-semibold">Phone</th>
                <th className="pb-3 font-semibold">Commission Policy</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
              {employees.map(emp => (
                <tr key={emp.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 font-bold text-primary">
                    {emp.name}
                  </td>
                  <td className="py-3 capitalize">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        emp.role === 'admin'
                          ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                          : 'bg-slate-100 dark:bg-white/[0.06] text-secondary'
                      }`}
                    >
                      {emp.role}
                    </span>
                  </td>
                  <td className="py-3 text-secondary">{emp.phone || 'N/A'}</td>
                  <td className="py-3 text-slate-700 dark:text-slate-300">
                    {emp.commissionType === 'percentage'
                      ? `${emp.commissionRate || 40}% of sales revenue`
                      : (
                        <span className="inline-flex items-center">
                          <Naira amount={emp.commissionRate || 0} />
                          <span className="ml-1">fixed per cut</span>
                        </span>
                      )}
                  </td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold capitalize ${
                        emp.status === 'active'
                          ? 'bg-emerald-500/15 text-success-text'
                          : 'bg-rose-500/15 text-danger-text'
                      }`}
                    >
                      {emp.status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    {isAdmin && (
                      <button
                        onClick={() => handleOpenEdit(emp)}
                        className="p-1.5 text-muted hover:text-accent-text rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                        title="Edit Staff Member"
                      >
                        <Edit2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Employee Modal */}
      <Modal
        isOpen={showAddModal || Boolean(editEmployee)}
        onClose={() => { setShowAddModal(false); setEditEmployee(null); }}
        title={editEmployee ? `Edit ${editEmployee.name}` : 'Add New Staff Member'}
        subtitle="Manage employee account, role permissions, and commission rate"
        maxWidth="md"
      >
        <form onSubmit={handleSaveEmployee} className="space-y-4 text-xs">
          {formError && (
            <div className="p-2.5 bg-danger-bg border border-rose-500/20 text-danger-text rounded-xl font-semibold">
              {formError}
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. David"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-bold text-primary focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                4-Digit Terminal PIN
              </label>
              <input
                type="password"
                maxLength={4}
                required
                value={pin}
                onChange={e => setPin(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-mono text-center tracking-widest text-primary focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Phone Number
              </label>
              <input
                type="text"
                placeholder="+234..."
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl text-primary focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Role
              </label>
              <select
                value={role}
                onChange={e => setRole(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-semibold text-primary focus:outline-none focus:border-amber-500"
              >
                <option value="barber">Barber / Staff</option>
                <option value="admin">Owner / Administrator</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Commission Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={commissionRate}
                onChange={e => setCommissionRate(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-bold text-primary focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="flex space-x-2 pt-2">
            <button
              type="button"
              onClick={() => { setShowAddModal(false); setEditEmployee(null); }}
              className="flex-1 py-2.5 bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-all stage-press"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-bold rounded-xl  transition-all stage-press"
            >
              Save Staff Member
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
