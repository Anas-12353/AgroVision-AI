"use client";
import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { notifications } from "@mantine/notifications";
import {
  AuthUser,
  login as apiLogin,
  register as apiRegister,
  fetchMe,
  logout as apiLogout,
  getToken,
  getUser,
  isLoggedIn,
  clearAuth,
} from "@/lib/auth";

interface AuthContextValue {
  user:         AuthUser | null;
  token:        string | null;
  isLoading:    boolean;
  isAuthenticated: boolean;
  login:        (email: string, password: string, remember?: boolean) => Promise<void>;
  register:     (name: string, email: string, password: string) => Promise<void>;
  logout:       () => void;
  checkAuth:    () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,      setUser]      = useState<AuthUser | null>(null);
  const [token,     setToken]     = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session on mount
  const checkAuth = useCallback(async () => {
    setIsLoading(true);
    try {
      if (!isLoggedIn()) {
        clearAuth();
        setUser(null);
        setToken(null);
        return;
      }
      const t = getToken()!;
      setToken(t);
      // Try to get fresh user data; fall back to cached
      try {
        const freshUser = await fetchMe();
        setUser(freshUser);
      } catch {
        const cached = getUser();
        if (cached) setUser(cached);
        else {
          clearAuth();
          setUser(null);
          setToken(null);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();

    // Auto-logout when token expires — poll every minute
    const interval = setInterval(() => {
      if (token && !isLoggedIn()) {
        clearAuth();
        setUser(null);
        setToken(null);
        notifications.show({
          title:   "Session expired",
          message: "Please log in again to continue.",
          color:   "orange",
        });
      }
    }, 60_000);

    return () => clearInterval(interval);
  }, [checkAuth, token]);

  const login = async (email: string, password: string, remember = false) => {
    const data = await apiLogin(email, password, remember);
    setToken(data.token);
    setUser(data.user);
  };

  const register = async (name: string, email: string, password: string) => {
    const data = await apiRegister(name, email, password);
    setToken(data.token);
    setUser(data.user);
  };

  const logout = () => {
    clearAuth();
    setUser(null);
    setToken(null);
    notifications.show({
      title:   "Logged out",
      message: "You have been logged out successfully.",
      color:   "green",
    });
    if (typeof window !== "undefined") window.location.href = "/login";
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user && !!token,
        login,
        register,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
