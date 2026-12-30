const express = require('express');
const Order = require('../models/Order');
const { phonesMatch } = require('../utils/pricing');
const { createOrderRecord } = require('../utils/orderBuilder');

const router = express.Router();

router.post('/', async (req, res, next) => {
  try {
    const order = await createOrderRecord(req.body || {});
    return res.status(201).json({ success: true, order });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    return next(err);
  }
});

router.get('/:orderNumber', async (req, res, next) => {
  try {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const order = await Order.findOne({ orderNumber });
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.post('/track', async (req, res, next) => {
  try {
    const { orderNumber, phone } = req.body || {};
    if (!orderNumber || !phone) {
      return res.status(400).json({ message: 'Please enter both your order number and phone number.' });
    }
    const order = await Order.findOne({ orderNumber: String(orderNumber).trim().toUpperCase() });
    if (!order || !phonesMatch(order.customer.phone, phone)) {
      return res.status(404).json({ message: 'No order found matching this order number and phone number.' });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
