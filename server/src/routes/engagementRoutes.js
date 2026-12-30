const express = require('express');
const Newsletter = require('../models/Newsletter');
const ContactMessage = require('../models/ContactMessage');
const { validatePromo } = require('../utils/pricing');
const { getStoreSettings } = require('../utils/settings');

const router = express.Router();

router.post('/promo/validate', async (req, res) => {
  const { code, subtotal = 0 } = req.body || {};
  if (!code || !String(code).trim()) {
    return res.json({ valid: false, code: '', percent: 0, message: 'Please enter a promo code.' });
  }
  const result = await validatePromo(code, Number(subtotal) || 0);
  if (result.valid) {
    return res.json({ ...result, message: `Promo applied: ${result.percent}% off your order.` });
  }
  return res.json({
    valid: false,
    code: '',
    percent: 0,
    message: result.message || 'Invalid promo code. Please check the code and try again.',
  });
});

router.post('/newsletter', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    const settings = getStoreSettings();
    const promoTip = `Use code ${settings.promoCode} for ${settings.promoPercent}% off`;
    const existing = await Newsletter.findOne({ email });
    if (existing) {
      return res.json({ message: `You are already on the VIP list! ${promoTip}.` });
    }
    await Newsletter.create({ email });
    res.status(201).json({ message: `Welcome to the VIP club! ${promoTip} your first order.` });
  } catch (err) {
    next(err);
  }
});

router.post('/contact', async (req, res, next) => {
  try {
    const { name, email, phone = '', subject = 'General Inquiry', message } = req.body || {};
    if (!name || !String(name).trim() || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email)) || !message || !String(message).trim()) {
      return res.status(400).json({ message: 'Please provide your name, a valid email, and your message.' });
    }
    await ContactMessage.create({
      name: String(name).trim().slice(0, 100),
      email: String(email).trim().toLowerCase().slice(0, 120),
      phone: String(phone).trim().slice(0, 30),
      subject: String(subject || 'General Inquiry').trim().slice(0, 150),
      message: String(message).trim().slice(0, 2000),
    });
    res.status(201).json({ message: 'Thank you! Our team will get back to you within 24 hours.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
