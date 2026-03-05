const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

const router = express.Router();

// Temporary in-memory demo users used when MongoDB is not reachable
const mockUsers = {
  'farmer@test.com': { _id: 'mock-farmer-1', name: 'Demo Farmer', email: 'farmer@test.com', role: 'farmer' },
  'customer@test.com': { _id: 'mock-customer-1', name: 'Demo Customer', email: 'customer@test.com', role: 'customer' },
  'admin@test.com': { _id: 'mock-admin-1', name: 'Demo Admin', email: 'admin@test.com', role: 'admin' },
};

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password, role } = req.body;

    if (!name || !email || !phone || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
      });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered',
      });
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role,
      location: {
        type: 'Point',
        coordinates: [0, 0],
      },
    });

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'farm_connect_secret_key_12345_secure_production',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('❌ Register error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Login (supports mock fallback when DB is unavailable)
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    console.log(`📝 Login attempt: ${email} (as role: ${role || 'none'})`);

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // if role supplied, we'll check it below after finding the user

    const isConnected = mongoose.connection && mongoose.connection.readyState === 1;

    if (!isConnected) {
      // Use mock users during development if DB is down
      const mock = mockUsers[email];
      if (!mock) {
        console.log(`❌ User not found (mock): ${email}`);
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      const DEMO_PASSWORD = 'password123';
      if (password !== DEMO_PASSWORD) {
        console.log(`❌ Password mismatch (mock) for: ${email}`);
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      console.log(`✅ Mock user authenticated: ${email}`);
      const token = jwt.sign({ id: mock._id, email: mock.email, role: mock.role }, process.env.JWT_SECRET || 'farm_connect_secret_key_12345_secure_production', { expiresIn: '7d' });

      return res.json({ success: true, message: 'Login successful (mock)', token, user: { id: mock._id, name: mock.name, email: mock.email, role: mock.role } });
    }

    // DB connected: Try to find user in database
    let user = await User.findOne({ email }).select('+password');
    
    // If user not found in DB, try mock users as fallback
    if (!user) {
      const mock = mockUsers[email];
      if (!mock) {
        console.log(`❌ User not found: ${email}`);
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      // check role against mock as well
      if (role && mock.role !== role) {
        console.log(`❌ Role mismatch (mock) for: ${email}`);
        return res.status(403).json({ success: false, message: 'User not registered as this type' });
      }

      const DEMO_PASSWORD = 'password123';
      if (password !== DEMO_PASSWORD) {
        console.log(`❌ Password mismatch for mock user: ${email}`);
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      console.log(`✅ Mock user authenticated: ${email}`);
      const token = jwt.sign({ id: mock._id, email: mock.email, role: mock.role }, process.env.JWT_SECRET || 'farm_connect_secret_key_12345_secure_production', { expiresIn: '7d' });

      return res.json({ success: true, message: 'Login successful (mock)', token, user: { id: mock._id, name: mock.name, email: mock.email, role: mock.role } });
    }

    // enforce client role when DB user exists
    if (role && user.role !== role) {
      console.log(`❌ Role mismatch for: ${email} (expected ${role} got ${user.role})`);
      return res.status(403).json({ success: false, message: 'User not registered as this type' });
    }

    console.log(`✅ User found: ${email}`);
    const isPasswordValid = await user.matchPassword(password);
    if (!isPasswordValid) {
      console.log(`❌ Password mismatch for: ${email}`);
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    console.log(`✅ Password valid for: ${email}`);
    const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, process.env.JWT_SECRET || 'farm_connect_secret_key_12345_secure_production', { expiresIn: '7d' });

    res.json({ success: true, message: 'Login successful', token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    console.error('❌ Login error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
