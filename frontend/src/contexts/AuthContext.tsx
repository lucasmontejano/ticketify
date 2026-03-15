'use client';

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { getFingerprint } from '@/lib/fingerprint';
import { registerServiceWorker } from '@/lib/register-sw';

interface User {
  id: string;
  name: string;
  email: string;
  cpf?: string;
  role: 'BUYER' | 'ORGANIZER' | 'ADMIN';
  email_verified: boolean;
  phone_number?: string;
  phone_verified: boolean;
  trust_score: number;
  totp_enabled: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isVerified: boolean;
  login: (token: string, user: User) => void;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Hydrate auth state from localStorage after mount (avoids SSR mismatch)
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken && !isTokenExpired(savedToken)) {
      setToken(savedToken);
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        try { setUser(JSON.parse(savedUser)); } catch { localStorage.removeItem('user'); }
      }
    } else if (savedToken) {
      clearAuth();
    }
    setIsLoading(false);
    getFingerprint();
    registerServiceWorker();
  }, []);

  // Auto-logout when token expires while tab is open
  useEffect(() => {
    if (!token) return;
    const remaining = (() => {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.exp * 1000 - Date.now();
      } catch { return 0; }
    })();
    if (remaining <= 0) {
      setToken(null);
      setUser(null);
      clearAuth();
      return;
    }
    const timer = setTimeout(() => {
      setToken(null);
      setUser(null);
      clearAuth();
    }, remaining);
    return () => clearTimeout(timer);
  }, [token]);

  const login = useCallback((newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
  }, []);

  const updateUser = useCallback((newUser: User) => {
    setUser(newUser);
    localStorage.setItem('user', JSON.stringify(newUser));
  }, []);

  const logout = useCallback(async () => {
    if (token) {
      try {
        await fetch(`${API_URL}/v1/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      } catch {
        // Logout even if API call fails
      }
    }
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }, [token]);

  const isVerified = !!(user?.email_verified && user?.phone_verified);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, isVerified, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
}
