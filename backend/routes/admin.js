const express = require('express');
const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Dashboard stats
router.get('/stats', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalFarmers = await User.countDocuments({ role: 'farmer' });
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();
    const completedOrders = await Order.countDocuments({ status: 'delivered' });
    
    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalFarmers,
        totalCustomers,
        totalProducts,
        totalOrders,
        completedOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Combined analytics endpoint for admin dashboard
router.get('/analytics', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const totalOrders = await Order.countDocuments();

    // Top products by quantity sold
    const topProductsAgg = await Order.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.subtotal' },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'productDetails',
        },
      },
    ]);

    const topProducts = topProductsAgg.map(p => ({
      product: p.productDetails[0] || {},
      totalQuantity: p.totalQuantity,
      totalRevenue: p.totalRevenue,
    }));

    const recentPayments = await Payment.find({}).sort({ createdAt: -1 }).limit(10).populate('order');

    res.json({
      success: true,
      analytics: {
        totalRevenue: totalRevenue[0]?.total || 0,
        totalOrders,
        topProducts,
        recentPayments,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Public analytics (development/testing only) - does not require auth
router.get('/analytics-public', async (req, res) => {
  try {
    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const totalOrders = await Order.countDocuments();

    const topProductsAgg = await Order.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.subtotal' },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'productDetails',
        },
      },
    ]);

    const topProducts = topProductsAgg.map(p => ({
      product: p.productDetails[0] || {},
      totalQuantity: p.totalQuantity,
      totalRevenue: p.totalRevenue,
    }));

    const recentPayments = await Payment.find({}).sort({ createdAt: -1 }).limit(10).populate('order');

    res.json({
      success: true,
      analytics: {
        totalRevenue: totalRevenue[0]?.total || 0,
        totalOrders,
        topProducts,
        recentPayments,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all users
router.get('/users', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { role, page = 1, limit = 10 } = req.query;
    let query = {};

    if (role) query.role = role;

    const users = await User.find(query)
      .select('-password')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get all orders
router.get('/orders', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    let query = {};

    if (status) query.status = status;

    const orders = await Order.find(query)
      .populate('customer', 'name email')
      .populate('items.farmer', 'name farmName')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Activate/Deactivate user
router.put('/users/:id/status', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { isActive } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'User status updated',
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get sales report
router.get('/reports/sales', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { startDate, endDate, period = 'all' } = req.query;

    let query = { status: 'completed' };
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const payments = await Payment.find(query);
    const orders = await Order.find(query);

    // Group by payment method
    const paymentMethodBreakdown = {};
    payments.forEach(p => {
      paymentMethodBreakdown[p.method] = (paymentMethodBreakdown[p.method] || 0) + p.amount;
    });

    // Group by date for trend
    const salestrendByDate = {};
    payments.forEach(p => {
      const date = new Date(p.createdAt).toISOString().split('T')[0];
      salestrendByDate[date] = (salestrendByDate[date] || 0) + p.amount;
    });

    const report = {
      totalSales: payments.reduce((sum, p) => sum + p.amount, 0),
      totalOrders: orders.length,
      averageOrderValue: orders.length > 0 
        ? payments.reduce((sum, p) => sum + p.amount, 0) / orders.length 
        : 0,
      paymentMethodBreakdown,
      salestrendByDate,
      period: period,
    };

    res.json({
      success: true,
      report,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get user metrics
router.get('/reports/users', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalFarmers = await User.countDocuments({ role: 'farmer' });
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    
    // Users by registration date
    const usersByDate = await User.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Active users (users with recent orders or payments)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const activeUsers = await Order.distinct('customer', {
      createdAt: { $gte: thirtyDaysAgo },
    });

    res.json({
      success: true,
      metrics: {
        totalUsers,
        totalFarmers,
        totalCustomers,
        activeUsers30Days: activeUsers.length,
        usersByDate,
        userDistribution: {
          farmers: totalFarmers,
          customers: totalCustomers,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get order metrics
router.get('/reports/orders', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: 'pending' });
    const confirmedOrders = await Order.countDocuments({ status: 'confirmed' });
    const processingOrders = await Order.countDocuments({ status: 'processing' });
    const shippedOrders = await Order.countDocuments({ status: 'shipped' });
    const deliveredOrders = await Order.countDocuments({ status: 'delivered' });
    const cancelledOrders = await Order.countDocuments({ status: 'cancelled' });

    // Orders by status
    const ordersByStatus = await Order.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // Average delivery time
    const deliveredOrdersData = await Order.find({ status: 'delivered' });
    const avgDeliveryTime = deliveredOrdersData.length > 0
      ? deliveredOrdersData.reduce((sum, order) => {
          const createdAt = new Date(order.createdAt);
          const updatedAt = new Date(order.updatedAt);
          return sum + (updatedAt - createdAt) / (1000 * 60 * 60 * 24); // days
        }, 0) / deliveredOrdersData.length
      : 0;

    res.json({
      success: true,
      metrics: {
        totalOrders,
        pendingOrders,
        confirmedOrders,
        processingOrders,
        shippedOrders,
        deliveredOrders,
        cancelledOrders,
        ordersByStatus,
        averageDeliveryTime: avgDeliveryTime.toFixed(2),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get product performance
router.get('/reports/products', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    // Top selling products
    const topProducts = await Order.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.subtotal' },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'productDetails',
        },
      },
    ]);

    // Products by category
    const productsByCategory = await Product.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
        },
      },
    ]);

    res.json({
      success: true,
      metrics: {
        topProducts: topProducts.map(p => ({
          product: p.productDetails[0] || {},
          totalQuantity: p.totalQuantity,
          totalRevenue: p.totalRevenue,
        })),
        productsByCategory,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
