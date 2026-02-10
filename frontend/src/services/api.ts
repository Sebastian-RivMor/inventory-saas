import axios from 'axios';
import { API_BASE_URL } from '../lib/constants';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// --- INTERCEPTOR DE PETICIÓN (NUEVO) ---
// Este bloque se ejecuta ANTES de que la petición salga al servidor
api.interceptors.request.use(
  (config) => {
    // 1. Buscamos el token que guardamos al hacer login
    const token = localStorage.getItem('auth_token');

    // 2. Si el token existe, lo pegamos en la cabecera de autorización
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor de respuesta (Existente)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Si el servidor responde 401 de forma persistente, podrías forzar un logout aquí
    if (error.response?.status === 401) {
      console.warn("Sesión expirada o no autorizada");
    }
    
    console.error("Error en la petición API:", error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default api;