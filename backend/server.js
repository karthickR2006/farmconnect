const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

dotenv.config();

const app = express();

// Security middlewares
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use(mongoSanitize()); // prevent NoSQL injection
app.use(xss()); // prevent cross-site scripting

// rate limiting
const isLocalRequest = (ip = '') => {
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
};

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 300 : 5000,
  standardHeaders: true,
  legacyHeaders: false,
  // Avoid blocking local frontend/backend development traffic.
  skip: (req) => process.env.NODE_ENV !== 'production' && isLocalRequest(req.ip),
  message: {
    success: false,
    message: 'Too many requests. Please try again after a few minutes.',
  },
});
app.use('/api/', limiter);

app.use(express.static(path.join(__dirname, 'public')));

// Serve uploaded images statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

console.log(' Starting server...');

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK' });
});

// Connect DB with robust options and retry logic
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/agriculture_platform';
mongoose.set('strictQuery', false);

const connectWithRetry = async (retries = 5, delay = 2000) => {
  return new Promise((resolve, reject) => {
    const tryConnect = async (attemptsLeft) => {
      try {
        await mongoose.connect(mongoUri, {
          useNewUrlParser: true,
          useUnifiedTopology: true,
          connectTimeoutMS: 10000,
          serverSelectionTimeoutMS: 10000,
          socketTimeoutMS: 45000,
        });
        console.log(' MongoDB Connected');
        resolve();
      } catch (err) {
        console.error(` MongoDB connection failed: ${err.message}`);
        if (attemptsLeft > 0) {
          console.log(` Retrying connection in ${delay}ms... (${attemptsLeft} attempts left)`);
          const newDelay = Math.min(delay * 2, 30000);
          setTimeout(() => tryConnect(attemptsLeft - 1), delay);
        } else {
          console.error(' Could not connect to MongoDB after multiple attempts. Using in-memory database...');
          try {
            const mongoServer = await MongoMemoryServer.create();
            const memoryUri = mongoServer.getUri();
            console.log(' Starting in-memory MongoDB for development');
            await mongoose.connect(memoryUri, {
              useNewUrlParser: true,
              useUnifiedTopology: true,
            });
            console.log(' ✅ Connected to in-memory MongoDB');
            // Seed initial data
            await seedInitialData();
            resolve();
          } catch (memoryErr) {
            console.error(' Failed to connect to in-memory MongoDB:', memoryErr.message);
            reject(memoryErr);
          }
        }
      }
    };
    
    tryConnect(retries);
  });
};

const seedInitialData = async () => {
  try {
    const User = require('./models/User');
    const Product = require('./models/Product');
    
    // Check if data already exists
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log(' Data already seeded');
      return;
    }

    console.log(' Seeding initial data...');
    
    // Create test users
    const users = [
      {
        name: 'John Farmer',
        email: 'farmer@test.com',
        phone: '9876543210',
        password: 'password123',
        role: 'farmer',
        farmName: 'Green Valley Farm',
        farmSize: '50 acres',
        cropsGrown: ['Rice', 'Wheat', 'Corn'],
      },
      {
        name: 'Alice Customer',
        email: 'customer@test.com',
        phone: '9876543211',
        password: 'password123',
        role: 'customer',
      },
      {
        name: 'Admin User',
        email: 'admin@test.com',
        phone: '9876543212',
        password: 'password123',
        role: 'admin',
      },
    ];

    const createdUsers = [];
    for (const userData of users) {
      const user = await User.create(userData);
      createdUsers.push(user);
    }
    
    const farmerId = createdUsers[0]._id;
    
    // Create sample products
    const productsData = [
      { name: 'Tomato', description: 'Fresh red tomatoes', category: 'vegetables', price: 40, stock: 500, unit: 'kg', image: 'https://via.placeholder.com/300?text=Tomato', isActive: true },
      { name: 'Onion', description: 'Golden onions', category: 'vegetables', price: 30, stock: 800, unit: 'kg', image: 'https://via.placeholder.com/300?text=Onion', isActive: true },
      { name: 'Potato', description: 'Starchy potatoes', category: 'vegetables', price: 25, stock: 1000, unit: 'kg', image: 'https://via.placeholder.com/300?text=Potato', isActive: true },
      { name: 'Carrot', description: 'Crunchy orange carrots', category: 'vegetables', price: 35, stock: 600, unit: 'kg', image: 'https://via.placeholder.com/300?text=Carrot', isActive: true },
      { name: 'Mango', description: 'Sweet mangoes', category: 'fruits', price: 80, stock: 300, unit: 'kg', image: 'https://via.placeholder.com/300?text=Mango', isActive: true },
      { name: 'Apple', description: 'Crisp apples', category: 'fruits', price: 100, stock: 250, unit: 'kg', image: 'https://via.placeholder.com/300?text=Apple', isActive: true },
      { name: 'Rice', description: 'Premium basmati rice', category: 'grains', price: 80, stock: 1000, unit: 'kg', image: 'https://via.placeholder.com/300?text=Rice', isActive: true },
      { name: 'Wheat', description: 'Whole wheat grains', category: 'grains', price: 40, stock: 800, unit: 'kg', image: 'https://via.placeholder.com/300?text=Wheat', isActive: true },
      { name: 'Organic Fertilizer', description: 'High-quality compost', category: 'other', price: 250, stock: 150, unit: 'kg', image: 'https://via.placeholder.com/300?text=Organic+Fertilizer', isActive: true },
      { name: 'Drip Irrigation Kit', description: 'Efficient water management', category: 'other', price: 1500, stock: 40, unit: 'piece', image: 'https://via.placeholder.com/300?text=Irrigation+Kit', isActive: true },
    ];

    const productsWithFarmer = productsData.map(product => ({
      ...product,
      farmer: farmerId,
    }));

    await Product.insertMany(productsWithFarmer);
    console.log(` ✅ Seeded ${productsData.length} products`);
  } catch (error) {
    console.error(' Error seeding data:', error.message);
  }
};

// Initialize app after DB connection
const initializeApp = async () => {
  await connectWithRetry();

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
    const supportRoutes = require('./routes/support');
    app.use('/api/support', supportRoutes);
    console.log(' Support routes loaded');
  } catch (err) {
    console.error(' Support route error:', err.message);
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
};

// Start the app when executed directly
if (require.main === module) {
  initializeApp().catch(err => {
    console.error(' Failed to initialize app:', err.message);
    process.exit(1);
  });
}

// export for testing or other integrations
module.exports = { app, initializeApp };
