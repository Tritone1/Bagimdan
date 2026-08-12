import axios from 'axios';

// In production the browser uses same-origin /api and /uploads routes. Next.js
// proxies those routes to the private backend, so refresh cookies never need to
// cross frontend/backend domains.
const API_URL = String(process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
let accessToken = null;
let refreshRequest = null;

export const setAccessToken = (value) => {
  accessToken = value || null;
};

export const mediaUrl = (value) => {
  if (!value) return '';
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  // Demo catalogue artwork is bundled with the frontend, not served by the API.
  if (/^\/?images\//i.test(value)) return `/${String(value).replace(/^\/+/, '')}`;
  return `${API_URL}/${String(value).replace(/^\//, '')}`;
};

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Access tokens live only in memory and disappear when the page closes.
api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

const refreshAccessToken = async () => {
  if (!refreshRequest) {
    refreshRequest = axios
      .post(`${API_URL}/api/auth/refresh`, {}, { withCredentials: true })
      .then(({ data }) => {
        setAccessToken(data.accessToken);
        return data.accessToken;
      })
      .finally(() => {
        refreshRequest = null;
      });
  }
  return refreshRequest;
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const requestUrl = String(original?.url || '');
    const doesNotUseAccessToken = [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/verify-email',
      '/api/auth/resend-verification',
      '/api/auth/forgot-password',
      '/api/auth/reset-password',
      '/api/auth/refresh',
      '/api/auth/logout',
    ].some((path) => requestUrl.endsWith(path));
    if (
      error.response?.status === 401 &&
      accessToken &&
      !original?._retry &&
      !doesNotUseAccessToken
    ) {
      original._retry = true;
      try {
        const token = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        setAccessToken(null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('bagimdan:auth-expired'));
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
  refresh: () =>
    refreshAccessToken().then((token) => ({ data: { accessToken: token } })),
  logout: () => api.post('/api/auth/logout'),
  me: () => api.get('/api/auth/me'),
  updateProfile: (data) => api.put('/api/auth/profile', data),
  changePassword: (data) => api.put('/api/auth/change-password', data),
  forgotPassword: (email, locale = 'az') => api.post('/api/auth/forgot-password', { email, locale }),
  resetPassword: (data) => api.post('/api/auth/reset-password', data),
  verifyEmail: (data) => api.post('/api/auth/verify-email', data),
  resendVerification: (email, locale = 'az') =>
    api.post('/api/auth/resend-verification', { email, locale }),
};

// ─── Products ─────────────────────────────────────────────────
export const products = {
  list: (params) => api.get('/api/products', { params }),
  featured: () => api.get('/api/products/featured'),
  get: (id) => api.get(`/api/products/${id}`),
  create: (data) => api.post('/api/products', data),
  createBuyRequest: (data) => api.post('/api/products/buy-request', data),
  respondToBuyRequest: (id, data) => api.post(`/api/products/${id}/respond`, data),
  myBuyRequestResponses: () => api.get('/api/products/buy-requests/my-responses'),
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
  verifyFarmer: (userId, verified = true) =>
    api.put(`/api/admin/farmers/${userId}/verify`, { verified }),
  orders: (params) => api.get('/api/admin/orders', { params }),
  products: (params) => api.get('/api/admin/products', { params }),
  moderateProduct: (id, decision, reason) =>
    api.put(`/api/admin/products/${id}/moderate`, { decision, reason }),
  reviews: () => api.get('/api/admin/reviews'),
  approveReview: (id) => api.put(`/api/admin/reviews/${id}/approve`),
};

// ─── AI Chat ──────────────────────────────────────────────────
export const aiChat = {
  send: (message, history, locale) => api.post('/api/ai-chat/chat', { message, history, locale }),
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
