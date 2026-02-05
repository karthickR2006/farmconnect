const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

console.log('📝 Starting server initialization...');

// Health check first
app.get('/api/health', (req, res) => {
  res.json({ status: 'Backend server running successfully' });
});

app.get('/', (req, res) => {
  res.json({ message: 'Agriculture Platform API' });
});

// Connect to database
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');
  } catch (error) {
    console.log('⚠️  MongoDB failed:', error.message);
  }
};

connectDB();

// Import routes after DB is ready
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

console.log('📝 Routes loaded');

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 Try: http://localhost:${PORT}/api/health`);
});

server.on('error', (err) => {
  console.error('❌ Server error:', err);
});
