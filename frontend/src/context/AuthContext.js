import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { SESSION_TIMEOUT_MS } from '../utils/constants';
import { CURRENT_USER } from '../data/sampleData';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [twoFactorSession, setTwoFactorSession] = useState(null);
  const activityTimer = useRef(null);
  const lastActivity = useRef(Date.now());

  // Load persisted session
  useEffect(() => {
    const savedToken = sessionStorage.getItem('auth_token');
    const savedUser = sessionStorage.getItem('auth_user');
    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch {
        sessionStorage.clear();
      }
    }
    setLoading(false);
  }, []);

  // Activity tracking for auto-logout
  useEffect(() => {
    if (!user) return;

    const resetTimer = () => {
      lastActivity.current = Date.now();
      if (activityTimer.current) clearTimeout(activityTimer.current);
      activityTimer.current = setTimeout(() => {
        logout('session_timeout');
      }, SESSION_TIMEOUT_MS);
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach((e) => window.addEventListener(e, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimer));
      if (activityTimer.current) clearTimeout(activityTimer.current);
    };
  }, [user]);

  const login = useCallback(async (email, password) => {
    // Demo mode: accept any credentials, bypass real API
    if (process.env.REACT_APP_DEMO_MODE === 'true' || !process.env.REACT_APP_API_URL) {
      const demoToken = 'demo_token_' + Date.now();
      const demoUser = { ...CURRENT_USER, email };
      setToken(demoToken);
      setUser(demoUser);
      sessionStorage.setItem('auth_token', demoToken);
      sessionStorage.setItem('auth_user', JSON.stringify(demoUser));
      return { success: true };
    }

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Login failed');

    if (data.requiresTwoFactor) {
      setRequiresTwoFactor(true);
      setTwoFactorSession(data.sessionId);
      return { requiresTwoFactor: true, message: data.message };
    }

    persistSession(data.token, data.user);
    return { success: true };
  }, []);

  const verifyTwoFactor = useCallback(async (otp) => {
    const response = await fetch('/api/auth/verify-2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: twoFactorSession, otp }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Verification failed');

    persistSession(data.token, data.user);
    setRequiresTwoFactor(false);
    setTwoFactorSession(null);
    return { success: true };
  }, [twoFactorSession]);

  const logout = useCallback((reason = 'manual') => {
    if (reason === 'session_timeout') {
      sessionStorage.setItem('logout_reason', 'timeout');
    }
    setUser(null);
    setToken(null);
    setRequiresTwoFactor(false);
    setTwoFactorSession(null);
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_user');
    if (activityTimer.current) clearTimeout(activityTimer.current);
  }, []);

  function persistSession(tok, usr) {
    setToken(tok);
    setUser(usr);
    sessionStorage.setItem('auth_token', tok);
    sessionStorage.setItem('auth_user', JSON.stringify(usr));
  }

  const isAuthorized = useCallback((...roles) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return roles.includes(user.role);
  }, [user]);

  return (
    <AuthContext.Provider value={{
      user, token, loading, requiresTwoFactor, twoFactorSession,
      login, verifyTwoFactor, logout, isAuthorized,
      isAuthenticated: !!user,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
