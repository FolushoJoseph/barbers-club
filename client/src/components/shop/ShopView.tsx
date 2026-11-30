import React, { useState } from 'react';
import { BarberPerformanceView } from '../performance/BarberPerformanceView';
import { ServicesManagementView } from '../services/ServicesManagementView';
import { SettingsView } from '../settings/SettingsView';
import { AuditTrailView } from '../audit/AuditTrailView';
import { useDeviceSimulator } from '../common/DeviceSimulator';

type ShopTab = 'barbers' | 'services' | 'settings' | 'audit';

export const ShopView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ShopTab>('barbers');
  const { isMobile } = useDeviceSimulator();

  const tabs: { id: ShopTab; label: string; mobileLabel: string }[] = [
    { id: 'barbers', label: 'Barbers & Staff', mobileLabel: 'Barbers' },
    { id: 'services', label: 'Services & Pricing', mobileLabel: 'Services' },
    { id: 'settings', label: 'Settings', mobileLabel: 'Settings' },
    { id: 'audit', label: 'Audit Trail', mobileLabel: 'Audit' }
  ];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Shop sections"
        className={
          isMobile
            ? 'w-full grid grid-cols-4 gap-1 p-1 bg-surface border border-border-subtle rounded-[var(--radius-lg)]'
            : 'w-auto inline-flex items-center gap-1.5 p-1 bg-surface border border-border-subtle rounded-[var(--radius-lg)]'
        }
      >
        {tabs.map(tab => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={[
                'w-full min-h-[44px] flex items-center justify-center px-1.5 sm:px-4 py-2 rounded-[var(--radius-md)] text-xs sm:text-sm leading-none whitespace-nowrap transition-colors text-center',
                selected
                  ? 'bg-accent-subtle border-2 border-accent-border text-primary font-bold'
                  : 'text-secondary hover:bg-surface-hover hover:text-primary font-medium border border-transparent'
              ].join(' ')}
            >
              {isMobile ? tab.mobileLabel : tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'barbers' && <BarberPerformanceView mode="shop" />}
      {activeTab === 'services' && <ServicesManagementView />}
      {activeTab === 'settings' && <SettingsView />}
      {activeTab === 'audit' && <AuditTrailView />}
    </div>
  );
};
