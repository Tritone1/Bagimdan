import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const mediaUrl = (value) => {
  if (!value) return '';
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  return `${API_URL.replace(/\/$/, '')}/${String(value).replace(/^\//, '')}`;
};

const api = axios.create({
  baseURL: API_URL,
  withCredentials: false,
});

// Attach JWT from localStorage
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 — try refresh
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/api/auth/refresh`, { refreshToken });
          localStorage.setItem('accessToken', data.accessToken);
          localStorage.setItem('refreshToken', data.refreshToken);
          localStorage.setItem('token', data.accessToken);
          localStorage.setItem('authToken', data.accessToken);
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(original);
        } catch {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('token');
          localStorage.removeItem('authToken');
          window.location.href = '/en/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// ─── Auth ─────────────────────────────────────────────────────
export const auth = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  me: () => api.get('/api/auth/me'),
  updateProfile: (data) => api.put('/api/auth/profile', data),
  changePassword: (data) => api.put('/api/auth/change-password', data),
  forgotPassword: (email, locale = 'en') => api.post('/api/auth/forgot-password', { email, locale }),
  resetPassword: (data) => api.post('/api/auth/reset-password', data),
};

// ─── Products ─────────────────────────────────────────────────
export const products = {
  list: (params) => api.get('/api/products', { params }),
  featured: () => api.get('/api/products/featured'),
  get: (id) => api.get(`/api/products/${id}`),
  create: (data) => api.post('/api/products', data),
  update: (id, data) => api.put(`/api/products/${id}`, data),
  delete: (id) => api.delete(`/api/products/${id}`),
};

// ─── Categories ───────────────────────────────────────────────
export const categories = {
  list: () => api.get('/api/categories'),
};

// ─── Cart ─────────────────────────────────────────────────────
export const cart = {
  get: () => api.get('/api/cart'),
  add: (product_id, quantity) => api.post('/api/cart/add', { product_id, quantity }),
  update: (id, quantity) => api.put(`/api/cart/update/${id}`, { quantity }),
  remove: (id) => api.delete(`/api/cart/remove/${id}`),
  clear: () => api.delete('/api/cart/clear'),
};

// ─── Orders ───────────────────────────────────────────────────
export const orders = {
  list: (params) => api.get('/api/orders', { params }),
  get: (id) => api.get(`/api/orders/${id}`),
  create: (data) => api.post('/api/orders/create', data),
  cancel: (id) => api.put(`/api/orders/${id}/cancel`),
  updateStatus: (id, status) => api.put(`/api/orders/${id}/status`, { status }),
};

// ─── Payments ─────────────────────────────────────────────────
export const payments = {
  config: () => api.get('/api/payments/config'),
  createIntent: (order_id) => api.post('/api/payments/create-intent', { order_id }),
  confirm: (data) => api.post('/api/payments/confirm', data),
};

// ─── Wishlist ─────────────────────────────────────────────────
export const wishlist = {
  get: () => api.get('/api/wishlist'),
  add: (product_id) => api.post('/api/wishlist/add', { product_id }),
  remove: (productId) => api.delete(`/api/wishlist/remove/${productId}`),
  check: (productId) => api.get(`/api/wishlist/check/${productId}`),
};

// ─── Reviews ──────────────────────────────────────────────────
export const reviews = {
  list: (productId, params) => api.get(`/api/reviews/${productId}`, { params }),
  create: (data) => api.post('/api/reviews', data),
  delete: (id) => api.delete(`/api/reviews/${id}`),
};

// ─── Search ───────────────────────────────────────────────────
export const search = {
  query: (params) => api.get('/api/search', { params }),
  suggestions: (q) => api.get('/api/search/suggestions', { params: { q } }),
  trending: () => api.get('/api/search/trending'),
};

// ─── Coupons ──────────────────────────────────────────────────
export const coupons = {
  validate: (code, order_total) => api.get('/api/coupons/validate', { params: { code, order_total } }),
  list: () => api.get('/api/coupons'),
  create: (data) => api.post('/api/coupons', data),
  deactivate: (id) => api.delete(`/api/coupons/${id}`),
};

// ─── Stores (Farms) ───────────────────────────────────────────
export const stores = {
  list: (params) => api.get('/api/stores', { params }),
  get: (userId) => api.get(`/api/stores/${userId}`),
};

// ─── Subscriptions ────────────────────────────────────────────
export const subscriptions = {
  plans: () => api.get('/api/subscriptions/plans'),
  my: () => api.get('/api/subscriptions/my'),
  create: (data) => api.post('/api/subscriptions/create', data),
  pause: (id) => api.put(`/api/subscriptions/${id}/pause`),
  resume: (id) => api.put(`/api/subscriptions/${id}/resume`),
  cancel: (id) => api.put(`/api/subscriptions/${id}/cancel`),
};

// ─── Pickup ───────────────────────────────────────────────────
export const pickup = {
  locations: () => api.get('/api/pickup/locations'),
};

// ─── Notifications ────────────────────────────────────────────
export const notifications = {
  list: () => api.get('/api/notifications'),
  markRead: (id) => api.put(`/api/notifications/${id}/read`),
  markAllRead: () => api.put('/api/notifications/read-all'),
  subscribeBackInStock: (product_id) => api.post('/api/notifications/back-in-stock/subscribe', { product_id }),
};

// ─── Farmer ───────────────────────────────────────────────────
export const farmer = {
  dashboard: () => api.get('/api/farmer/dashboard'),
  profile: () => api.get('/api/farmer/profile'),
  updateProfile: (data) => api.put('/api/farmer/profile', data),
  products: (params) => api.get('/api/farmer/products', { params }),
  product: (id) => api.get(`/api/farmer/products/${id}`),
  orders: (params) => api.get('/api/farmer/orders', { params }),
  analytics: () => api.get('/api/farmer/analytics'),
};

// ─── Admin ────────────────────────────────────────────────────
export const admin = {
  stats: () => api.get('/api/admin/stats'),
  users: (params) => api.get('/api/admin/users', { params }),
  toggleUser: (id) => api.put(`/api/admin/users/${id}/toggle`),
  farmers: (params) => api.get('/api/admin/farmers', { params }),
  verifyFarmer: (userId) => api.put(`/api/admin/farmers/${userId}/verify`),
  orders: (params) => api.get('/api/admin/orders', { params }),
  products: (params) => api.get('/api/admin/products', { params }),
  reviews: () => api.get('/api/admin/reviews'),
  approveReview: (id) => api.put(`/api/admin/reviews/${id}/approve`),
};

// ─── AI Chat ──────────────────────────────────────────────────
export const aiChat = {
  send: (message, history) => api.post('/api/ai-chat/chat', { message, history }),
  history: () => api.get('/api/ai-chat/history'),
};

// ─── Tracking ─────────────────────────────────────────────────
export const tracking = {
  get: (orderNumber) => api.get(`/api/tracking/${orderNumber}`),
  track: (orderNumber) => api.get(`/api/tracking/${orderNumber}`),
};

// ─── Analytics ────────────────────────────────────────────────
export const analytics = {
  dashboard: () => api.get('/api/analytics/dashboard'),
};

export const promotions = {
  active: () => api.get('/api/promotions/active'),
};
