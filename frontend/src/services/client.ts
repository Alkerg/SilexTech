import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para inyectar token JWT si existe en la sesión
apiClient.interceptors.request.use(
  (config) => {
    try {
      const raw = localStorage.getItem('silextech_sesion');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.token) {
          config.headers.Authorization = `Bearer ${parsed.token}`;
        }
      }
    } catch {
      // Ignorar error al parsear localstorage
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor opcional de respuesta para manejar tokens expirados / 401
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Si la sesión caduca o es inválida, se puede limpiar o notificar
      // localStorage.removeItem('silextech_sesion');
    }
    const apiMessage = error.response?.data?.error || error.response?.data?.message;
    if (typeof apiMessage === 'string' && apiMessage) {
      error.message = apiMessage;
    }
    return Promise.reject(error);
  }
);

export default apiClient;
