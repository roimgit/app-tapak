"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export interface AuthUser {
  email: string;
  name?: string;
  role?: string;
  type?: string;
  verified?: boolean;
  phone?: string | null;
  preferredLanguage?: "ID" | "KOR" | "ENG" | null;
  hasActiveSubscription?: boolean;
  activePackage?: string | null;
  quotaTotal?: number;
  quotaUsed?: number;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  authLoginSeq: number;
  login: (user: AuthUser, rememberDevice?: boolean) => void;
  updateUser: (partial: Partial<AuthUser>) => void;
  logout: () => void;
  checkAuth: () => boolean;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  user: null,
  authLoginSeq: 0,
  login: () => {},
  updateUser: () => {},
  logout: () => {},
  checkAuth: () => false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoginSeq, setAuthLoginSeq] = useState(0);

  useEffect(() => {
    // 1. Verifikasi sesi server via cookie HttpOnly tertandatangani (/api/auth/me)
    fetch("/api/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.user) {
          const isRemembered =
            typeof window !== "undefined" &&
            localStorage.getItem("tapak_remember_device") === "true";
          setUser(data.user);
          setIsAuthenticated(true);
          try {
            sessionStorage.setItem("tapak_owner_session", JSON.stringify(data.user));
            if (isRemembered) {
              localStorage.setItem("tapak_owner_session", JSON.stringify(data.user));
            }
          } catch {
            // ignore
          }

          if (typeof window !== "undefined" && window.location.search.includes("auth=")) {
            const search = window.location.search;
            if (search.includes("auth=google_success") || search.includes("auth=kakao_success")) {
              setAuthLoginSeq((prev) => prev + 1);
            }
            window.history.replaceState({}, "", window.location.pathname);
          }
        } else {
          sessionStorage.removeItem("tapak_owner_session");
          localStorage.removeItem("tapak_owner_session");
          setUser(null);
          setIsAuthenticated(false);
        }
      })
      .catch(() => {
        // ignore
      });

    // 2. Hapus penyimpanan lokal saat tab ditutup jika TIDAK memilih remember device
    const handleUnload = () => {
      try {
        const isRemembered = localStorage.getItem("tapak_remember_device") === "true";
        if (!isRemembered) {
          sessionStorage.removeItem("tapak_owner_session");
        }
      } catch {
        // ignore
      }
    };

    window.addEventListener("beforeunload", handleUnload);
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, []);

  const login = (userData: AuthUser, rememberDevice = false) => {
    setUser(userData);
    setIsAuthenticated(true);
    setAuthLoginSeq((prev) => prev + 1);
    try {
      sessionStorage.setItem("tapak_owner_session", JSON.stringify(userData));
      if (rememberDevice) {
        localStorage.setItem("tapak_owner_session", JSON.stringify(userData));
        localStorage.setItem("tapak_remember_device", "true");
      } else {
        localStorage.removeItem("tapak_owner_session");
        localStorage.removeItem("tapak_remember_device");
      }
    } catch {
      // ignore
    }
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    try {
      sessionStorage.removeItem("tapak_owner_session");
      localStorage.removeItem("tapak_owner_session");
      localStorage.removeItem("tapak_remember_device");
      fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => {});
    } catch {
      // ignore
    }
  };

  const checkAuth = (): boolean => {
    try {
      const isRemembered = typeof window !== "undefined" && localStorage.getItem("tapak_remember_device") === "true";
      let rawSession = sessionStorage.getItem("tapak_owner_session");
      if (!rawSession && isRemembered) {
        rawSession = localStorage.getItem("tapak_owner_session");
        if (rawSession) {
          sessionStorage.setItem("tapak_owner_session", rawSession);
        }
      }
      if (rawSession) {
        const parsed = JSON.parse(rawSession);
        if (parsed && parsed.email) {
          setIsAuthenticated(true);
          setUser(parsed);
          return true;
        }
      }
    } catch {
      // ignore
    }
    return isAuthenticated;
  };

  const updateUser = (partial: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const nextUser = { ...prev, ...partial };
      try {
        sessionStorage.setItem("tapak_owner_session", JSON.stringify(nextUser));
        if (localStorage.getItem("tapak_remember_device") === "true") {
          localStorage.setItem("tapak_owner_session", JSON.stringify(nextUser));
        }
      } catch {
        // ignore
      }
      return nextUser;
    });
  };

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, user, authLoginSeq, login, updateUser, logout, checkAuth }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
