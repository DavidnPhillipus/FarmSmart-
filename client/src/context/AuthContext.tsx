import React, { createContext, useState, useEffect, type PropsWithChildren } from 'react';

export type UserRole = 'FARMER' | 'BUYER' | 'ADMIN';

interface AuthContextType {
  token: string | null;
  role: UserRole | null;
  name: string | null;
  userId: number | null;
  login: (token: string, role: string, name: string, userId?: number) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  token: null,
  role: null,
  name: null,
  userId: null,
  login: () => {},
  logout: () => {},
});

export function homePathForRole(role: string | null | undefined): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'FARMER') return '/dashboard';
  if (role === 'BUYER') return '/buyer-dashboard';
  return '/login';
}

export const AuthProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [role, setRole] = useState<UserRole | null>(localStorage.getItem('role') as UserRole | null);
  const [name, setName] = useState<string | null>(localStorage.getItem('name'));
  const [userId, setUserId] = useState<number | null>(() => {
    const stored = localStorage.getItem('userId');
    return stored ? Number(stored) : null;
  });

  const login = (newToken: string, newRole: string, newName: string, newUserId?: number) => {
    setToken(newToken);
    setRole(newRole as UserRole);
    setName(newName);
    localStorage.setItem('token', newToken);
    localStorage.setItem('role', newRole);
    localStorage.setItem('name', newName);
    if (typeof newUserId === 'number') {
      setUserId(newUserId);
      localStorage.setItem('userId', String(newUserId));
    }
  };

  const logout = () => {
    setToken(null);
    setRole(null);
    setName(null);
    setUserId(null);
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('name');
    localStorage.removeItem('userId');
  };

  useEffect(() => {
    if (token) {
      fetchUser();
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setRole(data.role);
        setName(data.name);
        if (data.id) {
          setUserId(data.id);
          localStorage.setItem('userId', String(data.id));
        }
        localStorage.setItem('role', data.role);
        localStorage.setItem('name', data.name);
      } else {
        logout();
      }
    } catch {
      logout();
    }
  };

  return (
    <AuthContext.Provider value={{ token, role, name, userId, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
