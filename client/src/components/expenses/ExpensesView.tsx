import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useDateRange } from '../../context/DateRangeContext';
import { Expense } from '../../types';
import { Modal } from '../common/Modal';
import { Naira } from '../common/Naira';
import { useDeviceSimulator } from '../common/DeviceSimulator';
import {
  Button,
  Input,
  MoneyInput,
  Select,
  Textarea,
  Alert,
  EmptyState,
  Skeleton,
  useToast
} from '../ui';
import {
  Wallet,
  Plus,
  Trash2,
  Edit2,
  FileSpreadsheet,
  AlertCircle,
  TrendingDown,
  Calendar,
  Tag
} from 'lucide-react';

export const ExpensesView: React.FC = () => {
  const { isAdmin } = useAuth();
  const { isMobile } = useDeviceSimulator();
  const { showToast } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Filters (dates shared via DateRangeContext)
  const [selectedCategory, setSelectedCategory] = useState('all');
  const { startDate, endDate } = useDateRange();

  // Add / Edit Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [editExpense, setEditExpense] = useState<Expense | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Utilities');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; amount?: string; date?: string }>({});

  const fetchExpenses = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.getExpenses({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined
      });
      setExpenses(res.expenses);
      setTotalExpenses(res.totalExpenses);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load expenses. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [selectedCategory, startDate, endDate]);

  const handleOpenAdd = () => {
    setTitle('');
    setCategory('Utilities');
    setAmount('');
    setDate(new Date().toISOString().split('T')[0]);
    setNote('');
    setFormError('');
    setFieldErrors({});
    setShowAddModal(true);
  };

  const handleOpenEdit = (exp: Expense) => {
    setEditExpense(exp);
    setTitle(exp.title);
    setCategory(exp.category);
    setAmount(String(exp.amount));
    setDate(exp.date);
    setNote(exp.note || '');
    setFormError('');
    setFieldErrors({});
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { title?: string; amount?: string; date?: string } = {};
    if (!title.trim()) {
      errors.title = 'Enter an expense title';
    }
    const numAmount = Number(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      errors.amount = 'Enter an amount greater than 0';
    }
    if (!date) {
      errors.date = 'Select a date';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('');
      return;
    }
    setFieldErrors({});

    try {
      if (editExpense) {
        await api.updateExpense(editExpense.id, {
          title: title.trim(),
          category,
          amount: numAmount,
          date,
          note
        });
        setEditExpense(null);
        showToast({ message: 'Expense updated', variant: 'success' });
      } else {
        await api.addExpense({
          title: title.trim(),
          category,
          amount: numAmount,
          date,
          note
        });
        setShowAddModal(false);
        showToast({ message: 'Expense saved', variant: 'success' });
      }
      fetchExpenses();
    } catch (err: any) {
      setFormError(err.message || 'Could not save expense');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete expense record "${name}"?`)) return;
    try {
      await api.deleteExpense(id);
      fetchExpenses();
    } catch (err: any) {
      alert(err.message || 'Failed to delete');
    }
  };

  const categories = ['Utilities', 'Supplies', 'Maintenance', 'Fuel', 'Rent', 'Other'];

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
            Shop Expenses & Outflows
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Track utility bills, fuel, haircut supplies, and maintenance expenses
          </p>
        </div>

        <div className={isMobile ? 'grid grid-cols-2 gap-2 w-full' : 'flex items-center gap-2 shrink-0'}>
          {isAdmin && (
            <Button
              variant="primary"
              onClick={handleOpenAdd}
              leftIcon={<Plus size={16} />}
              className="whitespace-nowrap"
            >
              Record expense
            </Button>
          )}

          <a
            href={api.getExportUrl('expenses', { startDate, endDate })}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 py-2 bg-surface hover:bg-surface-hover text-primary border border-border-subtle rounded-[var(--radius-md)] text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap stage-press"
          >
            <FileSpreadsheet size={16} aria-hidden="true" />
            <span>Export CSV</span>
          </a>
        </div>
      </div>

      {/* Total Expenses Banner */}
      <div
        className={`bg-surface p-4 sm:p-5 rounded-[var(--radius-lg)] border border-border-subtle flex justify-between gap-4 ${
          isMobile ? 'flex-col items-stretch' : 'flex-col sm:flex-row sm:items-center'
        }`}
      >
        <div>
          <span className="text-xs font-semibold text-muted block">
            Total Recorded Expenses
          </span>
          <p className="text-3xl font-bold text-danger-text tabular-nums tracking-tight mt-0.5">
            <Naira amount={totalExpenses} symbolClassName="text-danger-text" />
          </p>
          <p className="text-xs text-muted mt-0.5">
            Across {expenses.length} recorded items
          </p>
        </div>

        {/* Category Filter Pills */}
        <div
          className={
            isMobile
              ? 'w-full min-w-0 flex items-center gap-1.5 overflow-x-auto scrollbar-none'
              : 'flex flex-wrap gap-1.5'
          }
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[40px] px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors stage-press ${
              selectedCategory === 'all'
                ? 'bg-accent-subtle border-2 border-accent-border text-primary font-bold'
                : 'bg-page border border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary'
            }`}
          >
            All
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[40px] px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors stage-press ${
                selectedCategory === cat
                  ? 'bg-accent-subtle border-2 border-accent-border text-primary font-bold'
                  : 'bg-page border border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Expenses Content: Cards on Mobile, Table on Tablet/Desktop */}
      {loadError && (
        <Alert
          variant="danger"
          title="Could not load expenses"
          message={loadError}
          action={{ label: 'Retry', onClick: fetchExpenses }}
        />
      )}

      {loading && expenses.length === 0 ? (
        <Skeleton variant="row" count={4} />
      ) : !loading && !loadError && expenses.length === 0 ? (
        <EmptyState
          icon={<Wallet size={28} />}
          message="No expenses recorded for this filter."
          action={isAdmin ? { label: 'Add an expense', onClick: handleOpenAdd } : undefined}
        />
      ) : (
        <div className="bg-surface rounded-[var(--radius-lg)] border border-border-subtle overflow-hidden p-4 sm:p-5 space-y-4">
        {isMobile ? (
          <div className="space-y-2.5">
            {expenses.length === 0 ? (
              <div className="py-8 text-center text-muted text-xs">
                No expense records found. Tap "Record Expense" to log one.
              </div>
            ) : (
              expenses.map(exp => (
                <div
                  key={exp.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.06] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-primary text-sm block">
                        {exp.title}
                      </span>
                      <span className="text-xs text-muted">{exp.date} &bull; by {exp.createdBy}</span>
                    </div>
                    <span className="text-base font-bold text-danger-text tabular-nums">
                      <Naira amount={exp.amount} symbolClassName="text-danger-text" />
                    </span>
                  </div>

                  {exp.note && (
                    <p className="text-xs text-muted">
                      {exp.note}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-white/[0.06] text-xs">
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-200/80 dark:bg-white/[0.08] text-slate-700 dark:text-slate-300">
                      {exp.category}
                    </span>

                    {isAdmin && (
                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={() => handleOpenEdit(exp)}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.08] rounded-lg"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(exp.id, exp.title)}
                          className="px-2.5 py-1 text-xs font-semibold text-danger-text bg-danger-bg rounded-lg"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-muted font-semibold text-xs">
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 font-semibold">Title</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold">Note</th>
                  <th className="pb-3 font-semibold">Logged By</th>
                  <th className="pb-3 text-right font-semibold">Amount</th>
                  <th className="pb-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-muted">
                      No expense records found. Tap "Record Expense" to log one.
                    </td>
                  </tr>
                ) : (
                  expenses.map(exp => (
                    <tr key={exp.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 text-secondary whitespace-nowrap">{exp.date}</td>
                      <td className="py-3 font-bold text-primary">
                        {exp.title}
                      </td>
                      <td className="py-3 capitalize">
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 dark:bg-white/[0.06] text-secondary">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3 text-muted max-w-xs truncate">{exp.note || '-'}</td>
                      <td className="py-3 text-secondary">{exp.createdBy}</td>
                      <td className="py-3 text-right font-bold text-danger-text tabular-nums text-sm">
                        <Naira amount={exp.amount} symbolClassName="text-danger-text" />
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {isAdmin && (
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => handleOpenEdit(exp)}
                              className="p-1.5 text-muted hover:text-accent-text rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                              title="Edit Expense"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete(exp.id, exp.title)}
                              className="p-1.5 text-muted hover:text-danger-text rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                              title="Delete Expense"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
        </div>
      )}

      {/* Add / Edit Expense Modal */}
      <Modal
        isOpen={showAddModal || Boolean(editExpense)}
        onClose={() => { setShowAddModal(false); setEditExpense(null); }}
        title={editExpense ? 'Edit expense' : 'Add expense'}
      >
        <form onSubmit={handleSave} noValidate className="space-y-4 text-sm">
          {Object.keys(fieldErrors).length > 1 && (
            <div
              role="alert"
              className="p-3 rounded-[var(--radius-md)] bg-danger-bg border border-danger-text/30 text-danger-text space-y-1"
            >
              <p className="font-semibold">Fix the following fields:</p>
              <ul className="list-disc pl-5 text-xs space-y-0.5">
                {fieldErrors.title && (
                  <li>
                    <a href="#expense-title" className="underline">{fieldErrors.title}</a>
                  </li>
                )}
                {fieldErrors.amount && (
                  <li>
                    <a href="#expense-amount" className="underline">{fieldErrors.amount}</a>
                  </li>
                )}
                {fieldErrors.date && (
                  <li>
                    <a href="#expense-date" className="underline">{fieldErrors.date}</a>
                  </li>
                )}
              </ul>
            </div>
          )}

          {formError && <Alert variant="danger" message={formError} />}

          <Input
            id="expense-title"
            label="Expense title"
            placeholder="e.g. Generator fuel, neck strips"
            value={title}
            onChange={e => setTitle(e.target.value)}
            error={fieldErrors.title}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <MoneyInput
              id="expense-amount"
              label="Amount"
              placeholder="20,000"
              value={amount}
              onChange={setAmount}
              error={fieldErrors.amount}
            />
            <Select
              label="Category"
              value={category}
              onChange={setCategory}
              options={categories.map(c => ({ value: c, label: c }))}
            />
          </div>

          <Input
            id="expense-date"
            label="Date"
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            error={fieldErrors.date}
          />

          <Textarea
            label="Note (optional)"
            rows={2}
            placeholder="e.g. Receipt #4812, bought at local pharmacy"
            value={note}
            onChange={e => setNote(e.target.value)}
          />

          <div className="flex gap-2 pt-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => { setShowAddModal(false); setEditExpense(null); }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1">
              Save expense
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
