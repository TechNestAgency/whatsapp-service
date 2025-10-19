import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Device Service
export const deviceService = {
  getAllDevices: () => api.get('/devices'),
  getDeviceStatus: (deviceId) => api.get(`/devices/${deviceId}/status`),
  createDevice: (deviceId, deviceName) => api.post('/devices/create', { deviceId, deviceName }),
  disconnectDevice: (deviceId) => api.post(`/devices/${deviceId}/disconnect`),
  getDeviceMessages: (deviceId, limit = 50, skip = 0) => 
    api.get(`/devices/${deviceId}/messages?limit=${limit}&skip=${skip}`),
  getDeviceStats: (deviceId) => api.get(`/devices/${deviceId}/stats`),
  sendMessage: (deviceId, to, content, options = {}) => 
    api.post(`/devices/${deviceId}/send`, { to, content, options }),
  updateDeviceSettings: (deviceId, settings) => 
    api.put(`/devices/${deviceId}/settings`, { settings }),
  getQRCode: (deviceId) => api.get(`/devices/${deviceId}/qr-code`),
  refreshDevice: (deviceId) => api.post(`/devices/${deviceId}/refresh`),
};

// Message Service
export const messageService = {
  getMessages: (deviceId, limit = 50, skip = 0) => 
    api.get(`/messages?deviceId=${deviceId}&limit=${limit}&skip=${skip}`),
  searchMessages: (query, deviceId, limit = 100) => 
    api.get(`/messages/search?q=${query}&deviceId=${deviceId}&limit=${limit}`),
  getMessageStats: (deviceId, startDate, endDate) => 
    api.get(`/messages/stats?deviceId=${deviceId}&startDate=${startDate}&endDate=${endDate}`),
  markAsRead: (messageId) => api.put(`/messages/${messageId}/read`),
  archiveMessage: (messageId) => api.put(`/messages/${messageId}/archive`),
  addTag: (messageId, tag) => api.post(`/messages/${messageId}/tags`, { tag }),
  removeTag: (messageId, tag) => api.delete(`/messages/${messageId}/tags/${tag}`),
  getContactMessages: (contact, deviceId, limit = 50) => 
    api.get(`/messages/contact/${contact}?deviceId=${deviceId}&limit=${limit}`),
  sendMessage: (deviceId, to, content, options = {}) => 
    api.post(`/devices/${deviceId}/send`, { to, content, options }),
};

// Auth Service
export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// System Service
export const systemService = {
  getHealth: () => api.get('/health'),
  getStats: () => api.get('/stats'),
  getLogs: (level = 'info', limit = 100) => 
    api.get(`/logs?level=${level}&limit=${limit}`),
};

export default api;

