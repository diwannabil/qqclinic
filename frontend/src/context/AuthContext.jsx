import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { api, getStoredUser, getToken, setStoredUser, setToken, clearAuth, roleHome } from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => !!getToken());
  const [authError, setAuthError] = useState(null);

  const refreshMe = useCallback(async () => {
    if (!getToken()) { setUser(null); setLoading(false); return null; }
    try {
      const res = await api.get("/auth/me");
      const u = res.data.user;
      setUser(u);
      setStoredUser(u);
      return u;
    } catch (e) {
      clearAuth();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refreshMe(); }, [refreshMe]);

  useEffect(() => {
    function onUnauthorized(e) {
      clearAuth();
      setUser(null);
      setAuthError(e.detail?.message || "Sesi Anda telah berakhir. Silakan login kembali.");
    }
    window.addEventListener("qqclinic:unauthorized", onUnauthorized);
    return () => window.removeEventListener("qqclinic:unauthorized", onUnauthorized);
  }, []);

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password }, { auth: false });
    const { token, user: u } = res.data;
    setToken(token);
    setStoredUser(u);
    setUser(u);
    setAuthError(null);
    return u;
  };

  const register = async (payload) => {
    const res = await api.post("/auth/register", payload, { auth: false });
    const { token, user: u } = res.data;
    setToken(token);
    setStoredUser(u);
    setUser(u);
    setAuthError(null);
    return u;
  };

  const logout = async ({ silent = false } = {}) => {
    try { if (!silent && getToken()) await api.post("/auth/logout"); } catch { /* ignore */ }
    clearAuth();
    setUser(null);
  };

  const value = useMemo(() => ({
    user,
    loading,
    authError,
    isAuthenticated: !!user,
    role: user?.role || null,
    login,
    register,
    logout,
    refreshMe,
    clearAuthError: () => setAuthError(null),
    homePath: roleHome(user?.role),
  }), [user, loading, authError, refreshMe]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
