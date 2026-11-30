import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useOffline } from '../../context/OfflineContext';
import { useDeviceSimulator } from './DeviceSimulator';
import {
  NavArea,
  getNavAreasForRole,
  getPhoneBarAreasForRole
} from '../../config/navigation';
import {
  PlusCircle,
  LayoutDashboard,
  Receipt,
  Wallet,
  Store,
  Moon,
  Sun,
  UserCheck,
  User as UserIcon,
  RefreshCw,
  ChevronDown
} from 'lucide-react';
import { Button } from '../ui/Button';
import { UserProfileModal } from './UserProfileModal';

export type NavTab = NavArea;

interface NavigationProps {
  currentArea: NavArea;
  onSelectArea: (area: NavArea) => void;
  onOpenUserSwitch: () => void;
  shopLabel?: string;
}

const AREA_ICONS: Record<NavArea, React.FC<{ size?: number; className?: string }>> = {
  sell: PlusCircle,
  today: LayoutDashboard,
  sales: Receipt,
  money: Wallet,
  shop: Store
};

export const Navigation: React.FC<NavigationProps> = ({
  currentArea,
  onSelectArea,
  onOpenUserSwitch,
  shopLabel
}) => {
  const { user, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isOnline, queuedSales, syncQueue, isSyncing } = useOffline();
  const { isMobile, isTablet, isDesktop } = useDeviceSimulator();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const role = user?.role || 'barber';
  const navAreas = getNavAreasForRole(role);
  const phoneAreas = getPhoneBarAreasForRole(role);

  useEffect(() => {
    if (!showProfileMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowProfileMenu(false);
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [showProfileMenu]);

  const activeAreaLabel = navAreas.find(a => a.id === currentArea)?.label || 'Sell';

  return (
    <>
      {/* =====================================================================
          DESKTOP SIDEBAR (>= 1024px): 240px wide
          ===================================================================== */}
      {isDesktop && (
        <aside
          aria-label="Primary navigation"
          className="flex flex-col w-60 min-h-full bg-surface border-r border-border-subtle p-3 justify-between z-[var(--z-nav)] select-none shrink-0"
        >
          <div className="space-y-4">
            {/* Brand & Theme Switch */}
            <div className="flex items-center justify-between gap-2 px-1 pt-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-[var(--radius-md)] bg-action-primary text-action-primary-text font-bold flex items-center justify-center text-sm shrink-0">
                  BC
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-primary truncate">
                    {shopLabel || "Barber's Club"}
                  </p>
                  <p className="text-xs text-muted truncate">
                    {isOnline ? 'Live' : `Offline · ${queuedSales.length} pending`}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </Button>
            </div>

            {/* Role-driven Navigation Links */}
            <nav className="flex flex-col gap-2" aria-label="Main areas">
              {navAreas.map(area => {
                const Icon = AREA_ICONS[area.id];
                const isActive = currentArea === area.id;
                const isSellPrimary = area.id === 'sell' && isActive;
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => onSelectArea(area.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2.5 rounded-[var(--radius-md)] text-sm transition-colors duration-[var(--duration-press)]',
                      isSellPrimary
                        ? 'bg-action-primary text-action-primary-text font-bold'
                        : isActive
                        ? 'bg-accent-subtle border-2 border-accent-border text-primary font-bold'
                        : 'text-secondary hover:bg-surface-hover hover:text-primary font-medium border border-transparent'
                    ].join(' ')}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon size={20} className="shrink-0" />
                      <span className="truncate">{area.label}</span>
                    </span>
                    {area.shortcut && (
                      <kbd className="text-xs px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-surface-hover text-muted border border-border-subtle">
                        {area.shortcut}
                      </kbd>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom User Card (Section 7.2) */}
          <div className="space-y-2 pt-3 border-t border-border-subtle relative" ref={menuRef}>
            {queuedSales.length > 0 && (
              <Button
                variant="secondary"
                onClick={syncQueue}
                loading={isSyncing}
                leftIcon={<RefreshCw size={16} />}
                className="w-full"
              >
                Sync {queuedSales.length} pending
              </Button>
            )}
            <button
              type="button"
              onClick={() => setShowProfileMenu(prev => !prev)}
              aria-expanded={showProfileMenu}
              aria-haspopup="menu"
              className="w-full min-h-[44px] flex items-center justify-between gap-2 p-2.5 rounded-[var(--radius-lg)] bg-page border border-border-subtle hover:bg-surface-hover text-left transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-[var(--radius-md)] bg-action-primary text-action-primary-text font-bold flex items-center justify-center text-sm shrink-0">
                  {user?.name?.charAt(0) || 'U'}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-primary truncate">
                    {user?.name || 'Staff'}
                  </p>
                  <p className="text-xs text-muted capitalize truncate">
                    {isAdmin ? 'Owner' : 'Barber'}
                  </p>
                </div>
              </div>
              <ChevronDown size={16} className="text-muted shrink-0" aria-hidden="true" />
            </button>

            {showProfileMenu && (
              <div
                role="menu"
                className="absolute left-0 right-0 bottom-full mb-2 bg-elevated border border-border-subtle rounded-[var(--radius-lg)] shadow-[var(--elevation-raised)] p-1.5 z-[var(--z-overlay)] space-y-1"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowProfileMenu(false);
                    setShowProfileModal(true);
                  }}
                  className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-md)] text-sm font-medium text-primary hover:bg-surface-hover text-left"
                >
                  <UserIcon size={18} aria-hidden="true" />
                  <span>User Profile</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowProfileMenu(false);
                      onOpenUserSwitch();
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-md)] text-sm font-medium text-primary hover:bg-surface-hover text-left"
                  >
                    <UserCheck size={18} aria-hidden="true" />
                    <span>Switch User</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* =====================================================================
          TABLET RAIL (640-1023px): 80px wide with visible labels beneath icons
          ===================================================================== */}
      {isTablet && (
        <aside
          aria-label="Primary navigation"
          className="flex flex-col w-20 min-h-full bg-surface border-r border-border-subtle py-3 px-1.5 items-center justify-between z-[var(--z-nav)] select-none shrink-0"
        >
          <div className="flex flex-col items-center gap-3 w-full">
            <span className="w-10 h-10 rounded-[var(--radius-md)] bg-action-primary text-action-primary-text font-bold flex items-center justify-center text-sm">
              BC
            </span>

            <nav className="flex flex-col items-center gap-2 w-full" aria-label="Main areas">
              {navAreas.map(area => {
                const Icon = AREA_ICONS[area.id];
                const isActive = currentArea === area.id;
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => onSelectArea(area.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'w-full min-h-[52px] py-1.5 px-1 rounded-[var(--radius-md)] flex flex-col items-center justify-center gap-1 transition-colors',
                      isActive
                        ? 'bg-accent-subtle border-2 border-accent-border text-primary font-bold'
                        : 'text-secondary hover:bg-surface-hover hover:text-primary font-medium border border-transparent'
                    ].join(' ')}
                  >
                    <Icon size={20} />
                    <span className="text-xs leading-4 truncate max-w-full">{area.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col items-center gap-2 pt-2 border-t border-border-subtle w-full relative" ref={menuRef}>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setShowProfileMenu(prev => !prev)}
              aria-expanded={showProfileMenu}
              aria-haspopup="menu"
              aria-label={`Signed in as ${user?.name || 'Staff'}. Open user menu`}
              title={`Signed in as ${user?.name || 'Staff'}`}
            >
              <span className="text-sm font-bold">{user?.name?.charAt(0) || 'U'}</span>
            </Button>

            {showProfileMenu && (
              <div
                role="menu"
                className="absolute left-full bottom-0 ml-2 w-52 bg-elevated border border-border-subtle rounded-[var(--radius-lg)] shadow-[var(--elevation-raised)] p-1.5 z-[var(--z-overlay)] space-y-1"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowProfileMenu(false);
                    setShowProfileModal(true);
                  }}
                  className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-md)] text-sm font-medium text-primary hover:bg-surface-hover text-left"
                >
                  <UserIcon size={18} aria-hidden="true" />
                  <span>User Profile</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowProfileMenu(false);
                      onOpenUserSwitch();
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-md)] text-sm font-medium text-primary hover:bg-surface-hover text-left"
                  >
                    <UserCheck size={18} aria-hidden="true" />
                    <span>Switch User</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* =====================================================================
          PHONE TOP BAR (< 640px): Title + Live/Offline text + Profile menu
          ===================================================================== */}
      {isMobile && (
        <header className="sticky top-0 z-[var(--z-nav)] bg-surface border-b border-border-subtle px-3.5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="bc-title-md text-primary truncate">{activeAreaLabel}</h1>
            <span
              className={[
                'text-xs font-medium px-2 py-0.5 rounded-[var(--radius-sm)] whitespace-nowrap',
                isOnline ? 'bg-success-bg text-success-text' : 'bg-warning-bg text-warning-text'
              ].join(' ')}
            >
              {isOnline ? 'Live' : `Offline · ${queuedSales.length} pending`}
            </span>
          </div>

          <div className="flex items-center gap-2 relative" ref={menuRef}>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </Button>

            <button
              type="button"
              onClick={() => setShowProfileMenu(prev => !prev)}
              aria-expanded={showProfileMenu}
              aria-haspopup="menu"
              className="min-h-[44px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-md)] bg-page border border-border-subtle text-sm font-semibold text-primary"
            >
              <span className="max-w-[84px] truncate">{user?.name || 'Menu'}</span>
              <ChevronDown size={16} aria-hidden="true" />
            </button>

            {showProfileMenu && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-52 bg-elevated border border-border-subtle rounded-[var(--radius-lg)] shadow-[var(--elevation-raised)] p-1.5 z-[var(--z-overlay)] space-y-1"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowProfileMenu(false);
                    setShowProfileModal(true);
                  }}
                  className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-md)] text-sm font-medium text-primary hover:bg-surface-hover text-left"
                >
                  <UserIcon size={18} aria-hidden="true" />
                  <span>User Profile</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowProfileMenu(false);
                      onOpenUserSwitch();
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-md)] text-sm font-medium text-primary hover:bg-surface-hover text-left"
                  >
                    <UserCheck size={18} aria-hidden="true" />
                    <span>Switch User</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </header>
      )}

      {/* =====================================================================
          PHONE BOTTOM TAB BAR (< 640px): Sell, Today, Sales, Money, Shop
          ===================================================================== */}
      {isMobile && (
        <nav
          aria-label="Bottom navigation"
          className="fixed bottom-0 left-0 right-0 z-[var(--z-nav)] bg-surface border-t border-border-subtle px-1.5 py-1.5 flex items-center justify-around gap-1 safe-area-pb"
        >
          {phoneAreas.map(area => {
            const Icon = AREA_ICONS[area.id];
            const isActive = currentArea === area.id;
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => onSelectArea(area.id)}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'flex-1 min-w-0 min-h-[44px] flex flex-col items-center justify-center py-1 px-1 rounded-[var(--radius-md)] transition-colors',
                  isActive
                    ? 'text-accent-text font-bold bg-accent-subtle'
                    : 'text-secondary font-medium hover:bg-surface-hover'
                ].join(' ')}
              >
                <Icon size={20} aria-hidden="true" />
                <span className="text-xs mt-0.5 leading-4">{area.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      <UserProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
      />
    </>
  );
};
