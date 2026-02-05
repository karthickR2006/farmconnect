const express = require('express');
const axios = require('axios');
const User = require('../models/User');
const Order = require('../models/Order');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get nearby farmers with geospatial query
router.get('/nearby-farmers', async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude required',
      });
    }

    // Convert radius from km to meters for MongoDB geospatial query
    const radiusInMeters = parseFloat(radius) * 1000;

    // Geospatial query to find farmers near the customer
    const farmers = await User.find({
      role: 'farmer',
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: radiusInMeters,
        },
      },
    }).select('name email phone location address avatar -password');

    res.json({
      success: true,
      message: `Found ${farmers.length} farmers nearby`,
      farmers,
      searchRadius: radius,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Update farmer location (for real-time tracking)
router.post('/update-location', authenticateToken, async (req, res) => {
  try {
    const { latitude, longitude } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude required',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        location: {
          type: 'Point',
          coordinates: [parseFloat(longitude), parseFloat(latitude)],
        },
      },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Location updated successfully',
      location: user.location,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get delivery tracking with real-time status
router.get('/delivery-tracking/:orderId', authenticateToken, async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId)
      .populate('customer', 'name phone location address')
      .populate('items.farmer', 'name phone location');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Check authorization - only customer or farmers in order can view
    const isCustomer = order.customer._id.toString() === req.user.id;
    const isFarmer = order.items.some(item => item.farmer._id.toString() === req.user.id);
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isFarmer && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this tracking',
      });
    }

    // Calculate estimated delivery based on order status
    let estimatedDelivery = new Date();
    if (order.status === 'pending') {
      estimatedDelivery.setDate(estimatedDelivery.getDate() + 1);
    } else if (order.status === 'confirmed' || order.status === 'processing') {
      estimatedDelivery.setDate(estimatedDelivery.getDate() + 2);
    } else if (order.status === 'shipped') {
      estimatedDelivery.setDate(estimatedDelivery.getDate() + 1);
    }

    res.json({
      success: true,
      trackingNumber: order._id,
      orderStatus: order.status,
      paymentStatus: order.paymentStatus,
      customer: {
        name: order.customer.name,
        phone: order.customer.phone,
        deliveryAddress: order.deliveryAddress,
      },
      farmers: order.items.map(item => ({
        name: item.farmer.name,
        phone: item.farmer.phone,
        currentLocation: item.farmer.location?.coordinates || null,
      })),
      estimatedDelivery,
      lastUpdate: new Date(),
      progressSteps: [
        { step: 'Order Placed', completed: true },
        { step: 'Confirmed', completed: ['confirmed', 'processing', 'shipped', 'delivered'].includes(order.status) },
        { step: 'Processing', completed: ['processing', 'shipped', 'delivered'].includes(order.status) },
        { step: 'Shipped', completed: ['shipped', 'delivered'].includes(order.status) },
        { step: 'Delivered', completed: order.status === 'delivered' },
      ],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get directions between farmer and customer
router.get('/directions', async (req, res) => {
  try {
    const { originLat, originLng, destLat, destLng } = req.query;

    if (!originLat || !originLng || !destLat || !destLng) {
      return res.status(400).json({
        success: false,
        message: 'Origin and destination coordinates required',
      });
    }

    // Using Google Maps Directions API (requires API key)
    const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;

    if (googleMapsApiKey === 'AIza_placeholder' || !googleMapsApiKey) {
      // Return mock data if API key not configured
      const mockDistance = Math.sqrt(
        Math.pow(parseFloat(destLat) - parseFloat(originLat), 2) +
        Math.pow(parseFloat(destLng) - parseFloat(originLng), 2)
      ) * 111; // Rough approximation: 1 degree ≈ 111 km

      return res.json({
        success: true,
        mode: 'mock',
        distance: `${mockDistance.toFixed(2)} km (approximate)`,
        duration: `${Math.ceil(mockDistance / 40)} minutes (estimated)`,
        routes: [
          {
            steps: [
              { instruction: 'Head in the direction of destination', distance: '~' + mockDistance.toFixed(2) + ' km' },
            ],
          },
        ],
      });
    }

    try {
      const response = await axios.get(
        `https://maps.googleapis.com/maps/api/directions/json`,
        {
          params: {
            origin: `${originLat},${originLng}`,
            destination: `${destLat},${destLng}`,
            key: googleMapsApiKey,
          },
        }
      );

      if (response.data.routes.length === 0) {
        return res.json({
          success: true,
          message: 'No routes found',
          routes: [],
        });
      }

      const route = response.data.routes[0];
      const distance = route.legs[0].distance.text;
      const duration = route.legs[0].duration.text;

      res.json({
        success: true,
        distance,
        duration,
        routes: route.legs[0].steps.map(step => ({
          instruction: step.html_instructions,
          distance: step.distance.text,
          duration: step.duration.text,
        })),
      });
    } catch (apiError) {
      console.error('Google Maps API Error:', apiError.message);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch directions from Google Maps',
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get farmer profile with products
router.get('/farmer/:farmerId', async (req, res) => {
  try {
    const { farmerId } = req.params;

    const farmer = await User.findById(farmerId)
      .select('-password')
      .lean();

    if (!farmer || farmer.role !== 'farmer') {
      return res.status(404).json({
        success: false,
        message: 'Farmer not found',
      });
    }

    // Get farmer's products
    const Product = require('../models/Product');
    const products = await Product.find({ farmer: farmerId }).lean();

    res.json({
      success: true,
      farmer: {
        ...farmer,
        products: products.length,
        productsDetails: products,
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

