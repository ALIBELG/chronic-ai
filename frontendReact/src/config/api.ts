// Configuration de l'API
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

// Endpoints de l'API
export const API_ENDPOINTS = {
  // Authentication
  AUTH: {
    REGISTER: '/auth/register/',
    LOGIN: '/auth/login/',
    REFRESH: '/auth/token/refresh/',
    VERIFY: '/auth/token/verify/',
    PROFILE: '/auth/profile/',
  },

  // Patients
  PATIENTS: {
    LIST: '/patients/',
    ME: '/patients/me/',
    DETAIL: (id) => `/patients/${id}/`,
  },

  // Doctors
  DOCTORS: {
    LIST: '/doctors/',
    ME: '/doctors/me/',
    DETAIL: (id) => `/doctors/${id}/`,
  },

  // Glucose Measures
  GLUCOSE: {
    LIST: '/glucose-measures/',
    CREATE: '/glucose-measures/',
    LATEST: '/glucose-measures/latest/',
    STATISTICS: '/glucose-measures/statistics/',
    DETAIL: (id) => `/glucose-measures/${id}/`,
    UPDATE: (id) => `/glucose-measures/${id}/`,
    DELETE: (id) => `/glucose-measures/${id}/`,
  },

  // Articles
  ARTICLES: {
    LIST: '/articles/',
    CREATE: '/articles/',
    DETAIL: (id) => `/articles/${id}/`,
    UPDATE: (id) => `/articles/${id}/`,
    DELETE: (id) => `/articles/${id}/`,
  },

  // Locations
  LOCATIONS: {
    VILLES: '/villes/',
    QUARTIERS: '/quartiers/',
    QUARTIERS_BY_VILLE: (villeId) => `/quartiers/?ville=${villeId}`,
  },

  // Diabetes Assessment
  DIABETES: {
    ASSESS: '/diabetes/assess/',
  },

  // AI Assistant
  AI: {
    CLEAR_HISTORY: `${API_BASE_URL}/api/clear-chat/`,
  },
  DOCTORS_LIST: { // Renamed to avoid conflict with existing DOCTORS
    LIST: `${API_BASE_URL}/api/doctors/list/`,
  }
};

// Configuration des headers par défaut
export const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// Fonction pour gérer le refresh token
export const refreshAccessToken = async () => {
  const refreshToken = localStorage.getItem('refresh_token');

  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  try {
    const response = await fetch(API_ENDPOINTS.AUTH.REFRESH, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (!response.ok) {
      throw new Error('Failed to refresh token');
    }

    const data = await response.json();
    localStorage.setItem('access_token', data.access);

    return data.access;
  } catch (error) {
    // Si le refresh échoue, déconnecter l'utilisateur
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    throw error;
  }
};

// Fonction utilitaire pour faire des appels API avec gestion automatique du refresh token
export const apiCall = async (endpoint, options = {}) => {
  // Construire l'URL complète
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;

  const defaultOptions = {
    headers: getAuthHeaders(),
    ...options,
  };

  try {
    let response = await fetch(url, defaultOptions);

    // Si le token a expiré, essayer de le rafraîchir
    if (response.status === 401) {
      const newToken = await refreshAccessToken();
      defaultOptions.headers.Authorization = `Bearer ${newToken}`;
      response = await fetch(url, defaultOptions);
    }

    return response;
  } catch (error) {
    console.error('API call error:', error);
    throw error;
  }
};

export default API_ENDPOINTS;
