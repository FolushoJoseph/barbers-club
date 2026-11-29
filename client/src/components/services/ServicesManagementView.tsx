import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Service } from '../../types';
import { Modal } from '../common/Modal';
import { Naira } from '../common/Naira';
import { useDeviceSimulator } from '../common/DeviceSimulator';
import { Alert, EmptyState, Skeleton } from '../ui';
import {
  Scissors,
  Plus,
  Edit2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Info,
  ShieldCheck,
  Tag
} from 'lucide-react';

export const ServicesManagementView: React.FC = () => {
  const { isAdmin } = useAuth();
  const { isMobile } = useDeviceSimulator();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [editService, setEditService] = useState<Service | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [price, setPrice] = useState<number>(1000);
  const [category, setCategory] = useState<string>('cut');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchServices = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.getServices();
      setServices(res.services);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load services. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleOpenAdd = () => {
    setName('');
    setPrice(1000);
    setCategory('cut');
    setDescription('');
    setFormError('');
    setShowAddModal(true);
  };

  const handleOpenEdit = (srv: Service) => {
    setEditService(srv);
    setName(srv.name);
    setPrice(srv.price);
    setCategory(srv.category);
    setDescription(srv.description || '');
    setFormError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Service name is required');
      return;
    }
    if (price < 0) {
      setFormError('Price cannot be negative');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      if (editService) {
        await api.updateService(editService.id, {
          name,
          price,
          category,
          description
        });
        setEditService(null);
      } else {
        await api.addService({
          name,
          price,
          category,
          description
        });
        setShowAddModal(false);
      }
      fetchServices();
    } catch (err: any) {
      setFormError(err.message || 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (srv: Service) => {
    const nextStatus = srv.status === 'active' ? 'inactive' : 'active';
    try {
      await api.toggleServiceStatus(srv.id, nextStatus);
      fetchServices();
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary tracking-tight">
            Services & Pricing Catalog
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Manage haircuts, beard grooming, dye treatments, and retail products
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold transition-all  flex items-center space-x-1.5 self-start sm:self-auto stage-press"
          >
            <Plus size={16} />
            <span>Add Service or Product</span>
          </button>
        )}
      </div>

      {/* Historical Data Integrity Note */}
      <div className="p-4 bg-amber-500/[0.08] dark:bg-amber-500/[0.06] border border-amber-500/20 rounded-[var(--radius-lg)] flex items-start space-x-3 text-xs">
        <ShieldCheck size={18} className="text-accent-text flex-shrink-0 mt-0.5" />
        <div className="space-y-0.5 text-secondary">
          <p className="font-bold text-primary">
            Historical price integrity preserved
          </p>
          <p>
            Price changes only apply to future sales. Past transactions permanently retain the price charged at that time. Deactivating a service preserves all past records and reports.
          </p>
        </div>
      </div>

      {loadError && (
        <Alert
          variant="danger"
          title="Could not load services"
          message={loadError}
          action={{ label: 'Retry', onClick: fetchServices }}
        />
      )}

      {loading && services.length === 0 && <Skeleton variant="row" count={5} />}

      {!loading && !loadError && services.length === 0 && (
        <EmptyState
          icon={<Scissors size={28} />}
          message="No services in the catalogue yet. Add your first service."
          action={isAdmin ? { label: 'Add service', onClick: handleOpenAdd } : undefined}
        />
      )}

      {/* Services Content: Cards on Mobile, Table on Tablet/Desktop */}
      <div className="bg-surface rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08]  overflow-hidden p-4 sm:p-5 space-y-4">
        <div className="flex justify-between items-center text-xs">
          <span className="font-semibold text-primary">
            Catalog Offerings ({services.length})
          </span>
          <span className="text-xs text-muted">
            Standard pricing applies automatically at POS
          </span>
        </div>

        {isMobile ? (
          <div className="space-y-2.5">
            {services.map(srv => {
              const isActive = srv.status === 'active';
              return (
                <div
                  key={srv.id}
                  className={`p-3.5 rounded-xl border transition-all ${
                    isActive
                      ? 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.06]'
                      : 'bg-slate-100/60 dark:bg-white/[0.01] border-slate-200/50 dark:border-white/[0.03] opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center space-x-2">
                      <Tag size={13} className="text-accent-text" />
                      <span className="font-bold text-primary text-sm">
                        {srv.name}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-primary tabular-nums">
                      <Naira amount={srv.price} />
                    </span>
                  </div>

                  <p className="text-xs text-muted mb-3">
                    {srv.description || 'Standard service'}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-white/[0.06] text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-200/80 dark:bg-white/[0.08] text-slate-700 dark:text-slate-300 capitalize">
                        {srv.category}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold capitalize ${
                          isActive
                            ? 'bg-emerald-500/15 text-success-text'
                            : 'bg-slate-200 dark:bg-slate-800 text-secondary'
                        }`}
                      >
                        {srv.status}
                      </span>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleOpenEdit(srv)}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-accent-text bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.08] rounded-lg"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleStatus(srv)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-lg ${
                            isActive
                              ? 'text-danger-text bg-danger-bg'
                              : 'text-success-text bg-success-bg'
                          }`}
                        >
                          {isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-muted font-semibold text-xs">
                  <th className="pb-3 font-semibold">Service Name</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold">Description</th>
                  <th className="pb-3 text-right font-semibold">Standard Price</th>
                  <th className="pb-3 text-center font-semibold">Status</th>
                  <th className="pb-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                {services.map(srv => {
                  const isActive = srv.status === 'active';
                  return (
                    <tr
                      key={srv.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors ${
                        !isActive ? 'opacity-60 bg-slate-500/5' : ''
                      }`}
                    >
                      <td className="py-3 font-bold text-primary">
                        <div className="flex items-center space-x-2">
                          <Tag size={13} className="text-accent-text" />
                          <span>{srv.name}</span>
                        </div>
                      </td>
                      <td className="py-3 capitalize">
                        <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-slate-100 dark:bg-white/[0.06] text-secondary">
                          {srv.category}
                        </span>
                      </td>
                      <td className="py-3 text-muted max-w-xs truncate">
                        {srv.description || 'Standard service'}
                      </td>
                      <td className="py-3 text-right font-bold text-primary tabular-nums text-sm">
                        <Naira amount={srv.price} />
                      </td>
                      <td className="py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold capitalize ${
                            isActive
                              ? 'bg-emerald-500/15 text-success-text'
                              : 'bg-slate-200 dark:bg-slate-800 text-secondary'
                          }`}
                        >
                          {srv.status}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {isAdmin && (
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => handleOpenEdit(srv)}
                              className="p-1.5 text-muted hover:text-accent-text rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                              title="Edit Service / Price"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleToggleStatus(srv)}
                              className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors ${
                                isActive
                                  ? 'text-muted hover:text-danger-text'
                                  : 'text-muted hover:text-success-text'
                              }`}
                              title={isActive ? 'Deactivate' : 'Reactivate'}
                            >
                              {isActive ? <XCircle size={14} /> : <CheckCircle size={14} />}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Service Modal */}
      <Modal
        isOpen={showAddModal || Boolean(editService)}
        onClose={() => { setShowAddModal(false); setEditService(null); }}
        title={editService ? `Edit ${editService.name}` : 'Add Service / Product'}
        subtitle="Configure name, price, and category for POS selection"
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {formError && (
            <div className="p-2.5 bg-danger-bg border border-rose-500/20 text-danger-text rounded-xl font-semibold">
              {formError}
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Service or Product Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Beard Oil, Hot Towel Shave"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-medium text-primary focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Standard Price (₦)
              </label>
              <input
                type="number"
                min="0"
                step="100"
                required
                value={price}
                onChange={e => setPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-bold text-sm text-primary tabular-nums focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-medium text-primary focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              >
                <option value="cut">Haircut</option>
                <option value="shave">Shaving / Carving</option>
                <option value="dye">Dye / Color</option>
                <option value="vip">Home / VIP</option>
                <option value="product">Retail Product</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. 15-minute conditioning beard treatment"
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] rounded-xl font-medium text-primary focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="flex space-x-2 pt-2">
            <button
              type="button"
              onClick={() => { setShowAddModal(false); setEditService(null); }}
              className="flex-1 py-2.5 bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-all stage-press"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-bold rounded-xl  transition-all stage-press"
            >
              {isSubmitting ? 'Saving...' : 'Save Service'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
