import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT from localStorage on every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('incidentdesk_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Clear stale session if backend returns 401 outside login screen
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname !== '/login') {
      localStorage.removeItem('incidentdesk_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
