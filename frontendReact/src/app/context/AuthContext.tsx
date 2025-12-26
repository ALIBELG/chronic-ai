import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiCall, API_ENDPOINTS, API_BASE_URL } from '../../config/api';

export type UserRole = 'patient' | 'doctor' | 'admin' | null;

interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Charger l'utilisateur depuis le localStorage au démarrage
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('access_token');
      if (token) {
        try {
          const profileResponse = await apiCall(API_ENDPOINTS.AUTH.PROFILE);
          const response = await profileResponse.json();
          setUser({
            id: response.id,
            email: response.email,
            name: response.username || `${response.first_name} ${response.last_name}`,
            role: response.user_type
          });
        } catch (error) {
          console.error('Failed to load user:', error);
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
        }
      }
      setLoading(false);
    };

    loadUser();
  }, []);

  const login = async (email: string, password: string, role: UserRole) => {
    try {
      // All roles (including admin) use Django API authorization

      // Normal authentication via Django API
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH.LOGIN}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: email, // Django utilise username pour l'email
          password
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Login failed');
      }

      const data = await response.json();

      // Sauvegarder les tokens
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('refresh_token', data.refresh);

      // Récupérer les infos de l'utilisateur
      const profileResponse = await apiCall(API_ENDPOINTS.AUTH.PROFILE);
      const userResponse = await profileResponse.json();

      console.log('User data from API:', userResponse); // Debug log

      setUser({
        id: userResponse.id,
        email: userResponse.email,
        name: userResponse.username || `${userResponse.first_name} ${userResponse.last_name}`,
        role: userResponse.user_type
      });

      console.log('User set in context:', { // Debug log
        id: userResponse.id,
        email: userResponse.email,
        name: userResponse.username,
        role: userResponse.user_type
      });
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
