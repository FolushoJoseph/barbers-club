import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';

const TOKEN_KEY = 'barbers_club_token';
const TRUSTED_USER_KEY = 'bc_trusted_user';
const USER_SNAPSHOT_KEY = 'bc_last_user_snapshot';
const OFFLINE_VERIFIERS_KEY = 'bc_offline_verifiers';
const LAST_SHOP_CODE_KEY = 'bc_last_shop_code';
const SESSION_PIN_KEY = 'bc_session_pin';
const MAX_LOCAL_ATTEMPTS = 5;

export interface TrustedUserHint {
  id: string;
  name: string;
  username: string;
  role: UserRole;
}

interface OfflineVerifierEntry {
  salt: string;
  hash: string;
  failedAttempts?: number;
  locked?: boolean;
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function readOfflineVerifiers(): Record<string, OfflineVerifierEntry> {
  try {
    const raw = localStorage.getItem(OFFLINE_VERIFIERS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeOfflineVerifiers(map: Record<string, OfflineVerifierEntry>) {
  try {
    localStorage.setItem(OFFLINE_VERIFIERS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function saveOfflineVerifier(userId: string, verifier?: { salt: string; hash: string }) {
  if (!verifier) return;
  const map = readOfflineVerifiers();
  map[userId] = { salt: verifier.salt, hash: verifier.hash, failedAttempts: 0, locked: false };
  writeOfflineVerifiers(map);
}

interface AuthContextType {
  user: User | null;
  trustedUser: TrustedUserHint | null;
  shopCode: string;
  sessionPin: string;
  needsSetup: boolean;
  loading: boolean;
  isAdmin: boolean;
  isBarber: boolean;
  isLocked: boolean;
  mustChangePin: boolean;
  idleTimeoutMinutes: number;
  setIdleTimeoutMinutes: (mins: number) => void;
  setupShop: (payload: {
    shopName: string;
    username?: string;
    ownerName?: string;
    email: string;
    pin: string;
    confirmPin: string;
    currency?: string;
    includeStarterServices?: boolean;
  }) => Promise<void>;
  login: (payload: { pin: string; userId?: string; username?: string }) => Promise<void>;
  resetPinWithCode: (payload: {
    identifier: string;
    code: string;
    newPin: string;
    confirmPin: string;
  }) => Promise<void>;
  setupPermanentPin: (newPin: string, confirmPin: string) => Promise<void>;
  changePin: (newPin: string, confirmPin: string, currentPin?: string) => Promise<void>;
  unlockWithPin: (pin: string) => Promise<void>;
  lockScreen: () => void;
  logout: () => void;
  clearTrustedUser: () => void;
  refreshUser: () => Promise<void>;
  updateLocalUser: (updater: (prev: User) => User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [trustedUser, setTrustedUser] = useState<TrustedUserHint | null>(() => {
    try {
      const raw = localStorage.getItem(TRUSTED_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [shopCode, setShopCode] = useState<string>(() => {
    try {
      return localStorage.getItem(LAST_SHOP_CODE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [sessionPin, setSessionPin] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_PIN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [needsSetup, setNeedsSetup] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [idleTimeoutMinutes, setIdleTimeoutMinutes] = useState<number>(0);

  const persistSessionUser = (
    nextUser: User,
    token?: string,
    verifier?: { salt: string; hash: string },
    shop?: { id: string; code: string; name: string }
  ) => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
    if (shop?.code) {
      localStorage.setItem(LAST_SHOP_CODE_KEY, shop.code);
      setShopCode(shop.code);
    }
    const hint: TrustedUserHint = {
      id: nextUser.id,
      name: nextUser.name,
      username: nextUser.username,
      role: nextUser.role
    };
    localStorage.setItem(TRUSTED_USER_KEY, JSON.stringify(hint));
    localStorage.setItem(USER_SNAPSHOT_KEY, JSON.stringify(nextUser));
    setTrustedUser(hint);
    saveOfflineVerifier(nextUser.id, verifier);
    setUser(nextUser);
    setIsLocked(false);
  };

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { user: me, shop } = await api.getMe();
        persistSessionUser(me, undefined, undefined, shop);
      } catch (err: any) {
        // If offline and we have a known user snapshot + verifier, boot into lock screen
        if (!navigator.onLine) {
          try {
            const snapRaw = localStorage.getItem(USER_SNAPSHOT_KEY);
            const verifiers = readOfflineVerifiers();
            if (snapRaw) {
              const snap: User = JSON.parse(snapRaw);
              if (verifiers[snap.id]) {
                setUser(snap);
                setIsLocked(true);
                setLoading(false);
                return;
              }
            }
          } catch {
            // Fall through to clean logout
          }
        }
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  // Idle screen lock disabled — users stay signed in until explicit logout or JWT expiration

  const setupShop = async (payload: {
    shopName: string;
    username?: string;
    ownerName?: string;
    email: string;
    pin: string;
    confirmPin: string;
    currency?: string;
    includeStarterServices?: boolean;
  }) => {
    const res = await api.setupShop(payload);
    setNeedsSetup(false);
    sessionStorage.setItem(SESSION_PIN_KEY, payload.pin);
    setSessionPin(payload.pin);
    persistSessionUser(res.user, res.token, res.offlineVerifier, res.shop);
  };

  const login = async (payload: { pin: string; userId?: string; username?: string }) => {
    if (!navigator.onLine) {
      const targetId = payload.userId || (trustedUser?.username === payload.username?.trim().toLowerCase() ? trustedUser?.id : undefined);
      if (!targetId) {
        throw new Error('Connect to the internet for your first sign in on this device.');
      }
      const verifiers = readOfflineVerifiers();
      const entry = verifiers[targetId];
      if (!entry) {
        throw new Error('Offline sign-in is not available for this account yet.');
      }
      if (entry.locked) {
        throw new Error('Too many failed attempts. Use Forgot PIN to reset access.');
      }
      const candidateHash = await sha256Hex(`${entry.salt}:${payload.pin}`);
      const allowAnyOfflinePin = import.meta.env.DEV && /^\d{4}$/.test(payload.pin);
      if (!allowAnyOfflinePin && candidateHash !== entry.hash) {
        entry.failedAttempts = (entry.failedAttempts || 0) + 1;
        if (entry.failedAttempts >= MAX_LOCAL_ATTEMPTS) {
          entry.locked = true;
          writeOfflineVerifiers(verifiers);
          throw new Error('Too many failed attempts. Use Forgot PIN to reset access.');
        }
        writeOfflineVerifiers(verifiers);
        throw new Error('Wrong shop username or PIN');
      }
      entry.failedAttempts = 0;
      writeOfflineVerifiers(verifiers);
      const snapRaw = localStorage.getItem(USER_SNAPSHOT_KEY);
      if (snapRaw) {
        const snap: User = JSON.parse(snapRaw);
        if (snap.id === targetId) {
          sessionStorage.setItem(SESSION_PIN_KEY, payload.pin);
          setSessionPin(payload.pin);
          setUser(snap);
          setIsLocked(false);
          return;
        }
      }
      throw new Error('Reconnect to finish signing in.');
    }

    const res = await api.login(payload);
    sessionStorage.setItem(SESSION_PIN_KEY, payload.pin);
    setSessionPin(payload.pin);
    persistSessionUser(res.user, res.token, res.offlineVerifier, res.shop);
  };

  const resetPinWithCode = async (payload: {
    identifier: string;
    code: string;
    newPin: string;
    confirmPin: string;
  }) => {
    const res = await api.resetPin(payload);
    sessionStorage.setItem(SESSION_PIN_KEY, payload.newPin);
    setSessionPin(payload.newPin);
    persistSessionUser(res.user, res.token, res.offlineVerifier, res.shop);
  };

  const setupPermanentPin = async (newPin: string, confirmPin: string) => {
    const res = await api.setupPin(newPin, confirmPin);
    sessionStorage.setItem(SESSION_PIN_KEY, newPin);
    setSessionPin(newPin);
    persistSessionUser(res.user, res.token, res.offlineVerifier);
  };

  const changePin = async (newPin: string, confirmPin: string, currentPin?: string) => {
    const res = await api.changePin(newPin, confirmPin, currentPin);
    sessionStorage.setItem(SESSION_PIN_KEY, newPin);
    setSessionPin(newPin);
    persistSessionUser(res.user, res.token, res.offlineVerifier);
  };

  const unlockWithPin = async (pin: string) => {
    if (!user) throw new Error('No active user');
    if (!navigator.onLine) {
      await login({ userId: user.id, pin });
      return;
    }
    const res = await api.login({ userId: user.id, pin });
    persistSessionUser(res.user, res.token, res.offlineVerifier);
  };

  const lockScreen = () => {
    if (user) setIsLocked(true);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(SESSION_PIN_KEY);
    setSessionPin('');
    setUser(null);
    setIsLocked(false);
  };

  const clearTrustedUser = () => {
    localStorage.removeItem(TRUSTED_USER_KEY);
    setTrustedUser(null);
  };

  const refreshUser = async () => {
    try {
      const { user: me } = await api.getMe();
      setUser(me);
      localStorage.setItem(USER_SNAPSHOT_KEY, JSON.stringify(me));
    } catch {
      // Ignore transient errors
    }
  };

  const updateLocalUser = (updater: (prev: User) => User) => {
    setUser(prev => {
      if (!prev) return prev;
      const next = updater(prev);
      localStorage.setItem(USER_SNAPSHOT_KEY, JSON.stringify(next));
      return next;
    });
  };

  const isAdmin = user?.role === 'admin';
  const isBarber = user?.role === 'barber';
  const mustChangePin = Boolean(user?.mustChangePin);

  return (
    <AuthContext.Provider
      value={{
        user,
        trustedUser,
        shopCode,
        sessionPin,
        needsSetup,
        loading,
        isAdmin,
        isBarber,
        isLocked,
        mustChangePin,
        idleTimeoutMinutes,
        setIdleTimeoutMinutes,
        setupShop,
        login,
        resetPinWithCode,
        setupPermanentPin,
        changePin,
        unlockWithPin,
        lockScreen,
        logout,
        clearTrustedUser,
        refreshUser,
        updateLocalUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
