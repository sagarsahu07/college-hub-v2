import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally — but don't redirect away from auth pages themselves,
// or a failed /me check on first load would bounce the user mid-login.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthPage = ['/login', '/register', '/forgot-password', '/reset-password'].some(p =>
      window.location.pathname.startsWith(p)
    );
    if (err.response?.status === 401 && !isAuthPage) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ───────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/update-profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post(`/auth/reset-password/${token}`, { password }),
};

// ── Resources ─────────────────────────────────────────────────────────────────
export const resourcesAPI = {
  getAll: (params) => api.get('/resources', { params }),
  getById: (id) => api.get(`/resources/${id}`),
  getTrending: () => api.get('/resources/trending'),
  getRecommended: () => api.get('/resources/recommended'),
  create: (formData) => api.post('/resources', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateStatus: (id, data) => api.patch(`/resources/${id}/status`, data),
  delete: (id) => api.delete(`/resources/${id}`),
  trackDownload: (id) => api.post(`/resources/${id}/download`),
  toggleLike: (id) => api.post(`/resources/${id}/like`),
};

// ── Bookmarks ─────────────────────────────────────────────────────────────────
export const bookmarksAPI = {
  getAll: (params) => api.get('/bookmarks', { params }),
  toggle: (resourceId) => api.post(`/bookmarks/${resourceId}`),
  check: (resourceId) => api.get(`/bookmarks/check/${resourceId}`),
};

// ── Reports ───────────────────────────────────────────────────────────────────
export const reportsAPI = {
  create: (data) => api.post('/reports', data),
  getAll: (params) => api.get('/reports', { params }),
  resolve: (id, data) => api.patch(`/reports/${id}`, data),
};

// ── Notifications ─────────────────────────────────────────────────────────────
export const notificationsAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

// ── Notices ───────────────────────────────────────────────────────────────────
export const noticesAPI = {
  getAll: (params) => api.get('/notices', { params }),
  create: (data) => api.post('/notices', data),
  delete: (id) => api.delete(`/notices/${id}`),
};

// ── Assignments ───────────────────────────────────────────────────────────────
export const assignmentsAPI = {
  getAll: (params) => api.get('/assignments', { params }),
  create: (formData) => api.post('/assignments', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  submit: (id, formData) => api.post(`/assignments/${id}/submit`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

// ── Subjects ──────────────────────────────────────────────────────────────────
export const subjectsAPI = {
  getAll: (params) => api.get('/subjects', { params }),
  create: (data) => api.post('/subjects', data),
  update: (id, data) => api.put(`/subjects/${id}`, data),
  delete: (id) => api.delete(`/subjects/${id}`),
};

// ── Users (self-service: dashboard, downloads, avatar) ─────────────────────────
export const usersAPI = {
  getDashboard: () => api.get('/users/dashboard'),
  getMyUploads: (params) => api.get('/users/my-uploads', { params }),
  getDownloads: (params) => api.get('/users/downloads', { params }),
  uploadAvatar: (formData) => api.post('/users/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

// ── Admin ─────────────────────────────────────────────────────────────────────
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getPending: () => api.get('/admin/pending'),
  getResources: (params) => api.get('/admin/resources', { params }),
  deleteResource: (id) => api.delete(`/admin/resources/${id}`),
  getUsers: (params) => api.get('/admin/users', { params }),
  toggleUser: (id) => api.patch(`/admin/users/${id}/toggle`),
  updateUserRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }),
};

export default api;
