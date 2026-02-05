import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add token to headers
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth endpoints
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
};

// User endpoints
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  getFarmers: () => api.get('/users/farmers'),
  getFarmerDetails: (id) => api.get(`/users/farmers/${id}`),
};

// Product endpoints
export const productAPI = {
  getAllProducts: (params) => api.get('/products', { params }),
  getProduct: (id) => api.get(`/products/${id}`),
  createProduct: (data) => api.post('/products', data),
  updateProduct: (id, data) => api.put(`/products/${id}`, data),
  deleteProduct: (id) => api.delete(`/products/${id}`),
};

// Order endpoints
export const orderAPI = {
  createOrder: (data) => api.post('/orders', data),
  getMyOrders: () => api.get('/orders/customer/my-orders'),
  getFarmerOrders: () => api.get('/orders/farmer/my-orders'),
  getOrder: (id) => api.get(`/orders/${id}`),
  updateOrderStatus: (id, data) => api.put(`/orders/${id}/status`, data),
  cancelOrder: (id) => api.put(`/orders/${id}/cancel`),
};

// Payment endpoints
export const paymentAPI = {
  initiateRazorpay: (data) => api.post('/payments/razorpay/initiate', data),
  verifyRazorpay: (data) => api.post('/payments/razorpay/verify', data),
  initiateStripe: (data) => api.post('/payments/stripe/initiate', data),
  // Generic mock payment endpoints
  initiate: (data) => api.post('/payments/initiate', data),
  verify: (data) => api.post('/payments/verify', data),
  getPaymentHistory: () => api.get('/payments/history'),
};

// Location endpoints
export const locationAPI = {
  getNearbyFarmers: (params) => api.get('/location/nearby-farmers', { params }),
  getDeliveryTracking: (trackingNumber) => api.get(`/location/delivery-tracking/${trackingNumber}`),
  getDirections: (params) => api.get('/location/directions', { params }),
};

// Admin endpoints
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getAnalytics: () => api.get('/admin/analytics'),
  getUsers: (params) => api.get('/admin/users', { params }),
  getOrders: (params) => api.get('/admin/orders', { params }),
  updateUserStatus: (id, data) => api.put(`/admin/users/${id}/status`, data),
  getSalesReport: (params) => api.get('/admin/reports/sales', { params }),
};

// Support endpoints
export const supportAPI = {
  submitTicket: (data) => api.post('/support', data),
};

export default api;
