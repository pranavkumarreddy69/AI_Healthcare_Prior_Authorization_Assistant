import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT token to outgoing headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle auth errors (e.g. token expiration)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token and redirect to login if unauthorized
      localStorage.removeItem('token');
      localStorage.removeItem('user_role');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth Service Endpoints
export const authService = {
  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    return res.data;
  },
  register: async (userData) => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  logout: async () => {
    const res = await api.post('/auth/logout');
    return res.data;
  },
};

// Prior Authorization Requests Service Endpoints
export const requestService = {
  getAll: async (filters = {}) => {
    const res = await api.get('/requests', { params: filters });
    return res.data;
  },
  getById: async (id) => {
    const res = await api.get(`/requests/${id}`);
    return res.data;
  },
  create: async (requestData) => {
    const res = await api.post('/requests', requestData);
    return res.data;
  },
  submitReview: async (id, decision, comments) => {
    const res = await api.post(`/requests/${id}/review`, { decision, comments });
    return res.data;
  },
};

// Dashboard Statistics Service Endpoints
export const dashboardService = {
  getStats: async () => {
    const res = await api.get('/dashboard/stats');
    return res.data;
  },
};

// Admin Service Endpoints
export const adminService = {
  getStats: async () => {
    const res = await api.get('/admin/stats');
    return res.data;
  },
  getAllUsers: async () => {
    const res = await api.get('/admin/users');
    return res.data;
  },
  createUser: async (userData) => {
    const res = await api.post('/admin/users', userData);
    return res.data;
  },
  editUser: async (id, userData) => {
    const res = await api.put(`/admin/users/${id}`, userData);
    return res.data;
  },
  toggleUserEnabled: async (id) => {
    const res = await api.patch(`/admin/users/${id}/toggle`);
    return res.data;
  },
  resetPassword: async (id, password) => {
    const res = await api.post(`/admin/users/${id}/reset-password`, { password });
    return res.data;
  },
  getRequests: async () => {
    const res = await api.get('/admin/requests');
    return res.data;
  },
  assignReviewer: async (id, reviewerId) => {
    const res = await api.patch(`/admin/requests/${id}/assign`, { reviewerId });
    return res.data;
  },
  bulkAssignReviewers: async (requestIds, reviewerId) => {
    const res = await api.patch('/admin/requests/bulk-assign', { requestIds, reviewerId });
    return res.data;
  },
};

export default api;
