import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const API_BASE_URL = 'http://localhost:5152/api';

// Create axios instance
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const authAPI = {
  googleLogin: (credential) =>
    api.post('/auth/google', { credential }),
  
  getCurrentUser: () =>
    api.get('/user/me'),
  
  updateProfile: (data) =>
    api.put('/user/profile', data),
};

export const chatAPI = {
  smartAsk: (question, language = 'auto') =>
    api.post('/ask/smart-ask', { question, language }),
  
  getSessions: () =>
    api.get('/chat/sessions'),
  
  createSession: (title) =>
    api.post('/chat/sessions', { title }),
  
  getSessionMessages: (sessionId) =>
    api.get(`/chat/sessions/${sessionId}/messages`),
};

// ✅ NEW: Document API endpoints
export const documentAPI = {
  upload: (formData) =>
    api.post('/document/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  
  list: (userId) =>
    api.get('/document/list', { params: { userId } }),
  
  askDocument: (documentId, question) =>
    api.post(`/document/ask/${documentId}`, { question, documentId }),
  
  delete: (documentId) =>
    api.delete(`/document/${documentId}`),
};

