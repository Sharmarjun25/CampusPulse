import axios from 'axios';
import { fetchAuthSession } from 'aws-amplify/auth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Attach Cognito ID token to protected requests when available
api.interceptors.request.use(async (config) => {
  try {
    const session = await fetchAuthSession();
    const idToken = session?.tokens?.idToken?.toString();
    if (idToken) {
      config.headers.Authorization = `Bearer ${idToken}`;
    }
  } catch {
    // Public routes (e.g., POST /feedback) do not require a token
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

export const feedbackApi = {
  create: (payload) => api.post('/feedback', payload).then((r) => r.data),
  list: (params) => api.get('/feedback', { params }).then((r) => r.data),
  getById: (id) => api.get(`/feedback/${id}`).then((r) => r.data),
  update: (id, payload) => api.put(`/feedback/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/feedback/${id}`).then((r) => r.data),
  getAnalytics: (params) => api.get('/analytics', { params }).then((r) => r.data),
};

export default api;

