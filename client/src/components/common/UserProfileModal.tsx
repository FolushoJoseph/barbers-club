import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { useAuth } from '../../context/AuthContext';
import { Alert, Button, Input, useToast } from '../ui';
import { Eye, EyeOff, KeyRound, LogOut, Scissors, Shield } from 'lucide-react';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, isAdmin, shopCode, sessionPin, changePin, logout } = useAuth();
  const { showToast } = useToast();

  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNewPin('');
      setConfirmPin('');
      setShowCurrentPin(false);
      setShowNewPin(false);
      setShowConfirmPin(false);
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!/^\d{4}$/.test(newPin)) {
      setError('New PIN must be 4 digits');
      return;
    }
    if (newPin !== confirmPin) {
      setError('New PINs do not match');
      return;
    }
    if (sessionPin && newPin === sessionPin) {
      setError('New PIN must be different from your current PIN');
      return;
    }

    setSubmitting(true);
    try {
      await changePin(newPin, confirmPin, sessionPin || undefined);
      showToast({ message: 'PIN updated successfully', variant: 'success' });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not update PIN');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="User Profile"
      subtitle="Account details and PIN security"
      maxWidth="md"
    >
      <div className="space-y-5">
        {/* User Summary */}
        <div className="flex items-center gap-3 p-3.5 rounded-[var(--radius-lg)] bg-page border border-border-subtle">
          <div className="w-11 h-11 rounded-[var(--radius-md)] bg-action-primary text-action-primary-text font-bold text-base flex items-center justify-center shrink-0">
            {isAdmin ? <Shield size={18} /> : <Scissors size={18} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-primary truncate">{user?.name || 'Staff'}</p>
            <p className="text-xs text-muted truncate">
              @{user?.username} · {isAdmin ? 'Owner' : 'Barber'}
              {shopCode ? ` · Shop: ${shopCode}` : ''}
            </p>
          </div>
        </div>

        {/* Change PIN Form */}
        <form onSubmit={handleSubmit} className="space-y-3 pt-1 border-t border-border-subtle">
          <div className="flex items-center gap-2 pt-2">
            <KeyRound size={15} className="text-accent-text" aria-hidden="true" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-primary">
              Change 4-digit PIN
            </h3>
          </div>

          {error && <Alert variant="danger" message={error} />}

          <div className="relative">
            <Input
              label="Current PIN"
              type={showCurrentPin ? 'text' : 'password'}
              readOnly
              value={
                sessionPin
                  ? sessionPin
                  : showCurrentPin
                  ? 'Sign in again to view'
                  : '••••'
              }
              className="pr-11 opacity-80"
              helperText={
                !sessionPin
                  ? 'Entered prior to this update or via owner switch — you can still set a new PIN below.'
                  : undefined
              }
            />
            <button
              type="button"
              onClick={() => setShowCurrentPin(prev => !prev)}
              aria-label={showCurrentPin ? 'Hide current PIN' : 'Show current PIN'}
              className="absolute right-1.5 top-[30px] min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[var(--radius-sm)] text-muted hover:text-primary hover:bg-surface-hover"
            >
              {showCurrentPin ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="relative">
              <Input
                label="New PIN"
                type={showNewPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                placeholder="••••"
                className="pr-10"
                value={newPin}
                onChange={e => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowNewPin(prev => !prev)}
                aria-label={showNewPin ? 'Hide new PIN' : 'Show new PIN'}
                className="absolute right-1 bottom-1 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[var(--radius-sm)] text-muted hover:text-primary hover:bg-surface-hover"
              >
                {showNewPin ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </button>
            </div>
            <div className="relative">
              <Input
                label="Confirm new PIN"
                type={showConfirmPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                placeholder="••••"
                className="pr-10"
                value={confirmPin}
                onChange={e => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPin(prev => !prev)}
                aria-label={showConfirmPin ? 'Hide confirm PIN' : 'Show confirm PIN'}
                className="absolute right-1 bottom-1 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[var(--radius-sm)] text-muted hover:text-primary hover:bg-surface-hover"
              >
                {showConfirmPin ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <Button type="submit" variant="primary" className="w-full" loading={submitting}>
            Update PIN
          </Button>
        </form>

        {/* Sign Out */}
        <div className="pt-2 border-t border-border-subtle flex items-center justify-between gap-2">
          <Button
            variant="danger"
            leftIcon={<LogOut size={16} />}
            onClick={() => {
              onClose();
              logout();
            }}
          >
            Sign out
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
