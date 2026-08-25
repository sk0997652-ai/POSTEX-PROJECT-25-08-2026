import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from '../types.js';
import { api } from '../services/api.js';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (identifier: string, pass: string) => Promise<any>;
  loginChallenge: (identifier: string, pass: string) => Promise<any>;
  verifyLoginOtp: (challengeId: string, otp: string) => Promise<User>;
  setSession: (token: string, user: User) => void;
  initializeAdmin: (data: {
    name: string;
    email: string;
    username: string;
    login_id?: string;
    password: string;
    phone?: string;
    mobile?: string;
    employee_id?: string;
    designation?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  updateUserData: (updated: User) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('postex_token'));
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    try {
      const storedToken = localStorage.getItem('postex_token');
      if (!storedToken) {
        setUser(null);
        setLoading(false);
        return;
      }
      const data = await api.getMe();
      setUser(data.user);
    } catch (err) {
      console.warn('Session verification failed, clearing auth:', err);
      localStorage.removeItem('postex_token');
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const setSession = (newToken: string, newUser: User) => {
    localStorage.setItem('postex_token', newToken);
    setToken(newToken);
    setUser(newUser);
  };

  const loginChallenge = async (identifier: string, pass: string) => {
    return await api.loginChallenge(identifier, pass);
  };

  const verifyLoginOtp = async (challengeId: string, otp: string): Promise<User> => {
    const res = await api.verifyLoginOtp(challengeId, otp);
    setSession(res.token, res.user);
    return res.user;
  };

  const login = async (identifier: string, pass: string) => {
    const res = await api.login(identifier, pass);
    if (res.token && res.user) {
      setSession(res.token, res.user);
    }
    return res;
  };

  const initializeAdmin = async (data: {
    name: string;
    email: string;
    username: string;
    login_id?: string;
    password: string;
    phone?: string;
    mobile?: string;
    employee_id?: string;
    designation?: string;
  }) => {
    const res = await api.initializeAdmin(data);
    setSession(res.token, res.user);
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch (e) {
      console.warn('Logout API error:', e);
    } finally {
      localStorage.removeItem('postex_token');
      setToken(null);
      setUser(null);
    }
  };

  const updateUserData = (updated: User) => {
    setUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        loginChallenge,
        verifyLoginOtp,
        setSession,
        initializeAdmin,
        logout,
        updateUserData,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
