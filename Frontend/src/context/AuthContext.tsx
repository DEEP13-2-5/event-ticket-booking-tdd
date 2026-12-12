import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, isAuthUser } from '../lib/api';
import type { User } from '../types';

const TOKEN_KEY = 'token';
const USER_KEY = 'user';

interface Session {
  token: string | null;
  user: User | null;
}

interface AuthContextValue {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): Session {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    const parsed = rawUser ? (JSON.parse(rawUser) as unknown) : null;
    if (token && isAuthUser(parsed)) return { token, user: parsed };
    if (token || rawUser) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  } catch {
    // Storage can be blocked in private browsing modes; fall back to memory.
  }
  return { token: null, user: null };
}

function writeSession(session: Session): void {
  try {
    if (session.token && session.user) {
      localStorage.setItem(TOKEN_KEY, session.token);
      localStorage.setItem(USER_KEY, JSON.stringify(session.user));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  } catch {
    // Keep the in-memory session even if persistence is unavailable.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(readSession);

  const logout = useCallback(() => {
    writeSession({ token: null, user: null });
    setSession({ token: null, user: null });
  }, []);

  const establishSession = useCallback((next: Session) => {
    writeSession(next);
    setSession(next);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await api.login({ email, password });
      establishSession(result);
      return result.user;
    },
    [establishSession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const result = await api.register({ name, email, password });
      establishSession(result);
      return result.user;
    },
    [establishSession],
  );

  useEffect(() => {
    const handleExpired = () => logout();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === TOKEN_KEY || event.key === USER_KEY) {
        setSession(readSession());
      }
    };
    window.addEventListener('rang:auth-expired', handleExpired);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('rang:auth-expired', handleExpired);
      window.removeEventListener('storage', handleStorage);
    };
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token: session.token,
      user: session.user,
      isAuthenticated: Boolean(session.token && session.user),
      isAdmin: session.user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
