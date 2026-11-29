import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  isBarber: boolean;
  login: (pinOrUserId: { pin?: string; userId?: string; email?: string }) => Promise<void>;
  logout: () => void;
  switchUser: (userId: string, pin?: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const initAuth = async () => {
    const token = localStorage.getItem('barbers_club_token');
    if (!token) {
      // Default to Emmanuel (Owner) or Anthony for instant usability on first load
      try {
        const { users } = await api.getUsers();
        if (users && users.length > 0) {
          const defaultUser = users.find(u => u.role === 'admin') || users[0];
          const res = await api.login({ userId: defaultUser.id, pin: defaultUser.pin || '0000' });
          localStorage.setItem('barbers_club_token', res.token);
          setUser(res.user);
        }
      } catch (err) {
        console.error('Initial auto-login error:', err);
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const { user } = await api.getMe();
      setUser(user);
    } catch (err) {
      console.warn('Session invalid, clearing token');
      localStorage.removeItem('barbers_club_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initAuth();
  }, []);

  const login = async (payload: { pin?: string; userId?: string; email?: string }) => {
    setLoading(true);
    try {
      const { token, user } = await api.login(payload);
      localStorage.setItem('barbers_club_token', token);
      setUser(user);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('barbers_club_token');
    setUser(null);
  };

  const switchUser = async (userId: string, pin?: string) => {
    setLoading(true);
    try {
      const { token, user } = await api.login({ userId, pin });
      localStorage.setItem('barbers_club_token', token);
      setUser(user);
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    try {
      const { user } = await api.getMe();
      setUser(user);
    } catch (err) {
      console.error('Refresh user failed:', err);
    }
  };

  const isAdmin = user?.role === 'admin';
  const isBarber = user?.role === 'barber';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin,
        isBarber,
        login,
        logout,
        switchUser,
        refreshUser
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
