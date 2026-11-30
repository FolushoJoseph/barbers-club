import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { User } from '../../types';
import { PinPad } from '../auth/PinPad';
import { Alert, Button } from '../ui';
import { ArrowLeft, Check, LogOut, Scissors, Shield } from 'lucide-react';

interface QuickUserSwitchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickUserSwitchModal: React.FC<QuickUserSwitchModalProps> = ({ isOpen, onClose }) => {
  const { user: currentUser, shopCode, switchUser, logout } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      api.getUsers(shopCode || undefined)
        .then(res => setUsers(res.users))
        .catch(() => setError('Could not load staff list'));
      setSelectedUser(null);
      setPin('');
      setError('');
    }
  }, [isOpen, shopCode]);

  const handleCompletePin = async (enteredPin: string) => {
    if (!selectedUser || loading) return;
    setLoading(true);
    setError('');
    try {
      await switchUser(selectedUser.id, enteredPin);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Wrong username or PIN');
      setPin('');
      setShake(true);
      window.setTimeout(() => setShake(false), 400);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={selectedUser ? `Sign in as ${selectedUser.name}` : 'Switch User'}
      subtitle={
        selectedUser
          ? selectedUser.role === 'admin'
            ? 'Owner authentication required — enter 4-digit PIN'
            : 'Enter your 4-digit PIN'
          : currentUser?.role === 'admin'
          ? 'Select any staff member to switch directly'
          : 'Select your name to switch active account'
      }
      maxWidth="md"
    >
      <div className="space-y-4">
        {error && <Alert variant="danger" message={error} />}

        {!selectedUser ? (
          <>
            <div className="grid grid-cols-1 gap-2">
              {users.map(u => {
                const isCurrent = currentUser?.id === u.id;
                const isAdmin = u.role === 'admin';
                const isLocked = u.status === 'locked';
                return (
                  <button
                    key={u.id}
                    type="button"
                    disabled={loading || isLocked}
                    onClick={async () => {
                      if (isCurrent) {
                        onClose();
                        return;
                      }
                      if (currentUser?.role === 'admin') {
                        setLoading(true);
                        setError('');
                        try {
                          await switchUser(u.id);
                          onClose();
                        } catch (err: any) {
                          setError(err.message || 'Could not switch user');
                        } finally {
                          setLoading(false);
                        }
                        return;
                      }
                      setSelectedUser(u);
                      setPin('');
                      setError('');
                    }}
                    className={`min-h-[56px] flex items-center justify-between p-3 rounded-[var(--radius-md)] border text-left transition-colors disabled:opacity-50 ${
                      isCurrent
                        ? 'border-accent-border bg-accent-subtle text-primary'
                        : 'border-border-subtle bg-page hover:border-accent-border hover:bg-surface-hover text-primary'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-[var(--radius-md)] flex items-center justify-center font-bold shrink-0 ${
                          isAdmin
                            ? 'bg-action-primary text-action-primary-text'
                            : 'bg-surface border border-border-subtle text-primary'
                        }`}
                      >
                        {isAdmin ? <Shield size={18} /> : <Scissors size={18} />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm truncate">{u.name}</span>
                          <span className="px-1.5 py-0.5 text-xs font-semibold bg-surface border border-border-subtle text-secondary rounded-[var(--radius-sm)]">
                            {isAdmin ? 'Owner' : 'Barber'}
                          </span>
                          {u.status === 'invited' && (
                            <span className="px-1.5 py-0.5 text-xs font-semibold bg-info-bg text-info-text rounded-[var(--radius-sm)]">
                              Invited
                            </span>
                          )}
                          {isLocked && (
                            <span className="px-1.5 py-0.5 text-xs font-semibold bg-danger-bg text-danger-text rounded-[var(--radius-sm)]">
                              Locked
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isCurrent && (
                        <span className="flex items-center text-xs font-semibold text-accent-text">
                          <Check size={16} className="mr-1" /> Active
                        </span>
                      )}
                      {!isLocked && <span className="text-xs font-semibold text-muted">PIN &rarr;</span>}
                    </div>
                  </button>
                );
              })}
            </div>

            {currentUser && (
              <div className="pt-2 border-t border-border-subtle flex justify-end">
                <Button
                  variant="ghost"
                  leftIcon={<LogOut size={16} />}
                  onClick={() => {
                    logout();
                    onClose();
                  }}
                >
                  Sign out
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setSelectedUser(null);
                setPin('');
                setError('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-primary min-h-[36px]"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to staff list</span>
            </button>

            <PinPad
              value={pin}
              onChange={setPin}
              onComplete={handleCompletePin}
              disabled={loading}
              error={shake}
            />
          </div>
        )}
      </div>
    </Modal>
  );
};
