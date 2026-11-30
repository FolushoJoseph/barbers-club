import React, { useState, useEffect, useRef } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { OfflineProvider, useOffline } from './context/OfflineContext';
import { DateRangeProvider } from './context/DateRangeContext';
import { Navigation } from './components/common/Navigation';
import { NavArea, canAccessArea } from './config/navigation';
import { WindowChrome } from './components/common/WindowChrome';
import { QuickUserSwitchModal } from './components/common/QuickUserSwitchModal';
import { ReceiptModal } from './components/common/ReceiptModal';
import { ShopSetupScreen, LoginScreen, FirstLoginPinSetupScreen, IdleLockScreen } from './components/auth/AuthScreens';
import { NewSaleView } from './components/pos/NewSaleView';
import { OwnerDashboard } from './components/dashboard/OwnerDashboard';
import { BarberDashboard } from './components/dashboard/BarberDashboard';
import { SalesHistoryView } from './components/sales/SalesHistoryView';
import { MoneyView } from './components/money/MoneyView';
import { ShopView } from './components/shop/ShopView';
import { Modal } from './components/common/Modal';
import { Transaction } from './types';
import { Naira } from './components/common/Naira';
import { DeviceSimulatorProvider, useDeviceSimulator } from './components/common/DeviceSimulator';
import { ToastProvider, StatusChip, Alert, Dialog, Button, useToast } from './components/ui';
import { Receipt } from 'lucide-react';
import { api } from './services/api';

const IS_DEMO_OR_DEV =
  import.meta.env.DEV ||
  (typeof window !== 'undefined' && window.location.search.includes('demo=1'));

const MainApp: React.FC = () => {
  const { user, isAdmin, loading, needsSetup, isLocked, mustChangePin } = useAuth();
  const { isOnline, queuedSales, syncQueue, isSyncing } = useOffline();
  const { isMobile, isWide } = useDeviceSimulator();
  const { activeToast, dismissToast } = useToast();
  const [currentArea, setCurrentArea] = useState<NavArea>('sell');
  const [showUserSwitch, setShowUserSwitch] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  const [inspectedTx, setInspectedTx] = useState<Transaction | null>(null);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [demoTrigger, setDemoTrigger] = useState(0);
  const [isDemoRunning, setIsDemoRunning] = useState(false);
  const [shopLabel, setShopLabel] = useState<string>('');
  const lastLandedUserIdRef = useRef<string | null>(null);

  // Role-based landing whenever user signs in or switches
  useEffect(() => {
    if (user && !user.mustChangePin && lastLandedUserIdRef.current !== user.id) {
      lastLandedUserIdRef.current = user.id;
      setCurrentArea(user.role === 'admin' ? 'today' : 'sell');
    } else if (!user) {
      lastLandedUserIdRef.current = null;
    }
  }, [user]);

  // Desktop keyboard shortcuts (Section 10.2)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // Cmd/Ctrl+Enter works even if focus is in ticket/input
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && currentArea === 'sell') {
        const recordBtn = document.querySelector<HTMLButtonElement>('[data-pos-record="true"]');
        if (recordBtn && !recordBtn.disabled) {
          e.preventDefault();
          recordBtn.click();
        }
        return;
      }

      if (isTyping) return;

      if (e.key === '/') {
        const searchEl = document.querySelector<HTMLInputElement>('input[type="search"]');
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
        }
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setCurrentArea('sell');
      } else if ((e.key === 'z' || e.key === 'Z') && activeToast?.action) {
        e.preventDefault();
        activeToast.action.onClick();
        dismissToast(activeToast.id);
      } else if (e.key === '?') {
        e.preventDefault();
        setShowShortcutsHelp(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentArea, activeToast, dismissToast]);

  useEffect(() => {
    if (!user) return;
    api.getSettings()
      .then(res => {
        if (res?.settings?.shopName) {
          setShopLabel(res.settings.shopName);
        }
      })
      .catch(() => {
        // Fallback handled gracefully by component
      });
  }, [user]);

  // Ensure restricted areas fall back to 'sell' when switching user role
  useEffect(() => {
    if (!canAccessArea(currentArea, user?.role)) {
      setCurrentArea('sell');
    }
  }, [currentArea, user?.role]);

  const handlePlayDemo = () => {
    if (currentArea !== 'sell') {
      setCurrentArea('sell');
    }
    setIsDemoRunning(true);
    setDemoTrigger(prev => prev + 1);
    setTimeout(() => {
      setIsDemoRunning(false);
    }, 3200);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-page flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 border-4 border-border-subtle border-t-action-primary rounded-full animate-spin" />
        <p className="text-xs font-bold text-muted">
          Loading Barber&apos;s Club...
        </p>
      </div>
    );
  }

  if (!user) {
    return needsSetup ? <ShopSetupScreen /> : <LoginScreen />;
  }

  if (mustChangePin) {
    return <FirstLoginPinSetupScreen />;
  }

  const isNonPosArea = currentArea !== 'sell';

  return (
    <div className="min-h-screen flex flex-col bg-page text-primary transition-colors">
      {/* Skip link to main content (Section 10.2) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[var(--z-toast)] focus:px-4 focus:py-2 focus:bg-action-primary focus:text-action-primary-text focus:rounded-[var(--radius-md)] focus:font-bold"
      >
        Skip to main content
      </a>
      {/* Top Window Chrome Bar (gated to dev/demo mode and hidden on phone) */}
      {IS_DEMO_OR_DEV && !isMobile && (
        <WindowChrome
          onPlayDemo={handlePlayDemo}
          isDemoRunning={isDemoRunning}
          onOpenUserSwitch={() => setShowUserSwitch(true)}
          shopLabel={shopLabel}
        />
      )}

      {/* Main Container: vertical stacking on phone, side-by-side on tablet & desktop */}
      <div className={`flex-1 flex ${isMobile ? 'flex-col' : 'flex-row'} min-h-0 bg-page text-primary`}>
        <Navigation
          currentArea={currentArea}
          onSelectArea={setCurrentArea}
          onOpenUserSwitch={() => setShowUserSwitch(true)}
          shopLabel={shopLabel}
        />

        {/* Main Content Area */}
        <main
          id="main-content"
          className={`flex-1 flex flex-col min-w-0 ${isMobile ? 'pb-28' : 'pb-6'} overflow-y-auto`}
        >
          <div
            className={[
              'flex-1 p-3.5 sm:p-5 lg:p-6 space-y-4',
              isNonPosArea && isWide ? 'max-w-[1280px] mx-auto w-full' : 'w-full'
            ].join(' ')}
          >
            {(!isOnline || queuedSales.length > 0) && (
              <Alert
                variant="warning"
                title={!isOnline ? 'Offline mode' : 'Pending sync'}
                message={
                  !isOnline
                    ? `Couldn't reach the server. ${queuedSales.length} ${queuedSales.length === 1 ? 'sale' : 'sales'} saved on this device and will sync when you're back online.`
                    : `${queuedSales.length} ${queuedSales.length === 1 ? 'sale' : 'sales'} waiting to sync.`
                }
                action={
                  queuedSales.length > 0
                    ? {
                        label: 'Sync now',
                        onClick: () => {
                          void syncQueue();
                        },
                        loading: isSyncing
                      }
                    : undefined
                }
              />
            )}
            {currentArea === 'sell' && <NewSaleView demoTrigger={demoTrigger} shopLabel={shopLabel} />}

            {currentArea === 'today' && (
              isAdmin ? (
                <OwnerDashboard
                  onNavigateToSale={() => setCurrentArea('sell')}
                  onNavigateToSalesHistory={() => setCurrentArea('sales')}
                  onNavigateToExpenses={() => setCurrentArea('money')}
                  onViewTransaction={(tx) => setInspectedTx(tx)}
                />
              ) : (
                <BarberDashboard
                  onNavigateToRecordSale={() => setCurrentArea('sell')}
                  onViewTransaction={(tx) => setInspectedTx(tx)}
                />
              )
            )}

            {currentArea === 'sales' && (
              <SalesHistoryView onInspectTransaction={(tx) => setInspectedTx(tx)} />
            )}

            {currentArea === 'money' && isAdmin && <MoneyView />}

            {currentArea === 'shop' && isAdmin && <ShopView />}
          </div>
        </main>
      </div>

      {/* Quick User Switcher Modal */}
      <QuickUserSwitchModal
        isOpen={showUserSwitch}
        onClose={() => setShowUserSwitch(false)}
      />

      {/* Keyboard Shortcuts Help Dialog */}
      <Dialog
        isOpen={showShortcutsHelp}
        onClose={() => setShowShortcutsHelp(false)}
        title="Keyboard shortcuts"
        subtitle="Disabled while typing in a field"
      >
        <div className="space-y-2 text-sm">
          {[
            ['/', 'Focus search'],
            ['N', 'Go to Sell'],
            ['Cmd / Ctrl + Enter', 'Record sale'],
            ['Z', 'Undo last sale or void (while toast is visible)'],
            ['Escape', 'Close dialog or sheet'],
            ['?', 'Toggle this shortcuts list']
          ].map(([key, desc]) => (
            <div
              key={key}
              className="flex items-center justify-between py-2 border-b border-border-subtle last:border-b-0"
            >
              <span className="text-secondary">{desc}</span>
              <kbd className="px-2 py-1 text-xs font-mono font-semibold bg-surface-hover border border-border-subtle rounded-[var(--radius-sm)] text-primary">
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </Dialog>

      {/* Transaction Inspection Modal */}
      <Modal
        isOpen={Boolean(inspectedTx)}
        onClose={() => setInspectedTx(null)}
        title={`Transaction ${inspectedTx?.id || ''}`}
        subtitle={`${inspectedTx?.date || ''} · ${inspectedTx?.time || ''}`}
      >
        {inspectedTx && (
          <div className="space-y-4 text-sm">
            <div className="flex justify-between items-center p-3.5 bg-page rounded-[var(--radius-lg)] border border-border-subtle">
              <div>
                <span className="text-xs text-muted font-medium block">Status</span>
                <StatusChip
                  variant={inspectedTx.status === 'voided' ? 'danger' : 'success'}
                  label={inspectedTx.status === 'voided' ? 'Voided' : 'Completed'}
                />
              </div>
              <div className="text-right">
                <span className="text-xs text-muted font-medium block">Total amount</span>
                <Naira amount={inspectedTx.totalAmount} className="bc-metric text-primary" />
              </div>
            </div>

            <div className="space-y-2 border border-border-subtle rounded-[var(--radius-lg)] p-3">
              <span className="text-xs font-semibold text-muted block">Services</span>
              {inspectedTx.items.map((i, idx) => (
                <div key={idx} className="flex justify-between font-medium">
                  <span className="text-primary">{i.serviceName} (×{i.quantity})</span>
                  <span className="tabular-nums font-semibold">
                    <Naira amount={i.total} />
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-secondary">
              <div className="p-2.5 bg-page rounded-[var(--radius-md)] border border-border-subtle">
                <span className="text-xs font-medium text-muted block">Barber</span>
                <span className="font-semibold text-primary">{inspectedTx.employeeName}</span>
              </div>
              <div className="p-2.5 bg-page rounded-[var(--radius-md)] border border-border-subtle">
                <span className="text-xs font-medium text-muted block">Payment method</span>
                <span className="font-semibold text-primary capitalize">{inspectedTx.paymentMethod}</span>
              </div>
            </div>

            {inspectedTx.voidReason && (
              <div className="p-3 bg-danger-bg border border-danger-text/30 text-danger-text rounded-[var(--radius-md)] text-sm font-medium">
                Void reason: {inspectedTx.voidReason}
              </div>
            )}

            <div className="pt-2 border-t border-border-subtle flex justify-end">
              <Button
                variant="secondary"
                leftIcon={<Receipt size={16} />}
                onClick={() => {
                  const target = inspectedTx;
                  setInspectedTx(null);
                  setReceiptTx(target);
                }}
              >
                View receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ReceiptModal
        isOpen={Boolean(receiptTx)}
        onClose={() => setReceiptTx(null)}
        sale={receiptTx}
        onRecordAnother={() => setReceiptTx(null)}
      />

      {isLocked && (
        <IdleLockScreen onOpenSwitchUser={() => setShowUserSwitch(true)} />
      )}
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <OfflineProvider>
          <DateRangeProvider>
            <DeviceSimulatorProvider>
              <ToastProvider>
                <MainApp />
              </ToastProvider>
            </DeviceSimulatorProvider>
          </DateRangeProvider>
        </OfflineProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
