import React, { createContext, useContext, useState, useEffect } from 'react';
import { Transaction } from '../types';

export interface QueuedSale {
  idempotencyKey: string;
  items: any[];
  totalAmount: number;
  paymentMethod: 'cash' | 'transfer';
  barberId?: string;
  overrideReason?: string;
  date: string;
  time: string;
  createdAt: string;
}

interface OfflineContextType {
  isOnline: boolean;
  queuedSales: QueuedSale[];
  queueSale: (sale: QueuedSale) => void;
  removeQueuedSale: (idempotencyKey: string) => void;
  syncQueue: () => Promise<{ success: boolean; count: number; error?: string }>;
  isSyncing: boolean;
  clearQueue: () => void;
}

const OfflineContext = createContext<OfflineContextType | undefined>(undefined);

const QUEUE_STORAGE_KEY = 'barbers_club_offline_queue';

export const OfflineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [queuedSales, setQueuedSales] = useState<QueuedSale[]>(() => {
    try {
      const stored = localStorage.getItem(QUEUE_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Auto sync when reconnected if there are items in queue
      if (queuedSales.length > 0) {
        syncQueue();
      }
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [queuedSales]);

  const queueSale = (sale: QueuedSale) => {
    setQueuedSales(prev => {
      const next = [...prev, sale];
      try {
        localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(next));
      } catch (err) {
        console.error('Failed to save to localStorage:', err);
      }
      return next;
    });
  };

  const removeQueuedSale = (idempotencyKey: string) => {
    setQueuedSales(prev => {
      const next = prev.filter(s => s.idempotencyKey !== idempotencyKey);
      try {
        localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(next));
      } catch (err) {
        console.error('Failed to update localStorage:', err);
      }
      return next;
    });
  };

  const clearQueue = () => {
    setQueuedSales([]);
    localStorage.removeItem(QUEUE_STORAGE_KEY);
  };

  const syncQueue = async (): Promise<{ success: boolean; count: number; error?: string }> => {
    if (queuedSales.length === 0) return { success: true, count: 0 };
    setIsSyncing(true);

    try {
      const token = localStorage.getItem('barbers_club_token');
      const response = await fetch('/api/sales/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ queue: queuedSales })
      });

      if (!response.ok) {
        throw new Error('Sync failed with status ' + response.status);
      }

      const data = await response.json();
      clearQueue();
      setIsSyncing(false);
      return { success: true, count: data.syncedCount || queuedSales.length };
    } catch (err: any) {
      setIsSyncing(false);
      return { success: false, count: 0, error: err.message || 'Network sync error' };
    }
  };

  return (
    <OfflineContext.Provider
      value={{
        isOnline,
        queuedSales,
        queueSale,
        removeQueuedSale,
        syncQueue,
        isSyncing,
        clearQueue
      }}
    >
      {children}
    </OfflineContext.Provider>
  );
};

export const useOffline = () => {
  const ctx = useContext(OfflineContext);
  if (!ctx) throw new Error('useOffline must be used within OfflineProvider');
  return ctx;
};
