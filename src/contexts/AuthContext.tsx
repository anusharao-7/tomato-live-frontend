import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authService } from '../services/api';
import {
  clearSession,
  getStoredToken,
  getStoredUser,
  storeSession,
} from '../services/client';
import { currentUserId } from '../services/api';
import type { AuthResponse, AuthUser, UserRole } from '../services/types';

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  userId: string | null;
  isAuthenticated: boolean;
  role: UserRole | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthResponse>;
  register: (name: string, email: string, password: string) => Promise<AuthResponse>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function normalizeUser(raw: AuthResponse | null | undefined): AuthUser | null {
  if (!raw) return null;
  if (raw.user) return raw.user;
  const body = raw as unknown as Record<string, unknown>;
  const nested = body['data'] as Record<string, unknown> | undefined;
  if (nested && typeof nested === 'object') {
    return nested as unknown as AuthUser;
  }
  return body as unknown as AuthUser;
}

function roleFrom(response: AuthResponse, email: string): UserRole {
  const user = normalizeUser(response);
  const roleRaw = user?.role ?? (user as Record<string, unknown> | null)?.['userRole'];
  if (typeof roleRaw === 'string' && roleRaw.length > 0) {
    const value = roleRaw.toUpperCase().replace('ROLE_', '');
    if (value === 'CUSTOMER' || value === 'RESTAURANT' || value === 'RIDER' || value === 'ADMIN') {
      return value;
    }
  }
  return 'CUSTOMER';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser<AuthUser>());
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    document.title = 'Tomato Live — Every order. Every rider. Live.';
  }, []);

  const persist = useCallback((response: AuthResponse, email: string) => {
    const resolvedUser =
      normalizeUser(response) ?? ({ id: '', email } as AuthUser);
    const resolvedRole = roleFrom(response, email);
    storeSession(response.token, { ...resolvedUser, email, role: resolvedRole });
    setToken(response.token);
    setUser({ ...resolvedUser, email, role: resolvedRole });
    return response;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);
      try {
        const response = await authService.login({ email, password });
        return persist(response, email);
      } finally {
        setIsLoading(false);
      }
    },
    [persist]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      setIsLoading(true);
      try {
        const response = await authService.register({ name, email, password });
        return persist(response, email);
      } finally {
        setIsLoading(false);
      }
    },
    [persist]
  );

  const logout = useCallback(() => {
    clearSession();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      userId: user?.id && user.id !== '' ? user.id : currentUserId(),
      isAuthenticated: Boolean(token),
      role: user?.role ?? null,
      isLoading,
      login,
      register,
      logout,
    }),
    [token, user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
