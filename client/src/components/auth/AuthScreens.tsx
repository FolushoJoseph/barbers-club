import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { PinPad } from './PinPad';
import { Alert, Button, Input } from '../ui';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';

type LoginMode = 'trusted' | 'username' | 'forgot-pin';

function toDashFreeUsername(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 32);
}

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
  const [username, setUsername] = useState('');
  const [usernameEdited, setUsernameEdited] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<{
    checking: boolean;
    available?: boolean;
    message?: string;
  }>({ checking: false });
  const [email, setEmail] = useState('');
  const [currency, setCurrency] = useState('₦');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [includeStarterServices, setIncludeStarterServices] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleShopNameChange = (val: string) => {
    setShopName(val);
    if (!usernameEdited) {
      setUsername(toDashFreeUsername(val));
    }
  };

  useEffect(() => {
    const clean = toDashFreeUsername(username);
    if (!clean) {
      setUsernameStatus({ checking: false });
      return;
    }
    setUsernameStatus({ checking: true });
    const timer = window.setTimeout(() => {
      api.checkShopUsername(clean)
        .then(res => {
          setUsernameStatus({
            checking: false,
            available: res.available,
            message: res.available
              ? 'Shop username available'
              : `Taken — try "${res.suggestion}"`
          });
        })
        .catch(() => setUsernameStatus({ checking: false }));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!shopName.trim()) {
      setError('Enter your barbershop name');
      return;
    }
    const cleanUsername = toDashFreeUsername(username);
    if (!cleanUsername || cleanUsername.length < 2) {
      setError('Shop username must be at least 2 letters or numbers');
      return;
    }
    if (usernameStatus.available === false) {
      setError(usernameStatus.message || 'Choose an available shop username');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid recovery email for PIN reset');
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError('PIN must be 4 digits');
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
        username: cleanUsername,
        email: email.trim().toLowerCase(),
        pin,
        confirmPin,
        currency: currency.trim() || '₦',
        includeStarterServices
      });
    } catch (err: any) {
      setError(err.message || 'Could not create shop');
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
            One master login for your entire shop. Add your barbers inside Shop after signing in.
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
              placeholder="e.g. Royal Cuts"
              value={shopName}
              onChange={e => handleShopNameChange(e.target.value)}
              autoFocus
            />
            <Input
              label="Currency"
              value="₦"
              disabled
              readOnly
            />
          </div>

          <div className="space-y-1">
            <Input
              label="Shop username (used to sign in)"
              placeholder="e.g. royalcuts"
              value={username}
              onChange={e => {
                setUsernameEdited(true);
                setUsername(toDashFreeUsername(e.target.value));
              }}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="username"
            />
            {username.trim() && (
              <p
                className={`text-xs font-medium ${
                  usernameStatus.checking
                    ? 'text-muted'
                    : usernameStatus.available
                    ? 'text-success-text'
                    : 'text-danger-text'
                }`}
              >
                {usernameStatus.checking
                  ? 'Checking availability...'
                  : usernameStatus.available
                  ? `✓ ${usernameStatus.message}`
                  : usernameStatus.message}
              </p>
            )}
          </div>

          <Input
            label="Recovery email (for Forgotten PIN)"
            type="email"
            placeholder="owner@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            autoComplete="email"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <div className="relative">
              <Input
                label="4-digit PIN"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                placeholder="••••"
                className="pr-10"
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPin(prev => !prev)}
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                className="absolute right-1 top-[30px] min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[var(--radius-sm)] text-muted hover:text-primary hover:bg-surface-hover"
              >
                {showPin ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </button>
            </div>
            <div className="relative">
              <Input
                label="Confirm PIN"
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
                className="absolute right-1 top-[30px] min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[var(--radius-sm)] text-muted hover:text-primary hover:bg-surface-hover"
              >
                {showConfirmPin ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </button>
            </div>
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
  const { trustedUser, login, resetPinWithCode, clearTrustedUser } = useAuth();
  const [authView, setAuthView] = useState<'signin' | 'create-shop'>('signin');
  const [mode, setMode] = useState<LoginMode>(trustedUser ? 'trusted' : 'username');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Forgot PIN state
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetInfo, setResetInfo] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newResetPin, setNewResetPin] = useState('');
  const [confirmResetPin, setConfirmResetPin] = useState('');
  const [showNewResetPin, setShowNewResetPin] = useState(false);
  const [showConfirmResetPin, setShowConfirmResetPin] = useState(false);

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
      triggerError('Enter your shop username first');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'trusted' && trustedUser) {
        await login({ userId: trustedUser.id, username: trustedUser.username, pin: enteredPin });
      } else {
        await login({
          username: username.trim().toLowerCase(),
          pin: enteredPin
        });
      }
    } catch (err: any) {
      triggerError(err.message || 'Wrong shop username or PIN');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    if (!resetIdentifier.trim()) {
      setError('Enter your shop username or recovery email');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.forgotPin(resetIdentifier.trim().toLowerCase());
      setResetInfo(res.message);
      if (res.devCode) setResetCode(res.devCode);
      setResetStep('verify');
    } catch (err: any) {
      setError(err.message || 'Could not send reset code');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    if (!resetCode.trim()) {
      setError('Enter the verification code sent to your email');
      return;
    }
    if (!/^\d{4}$/.test(newResetPin)) {
      setError('New PIN must be 4 digits');
      return;
    }
    if (newResetPin !== confirmResetPin) {
      setError('PINs do not match');
      return;
    }
    setSubmitting(true);
    try {
      await resetPinWithCode({
        identifier: resetIdentifier.trim().toLowerCase(),
        code: resetCode.trim(),
        newPin: newResetPin,
        confirmPin: confirmResetPin
      });
    } catch (err: any) {
      setError(err.message || 'Could not reset PIN');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-page text-primary flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border-subtle rounded-[var(--radius-lg)] shadow-[var(--elevation-raised)] p-6 space-y-5">
        <div className="text-center space-y-2">
          <BrandLogoMark className="w-11 h-11" />
          <h1 className="bc-title-lg text-primary">Barber&apos;s Club</h1>
          <p className="text-xs text-muted">
            {mode === 'forgot-pin'
              ? 'Reset your shop 4-digit PIN via recovery email'
              : mode === 'trusted' && trustedUser
              ? 'Enter your 4-digit PIN to continue'
              : 'Sign in with your shop username and 4-digit PIN'}
          </p>
        </div>

        {mode !== 'forgot-pin' && (
          <AuthModeTabs active="signin" onChange={next => next === 'create-shop' && setAuthView('create-shop')} />
        )}

        {error && <Alert variant="danger" message={error} />}

        {/* MODE 1: Returning Trusted Shop (PIN-only) */}
        {mode === 'trusted' && trustedUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-[var(--radius-md)] bg-page border border-border-subtle">
              <div className="w-10 h-10 rounded-[var(--radius-md)] bg-action-primary text-action-primary-text font-bold flex items-center justify-center shrink-0">
                {trustedUser.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-primary truncate">{trustedUser.name}</p>
                <p className="text-xs text-muted">@{trustedUser.username}</p>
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
                Use shop username
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetIdentifier(trustedUser.username || '');
                  setResetStep('request');
                  setResetInfo('');
                  setError('');
                  setMode('forgot-pin');
                }}
                className="min-h-[44px] px-2 font-semibold text-accent-text hover:underline"
              >
                Forgot PIN?
              </button>
            </div>
          </div>
        )}

        {/* MODE 2: Shop Username + 4-digit PIN */}
        {mode === 'username' && (
          <div className="space-y-4">
            <Input
              label="Shop username"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="e.g. royalcuts"
              value={username}
              onChange={e => {
                setUsername(e.target.value);
                if (error) setError('');
              }}
              autoFocus
            />

            <div>
              <span className="text-xs font-semibold text-secondary block mb-1 text-center">
                4-digit PIN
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
                  setResetIdentifier(username.trim().toLowerCase());
                  setResetStep('request');
                  setResetInfo('');
                  setError('');
                  setMode('forgot-pin');
                }}
                className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text hover:underline"
              >
                <KeyRound size={14} aria-hidden="true" />
                <span>Forgot PIN?</span>
              </button>
            </div>
          </div>
        )}

        {/* MODE 3: Forgot PIN / SMTP Recovery */}
        {mode === 'forgot-pin' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setError('');
                setMode(trustedUser ? 'trusted' : 'username');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-primary min-h-[36px]"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to sign in</span>
            </button>

            {resetStep === 'request' ? (
              <form onSubmit={handleRequestResetCode} className="space-y-3">
                <Input
                  label="Shop username or recovery email"
                  placeholder="e.g. royalcuts or owner@example.com"
                  value={resetIdentifier}
                  onChange={e => setResetIdentifier(e.target.value)}
                  autoFocus
                />
                <Button type="submit" variant="primary" className="w-full" loading={submitting}>
                  Send reset code
                </Button>
              </form>
            ) : (
              <form onSubmit={handleConfirmResetPin} className="space-y-3">
                {resetInfo && <Alert variant="info" message={resetInfo} />}
                <Input
                  label="6-digit verification code"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={resetCode}
                  onChange={e => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  autoFocus
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="relative">
                    <Input
                      label="New 4-digit PIN"
                      type={showNewResetPin ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="••••"
                      className="pr-10"
                      value={newResetPin}
                      onChange={e => setNewResetPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewResetPin(prev => !prev)}
                      aria-label={showNewResetPin ? 'Hide new PIN' : 'Show new PIN'}
                      className="absolute right-1 top-[30px] min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[var(--radius-sm)] text-muted hover:text-primary hover:bg-surface-hover"
                    >
                      {showNewResetPin ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                    </button>
                  </div>
                  <div className="relative">
                    <Input
                      label="Confirm PIN"
                      type={showConfirmResetPin ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="••••"
                      className="pr-10"
                      value={confirmResetPin}
                      onChange={e => setConfirmResetPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmResetPin(prev => !prev)}
                      aria-label={showConfirmResetPin ? 'Hide confirm PIN' : 'Show confirm PIN'}
                      className="absolute right-1 top-[30px] min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[var(--radius-sm)] text-muted hover:text-primary hover:bg-surface-hover"
                    >
                      {showConfirmResetPin ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" variant="primary" className="w-full" loading={submitting}>
                  Reset PIN &amp; sign in
                </Button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const FirstLoginPinSetupScreen: React.FC = () => {
  const { logout } = useAuth();
  return (
    <div className="min-h-screen bg-page text-primary flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border-subtle rounded-[var(--radius-lg)] p-6 text-center space-y-4">
        <Lock size={24} className="mx-auto text-accent-text" />
        <p className="text-sm text-secondary">Please sign in with your shop account.</p>
        <Button variant="secondary" onClick={logout} className="w-full">Back to sign in</Button>
      </div>
    </div>
  );
};

export const IdleLockScreen: React.FC<{ onOpenSwitchUser?: () => void }> = () => null;
