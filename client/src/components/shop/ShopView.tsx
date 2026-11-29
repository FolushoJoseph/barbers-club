import React, { useState } from 'react';
import { ServicesManagementView } from '../services/ServicesManagementView';
import { SettingsView } from '../settings/SettingsView';
import { AuditTrailView } from '../audit/AuditTrailView';

type ShopTab = 'services' | 'settings' | 'audit';

export const ShopView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ShopTab>('services');

  const tabs: { id: ShopTab; label: string }[] = [
    { id: 'services', label: 'Services & Pricing' },
    { id: 'settings', label: 'Staff & Settings' },
    { id: 'audit', label: 'Audit Trail' }
  ];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Shop sections"
        className="inline-flex flex-wrap gap-2 p-1 bg-surface border border-border-subtle rounded-[var(--radius-lg)]"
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
                'min-h-[44px] px-4 py-2 rounded-[var(--radius-md)] text-sm transition-colors',
                selected
                  ? 'bg-accent-subtle border-2 border-action-primary text-primary font-bold'
                  : 'text-secondary hover:bg-surface-hover hover:text-primary font-medium border border-transparent'
              ].join(' ')}
            >
              {tab.label}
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
