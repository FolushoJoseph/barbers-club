import React, { useState } from 'react';
import { ServicesManagementView } from '../services/ServicesManagementView';
import { SettingsView } from '../settings/SettingsView';
import { AuditTrailView } from '../audit/AuditTrailView';
import { useDeviceSimulator } from '../common/DeviceSimulator';

type ShopTab = 'services' | 'settings' | 'audit';

export const ShopView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ShopTab>('services');
  const { isMobile } = useDeviceSimulator();

  const tabs: { id: ShopTab; label: string; mobileLabel: string }[] = [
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
            ? 'w-full grid grid-cols-3 gap-1 p-1 bg-surface border border-border-subtle rounded-[var(--radius-lg)]'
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
                'min-h-[44px] px-2.5 sm:px-4 py-2 rounded-[var(--radius-md)] text-xs sm:text-sm whitespace-nowrap transition-colors text-center',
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

      {activeTab === 'services' && <ServicesManagementView />}
      {activeTab === 'settings' && <SettingsView />}
      {activeTab === 'audit' && <AuditTrailView />}
    </div>
  );
};
