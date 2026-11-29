import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { User } from '../../types';
import { Check, KeyRound, Shield, Scissors, UserCheck } from 'lucide-react';

interface QuickUserSwitchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickUserSwitchModal: React.FC<QuickUserSwitchModalProps> = ({ isOpen, onClose }) => {
  const { user: currentUser, switchUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      api.getUsers().then(res => {
        setUsers(res.users);
      }).catch(err => console.error(err));
      setPin('');
      setError('');
    }
  }, [isOpen]);

  const handleSelectUser = async (u: User) => {
    setSelectedUser(u);
    setError('');
    // If it's a quick demo / development switch without forced pin:
    // Try switching with known preset pins
    const defaultPinMap: Record<string, string> = {
      'usr-owner-01': '0000',
      'usr-barber-01': '1111',
      'usr-barber-02': '2222',
      'usr-barber-03': '3333'
    };

    const targetPin = defaultPinMap[u.id] || '1234';
    try {
      setLoading(true);
      await switchUser(u.id, targetPin);
      onClose();
    } catch (err: any) {
      // Prompt for manual pin if default failed
      setError('Enter 4-digit PIN for ' + u.name);
    } finally {
      setLoading(false);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setLoading(true);
    setError('');
    try {
      await switchUser(selectedUser.id, pin);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Incorrect PIN');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Switch Active Account"
      subtitle="Select the barber or administrator currently operating this device"
      maxWidth="md"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-2.5">
          {users.map(u => {
            const isCurrent = currentUser?.id === u.id;
            const isAdmin = u.role === 'admin';
            return (
              <button
                key={u.id}
                onClick={() => handleSelectUser(u)}
                disabled={loading}
                className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-all stage-press ${
                  isCurrent
                    ? 'border-amber-500 bg-amber-500/10 text-amber-950 dark:text-amber-100 ring-2 ring-amber-500/20'
                    : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] hover:border-amber-500/40 text-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center space-x-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-base  ${
                      isAdmin
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-700 text-slate-100 dark:bg-slate-800'
                    }`}
                  >
                    {isAdmin ? <Shield size={18} /> : <Scissors size={18} />}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-sm">{u.name}</span>
                      {isAdmin ? (
                        <span className="px-1.5 py-0.5 text-xs uppercase font-bold tracking-wider bg-amber-500/20 text-amber-700 dark:text-amber-300 rounded">
                          Owner
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 text-xs uppercase font-semibold tracking-wider bg-slate-200 dark:bg-slate-800 text-secondary rounded">
                          Barber
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted">
                      PIN: {u.id === 'usr-owner-01' ? '0000' : u.id === 'usr-barber-01' ? '1111' : u.id === 'usr-barber-02' ? '2222' : '3333'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {isCurrent && (
                    <span className="flex items-center text-xs font-semibold text-accent-text">
                      <Check size={16} className="mr-1" /> Active
                    </span>
                  )}
                  <span className="text-xs text-muted">Switch &rarr;</span>
                </div>
              </button>
            );
          })}
        </div>

        {selectedUser && error && (
          <form onSubmit={handlePinSubmit} className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-xs text-danger-text font-medium">{error}</p>
            <div className="flex space-x-2">
              <input
                type="password"
                maxLength={4}
                value={pin}
                onChange={e => setPin(e.target.value)}
                placeholder="4-digit PIN"
                className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-center tracking-widest font-mono"
                autoFocus
              />
              <button
                type="submit"
                disabled={loading || pin.length < 4}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
              >
                Unlock
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
