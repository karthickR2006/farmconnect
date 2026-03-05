const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Create order
router.post('/', authenticateToken, authorizeRole('customer'), async (req, res) => {
  try {
    const {
      items,
      deliveryAddress,
      paymentMethod,
      totalAmount: clientTotal,
      customerName,
      customerPhone,
      deliveryDate,
      preferredDeliveryTime,
    } = req.body;

    if (!items || items.length === 0 || !deliveryAddress) {
      return res.status(400).json({
        success: false,
        message: 'Please provide items and delivery address',
      });
    }

    const customerProfile = await User.findById(req.user.id).select('name phone');
    const resolvedCustomerName = (customerName || customerProfile?.name || '').trim();
    const resolvedCustomerPhone = (customerPhone || customerProfile?.phone || '').trim();

    if (!resolvedCustomerName || !resolvedCustomerPhone || !preferredDeliveryTime || !deliveryDate) {
      return res.status(400).json({
        success: false,
        message: 'Customer name, phone, delivery date and preferred delivery time are required',
      });
    }

    const parsedDeliveryDate = new Date(deliveryDate);
    if (Number.isNaN(parsedDeliveryDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery date',
      });
    }

    let totalAmount = clientTotal || 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product ${item.productId} not found`,
        });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}`,
        });
      }

      const itemPrice = item.price || product.price;
      const subtotal = itemPrice * item.quantity;
      if (!clientTotal) {
        totalAmount += subtotal;
      }

      orderItems.push({
        product: product._id,
        farmer: product.farmer,
        quantity: item.quantity,
        price: product.price,
        subtotal,
      });

      // Update stock
      product.stock -= item.quantity;
      await product.save();
    }

    const order = await Order.create({
      customer: req.user.id,
      items: orderItems,
      deliveryAddress,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      deliveryDate: parsedDeliveryDate,
      preferredDeliveryTime,
      totalAmount,
      paymentMethod: paymentMethod || 'cod',
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get customer orders
router.get('/customer/my-orders', authenticateToken, authorizeRole('customer'), async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user.id })
      .populate('items.product')
      .populate('items.farmer', 'name farmName phone')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get farmer orders
router.get('/farmer/my-orders', authenticateToken, authorizeRole('farmer'), async (req, res) => {
  try {
    const orders = await Order.find({ 'items.farmer': req.user.id })
      .populate('customer', 'name email phone')
      .populate('items.product')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get single order
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer')
      .populate('items.product')
      .populate('items.farmer');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Update order status (Farmer or Admin)
router.put('/:id/status', authenticateToken, authorizeRole('farmer', 'admin'), async (req, res) => {
  try {
    const { status } = req.body;

    const normalizedStatus = String(status || '').toLowerCase();
    const allowedStatuses = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
    if (!allowedStatuses.includes(normalizedStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order status',
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    if (req.user.role === 'farmer') {
      const farmerOwnsAnyItem = Array.isArray(order.items)
        ? order.items.some((item) => String(item.farmer) === String(req.user.id))
        : false;

      if (!farmerOwnsAnyItem) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this order',
        });
      }

      const currentStatus = String(order.status || '').toLowerCase();
      const isConfirmAction = currentStatus === 'pending' && normalizedStatus === 'confirmed';
      const isRejectAction = currentStatus === 'pending' && normalizedStatus === 'cancelled';

      if (!isConfirmAction && !isRejectAction) {
        return res.status(400).json({
          success: false,
          message: 'Farmers can only confirm or reject pending orders',
        });
      }
    }

    order.status = normalizedStatus;
    order.updatedAt = Date.now();
    await order.save();

    res.json({
      success: true,
      message: 'Order status updated',
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Cancel order
router.put('/:id/cancel', authenticateToken, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    if (order.customer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }

    order.status = 'cancelled';
    order.updatedAt = Date.now();
    await order.save();

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
