const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const path = require('path');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

console.log(' Starting server...');

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK' });
});

// Connect DB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/agriculture_platform')
  .then(() => console.log(' MongoDB Connected'))
  .catch(err => console.log(' MongoDB failed:', err.message));

// Load routes
try {
  const authRoutes = require('./routes/auth');
  app.use('/api/auth', authRoutes);
  console.log(' Auth routes loaded');
} catch (err) {
  console.error(' Auth route error:', err.message);
}

try {
  const productRoutes = require('./routes/products');
  app.use('/api/products', productRoutes);
  console.log(' Product routes loaded');
} catch (err) {
  console.error(' Product route error:', err.message);
}

try {
  const orderRoutes = require('./routes/orders');
  app.use('/api/orders', orderRoutes);
  console.log(' Order routes loaded');
} catch (err) {
  console.error(' Order route error:', err.message);
}

try {
  const paymentRoutes = require('./routes/payments');
  app.use('/api/payments', paymentRoutes);
  console.log(' Payment routes loaded');
} catch (err) {
  console.error(' Payment route error:', err.message);
}

try {
  const userRoutes = require('./routes/users');
  app.use('/api/users', userRoutes);
  console.log(' User routes loaded');
} catch (err) {
  console.error(' User route error:', err.message);
}

try {
  const adminRoutes = require('./routes/admin');
  app.use('/api/admin', adminRoutes);
  console.log(' Admin routes loaded');
} catch (err) {
  console.error(' Admin route error:', err.message);
}

try {
  const locationRoutes = require('./routes/location');
  app.use('/api/location', locationRoutes);
  console.log(' Location routes loaded');
} catch (err) {
  console.error(' Location route error:', err.message);
}

// Serve static files from frontend build
app.use(express.static(path.join(__dirname, '../frontend/build')));

// Catch-all handler: serve React's index.html for any non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/build/index.html'));
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ success: false, message: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server on port ${PORT}`);
});
