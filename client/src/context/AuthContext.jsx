import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const [company, setCompany] = useState(() => {
    const stored = localStorage.getItem('company');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(true);

  const saveAuth = useCallback((data) => {
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    localStorage.setItem('user', JSON.stringify(data.user));
    localStorage.setItem('company', JSON.stringify(data.company));
    setUser(data.user);
    setCompany(data.company);
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem('company');
    setUser(null);
    setCompany(null);
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    saveAuth(data.data);
    return data.data;
  }, [saveAuth]);

  const register = useCallback(async (userData) => {
    const { data } = await authAPI.register(userData);
    saveAuth(data.data);
    return data.data;
  }, [saveAuth]);

  const logout = useCallback(async () => {
    try { await authAPI.logout(); } catch {}
    clearAuth();
  }, [clearAuth]);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        try {
          const { data } = await authAPI.getProfile();
          setUser(data.data);
          localStorage.setItem('user', JSON.stringify(data.data));
        } catch {
          clearAuth();
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, [clearAuth]);

  return (
    <AuthContext.Provider value={{ user, company, loading, login, register, logout, setUser, setCompany }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
