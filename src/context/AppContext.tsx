import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { StudentUser } from '../types/studora';

interface ToastMessage {
  id: number;
  type: 'info' | 'success' | 'error';
  text: string;
}

interface AppContextValue {
  user: StudentUser | null;
  authLoading: boolean;
  unreadNotifications: number;
  unreadMessages: number;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currentPath: string;
  navigate: (path: string) => void;
  apiFetch: <T = any>(url: string, options?: RequestInit) => Promise<T>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (payload: {
    email: string;
    password: string;
    fullName: string;
    username: string;
    school: string;
    classLevel: string;
    board: string;
    preferredLanguage: string;
  }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  showToast: (text: string, type?: 'info' | 'success' | 'error') => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StudentUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('studora_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && window.location.pathname === '/') {
      return '/explore';
    }
    return window.location.pathname || '/';
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Session token kept strictly in JS memory (never localStorage/sessionStorage)
  const bearerTokenRef = useRef<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('studora_theme', theme);
  }, [theme]);

  useEffect(() => {
    const handlePop = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const showToast = useCallback((text: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((path: string) => {
    if (path !== window.location.pathname) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const apiFetch = useCallback(async <T = any>(url: string, options: RequestInit = {}): Promise<T> => {
    const headers = new Headers(options.headers || {});
    headers.set('X-Requested-With', 'StudoraApp');
    if (bearerTokenRef.current) {
      headers.set('Authorization', `Bearer ${bearerTokenRef.current}`);
    } else if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      headers.set('Authorization', `Bearer ${idToken}`);
    }
    if (!(options.body instanceof FormData) && !headers.has('Content-Type') && options.body) {
      headers.set('Content-Type', 'application/json');
    }

    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data as T;
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{
        user: StudentUser | null;
        unreadNotifications: number;
        unreadMessages: number;
      }>('/api/auth/me');
      setUser(data.user);
      setUnreadNotifications(data.unreadNotifications ?? 0);
      setUnreadMessages(data.unreadMessages ?? 0);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser && !bearerTokenRef.current) {
        try {
          const idToken = await fbUser.getIdToken();
          bearerTokenRef.current = idToken;
        } catch {
          // ignore
        }
      }
      await refreshUser();
    });
    return () => unsub();
  }, [refreshUser]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const data = await apiFetch<{ token: string; user: StudentUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      bearerTokenRef.current = data.token;
      setUser(data.user);
      await refreshUser();
    },
    [apiFetch, refreshUser]
  );

  const registerWithEmail = useCallback(
    async (payload: {
      email: string;
      password: string;
      fullName: string;
      username: string;
      school: string;
      classLevel: string;
      board: string;
      preferredLanguage: string;
    }) => {
      const data = await apiFetch<{ token: string; user: StudentUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      bearerTokenRef.current = data.token;
      setUser(data.user);
      await refreshUser();
    },
    [apiFetch, refreshUser]
  );

  const loginWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await cred.user.getIdToken();
    bearerTokenRef.current = idToken;
    const data = await apiFetch<{ user: StudentUser }>('/api/auth/google', {
      method: 'POST',
    });
    setUser(data.user);
    await refreshUser();
  }, [apiFetch, refreshUser]);

  const logout = useCallback(async () => {
    bearerTokenRef.current = null;
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    setUser(null);
    setUnreadNotifications(0);
    setUnreadMessages(0);
    navigate('/');
  }, [apiFetch, navigate]);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        unreadNotifications,
        unreadMessages,
        theme,
        toggleTheme,
        currentPath,
        navigate,
        apiFetch,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        refreshUser,
        showToast,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
