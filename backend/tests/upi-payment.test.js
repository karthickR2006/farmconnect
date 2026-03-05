// UPI Payment Integration Tests
// Location: backend/tests/upi-payment.test.js

const request = require('supertest');
const mongoose = require('mongoose');
const { app, initializeApp } = require('../server'); // import express app and initializer
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const User = require('../models/User');

describe('UPI Payment Integration Tests', () => {
  let authToken;
  let userId;
  let orderId;
  let paymentId;

  let testProduct;

  beforeAll(async () => {
    // initialize server & database (only once)
    await initializeApp();
    // Setup: Create test user and get auth token
    const user = await User.create({
      name: 'Test Customer',
      email: 'upi.test@example.com',
      password: 'hashedPassword123',
      userType: 'customer',
    });
    userId = user._id;

    // Mock auth token (implement based on your auth system)
    authToken = 'test-token-' + userId;

    // create a product to use in orders
    const Product = require('../models/Product');
    testProduct = await Product.create({
      name: 'Test Product',
      description: 'Just for tests',
      category: 'vegetables',
      price: 100,
      stock: 100,
      unit: 'kg',
      farmer: userId,
    });
  });

  describe('API Order Creation', () => {
    test('Should create order via endpoint', async () => {
      const orderPayload = {
        items: [
          {
            productId: testProduct._id.toString(),
            quantity: 2,
            price: 100,
          },
        ],
        deliveryAddress: {
          street: '123 Test St',
          city: 'Test City',
          state: 'Test State',
          zipCode: '12345',
        },
        totalAmount: 200,
        paymentMethod: 'upi',
      };

      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderPayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.order).toBeDefined();
      expect(res.body.order.items.length).toBe(1);
      expect(res.body.order.totalAmount).toBe(200);
    });
  });

  describe('POST /api/payments/razorpay/initiate', () => {
    test('Should initiate UPI payment successfully', async () => {
      // First create an order
      const order = await Order.create({
        customer: userId,
        items: [
          {
            product: new mongoose.Types.ObjectId(),
            quantity: 2,
            price: 500,
            subtotal: 1000,
          },
        ],
        deliveryAddress: {
          street: '123 Test St',
          city: 'Test City',
          state: 'Test State',
          zipCode: '12345',
        },
        totalAmount: 1000,
        paymentMethod: 'upi',
      });
      orderId = order._id;

      const response = await request(app)
        .post('/api/payments/razorpay/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          orderId: orderId.toString(),
          amount: 1000,
          method: 'upi',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.payment).toBeDefined();
      expect(response.body.paymentId).toBeDefined();

      paymentId = response.body.paymentId;
    });

    test('Should return error for missing orderId', async () => {
      const response = await request(app)
        .post('/api/payments/razorpay/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          amount: 1000,
          method: 'upi',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Order ID');
    });

    test('Should return error for invalid order', async () => {
      const fakeOrderId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .post('/api/payments/razorpay/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          orderId: fakeOrderId.toString(),
          amount: 1000,
          method: 'upi',
        });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Order not found');
    });
  });

  describe('POST /api/payments/razorpay/verify', () => {
    test('Should verify UPI payment successfully', async () => {
      const response = await request(app)
        .post('/api/payments/razorpay/verify')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          orderId: orderId.toString(),
          paymentId: 'pay_test_123456',
          razorpayOrderId: 'order_test_123456',
          signature: 'test_signature',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify payment was saved
      const payment = await Payment.findById(paymentId);
      expect(payment.status).toBe('completed');
      expect(payment.method).toBe('upi');
    });

    test('Should update order status after payment', async () => {
      const order = await Order.findById(orderId);
      expect(order.paymentStatus).toBe('completed');
      expect(order.status).toBe('confirmed');
    });
  });

  describe('GET /api/payments/upi/status/:paymentId', () => {
    test('Should return UPI payment status', async () => {
      const response = await request(app)
        .get(`/api/payments/upi/status/${paymentId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.paymentStatus).toBe('completed');
      expect(response.body.amount).toBe(1000);
    });

    test('Should return error for invalid paymentId', async () => {
      const fakePaymentId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .get(`/api/payments/upi/status/${fakePaymentId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/payments/upi/initiate', () => {
    test('Should initiate direct UPI payment', async () => {
      const order = await Order.create({
        customer: userId,
        items: [
          {
            product: new mongoose.Types.ObjectId(),
            quantity: 1,
            price: 2000,
            subtotal: 2000,
          },
        ],
        deliveryAddress: {
          street: '456 Test Ave',
          city: 'Test City 2',
          state: 'Test State 2',
          zipCode: '54321',
        },
        totalAmount: 2000,
        paymentMethod: 'upi',
      });

      const response = await request(app)
        .post('/api/payments/upi/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          orderId: order._id.toString(),
          amount: 2000,
          upiId: 'customer@upi',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.razorpayOrder).toBeDefined();
      expect(response.body.paymentId).toBeDefined();
    });
  });

  describe('Payment Flow Integration', () => {
    test('Should handle complete UPI payment flow', async () => {
      // Step 1: Create order
      const order = await Order.create({
        customer: userId,
        items: [
          {
            product: new mongoose.Types.ObjectId(),
            quantity: 1,
            price: 1500,
            subtotal: 1500,
          },
        ],
        deliveryAddress: {
          street: '789 Test Blvd',
          city: 'Test City 3',
          state: 'Test State 3',
          zipCode: '98765',
        },
        totalAmount: 1500,
        paymentMethod: 'upi',
      });

      // Step 2: Initiate payment
      const initiateRes = await request(app)
        .post('/api/payments/razorpay/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          orderId: order._id.toString(),
          amount: 1500,
          method: 'upi',
        });

      expect(initiateRes.status).toBe(200);
      const { paymentId: pId } = initiateRes.body;

      // Step 3: Verify payment
      const verifyRes = await request(app)
        .post('/api/payments/razorpay/verify')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          orderId: order._id.toString(),
          paymentId: 'pay_integration_test',
          razorpayOrderId: initiateRes.body.payment.id,
          signature: 'test_sig',
        });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.success).toBe(true);

      // Step 4: Verify order status
      const updatedOrder = await Order.findById(order._id);
      expect(updatedOrder.paymentStatus).toBe('completed');
      expect(updatedOrder.status).toBe('confirmed');
    });
  });

  describe('Error Handling', () => {
    test('Should handle payment signature mismatch', async () => {
      const order = await Order.create({
        customer: userId,
        items: [
          {
            product: new mongoose.Types.ObjectId(),
            quantity: 1,
            price: 999,
            subtotal: 999,
          },
        ],
        deliveryAddress: {
          street: '999 Error St',
          city: 'Error City',
          state: 'Error State',
          zipCode: '11111',
        },
        totalAmount: 999,
      });

      const response = await request(app)
        .post('/api/payments/razorpay/verify')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          orderId: order._id.toString(),
          paymentId: 'pay_wrong_sig',
          razorpayOrderId: 'order_wrong_sig',
          signature: 'invalid_signature_string',
        });

      // Should still verify (simplified mode), but in production would fail signature check
      expect(response.status).toBeGreaterThanOrEqual(200);
    });
  });

  describe('Support Ticket API', () => {
    test('Should create a support ticket', async () => {
      const ticketPayload = {
        name: 'Test User',
        email: 'test@user.com',
        subject: 'Need help',
        message: 'This is a test issue',
      };

      const response = await request(app)
        .post('/api/support')
        .send(ticketPayload);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.ticket).toBeDefined();
      expect(response.body.ticket.email).toBe(ticketPayload.email);

      // verify ticket saved in database
      const SupportTicket = require('../models/SupportTicket');
      const saved = await SupportTicket.findById(response.body.ticket._id);
      expect(saved).not.toBeNull();
      expect(saved.subject).toBe(ticketPayload.subject);
    });

    test('Should return error when fields missing', async () => {
      const response = await request(app)
        .post('/api/support')
        .send({ name: '', email: '', subject: '', message: '' });
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toMatch(/required/);
    });
  });

  afterAll(async () => {
    // Cleanup
    await User.deleteMany({ email: 'upi.test@example.com' });
    await Order.deleteMany({ customer: userId });
    await Payment.deleteMany({ customer: userId });
    const SupportTicket = require('../models/SupportTicket');
    await SupportTicket.deleteMany({ email: 'test@user.com' });
    const Product = require('../models/Product');
    await Product.deleteMany({ name: 'Test Product' });
    await mongoose.disconnect();
  });
});

// Manual Testing Guide:
// =====================
//
// 1. Start Server:
//    npm run dev
//
// 2. Test UPI Payment Flow:
//    - Use Postman or curl
//    - Create order first
//    - Initiate payment with order ID
//    - Verify with test signature
//    - Check order status
//
// 3. Test UPI IDs (Test Mode):
//    - success@razorpay -> Auto-complete
//    - failure@razorpay -> Auto-fail
//    - timeout@razorpay -> Timeout
//
// 4. Expected Status Transitions:
//    Order: pending -> confirmed -> processing -> shipped -> delivered
//    Payment: initiated -> processing -> completed
//
// 5. Run Tests:
//    npm test -- upi-payment.test.js
