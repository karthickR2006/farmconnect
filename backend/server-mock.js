const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// Mock users database
const mockUsers = {};

// Mock carts database
const mockCarts = {};

// Mock payments database
const mockPayments = [];

// Mock products and orders
const mockProducts = [];
const mockOrders = [];

// Mock analytics data
const mockAnalytics = {
  totalSales: 45230,
  totalOrders: 156,
  totalCustomers: 42,
  totalFarmers: 8,
  monthlyRevenue: [
    { month: 'Jan', amount: 15000 },
    { month: 'Feb', amount: 18000 },
    { month: 'Mar', amount: 22000 },
    { month: 'Apr', amount: 19000 },
  ],
  topProducts: [
    { name: 'Organic Tomatoes', sales: 1250 },
    { name: 'Fresh Carrots', sales: 980 },
    { name: 'Wheat Grain', sales: 750 },
  ],
};

// Mock locations
const mockFarmerLocations = {
  '1': { lat: 28.6139, lng: 77.209, farmName: 'Green Valley Farm' },
  '2': { lat: 28.5244, lng: 77.1855, farmName: 'Fresh Harvest Farm' },
};

// Initialize test data
const initializeData = () => {
  mockUsers['farmer@test.com'] = {
    id: '1',
    name: 'John Farmer',
    email: 'farmer@test.com',
    phone: '9876543210',
    password: 'password123',
    role: 'farmer',
  };
  mockUsers['customer@test.com'] = {
    id: '2',
    name: 'Alice Customer',
    email: 'customer@test.com',
    phone: '9876543211',
    password: 'password123',
    role: 'customer',
  };
  mockUsers['admin@test.com'] = {
    id: '3',
    name: 'Admin User',
    email: 'admin@test.com',
    phone: '9876543212',
    password: 'password123',
    role: 'admin',
  };

  // Mock products
  mockProducts.push(
    {
      _id: '101',
      name: 'Organic Tomatoes',
      description: 'Fresh organic tomatoes',
      price: 50,
      unit: 'kg',
      stock: 100,
      category: 'Vegetables',
      farmer: '1',
      image: 'https://via.placeholder.com/200?text=Tomatoes',
      isActive: true,
      createdAt: new Date(),
    },
    {
      _id: '102',
      name: 'Fresh Carrots',
      description: 'Crisp and fresh carrots',
      price: 40,
      unit: 'kg',
      stock: 150,
      category: 'Vegetables',
      farmer: '1',
      image: 'https://via.placeholder.com/200?text=Carrots',
      isActive: true,
      createdAt: new Date(),
    },
    {
      _id: '103',
      name: 'Wheat Grain',
      description: 'High quality wheat',
      price: 2000,
      unit: 'quintal',
      stock: 50,
      category: 'Grains',
      farmer: '1',
      image: 'https://via.placeholder.com/200?text=Wheat',
      isActive: true,
      createdAt: new Date(),
    }
  );
};

initializeData();

// Mock auth routes
app.post('/api/auth/register', (req, res) => {
  try {
    console.log('Register request:', req.body);
    const { name, email, phone, password, role } = req.body;

    if (!name || !email || !phone || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
      });
    }

    if (mockUsers[email]) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered',
      });
    }

    const user = {
      id: Date.now().toString(),
      name,
      email,
      phone,
      password,
      role,
    };

    mockUsers[email] = user;

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    console.log('✅ User registered:', email);
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    console.log('Login request:', req.body);
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    const user = mockUsers[email];
    if (!user || user.password !== password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    console.log('✅ Login successful:', email);
    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Mock user routes
app.get('/api/users/profile', (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = mockUsers[decoded.email];
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(403).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }
});

app.get('/api/users/farmers', (req, res) => {
  try {
    const farmers = Object.values(mockUsers).filter(u => u.role === 'farmer');
    res.json({
      success: true,
      farmers: farmers.map(f => ({
        id: f.id,
        name: f.name,
        email: f.email,
      })),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Mock product routes
app.get('/api/products', (req, res) => {
  try {
    const { farmerId } = req.query;
    let products = mockProducts;
    
    if (farmerId) {
      products = products.filter(p => p.farmer === farmerId);
    }

    res.json({
      success: true,
      products,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

app.get('/api/products/:id', (req, res) => {
  try {
    const product = mockProducts.find(p => p._id === req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    res.json({
      success: true,
      product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Create order (customer)
app.post('/api/orders', (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    let customerId = null;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
        customerId = decoded.email || decoded.id || null;
      } catch (e) {
        // ignore token errors for mock
      }
    }

    const { items = [], total = 0, paymentMethod = 'COD' } = req.body;
    const order = {
      _id: Date.now().toString(),
      orderNumber: `ORD-${Date.now()}`,
      customer: { id: customerId || 'guest', name: req.body.customerName || 'Guest' },
      items,
      totalAmount: total,
      status: 'Pending',
      paymentMethod,
      createdAt: new Date(),
    };

    mockOrders.push(order);

    res.status(201).json({ success: true, message: 'Order created', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Payment endpoints (mock)
app.post('/api/payments/initiate', (req, res) => {
  try {
    const { orderId, amount, paymentMethod } = req.body;
    const payment = {
      _id: Date.now().toString(),
      orderId: orderId || `ORD-${Date.now()}`,
      amount,
      paymentMethod,
      status: 'processing',
      createdAt: new Date(),
    };
    mockPayments.push(payment);
    res.json({ success: true, message: 'Payment initiated', payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/payments/verify', (req, res) => {
  try {
    const { paymentId } = req.body;
    const payment = mockPayments.find(p => p._id === paymentId);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    payment.status = 'completed';
    res.json({ success: true, message: 'Payment verified', payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin analytics
app.get('/api/admin/analytics', (req, res) => {
  try {
    res.json({ success: true, analytics: mockAnalytics });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Location endpoints
app.get('/api/location/nearby-farmers', (req, res) => {
  try {
    const farmers = Object.entries(mockFarmerLocations).map(([id, loc]) => ({ id, ...loc }));
    res.json({ success: true, farmers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/location/delivery-tracking/:trackingNumber', (req, res) => {
  try {
    const order = mockOrders.find(o => o.orderNumber === req.params.trackingNumber || o._id === req.params.trackingNumber);
    if (!order) return res.status(404).json({ success: false, message: 'Tracking not found' });
    res.json({ success: true, tracking: { status: order.status, estimated: order.estimatedDelivery || null } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Mock orders routes
app.get('/api/orders/farmer/my-orders', (req, res) => {
  try {
    res.json({
      success: true,
      orders: mockOrders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

app.get('/api/orders/customer/my-orders', (req, res) => {
  try {
    res.json({
      success: true,
      orders: mockOrders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Backend server running successfully' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`\n🚀 Mock server running on port ${PORT}`);
  console.log('✅ Test users created');
  console.log('\n📋 TEST CREDENTIALS:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('FARMER:   farmer@test.com / password123');
  console.log('CUSTOMER: customer@test.com / password123');
  console.log('ADMIN:    admin@test.com / password123');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
});

server.on('error', (error) => {
  console.error('❌ Server error:', error);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
  process.exit(1);
});
