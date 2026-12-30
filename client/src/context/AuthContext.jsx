import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem('bms_admin_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('bms_admin_token') || '');
  const [user, setUser] = useState(readStoredUser);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!token) {
        if (active) setChecking(false);
        return;
      }
      try {
        const res = await axios.get('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (active) {
          setUser(res.data.user);
          localStorage.setItem('bms_admin_user', JSON.stringify(res.data.user));
        }
      } catch {
        if (active) {
          setToken('');
          setUser(null);
          localStorage.removeItem('bms_admin_token');
          localStorage.removeItem('bms_admin_user');
        }
      } finally {
        if (active) setChecking(false);
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [token]);

  async function login(email, password) {
    const res = await axios.post('/api/auth/login', { email, password });
    const { token: newToken, user: newUser } = res.data;
    localStorage.setItem('bms_admin_token', newToken);
    localStorage.setItem('bms_admin_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    return newUser;
  }

  function logout() {
    localStorage.removeItem('bms_admin_token');
    localStorage.removeItem('bms_admin_user');
    setToken('');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ token, user, checking, isAuthenticated: Boolean(token), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
