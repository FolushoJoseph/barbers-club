import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';
import { api } from '../../services/api';
import { Service, User, Transaction } from '../../types';
import { Naira } from '../common/Naira';
import { ReceiptModal } from '../common/ReceiptModal';
import { useDeviceSimulator } from '../common/DeviceSimulator';
import { Sheet, Button, Skeleton, EmptyState, Alert, useToast } from '../ui';
import {
  Scissors,
  CheckCircle2,
  Sparkles,
  CreditCard,
  Banknote,
  Plus,
  Minus,
  Trash2,
  ShieldAlert,
  AlertCircle,
  Zap,
  ShoppingBag,
  Sparkle,
  X,
  ChevronUp,
  Search,
  Star
} from 'lucide-react';

const LAST_BARBER_KEY = 'bc_last_barber_id';
const LAST_PAYMENT_KEY = 'bc_last_payment_method';
const PINNED_SERVICES_KEY = 'bc_pinned_service_ids';
const MAX_PINNED_FAVOURITES = 8;

interface CartItem {
  service: Service;
  quantity: number;
  customPrice?: number;
}

interface NewSaleViewProps {
  demoTrigger?: number;
  shopLabel?: string;
}

export const NewSaleView: React.FC<NewSaleViewProps> = ({ demoTrigger, shopLabel }) => {
  const { user, isAdmin, updateLocalUser } = useAuth();
  const { isOnline, queueSale, removeQueuedSale } = useOffline();
  const { isMobile, isTablet, isDesktop, isPortrait } = useDeviceSimulator();
  const { showToast } = useToast();
  const showSideTicket = isDesktop || (isTablet && !isPortrait);

  const [services, setServices] = useState<Service[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState('');
  const [activeBarbers, setActiveBarbers] = useState<User[]>([]);
  const [showBarberPicker, setShowBarberPicker] = useState(false);
  const [selectedBarberId, setSelectedBarberId] = useState<string>(() => {
    return localStorage.getItem(LAST_BARBER_KEY) || user?.id || '';
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    if (user?.favoriteServiceIds && user.favoriteServiceIds.length > 0) {
      return user.favoriteServiceIds;
    }
    try {
      const saved = localStorage.getItem(PINNED_SERVICES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer'>(() => {
    if (user?.lastPaymentMethod === 'transfer' || user?.lastPaymentMethod === 'cash') {
      return user.lastPaymentMethod;
    }
    const saved = localStorage.getItem(LAST_PAYMENT_KEY);
    return saved === 'transfer' ? 'transfer' : 'cash';
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
  const [receiptSale, setReceiptSale] = useState<Transaction | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const firstTileRef = useRef<HTMLButtonElement>(null);

  // Admin override state
  const [showAdminOverride, setShowAdminOverride] = useState(false);
  const [customTotalAmount, setCustomTotalAmount] = useState<string>('');
  const [overrideReason, setOverrideReason] = useState<string>('');

  const loadServices = () => {
    setServicesLoading(true);
    setServicesError('');
    api.getServices(true)
      .then(res => {
        setServices(res.services);
        // Default pinned favourites: first 5 active services if none saved yet
        setPinnedIds(prev => {
          if (prev.length > 0) return prev;
          const defaults = res.services.slice(0, 5).map(s => s.id);
          localStorage.setItem(PINNED_SERVICES_KEY, JSON.stringify(defaults));
          return defaults;
        });
      })
      .catch(err => {
        setServicesError(err.message || 'Could not load services. Check your connection and retry.');
      })
      .finally(() => setServicesLoading(false));
  };

  useEffect(() => {
    loadServices();

    if (isAdmin) {
      api.getEmployees().then(res => {
        const active = res.employees.filter(e => e.status === 'active');
        setActiveBarbers(active);
        setSelectedBarberId(prev => {
          if (prev && active.some(b => b.id === prev)) return prev;
          return user?.id || active[0]?.id || '';
        });
      }).catch(err => console.error(err));
    }
  }, [isAdmin, user]);

  useEffect(() => {
    if (user) {
      if (!isAdmin) {
        setSelectedBarberId(user.id);
      } else if (!selectedBarberId) {
        setSelectedBarberId(user.id);
      }
      if (user.favoriteServiceIds && user.favoriteServiceIds.length > 0) {
        setPinnedIds(user.favoriteServiceIds);
      }
      if (user.lastPaymentMethod === 'cash' || user.lastPaymentMethod === 'transfer') {
        setPaymentMethod(user.lastPaymentMethod);
      }
    }
  }, [user?.id, isAdmin]);

  // Persist remembered barber & payment method per device + user
  useEffect(() => {
    if (selectedBarberId && isAdmin) {
      localStorage.setItem(LAST_BARBER_KEY, selectedBarberId);
    }
  }, [selectedBarberId, isAdmin]);

  const handleSelectPaymentMethod = (method: 'cash' | 'transfer') => {
    setPaymentMethod(method);
    localStorage.setItem(LAST_PAYMENT_KEY, method);
    if (user && isOnline) {
      updateLocalUser(prev => ({ ...prev, lastPaymentMethod: method }));
      api.updatePreferences({ lastPaymentMethod: method }).catch(() => {});
    }
  };

  const togglePinFavourite = (e: React.MouseEvent, serviceId: string) => {
    e.stopPropagation();
    setPinnedIds(prev => {
      let next: string[];
      if (prev.includes(serviceId)) {
        next = prev.filter(id => id !== serviceId);
      } else {
        if (prev.length >= MAX_PINNED_FAVOURITES) {
          showToast({ message: `You can pin up to ${MAX_PINNED_FAVOURITES} favourites`, variant: 'info' });
          return prev;
        }
        next = [...prev, serviceId];
      }
      localStorage.setItem(PINNED_SERVICES_KEY, JSON.stringify(next));
      if (user && isOnline) {
        updateLocalUser(u => ({ ...u, favoriteServiceIds: next }));
        api.updatePreferences({ favoriteServiceIds: next }).catch(() => {});
      }
      return next;
    });
  };

  // Handle automated demo trigger
  useEffect(() => {
    if (!demoTrigger || services.length === 0) return;

    setCart([]);
    setPaymentMethod('cash');

    const reg = services.find(s => s.id === 'srv-01') || services[0];
    const shave = services.find(s => s.id === 'srv-03') || services[1];

    const t1 = setTimeout(() => {
      if (reg) handleAddService(reg);
    }, 400);

    const t2 = setTimeout(() => {
      if (shave) handleAddService(shave);
    }, 1100);

    const t3 = setTimeout(() => {
      setPaymentMethod('cash');
    }, 1700);

    const t4 = setTimeout(() => {
      showToast({
        message: `Sale recorded · ₦${(reg.price + shave.price).toLocaleString('en-US')}`,
        variant: 'success'
      });
      handleReset();
    }, 2400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [demoTrigger]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'cut':
        return <Scissors size={18} className="text-accent-text" />;
      case 'shave':
        return <Zap size={18} className="text-info-text" />;
      case 'dye':
        return <Sparkles size={18} className="text-purple-500" />;
      default:
        return <Scissors size={18} className="text-success-text" />;
    }
  };

  const handleAddService = (service: Service) => {
    setCart(prev => {
      const existing = prev.find(item => item.service.id === service.id);
      if (existing) {
        return prev.map(item =>
          item.service.id === service.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { service, quantity: 1 }];
    });
    setErrorMessage('');
  };

  const handleUpdateQuantity = (serviceId: string, delta: number) => {
    setCart(prev => {
      return prev
        .map(item => {
          if (item.service.id === serviceId) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  const handleRemoveItem = (serviceId: string) => {
    setCart(prev => prev.filter(i => i.service.id !== serviceId));
  };

  const handleReset = () => {
    setCart([]);
    setShowAdminOverride(false);
    setCustomTotalAmount('');
    setOverrideReason('');
    setErrorMessage('');
    setShowMobileDrawer(false);
  };

  const calculatedSubtotal = cart.reduce(
    (sum, item) => sum + (item.customPrice ?? item.service.price) * item.quantity,
    0
  );

  const finalTotal =
    showAdminOverride && customTotalAmount !== '' && !isNaN(Number(customTotalAmount))
      ? Number(customTotalAmount)
      : calculatedSubtotal;

  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleRecordSale = () => {
    if (cart.length === 0) {
      setErrorMessage('Please select at least one service');
      return;
    }

    if (showAdminOverride) {
      if (customTotalAmount === '' || isNaN(Number(customTotalAmount)) || Number(customTotalAmount) < 0) {
        setErrorMessage('Enter a valid custom amount for the override');
        return;
      }
      if (!overrideReason.trim()) {
        setErrorMessage('A reason is mandatory when overriding the standard price');
        return;
      }
    }

    setErrorMessage('');
    const recordedAmount = finalTotal;
    const idempotencyKey = `sale-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    const itemsPayload = cart.map(item => ({
      serviceId: item.service.id,
      serviceName: item.service.name,
      unitPrice: item.service.price,
      quantity: item.quantity
    }));

    const salePayload = {
      items: itemsPayload,
      paymentMethod,
      barberId: isAdmin ? selectedBarberId : user?.id,
      overrideReason: showAdminOverride ? overrideReason.trim() : undefined,
      customAmount: showAdminOverride && customTotalAmount !== '' ? Number(customTotalAmount) : undefined,
      idempotencyKey
    };

    const now = new Date();
    const queueLocal = () => {
      queueSale({
        ...salePayload,
        totalAmount: recordedAmount,
        date: now.toISOString().split('T')[0],
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: now.toISOString()
      });
    };

    const optimisticSale: Transaction = {
      id: 'PENDING',
      items: itemsPayload.map(i => ({ ...i, total: i.unitPrice * i.quantity })),
      totalAmount: recordedAmount,
      employeeId: (isAdmin ? selectedBarberId : user?.id) || '',
      employeeName: selectedBarberName,
      paymentMethod,
      status: 'completed',
      date: now.toISOString().split('T')[0],
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: now.toISOString(),
      createdBy: user?.name || 'Staff',
      createdById: user?.id || '',
      lastModifiedAt: now.toISOString(),
      lastModifiedBy: user?.name || 'Staff',
      overrideReason: showAdminOverride ? overrideReason.trim() : null,
      idempotencyKey
    };

    // Optimistic clear + focus return (Section 11.1 & 12)
    handleReset();
    firstTileRef.current?.focus();

    if (!isOnline) {
      queueLocal();
      showToast({
        message: `Sale recorded · ₦${recordedAmount.toLocaleString('en-US')}`,
        variant: 'success',
        durationMs: 8000,
        action: {
          label: 'Undo',
          onClick: () => {
            removeQueuedSale(idempotencyKey);
            showToast({ message: 'Sale undone', variant: 'info' });
          }
        },
        secondaryAction: {
          label: 'Receipt',
          onClick: () => setReceiptSale(optimisticSale)
        }
      });
      return;
    }

    const recordPromise = api.recordSale(salePayload).catch(() => {
      queueLocal();
      return null;
    });

    showToast({
      message: `Sale recorded · ₦${recordedAmount.toLocaleString('en-US')}`,
      variant: 'success',
      durationMs: 8000,
      action: {
        label: 'Undo',
        onClick: async () => {
          const res = await recordPromise;
          if (res?.sale?.id) {
            await api.voidSale(res.sale.id, 'Undone from POS').catch(() => {});
          } else {
            removeQueuedSale(idempotencyKey);
          }
          showToast({ message: 'Sale undone', variant: 'info' });
        }
      },
      secondaryAction: {
        label: 'Receipt',
        onClick: async () => {
          const res = await recordPromise;
          setReceiptSale(res?.sale || optimisticSale);
        }
      }
    });
  };

  const categories = [
    { id: 'all', label: 'All Services', count: services.length },
    { id: 'cut', label: 'Cuts & Hair', count: services.filter(s => s.category === 'cut').length },
    { id: 'shave', label: 'Shaving / Beard', count: services.filter(s => s.category === 'shave').length },
    { id: 'dye', label: 'Dye & Color', count: services.filter(s => s.category === 'dye').length },
    { id: 'vip', label: 'VIP / Home', count: services.filter(s => s.category === 'vip' || s.id === 'srv-06').length }
  ];

  const filteredServices = services.filter(s => {
    const matchesCategory =
      selectedCategory === 'all'
        ? true
        : selectedCategory === 'vip'
        ? s.category === 'vip' || s.id === 'srv-06'
        : s.category === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      s.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const pinnedServices = services
    .filter(s => pinnedIds.includes(s.id))
    .slice(0, MAX_PINNED_FAVOURITES);

  const selectedBarberName =
    activeBarbers.find(b => b.id === selectedBarberId)?.name || user?.name || 'Staff';

  return (
    <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
      {/* Station Header & Staff Selector Bar */}
      <div
        className={`bg-surface p-4 sm:p-5 rounded-[var(--radius-lg)] border border-border-subtle flex justify-between gap-3 transition-colors ${
          isMobile ? 'flex-col items-stretch' : 'flex-col md:flex-row md:items-center gap-4'
        }`}
      >
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="bc-title-lg text-primary whitespace-nowrap">
              Sell
            </h1>
            {shopLabel && (
              <span className="px-2 py-0.5 rounded-[var(--radius-sm)] text-xs font-medium bg-surface-hover text-secondary border border-border-subtle whitespace-nowrap">
                {shopLabel}
              </span>
            )}
          </div>
          <p className="text-xs text-muted">
            Tap service · Select payment · Record sale
          </p>
        </div>

        {/* Serving Barber: auto-selected, compact/secondary */}
        <div className={`flex flex-col gap-2 ${isMobile ? 'items-stretch' : 'items-start md:items-end'}`}>
          {isAdmin && activeBarbers.length > 0 ? (
            <>
              <button
                type="button"
                onClick={() => setShowBarberPicker(prev => !prev)}
                aria-expanded={showBarberPicker}
                className={`min-h-[44px] px-3 py-1.5 rounded-[var(--radius-md)] bg-page border border-border-subtle hover:border-accent-border text-xs font-semibold text-primary inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                  isMobile ? 'w-full justify-between' : ''
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-action-primary text-action-primary-text text-xs flex items-center justify-center font-bold shrink-0">
                    {selectedBarberName.charAt(0)}
                  </span>
                  <span>Barber: {selectedBarberName}</span>
                </span>
                <span className="text-accent-text font-bold">{showBarberPicker ? 'Done' : 'Change'}</span>
              </button>
              {showBarberPicker && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeBarbers.map(b => {
                    const isSelected = selectedBarberId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedBarberId(b.id);
                          setShowBarberPicker(false);
                        }}
                        className={`min-h-[40px] px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-bold transition-colors flex items-center gap-1.5 stage-press ${
                          isSelected
                            ? 'bg-accent-subtle border-2 border-accent-border text-primary'
                            : 'bg-surface border border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary'
                        }`}
                      >
                        <span>{b.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius-md)] bg-page border border-border-subtle">
              <div className="w-5 h-5 rounded-full bg-action-primary text-action-primary-text text-xs font-bold flex items-center justify-center">
                {user?.name.charAt(0) || 'B'}
              </div>
              <span className="text-xs font-semibold text-secondary">
                {user?.name || 'Barber'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main Split: Fluid Catalogue + Fixed-width Ticket (340px tablet landscape, 380px desktop) */}
      <div className={showSideTicket ? 'flex items-start gap-5' : 'space-y-4'}>
        {/* Left Column: Favourites Primary, Search & Categories Secondary */}
        <div className={showSideTicket ? 'flex-1 min-w-0 space-y-4' : 'w-full space-y-4 pb-32'}>
          {servicesError && (
            <Alert
              variant="danger"
              title="Could not load services"
              message={servicesError}
              action={{ label: 'Retry', onClick: loadServices }}
            />
          )}

          {servicesLoading && services.length === 0 && (
            <div className={`grid gap-2 ${isMobile ? 'grid-cols-2' : isTablet ? 'grid-cols-3' : 'grid-cols-3 xl:grid-cols-4'}`}>
              <Skeleton variant="tile" count={4} />
              <Skeleton variant="tile" count={4} />
            </div>
          )}

          {/* Primary: Pinned Favourites (up to 8) */}
          {!servicesLoading && pinnedServices.length > 0 && selectedCategory === 'all' && !searchQuery.trim() && (
            <section aria-label="Favourites" className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Star size={14} className="text-accent-text fill-current" aria-hidden="true" />
                  <span>Favourites</span>
                </h2>
              </div>
              <div className={`grid gap-2 ${isMobile ? 'grid-cols-2' : isTablet ? 'grid-cols-3' : 'grid-cols-3 xl:grid-cols-4'}`}>
                {pinnedServices.map((service, idx) => {
                  const inCartItem = cart.find(i => i.service.id === service.id);
                  const qtyInCart = inCartItem ? inCartItem.quantity : 0;
                  return (
                    <div
                      key={`fav-${service.id}`}
                      className={`relative rounded-[var(--radius-md)] border transition-colors ${
                        qtyInCart > 0
                          ? 'border-2 border-accent-border bg-accent-subtle'
                          : 'border-border-subtle bg-surface hover:bg-surface-hover'
                      }`}
                    >
                      <button
                        ref={idx === 0 ? firstTileRef : undefined}
                        type="button"
                        onClick={() => handleAddService(service)}
                        aria-pressed={qtyInCart > 0}
                        className="w-full h-full p-3.5 pr-11 rounded-[var(--radius-md)] text-left flex flex-col justify-between min-h-[104px] stage-press"
                      >
                        <div className="flex items-center justify-between w-full gap-2">
                          <span className="text-sm font-semibold text-primary line-clamp-2">
                            {service.name}
                          </span>
                          {qtyInCart > 0 && (
                            <span className="w-6 h-6 rounded-[var(--radius-sm)] bg-action-primary text-action-primary-text font-bold text-xs flex items-center justify-center shrink-0">
                              {qtyInCart}
                            </span>
                          )}
                        </div>
                        <div className="mt-2">
                          <Naira amount={service.price} className="text-sm font-bold text-accent-text" />
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Unpin ${service.name} from favourites`}
                        onClick={e => togglePinFavourite(e, service.id)}
                        className="absolute bottom-1 right-1 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[var(--radius-sm)] text-accent-text hover:bg-surface-hover"
                      >
                        <Star size={16} className="fill-current" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Secondary: Search & Category Filter */}
          <div
            className={`pt-1 flex gap-2 ${
              isMobile ? 'flex-row items-center' : 'flex-col sm:flex-row sm:items-center'
            }`}
          >
            <div className={`relative ${isMobile ? 'flex-1 min-w-0' : 'sm:w-56 shrink-0'}`}>
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search services..."
                aria-label="Search services"
                className="bc-input w-full min-h-[44px] pl-9 pr-8 py-2 text-sm bg-surface text-primary border border-border-subtle rounded-[var(--radius-md)] placeholder:text-muted"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear service search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-primary rounded-[var(--radius-sm)]"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            {isMobile ? (
              <select
                aria-label="Filter by category"
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="bc-input w-40 shrink-0 min-h-[44px] px-3 py-2 text-xs font-semibold bg-surface text-primary border border-border-subtle rounded-[var(--radius-md)]"
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                {categories.map(c => {
                  const isActive = selectedCategory === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCategory(c.id)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-semibold whitespace-nowrap transition-colors stage-press flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-accent-subtle border border-accent-border text-primary font-bold'
                          : 'bg-surface text-secondary hover:bg-surface-hover hover:text-primary border border-border-subtle'
                      }`}
                    >
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!servicesLoading && filteredServices.length > 0 && (
            <section aria-label="All services" className="space-y-2">
              {pinnedServices.length > 0 && selectedCategory === 'all' && !searchQuery.trim() && (
                <h2 className="text-xs font-semibold text-muted">All services</h2>
              )}
              <div className={`grid gap-2 ${isMobile ? 'grid-cols-2' : isTablet ? 'grid-cols-3' : 'grid-cols-3 xl:grid-cols-4'}`}>
                {filteredServices.map((service, idx) => {
                  const inCartItem = cart.find(i => i.service.id === service.id);
                  const qtyInCart = inCartItem ? inCartItem.quantity : 0;
                  const isPinned = pinnedIds.includes(service.id);

                  return (
                    <div
                      key={service.id}
                      className={`relative rounded-[var(--radius-md)] border transition-colors ${
                        qtyInCart > 0
                          ? 'border-2 border-accent-border bg-accent-subtle'
                          : 'border-border-subtle bg-surface hover:bg-surface-hover'
                      }`}
                    >
                      <button
                        ref={pinnedServices.length === 0 && idx === 0 ? firstTileRef : undefined}
                        type="button"
                        onClick={() => handleAddService(service)}
                        aria-pressed={qtyInCart > 0}
                        className="w-full h-full p-3.5 pr-11 rounded-[var(--radius-md)] text-left flex flex-col justify-between min-h-[112px] stage-press"
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="w-9 h-9 rounded-[var(--radius-md)] bg-page border border-border-subtle flex items-center justify-center">
                            {getCategoryIcon(service.category)}
                          </div>
                          {qtyInCart > 0 && (
                            <span className="w-6 h-6 rounded-[var(--radius-sm)] bg-action-primary text-action-primary-text font-bold text-xs flex items-center justify-center">
                              {qtyInCart}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 mt-3">
                          <h3 className="font-bold text-sm text-primary line-clamp-1">
                            {service.name}
                          </h3>
                          <Naira
                            amount={service.price}
                            className="text-sm font-bold text-accent-text"
                          />
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={isPinned ? `Unpin ${service.name}` : `Pin ${service.name} to favourites`}
                        onClick={e => togglePinFavourite(e, service.id)}
                        className={`absolute top-1 right-1 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[var(--radius-sm)] hover:bg-surface-hover ${isPinned ? 'text-accent-text' : 'text-muted hover:text-primary'}`}
                      >
                        <Star size={16} className={isPinned ? 'fill-current' : ''} aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {!servicesLoading && !servicesError && filteredServices.length === 0 && (
            <EmptyState
              icon={<Scissors size={28} />}
              message={
                searchQuery.trim()
                  ? `No services match "${searchQuery.trim()}".`
                  : 'No services found in this category.'
              }
              action={
                searchQuery.trim() || selectedCategory !== 'all'
                  ? {
                      label: 'Show all services',
                      onClick: () => {
                        setSearchQuery('');
                        setSelectedCategory('all');
                      }
                    }
                  : undefined
              }
            />
          )}
        </div>

        {/* Right Column: Fixed-width Ticket (340px tablet landscape, 380px desktop) */}
        {showSideTicket && (
          <div className={isDesktop ? 'w-[380px] shrink-0' : 'w-[340px] shrink-0'}>
            <div className="sticky top-16 bg-surface rounded-[var(--radius-lg)] border border-slate-200/90 dark:border-white/[0.08] p-5  space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <div className="flex items-center gap-2 min-w-0">
                  <ShoppingBag size={18} className="text-accent-text shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-primary truncate">
                      Ticket {cart.length > 0 ? `(${totalItemsCount})` : ''}
                    </h2>
                    <p className="text-xs text-muted truncate">
                      Barber: {selectedBarberName} · {paymentMethod === 'cash' ? 'Cash' : 'Transfer'}
                    </p>
                  </div>
                </div>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[44px] px-2 text-xs font-semibold text-danger-text hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

            {/* Selected Line Items */}
            {cart.length === 0 ? (
              <div className="py-12 text-center text-muted space-y-2">
                <Scissors size={32} className="mx-auto opacity-20" />
                <p className="text-xs font-bold">Ticket is empty</p>
                <p className="text-xs text-muted">
                  Tap any service card on the left to add
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {cart.map(item => (
                  <div
                    key={item.service.id}
                    className="flex items-center justify-between p-3 bg-slate-50 dark:bg-white/[0.03] rounded-[var(--radius-lg)] border border-slate-100 dark:border-white/[0.05]"
                  >
                    <div className="flex-1 pr-2 truncate">
                      <p className="text-xs font-bold text-primary truncate">
                        {item.service.name}
                      </p>
                      <Naira
                        amount={item.service.price}
                        className="text-xs font-semibold text-accent-text"
                      />
                    </div>

                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <div className="flex items-center bg-white dark:bg-surface-hover border border-slate-200 dark:border-white/[0.1] rounded-xl p-0.5">
                        <button
                          onClick={() => handleUpdateQuantity(item.service.id, -1)}
                          className="p-1 text-muted hover:text-slate-900 dark:hover:text-white"
                          title="Decrease"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="px-2 text-xs font-bold text-primary tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => handleUpdateQuantity(item.service.id, 1)}
                          className="p-1 text-muted hover:text-slate-900 dark:hover:text-white"
                          title="Increase"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      <button
                        onClick={() => handleRemoveItem(item.service.id)}
                        className="p-1.5 text-muted hover:text-danger-text transition-colors"
                        title="Remove"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Payment Method Selector */}
            <div className="space-y-2 pt-2 border-t border-border-subtle">
              <span className="text-sm font-medium text-primary block">
                Payment method
              </span>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  size="pos"
                  selected={paymentMethod === 'cash'}
                  onClick={() => handleSelectPaymentMethod('cash')}
                  leftIcon={<Banknote size={18} />}
                >
                  Cash
                </Button>
                <Button
                  variant="secondary"
                  size="pos"
                  selected={paymentMethod === 'transfer'}
                  onClick={() => handleSelectPaymentMethod('transfer')}
                  leftIcon={<CreditCard size={18} />}
                >
                  Transfer
                </Button>
              </div>
            </div>

            {/* Admin Override Toggle */}
            {isAdmin && (
              <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setShowAdminOverride(!showAdminOverride)}
                  className="text-xs font-bold text-muted hover:text-accent-text flex items-center space-x-1"
                >
                  <ShieldAlert size={13} />
                  <span>{showAdminOverride ? 'Close Custom Override' : 'Custom Price Override'}</span>
                </button>

                {showAdminOverride && (
                  <div className="mt-2.5 p-3 bg-accent-subtle border border-accent-border rounded-[var(--radius-lg)] space-y-2 text-xs">
                    <div>
                      <label className="text-xs font-bold text-accent-text block">
                        Custom Amount (₦)
                      </label>
                      <input
                        type="number"
                        placeholder={String(calculatedSubtotal)}
                        value={customTotalAmount}
                        onChange={e => setCustomTotalAmount(e.target.value)}
                        className="w-full mt-1 px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-accent-border rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-accent-text block">
                        Override Reason (Mandatory)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. VIP discount"
                        value={overrideReason}
                        onChange={e => setOverrideReason(e.target.value)}
                        className="w-full mt-1 px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-accent-border rounded-xl"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Total and Record Sale Button */}
            <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  Total Due
                </span>
                <Naira
                  amount={finalTotal}
                  className="text-3xl font-bold text-primary tracking-tight"
                  symbolClassName="text-accent-text text-2xl font-bold"
                />
              </div>

              {errorMessage && (
                <div className="p-2.5 bg-danger-bg border border-rose-500/20 text-danger-text rounded-xl text-xs font-semibold flex items-center space-x-1.5">
                  <AlertCircle size={14} className="flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <Button
                variant="primary"
                size="pos"
                data-pos-record="true"
                onClick={handleRecordSale}
                disabled={cart.length === 0}
                loading={isSubmitting}
                leftIcon={cart.length === 0 ? <ShoppingBag size={18} /> : <CheckCircle2 size={18} />}
                className="w-full"
              >
                {cart.length === 0 ? (
                  'Select service to record'
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <span>Record sale ·</span>
                    <Naira amount={finalTotal} symbolClassName="text-action-primary-text font-bold" className="text-action-primary-text font-bold" />
                  </span>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>

      {/* =========================================================================
          COMPACT / PORTRAIT TABLET FLOATING CHECKOUT BAR & SHEET
          ========================================================================= */}
      {!showSideTicket && cart.length > 0 && (
        <div className="fixed bottom-[74px] left-0 right-0 z-[var(--z-nav)] px-3.5 pb-2 pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto">
            <Button
              variant="primary"
              size="pos"
              onClick={() => setShowMobileDrawer(true)}
              rightIcon={<ChevronUp size={18} aria-hidden="true" />}
              className="w-full justify-between shadow-[var(--elevation-overlay)]"
            >
              <span className="inline-flex items-center gap-2">
                <span>Review · {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'} ·</span>
                <Naira amount={finalTotal} symbolClassName="text-action-primary-text" className="text-action-primary-text" />
              </span>
            </Button>
          </div>
        </div>
      )}

      {/* Portrait Tablet / Phone Ticket Sheet */}
      <Sheet
        isOpen={!showSideTicket && showMobileDrawer}
        onClose={() => setShowMobileDrawer(false)}
        title={`Ticket (${totalItemsCount} ${totalItemsCount === 1 ? 'item' : 'items'})`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-muted pb-2 border-b border-border-subtle">
            <span>Barber: <strong className="text-primary">{selectedBarberName}</strong></span>
            <span>Payment: <strong className="text-primary capitalize">{paymentMethod}</strong></span>
          </div>
          <div className="space-y-2 max-h-[240px] overflow-y-auto">
            {cart.map(item => (
              <div
                key={item.service.id}
                className="flex items-center justify-between gap-2 p-3 bg-page rounded-[var(--radius-md)] border border-border-subtle"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-primary truncate">
                    {item.service.name}
                  </p>
                  <Naira amount={item.service.price} className="text-xs text-accent-text font-semibold" />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={`Decrease ${item.service.name} quantity`}
                    onClick={() => handleUpdateQuantity(item.service.id, -1)}
                  >
                    <Minus size={16} aria-hidden="true" />
                  </Button>
                  <span className="w-6 text-center text-sm font-bold tabular-nums">
                    {item.quantity}
                  </span>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={`Increase ${item.service.name} quantity`}
                    onClick={() => handleUpdateQuantity(item.service.id, 1)}
                  >
                    <Plus size={16} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-3 border-t border-border-subtle">
            <span className="text-sm font-medium text-primary block">Payment method</span>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="pos"
                selected={paymentMethod === 'cash'}
                onClick={() => handleSelectPaymentMethod('cash')}
                leftIcon={<Banknote size={18} />}
              >
                Cash
              </Button>
              <Button
                variant="secondary"
                size="pos"
                selected={paymentMethod === 'transfer'}
                onClick={() => handleSelectPaymentMethod('transfer')}
                leftIcon={<CreditCard size={18} />}
              >
                Transfer
              </Button>
            </div>
          </div>

          <div className="pt-3 border-t border-border-subtle space-y-3">
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-medium text-secondary">Total</span>
              <Naira amount={finalTotal} className="bc-metric text-primary" />
            </div>

            <Button
              variant="primary"
              size="pos"
              onClick={handleRecordSale}
              loading={isSubmitting}
              leftIcon={<CheckCircle2 size={18} />}
              className="w-full"
            >
              <span className="inline-flex items-center gap-1.5">
                <span>Record sale ·</span>
                <Naira amount={finalTotal} symbolClassName="text-action-primary-text font-bold" className="text-action-primary-text font-bold" />
              </span>
            </Button>
          </div>
        </div>
      </Sheet>

      <ReceiptModal
        isOpen={Boolean(receiptSale)}
        onClose={() => setReceiptSale(null)}
        sale={receiptSale}
        onRecordAnother={() => setReceiptSale(null)}
      />
    </div>
  );
};
