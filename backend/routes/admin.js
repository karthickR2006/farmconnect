const express = require('express');
const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const SupportTicket = require('../models/SupportTicket');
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
    const now = new Date();
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLast4Months = new Date(now.getFullYear(), now.getMonth() - 3, 1);

    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const totalOrders = await Order.countDocuments();
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalFarmers = await User.countDocuments({ role: 'farmer' });
    const activeProducts = await Product.countDocuments();

    const monthlyRevenueAgg = await Payment.aggregate([
      {
        $match: {
          status: 'completed',
          createdAt: { $gte: startOfLast4Months },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          amount: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyRevenue = monthlyRevenueAgg.map((item) => ({
      month: monthNames[item._id.month - 1],
      amount: item.amount,
    }));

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
      name: p.productDetails[0]?.name || 'Unknown Product',
      sales: p.totalQuantity,
      revenue: p.totalRevenue,
    }));

    const recentPayments = await Payment.find({}).sort({ createdAt: -1 }).limit(10).populate('order');

    const orderStatusCounts = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const statusMap = orderStatusCounts.reduce((acc, row) => {
      acc[row._id] = row.count;
      return acc;
    }, {});

    const deliveredCount = statusMap.delivered || 0;
    const inTransitCount = (statusMap.out_for_delivery || 0) + (statusMap.shipped || 0) + (statusMap.in_transit || 0);
    const pendingCount = (statusMap.pending || 0) + (statusMap.preparing || 0) + (statusMap.confirmed || 0) + (statusMap.processing || 0);

    const currentMonthOrders = await Order.countDocuments({ createdAt: { $gte: startOfCurrentMonth } });
    const startOfPreviousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfPreviousMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const previousMonthOrders = await Order.countDocuments({
      createdAt: { $gte: startOfPreviousMonth, $lt: endOfPreviousMonth },
    });

    const growth = previousMonthOrders > 0
      ? Number((((currentMonthOrders - previousMonthOrders) / previousMonthOrders) * 100).toFixed(1))
      : (currentMonthOrders > 0 ? 100 : 0);

    res.json({
      success: true,
      analytics: {
        totalRevenue: totalRevenue[0]?.total || 0,
        totalOrders,
        totalCustomers,
        totalFarmers,
        activeProducts,
        monthlyRevenue,
        topProducts,
        orderStatus: {
          delivered: deliveredCount,
          inTransit: inTransitCount,
          pending: pendingCount,
        },
        thisMonthOrders: currentMonthOrders,
        growth,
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

// Get farmers (admin)
router.get('/farmers', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const farmers = await User.find({ role: 'farmer' })
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      farmers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Approve farmer (admin)
router.put('/farmers/:id/approve', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const farmer = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'farmer' },
      { isVerified: true, isActive: true, updatedAt: Date.now() },
      { new: true }
    ).select('-password');

    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    res.json({ success: true, message: 'Farmer approved successfully', farmer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Edit farmer details (admin)
router.put('/farmers/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { name, phone, farmName, farmSize } = req.body;

    const farmer = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'farmer' },
      {
        ...(name !== undefined ? { name } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(farmName !== undefined ? { farmName } : {}),
        ...(farmSize !== undefined ? { farmSize } : {}),
        updatedAt: Date.now(),
      },
      { new: true, runValidators: true }
    ).select('-password');

    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    res.json({ success: true, message: 'Farmer updated successfully', farmer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Reject farmer account (admin)
router.put('/farmers/:id/reject', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const farmer = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'farmer' },
      { isVerified: false, isActive: false, updatedAt: Date.now() },
      { new: true }
    ).select('-password');

    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    res.json({ success: true, message: 'Farmer rejected and deactivated', farmer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete farmer (admin) - soft delete by disabling account
router.delete('/farmers/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const farmer = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'farmer' },
      { isActive: false, updatedAt: Date.now() },
      { new: true }
    ).select('-password');

    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    res.json({ success: true, message: 'Farmer account deactivated', farmer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all products (admin)
router.get('/products', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const products = await Product.find({})
      .populate('farmer', 'name farmName email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update product (admin)
router.put('/products/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    ).populate('farmer', 'name farmName email phone');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, message: 'Product updated successfully', product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete product (admin)
router.delete('/products/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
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
      .populate('items.product', 'name price unit category')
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

// Update order status (admin)
router.put('/orders/:id/status', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid order status' });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status, updatedAt: Date.now() },
      { new: true }
    )
      .populate('customer', 'name email phone')
      .populate('items.farmer', 'name farmName');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.json({ success: true, message: 'Order status updated', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Assign delivery partner (admin)
router.put('/orders/:id/assign-delivery', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { partnerName, partnerPhone, vehicle } = req.body;

    if (!partnerName || !partnerPhone) {
      return res.status(400).json({
        success: false,
        message: 'Partner name and phone are required',
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        deliveryAssignment: {
          partnerName,
          partnerPhone,
          vehicle: vehicle || '',
          assignedAt: new Date(),
        },
        status: 'out_for_delivery',
        updatedAt: Date.now(),
      },
      { new: true }
    )
      .populate('customer', 'name email phone')
      .populate('items.farmer', 'name farmName');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.json({ success: true, message: 'Delivery partner assigned successfully', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Payment monitoring - list payments
router.get('/payments', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { status } = req.query;
    const query = status ? { status } : {};

    const payments = await Payment.find(query)
      .populate('customer', 'name email phone')
      .populate('order', 'orderNumber totalAmount status')
      .sort({ createdAt: -1 });

    res.json({ success: true, payments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Payment monitoring - update payment status
router.put('/payments/:id/status', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { status, failureReason } = req.body;
    const allowed = ['initiated', 'processing', 'completed', 'failed', 'refunded'];

    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid payment status' });
    }

    const updateDoc = {
      status,
      ...(failureReason ? { failureReason } : {}),
      updatedAt: Date.now(),
    };

    if (status === 'completed') {
      updateDoc.payoutStatus = 'pending';
    }

    const payment = await Payment.findByIdAndUpdate(
      req.params.id,
      updateDoc,
      { new: true }
    )
      .populate('customer', 'name email phone')
      .populate('order', 'orderNumber totalAmount status paymentStatus');

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    // Keep order paymentStatus aligned for admin manual updates.
    if (payment.order) {
      const order = await Order.findById(payment.order._id);
      if (order) {
        if (status === 'completed') {
          order.paymentStatus = 'completed';
        } else if (status === 'failed') {
          order.paymentStatus = 'failed';
        } else if (status === 'refunded') {
          order.paymentStatus = 'refunded';
        } else {
          order.paymentStatus = 'pending';
        }
        order.updatedAt = Date.now();
        await order.save();
      }
    }

    res.json({ success: true, message: 'Payment status updated', payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Process farmer payout (admin-first model)
router.put('/payments/:id/payout', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { payoutReference } = req.body;

    const payment = await Payment.findById(req.params.id)
      .populate('order', 'orderNumber status paymentStatus');

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    if (payment.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Only completed payments can be settled to farmers' });
    }

    if (payment.payoutStatus === 'processed') {
      return res.status(400).json({ success: false, message: 'Payout already processed' });
    }

    payment.payoutStatus = 'processed';
    payment.payoutProcessedAt = new Date();
    payment.payoutReference = payoutReference || `PAYOUT_${Date.now()}`;
    payment.updatedAt = Date.now();
    await payment.save();

    res.json({
      success: true,
      message: 'Farmer payout processed successfully',
      payment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Complaints management - list tickets
router.get('/complaints', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const tickets = await SupportTicket.find({})
      .populate('user', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ success: true, tickets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Complaints management - update ticket status
router.put('/complaints/:id/status', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['open', 'closed'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid complaint status' });
    }

    const ticket = await SupportTicket.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('user', 'name email role');

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    res.json({ success: true, message: 'Complaint status updated', ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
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
