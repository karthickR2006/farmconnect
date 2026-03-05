const express = require('express');
const User = require('../models/User');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Get user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Update user profile
const { check, validationResult } = require('express-validator');

router.put(
  '/profile',
  authenticateToken,
  // simple validation chain
  [
    check('name').optional().isString().trim().notEmpty(),
    check('phone').optional().isString().trim().notEmpty(),
    check('bankDetails.accountNumber').optional().isNumeric(),
    check('bankDetails.ifsc').optional().isString().trim().notEmpty(),
    check('bankDetails.bankName').optional().isString().trim().notEmpty(),
    check('bankDetails.holderName').optional().isString().trim().notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const { name, phone, address, bankDetails } = req.body;
      const update = { name, phone, address, updatedAt: Date.now() };
      if (bankDetails) {
        update.bankDetails = bankDetails;
      }
      const user = await User.findByIdAndUpdate(
        req.user.id,
        update,
        { new: true, runValidators: true }
      );
      res.json({
        success: true,
        message: 'Profile updated successfully',
        user,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// Get all farmers (for customers)
router.get('/farmers', async (req, res) => {
  try {
    const farmers = await User.find({ role: 'farmer', isActive: true })
      .select('-password')
      .lean();
    res.json({
      success: true,
      farmers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get farmer details
router.get('/farmers/:id', async (req, res) => {
  try {
    const farmer = await User.findById(req.params.id)
      .select('-password')
      .lean();
    
    if (!farmer || farmer.role !== 'farmer') {
      return res.status(404).json({
        success: false,
        message: 'Farmer not found',
      });
    }

    res.json({
      success: true,
      farmer,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
