// frontend/src/services/api.ts
import axios from 'axios';
import { API_BASE_URL } from '../lib/constants';

// Creamos una instancia "limpia" de Axios
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor (Opcional pero recomendado):
// Si el backend responde errores, aquí los podemos capturar globalmente
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("Error en la petición API:", error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default api;