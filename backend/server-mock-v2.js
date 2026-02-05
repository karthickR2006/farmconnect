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

// Mock databases
const mockUsers = {};
const mockProducts = [];
const mockOrders = [];
const mockCarts = {};
const mockPayments = [];

// Analytics data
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
    { name: 'Organic Tomatoes', sales: 1250, revenue: 62500 },
    { name: 'Fresh Carrots', sales: 980, revenue: 39200 },
    { name: 'Wheat Grain', sales: 750, revenue: 187500 },
  ],
  ordersByStatus: {
    delivered: 98,
    in_transit: 34,
    pending: 24,
  },
};

// Farmer locations
const mockFarmerLocations = {
  '1': { lat: 28.6139, lng: 77.209, farmName: 'Green Valley Farm', rating: 4.8 },
  '2': { lat: 28.5244, lng: 77.1855, farmName: 'Fresh Harvest Farm', rating: 4.6 },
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
      description: 'Fresh organic tomatoes from Green Valley Farm',
      price: 50,
      unit: 'kg',
      stock: 100,
      category: 'Vegetables',
      farmer: '1',
      farmerName: 'John Farmer',
      image: 'https://via.placeholder.com/300x200?text=Tomatoes',
      rating: 4.7,
      reviews: 145,
      isActive: true,
      createdAt: new Date(),
    },
    {
      _id: '102',
      name: 'Fresh Carrots',
      description: 'Crisp and fresh orange carrots',
      price: 40,
      unit: 'kg',
      stock: 150,
      category: 'Vegetables',
      farmer: '1',
      farmerName: 'John Farmer',
      image: 'https://via.placeholder.com/300x200?text=Carrots',
      rating: 4.6,
      reviews: 120,
      isActive: true,
      createdAt: new Date(),
    },
    {
      _id: '103',
      name: 'Wheat Grain',
      description: 'High quality wheat grain',
      price: 2000,
      unit: 'quintal',
      stock: 50,
      category: 'Grains',
      farmer: '1',
      farmerName: 'John Farmer',
      image: 'https://via.placeholder.com/300x200?text=Wheat',
      rating: 4.8,
      reviews: 98,
      isActive: true,
      createdAt: new Date(),
    },
    {
      _id: '104',
      name: 'Organic Spinach',
      description: 'Fresh green spinach leaves',
      price: 30,
      unit: 'kg',
      stock: 80,
      category: 'Vegetables',
      farmer: '2',
      farmerName: 'Farm Owner',
      image: 'https://via.placeholder.com/300x200?text=Spinach',
      rating: 4.5,
      reviews: 67,
      isActive: true,
      createdAt: new Date(),
    },
    {
      _id: '105',
      name: 'Potatoes',
      description: 'Quality potatoes for all uses',
      price: 25,
      unit: 'kg',
      stock: 200,
      category: 'Vegetables',
      farmer: '2',
      farmerName: 'Farm Owner',
      image: 'https://via.placeholder.com/300x200?text=Potatoes',
      rating: 4.4,
      reviews: 156,
      isActive: true,
      createdAt: new Date(),
    },
    {
      _id: '106',
      name: 'Onions',
      description: 'Fresh red onions',
      price: 35,
      unit: 'kg',
      stock: 120,
      category: 'Vegetables',
      farmer: '1',
      farmerName: 'John Farmer',
      image: 'https://via.placeholder.com/300x200?text=Onions',
      rating: 4.3,
      reviews: 89,
      isActive: true,
      createdAt: new Date(),
    }
  );

  // Mock orders
  mockOrders.push(
    {
      _id: '1001',
      orderNumber: 'ORD-001',
      customer: { id: '2', name: 'Alice Customer' },
      farmer: { id: '1', name: 'John Farmer' },
      items: [
        { productId: '101', name: 'Organic Tomatoes', quantity: 2, price: 50, total: 100 },
      ],
      totalAmount: 100,
      status: 'Delivered',
      paymentMethod: 'Card',
      deliveryTracking: {
        status: 'delivered',
        location: { lat: 28.6139, lng: 77.209 },
        deliveredTime: '2026-01-28 03:30 PM',
      },
      createdAt: new Date(Date.now() - 86400000),
    },
    {
      _id: '1002',
      orderNumber: 'ORD-002',
      customer: { id: '2', name: 'Alice Customer' },
      farmer: { id: '1', name: 'John Farmer' },
      items: [
        { productId: '102', name: 'Fresh Carrots', quantity: 3, price: 40, total: 120 },
      ],
      totalAmount: 120,
      status: 'Out for Delivery',
      paymentMethod: 'UPI',
      deliveryTracking: {
        status: 'in_transit',
        location: { lat: 28.6050, lng: 77.1850 },
        estimatedTime: '2026-01-29 02:00 PM',
      },
      createdAt: new Date(),
    },
  );
};

initializeData();

// ==================== AUTH ENDPOINTS ====================

app.post('/api/auth/register', (req, res) => {
  try {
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

    const user = { id: Date.now().toString(), name, email, phone, password, role };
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
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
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
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== PRODUCT ENDPOINTS ====================

app.get('/api/products', (req, res) => {
  try {
    const { farmerId, category, search } = req.query;
    let products = [...mockProducts];

    if (farmerId) products = products.filter(p => p.farmer === farmerId);
    if (category) products = products.filter(p => p.category === category);
    if (search) {
      const searchLower = search.toLowerCase();
      products = products.filter(p => 
        p.name.toLowerCase().includes(searchLower) ||
        p.description.toLowerCase().includes(searchLower)
      );
    }

    res.json({ success: true, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/products/:id', (req, res) => {
  try {
    const product = mockProducts.find(p => p._id === req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== CART ENDPOINTS ====================

app.get('/api/cart', (req, res) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const cart = mockCarts[decoded.id] || { items: [], total: 0 };
    res.json({ success: true, cart });
  } catch (error) {
    res.status(403).json({ success: false, message: 'Invalid token' });
  }
});

app.post('/api/cart/add', (req, res) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const { productId, quantity } = req.body;

    const product = mockProducts.find(p => p._id === productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (!mockCarts[decoded.id]) {
      mockCarts[decoded.id] = { items: [], total: 0 };
    }

    const cart = mockCarts[decoded.id];
    const existingItem = cart.items.find(i => i.productId === productId);

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({
        productId,
        name: product.name,
        price: product.price,
        quantity,
        image: product.image,
      });
    }

    cart.total = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    res.json({ success: true, message: 'Item added to cart', cart });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/cart/remove', (req, res) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const { productId } = req.body;

    if (mockCarts[decoded.id]) {
      mockCarts[decoded.id].items = mockCarts[decoded.id].items.filter(
        i => i.productId !== productId
      );
      mockCarts[decoded.id].total = mockCarts[decoded.id].items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
    }

    res.json({ success: true, message: 'Item removed from cart' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== ORDER ENDPOINTS ====================

app.post('/api/orders', (req, res) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const { items, paymentMethod, farmerId } = req.body;

    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const order = {
      _id: Date.now().toString(),
      orderNumber: `ORD-${Date.now()}`,
      customer: { id: decoded.id, name: 'Customer' },
      farmer: { id: farmerId },
      items,
      totalAmount,
      status: 'Pending',
      paymentMethod,
      deliveryTracking: {
        status: 'pending',
        location: { lat: 28.6139, lng: 77.209 },
        estimatedTime: new Date(Date.now() + 86400000),
      },
      createdAt: new Date(),
    };

    mockOrders.push(order);
    mockCarts[decoded.id] = { items: [], total: 0 };

    res.status(201).json({ success: true, message: 'Order created successfully', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/orders/customer/my-orders', (req, res) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const orders = mockOrders.filter(o => o.customer.id === decoded.id);
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/orders/farmer/my-orders', (req, res) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const orders = mockOrders.filter(o => o.farmer.id === decoded.id);
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/orders/:id', (req, res) => {
  try {
    const order = mockOrders.find(o => o._id === req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== PAYMENT ENDPOINTS ====================

app.post('/api/payments/initiate', (req, res) => {
  try {
    const { orderId, amount, paymentMethod } = req.body;
    
    const payment = {
      _id: Date.now().toString(),
      orderId,
      amount,
      paymentMethod,
      status: 'processing',
      createdAt: new Date(),
    };

    mockPayments.push(payment);

    // Simulate payment options based on method
    let paymentResponse = {
      success: true,
      message: `${paymentMethod} payment initiated`,
      payment,
    };

    if (paymentMethod === 'Card') {
      paymentResponse.redirectUrl = `https://payment-gateway.mock/card?orderId=${orderId}`;
    } else if (paymentMethod === 'UPI') {
      paymentResponse.upiId = 'customer@bank';
      paymentResponse.qrCode = 'https://via.placeholder.com/200?text=UPI+QR';
    } else if (paymentMethod === 'Wallet') {
      paymentResponse.walletBalance = 5000;
    } else if (paymentMethod === 'COD') {
      paymentResponse.message = 'Cash on Delivery - Pay at delivery';
    }

    res.json(paymentResponse);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/payments/verify', (req, res) => {
  try {
    const { orderId, paymentId } = req.body;
    
    const payment = mockPayments.find(p => p._id === paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    payment.status = 'completed';
    const order = mockOrders.find(o => o._id === orderId);
    if (order) {
      order.status = 'Confirmed';
    }

    res.json({ success: true, message: 'Payment verified successfully', payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== ANALYTICS ENDPOINTS ====================

app.get('/api/admin/analytics', (req, res) => {
  try {
    res.json({ success: true, analytics: mockAnalytics });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/admin/stats', (req, res) => {
  try {
    const stats = {
      totalUsers: Object.keys(mockUsers).length,
      totalOrders: mockOrders.length,
      totalRevenue: mockAnalytics.totalSales,
      ordersThisMonth: mockOrders.filter(o => {
        const orderDate = new Date(o.createdAt);
        const now = new Date();
        return orderDate.getMonth() === now.getMonth();
      }).length,
    };
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== LOCATION ENDPOINTS ====================

app.get('/api/location/nearby-farmers', (req, res) => {
  try {
    const { lat, lng } = req.query;
    
    const farmers = Object.entries(mockFarmerLocations).map(([id, location]) => ({
      id,
      ...location,
    }));

    res.json({ success: true, farmers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/location/delivery-tracking/:trackingNumber', (req, res) => {
  try {
    const order = mockOrders.find(o => o.orderNumber === req.params.trackingNumber);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Tracking not found' });
    }
    res.json({ success: true, tracking: order.deliveryTracking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== USER ENDPOINTS ====================

app.get('/api/users/profile', (req, res) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = Object.values(mockUsers).find(u => u.id === decoded.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(403).json({ success: false, message: 'Invalid token' });
  }
});

app.get('/api/users/farmers', (req, res) => {
  try {
    const farmers = Object.values(mockUsers)
      .filter(u => u.role === 'farmer')
      .map(f => ({ id: f.id, name: f.name, email: f.email }));
    res.json({ success: true, farmers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== SUPPORT ENDPOINTS ====================

app.post('/api/support', (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: 'Please provide all fields' });
    }

    const ticket = {
      id: Date.now().toString(),
      name,
      email,
      subject,
      message,
      status: 'open',
      createdAt: new Date(),
    };

    // store in memory (for mock)
    if (!global.mockSupportTickets) global.mockSupportTickets = [];
    global.mockSupportTickets.push(ticket);

    console.log('🛠️ Support ticket created:', ticket.id);
    res.status(201).json({ success: true, message: 'Ticket created', ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== HEALTH & 404 ====================

app.get('/api/health', (req, res) => {
  res.json({ status: 'Backend server running successfully' });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({ success: false, message: err.message });
});

// ==================== SERVER START ====================

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`\n🚀 Enhanced Mock Server running on port ${PORT}`);
  console.log('✅ All features loaded:\n');
  console.log('  ✓ Authentication & Authorization');
  console.log('  ✓ Product Management');
  console.log('  ✓ Shopping Cart');
  console.log('  ✓ Order Management');
  console.log('  ✓ Multiple Payment Options (UPI, Card, Wallet, COD)');
  console.log('  ✓ Location Tracking');
  console.log('  ✓ Analytics & Reports');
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
