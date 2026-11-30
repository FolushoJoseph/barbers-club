import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { User } from '../../types';
import { PinPad } from './PinPad';
import { Alert, Button, Input } from '../ui';
import { ArrowLeft, Lock, Scissors, Shield, Users } from 'lucide-react';

type LoginMode = 'trusted' | 'username' | 'staff-list';

export const BrandLogoMark: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => {
  const { theme } = useTheme();
  return (
    <img
      src={theme === 'dark' ? '/logo/icon-light.svg' : '/logo/icon-dark.svg'}
      alt="Barber's Club"
      className={`${className} mx-auto object-contain select-none`}
    />
  );
};

const AuthModeTabs: React.FC<{
  active: 'signin' | 'create-shop';
  onChange: (next: 'signin' | 'create-shop') => void;
}> = ({ active, onChange }) => (
  <div className="grid grid-cols-2 p-1 rounded-[var(--radius-md)] bg-page border border-border-subtle">
    <button
      type="button"
      onClick={() => onChange('signin')}
      className={`min-h-[36px] text-xs font-semibold rounded-[calc(var(--radius-md)-2px)] transition-colors ${
        active === 'signin'
          ? 'bg-action-primary text-action-primary-text shadow-xs'
          : 'text-secondary hover:text-primary'
      }`}
    >
      Sign in
    </button>
    <button
      type="button"
      onClick={() => onChange('create-shop')}
      className={`min-h-[36px] text-xs font-semibold rounded-[calc(var(--radius-md)-2px)] transition-colors ${
        active === 'create-shop'
          ? 'bg-action-primary text-action-primary-text shadow-xs'
          : 'text-secondary hover:text-primary'
      }`}
    >
      Create shop
    </button>
  </div>
);

export const ShopSetupScreen: React.FC<{ onSwitchToSignIn?: () => void }> = ({ onSwitchToSignIn }) => {
  const { setupShop } = useAuth();
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [username, setUsername] = useState('');
  const [currency, setCurrency] = useState('₦');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [includeStarterServices, setIncludeStarterServices] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleOwnerNameChange = (val: string) => {
    setOwnerName(val);
    if (!username || username === ownerName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '')) {
      setUsername(val.trim().toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '').slice(0, 32));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!shopName.trim()) {
      setError('Enter your barbershop name');
      return;
    }
    if (!ownerName.trim()) {
      setError('Enter your name');
      return;
    }
    if (!username.trim()) {
      setError('Choose a username');
      return;
    }
    if (!/^\d{6}$/.test(pin)) {
      setError('PIN must be 6 digits');
      return;
    }
    if (pin !== confirmPin) {
      setError('PINs do not match');
      return;
    }

    setSubmitting(true);
    try {
      await setupShop({
        shopName: shopName.trim(),
        ownerName: ownerName.trim(),
        username: username.trim().toLowerCase(),
        pin,
        confirmPin,
        currency: currency.trim() || '₦',
        includeStarterServices
      });
    } catch (err: any) {
      setError(err.message || 'Could not complete shop setup');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-page text-primary flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-border-subtle rounded-[var(--radius-lg)] shadow-[var(--elevation-raised)] p-6 space-y-5">
        <div className="text-center space-y-2">
          <BrandLogoMark className="w-11 h-11" />
          <h1 className="bc-title-lg text-primary">Create your barbershop</h1>
          <p className="text-xs text-muted">
            Start fresh with your own shop workspace. You can add barbers and customize services right after.
          </p>
        </div>

        {onSwitchToSignIn && (
          <AuthModeTabs active="create-shop" onChange={next => next === 'signin' && onSwitchToSignIn()} />
        )}

        {error && <Alert variant="danger" message={error} />}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-[1fr_84px] gap-2.5">
            <Input
              label="Shop name"
              placeholder="e.g. Royal Cuts Barbershop"
              value={shopName}
              onChange={e => setShopName(e.target.value)}
              autoFocus
            />
            <Input
              label="Currency"
              placeholder="₦"
              value={currency}
              onChange={e => setCurrency(e.target.value)}
              maxLength={4}
            />
          </div>

          <Input
            label="Owner name"
            placeholder="e.g. David Adeyemi"
            value={ownerName}
            onChange={e => handleOwnerNameChange(e.target.value)}
          />

          <Input
            label="Owner username"
            placeholder="e.g. david"
            value={username}
            onChange={e => setUsername(e.target.value.toLowerCase())}
            autoComplete="username"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <Input
              label="6-digit PIN"
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="••••••"
              value={pin}
              onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              autoComplete="new-password"
            />
            <Input
              label="Confirm PIN"
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="••••••"
              value={confirmPin}
              onChange={e => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              autoComplete="new-password"
            />
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-[var(--radius-md)] border border-border-subtle bg-surface-muted/40 cursor-pointer">
            <input
              type="checkbox"
              checked={includeStarterServices}
              onChange={e => setIncludeStarterServices(e.target.checked)}
              className="mt-0.5 accent-[var(--color-action-primary)]"
            />
            <span className="text-xs text-primary leading-relaxed">
              Include starter services <span className="text-muted">(Regular Haircut, Kids Cut, Shaving, Dye, Home Service — editable anytime)</span>
            </span>
          </label>

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            loading={submitting}
          >
            Create shop &amp; continue
          </Button>
        </form>
      </div>
    </div>
  );
};

export const LoginScreen: React.FC = () => {
  const { trustedUser, shopCode: savedShopCode, login, clearTrustedUser } = useAuth();
  const [authView, setAuthView] = useState<'signin' | 'create-shop'>('signin');
  const [mode, setMode] = useState<LoginMode>(trustedUser ? 'trusted' : 'username');
  const [shopCode, setShopCode] = useState(savedShopCode || '');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [staffList, setStaffList] = useState<User[]>([]);
  const [requiresShopCode, setRequiresShopCode] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<User | null>(null);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadStaffList = async (codeOverride?: string) => {
    setError('');
    try {
      const res = await api.getUsers((codeOverride ?? shopCode).trim() || undefined);
      if (res.shopNotFound) {
        setStaffList([]);
        setRequiresShopCode(true);
        setError('Shop code not found. Check the code and try again.');
        return;
      }
      setRequiresShopCode(Boolean(res.requiresShopCode));
      setStaffList(res.users);
    } catch {
      setError('Could not load staff list. Check your connection.');
    }
  };

  useEffect(() => {
    if (mode === 'staff-list' && staffList.length === 0 && !requiresShopCode) {
      loadStaffList();
    }
  }, [mode]);

  if (authView === 'create-shop') {
    return <ShopSetupScreen onSwitchToSignIn={() => setAuthView('signin')} />;
  }

  const triggerError = (msg: string) => {
    setError(msg);
    setPin('');
    setShake(true);
    window.setTimeout(() => setShake(false), 400);
  };

  const handleCompletePin = async (enteredPin: string) => {
    if (submitting) return;
    setError('');
    if (mode === 'username' && !username.trim()) {
      triggerError('Enter your username first');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'trusted' && trustedUser) {
        await login({ userId: trustedUser.id, pin: enteredPin });
      } else if (mode === 'staff-list' && selectedStaff) {
        await login({ userId: selectedStaff.id, pin: enteredPin });
      } else {
        await login({
          username: username.trim().toLowerCase(),
          shopCode: shopCode.trim().toLowerCase() || undefined,
          pin: enteredPin
        });
      }
    } catch (err: any) {
      triggerError(err.message || 'Wrong username or PIN');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-page text-primary flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border-subtle rounded-[var(--radius-lg)] shadow-[var(--elevation-raised)] p-6 space-y-5">
        {/* Brand Header (singular logo mark) */}
        <div className="text-center space-y-2">
          <BrandLogoMark className="w-11 h-11" />
          <h1 className="bc-title-lg text-primary">Barber&apos;s Club</h1>
          <p className="text-xs text-muted">
            {mode === 'trusted' && trustedUser
              ? 'Enter your 6-digit PIN to continue'
              : mode === 'staff-list'
              ? selectedStaff
                ? `Signing in as ${selectedStaff.name}`
                : 'Select your name to sign in'
              : 'Sign in with your username and 6-digit PIN'}
          </p>
        </div>

        <AuthModeTabs active="signin" onChange={next => next === 'create-shop' && setAuthView('create-shop')} />

        {error && <Alert variant="danger" message={error} />}

        {/* MODE 1: Returning Trusted User (PIN-only) */}
        {mode === 'trusted' && trustedUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle">
              <div className="w-10 h-10 rounded-[var(--radius-md)] bg-action-primary text-action-primary-text font-bold flex items-center justify-center shrink-0">
                {trustedUser.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-primary truncate">{trustedUser.name}</p>
                <p className="text-xs text-muted">
                  {trustedUser.role === 'admin' ? 'Owner' : 'Barber'}
                </p>
              </div>
            </div>

            <PinPad
              value={pin}
              onChange={setPin}
              onComplete={handleCompletePin}
              disabled={submitting}
              error={shake}
            />

            <div className="flex items-center justify-between pt-2 border-t border-border-subtle text-xs">
              <button
                type="button"
                onClick={() => {
                  clearTrustedUser();
                  setPin('');
                  setError('');
                  setMode('username');
                }}
                className="min-h-[44px] px-2 font-semibold text-secondary hover:text-primary"
              >
                Use username
              </button>
              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setError('');
                  setSelectedStaff(null);
                  setMode('staff-list');
                }}
                className="min-h-[44px] px-2 font-semibold text-accent-text hover:underline"
              >
                Switch user
              </button>
            </div>
          </div>
        )}

        {/* MODE 2: Username + 6-digit PIN (Personal Phone First Login) */}
        {mode === 'username' && (
          <div className="space-y-4">
            <Input
              label="Shop code (optional if username is unique)"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="e.g. royal-cuts"
              value={shopCode}
              onChange={e => {
                setShopCode(e.target.value);
                if (error) setError('');
              }}
            />

            <Input
              label="Username"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="e.g. anthony"
              value={username}
              onChange={e => {
                setUsername(e.target.value);
                if (error) setError('');
              }}
              autoFocus
            />

            <div>
              <span className="text-xs font-semibold text-secondary block mb-1 text-center">
                6-digit PIN
              </span>
              <PinPad
                value={pin}
                onChange={setPin}
                onComplete={handleCompletePin}
                disabled={submitting}
                error={shake}
                autoFocusKeyboard={false}
              />
            </div>

            <div className="pt-2 border-t border-border-subtle flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setError('');
                  setSelectedStaff(null);
                  setMode('staff-list');
                }}
                className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text hover:underline"
              >
                <Users size={14} aria-hidden="true" />
                <span>Shared counter? Select staff</span>
              </button>
            </div>
          </div>
        )}

        {/* MODE 3: Shared Shop Counter Staff List */}
        {mode === 'staff-list' && !selectedStaff && (
          <div className="space-y-3">
            {requiresShopCode && (
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Input
                    label="Shop code"
                    type="text"
                    autoCapitalize="none"
                    autoCorrect="off"
                    placeholder="e.g. royal-cuts"
                    value={shopCode}
                    onChange={e => setShopCode(e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => loadStaffList(shopCode)}
                >
                  Load
                </Button>
              </div>
            )}

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {staffList.map(u => (
                <button
                  key={u.id}
                  type="button"
                  disabled={u.status === 'locked'}
                  onClick={() => {
                    setSelectedStaff(u);
                    setPin('');
                    setError('');
                  }}
                  className="w-full min-h-[52px] flex items-center justify-between p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle hover:border-accent-border hover:bg-surface-hover text-left transition-colors disabled:opacity-50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-[var(--radius-md)] bg-action-primary text-action-primary-text flex items-center justify-center shrink-0">
                      {u.role === 'admin' ? <Shield size={16} /> : <Scissors size={16} />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-primary truncate">{u.name}</p>
                      <p className="text-xs text-muted">
                        {u.role === 'admin' ? 'Owner' : 'Barber'}
                        {u.status === 'locked' ? ' · Locked' : u.status === 'invited' ? ' · First login' : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-accent-text shrink-0">Select</span>
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-border-subtle flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setPin('');
                  setMode('username');
                }}
                className="min-h-[44px] px-3 text-xs font-semibold text-secondary hover:text-primary"
              >
                Sign in with username instead
              </button>
            </div>
          </div>
        )}

        {mode === 'staff-list' && selectedStaff && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setSelectedStaff(null);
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
              disabled={submitting}
              error={shake}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export const FirstLoginPinSetupScreen: React.FC = () => {
  const { user, setupPermanentPin, logout } = useAuth();
  const [step, setStep] = useState<'create' | 'confirm'>('create');
  const [firstPin, setFirstPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const triggerError = (msg: string) => {
    setError(msg);
    setShake(true);
    window.setTimeout(() => setShake(false), 400);
  };

  const handleFirstComplete = (pin: string) => {
    setError('');
    if (/^(\d)\1{5}$/.test(pin)) {
      setFirstPin('');
      triggerError('PIN cannot be all identical digits');
      return;
    }
    setStep('confirm');
  };

  const handleConfirmComplete = async (pin: string) => {
    if (submitting) return;
    if (pin !== firstPin) {
      setConfirmPin('');
      triggerError('PINs do not match. Try again.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await setupPermanentPin(firstPin, pin);
    } catch (err: any) {
      setStep('create');
      setFirstPin('');
      setConfirmPin('');
      triggerError(err.message || 'Could not save PIN. Choose a stronger 6-digit PIN.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-page text-primary flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border-subtle rounded-[var(--radius-lg)] shadow-[var(--elevation-raised)] p-6 space-y-5">
        <div className="text-center space-y-1.5">
          <div className="w-11 h-11 rounded-[var(--radius-md)] bg-accent-subtle border border-accent-border text-accent-text flex items-center justify-center mx-auto">
            <Lock size={20} aria-hidden="true" />
          </div>
          <h1 className="bc-title-lg text-primary">
            {step === 'create' ? 'Create your personal PIN' : 'Confirm your PIN'}
          </h1>
          <p className="text-xs text-muted">
            {step === 'create'
              ? `Hi ${user?.name || 'there'}, replace your temporary PIN with a personal 6-digit PIN.`
              : 'Enter the same 6-digit PIN again to activate your account.'}
          </p>
        </div>

        {error && <Alert variant="danger" message={error} />}

        {step === 'create' ? (
          <PinPad
            value={firstPin}
            onChange={setFirstPin}
            onComplete={handleFirstComplete}
            disabled={submitting}
            error={shake}
          />
        ) : (
          <div className="space-y-3">
            <PinPad
              value={confirmPin}
              onChange={setConfirmPin}
              onComplete={handleConfirmComplete}
              disabled={submitting}
              error={shake}
            />
            <div className="flex justify-center">
              <Button
                variant="ghost"
                onClick={() => {
                  setStep('create');
                  setFirstPin('');
                  setConfirmPin('');
                  setError('');
                }}
              >
                Start over
              </Button>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-border-subtle flex justify-center">
          <button
            type="button"
            onClick={logout}
            className="min-h-[44px] px-3 text-xs font-semibold text-muted hover:text-primary"
          >
            Cancel &amp; sign out
          </button>
        </div>
      </div>
    </div>
  );
};

interface IdleLockScreenProps {
  onOpenSwitchUser: () => void;
}

export const IdleLockScreen: React.FC<IdleLockScreenProps> = ({ onOpenSwitchUser }) => {
  const { user, unlockWithPin } = useAuth();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleComplete = async (enteredPin: string) => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await unlockWithPin(enteredPin);
      setPin('');
    } catch (err: any) {
      setError(err.message || 'Incorrect PIN');
      setPin('');
      setShake(true);
      window.setTimeout(() => setShake(false), 400);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[var(--z-toast)] bg-page/95 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Screen locked"
    >
      <div className="w-full max-w-sm bg-surface border border-border-subtle rounded-[var(--radius-lg)] shadow-[var(--elevation-overlay)] p-6 space-y-5">
        <div className="text-center space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Barber&apos;s Club</p>
          <div className="w-12 h-12 rounded-[var(--radius-md)] bg-action-primary text-action-primary-text font-bold text-lg flex items-center justify-center mx-auto">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <h2 className="bc-title-md text-primary">{user?.name || 'Staff'}</h2>
          <p className="text-xs text-muted">Enter your 6-digit PIN to unlock</p>
        </div>

        {error && <Alert variant="danger" message={error} />}

        <PinPad
          value={pin}
          onChange={setPin}
          onComplete={handleComplete}
          disabled={submitting}
          error={shake}
        />

        <div className="pt-2 border-t border-border-subtle flex justify-center">
          <Button variant="ghost" onClick={onOpenSwitchUser}>
            Switch user
          </Button>
        </div>
      </div>
    </div>
  );
};
