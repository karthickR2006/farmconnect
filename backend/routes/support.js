const express = require('express');
const router = express.Router();
const SupportTicket = require('../models/SupportTicket');

// POST /api/support - create a new support ticket
router.post('/', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const ticket = new SupportTicket({ name, email, subject, message, user: req.user?.id });
    await ticket.save();

    console.log(' New support ticket created:', ticket._id);
    res.json({ success: true, message: 'Support ticket submitted successfully', ticket });
  } catch (err) {
    console.error('Error creating support ticket:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
