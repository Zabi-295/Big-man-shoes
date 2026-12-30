const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Newsletter = require('../models/Newsletter');
const ContactMessage = require('../models/ContactMessage');
const PromoCode = require('../models/PromoCode');
const Collection = require('../models/Collection');
const { protectAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { decrementStock, restoreStock } = require('../utils/stock');
const { getFreeGiftItems } = require('../utils/gifts');
const { getStoreSettings, updateStoreSettings, TEXT_DEFAULTS } = require('../utils/settings');
const { createOrderRecord, VALID_STATUSES } = require('../utils/orderBuilder');

const router = express.Router();
router.use(protectAdmin);



const AUDIENCE_SIZE_PRESETS = {
  men: ['US 6', 'US 7', 'US 8', 'US 9', 'US 10', 'US 11', 'US 12'],
  women: ['US 4', 'US 5', 'US 6', 'US 7', 'US 8', 'US 9', 'US 10'],
  kids: ['US 10K', 'US 11K', 'US 12K', 'US 13K', 'US 1', 'US 2', 'US 3', 'US 4', 'US 5'],
};

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function toStrArray(value) {
  if (value === undefined || value === null) return undefined;
  if (Array.isArray(value)) return value.map((s) => String(s).trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  return [];
}

function normalizeSizes(arr) {
  return (arr || [])
    .map((s) => {
      const t = String(s).trim().toUpperCase().replace(/\s+/g, ' ');
      if (!t) return '';
      if (t.startsWith('US ')) return t;
      if (/^\d/.test(t)) return `US ${t}`;
      return String(s).trim();
    })
    .filter(Boolean);
}

async function uniqueSlug(base, excludeId, Model = Product) {
  let candidate = base || 'item';
  let counter = 2;
  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const found = await Model.exists(query);
    if (!found) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

async function normalizeProductPayload(body, existing = null) {
  const data = {};

  if (body.name !== undefined || !existing) {
    const name = String(body.name ?? '').trim();
    if (!name) throw new Error('Product name is required.');
    data.name = name;
  }

  if (body.sku !== undefined || !existing) {
    const rawSku = body.sku ? String(body.sku).trim() : data.name || existing.name;
    const sku = slugify(rawSku);
    if (!sku) throw new Error('Valid SKU is required.');
    const query = { sku };
    if (existing) query._id = { $ne: existing._id };
    const clash = await Product.exists(query);
    if (clash) throw new Error(`SKU "${sku}" already exists. Please choose a unique SKU.`);
    data.sku = sku;
  }

  if (body.slug !== undefined || !existing) {
    const baseSlug = slugify(!existing ? (body.slug || data.sku || body.name) : (body.slug || data.name || existing.sku));
    data.slug = await uniqueSlug(baseSlug, existing?._id, Product);
  }

  if (body.cat !== undefined || !existing) {
    data.cat = body.cat === 'athletic' ? 'athletic' : 'dress';
  }

  if (body.audience !== undefined || !existing) {
    const aud = String(body.audience || existing?.audience || 'men');
    data.audience = ['men', 'women', 'kids'].includes(aud) ? aud : 'men';
  }

  const strFields = [
    'subcategory',
    'sub',
    'spotlightSub',
    'description',
    'badge',
    'heroImage',
    'heroTitleLead',
    'heroTitleAccent',
    'heroEyebrow',
    'heroThumbLabel',
    'heroDesc',
  ];
  for (const field of strFields) {
    if (body[field] !== undefined) data[field] = String(body[field] ?? '').trim();
  }

  const numFields = ['price', 'comparePrice', 'rating', 'reviewCount', 'saleOrder', 'spotlightOrder', 'heroOrder', 'cardOrder'];
  for (const field of numFields) {
    if (body[field] !== undefined) {
      const n = Number(body[field]);
      if (!Number.isFinite(n) || n < 0) throw new Error(`${field} must be a non-negative number.`);
      data[field] = n;
    } else if (!existing && field === 'price') {
      throw new Error('Product price is required.');
    }
  }

  if (body.stock !== undefined || !existing) {
    const s = Math.floor(Number(body.stock ?? 0));
    if (!Number.isFinite(s) || s < 0) throw new Error('Stock must be a non-negative whole number.');
    data.stock = s;
  }

  const boolFields = ['isFeaturedSale', 'isBestSeller', 'isHero', 'giftEligible', 'isActive', 'onSalePage'];
  for (const field of boolFields) {
    if (body[field] !== undefined) data[field] = Boolean(body[field]);
  }

  const arrFields = ['images', 'sizes', 'cardSizes', 'features'];
  for (const field of arrFields) {
    const parsed = toStrArray(body[field]);
    if (parsed !== undefined) {
      data[field] = field === 'sizes' || field === 'cardSizes' ? normalizeSizes(parsed) : parsed;
    }
  }

  const audienceForSizes = data.audience || existing?.audience || 'men';
  if (body.sizes === undefined && (!existing || body.audience !== undefined)) {
    const preset = AUDIENCE_SIZE_PRESETS[audienceForSizes] || AUDIENCE_SIZE_PRESETS.men;
    data.sizes = [...preset];
  }

  const mergedSizes = data.sizes ?? existing?.sizes ?? [];
  if (!mergedSizes.length) data.sizes = [...(AUDIENCE_SIZE_PRESETS[audienceForSizes] || AUDIENCE_SIZE_PRESETS.men)];

  const mergedCardSizes = data.cardSizes ?? existing?.cardSizes ?? [];
  if (!mergedCardSizes.length) {
    data.cardSizes = (data.sizes || mergedSizes).slice(0, 4);
  }


  const mergedImages = data.images ?? existing?.images ?? [];
  if (mergedImages.length && (data.heroImage === '' || (!existing?.heroImage && !data.heroImage))) {
    data.heroImage = mergedImages[0];
  }

  if (body.specs !== undefined) {
    if (Array.isArray(body.specs)) {
      data.specs = body.specs
        .map((s) => ({ label: String(s?.label || '').trim(), value: String(s?.value || '').trim() }))
        .filter((s) => s.label && s.value);
    } else if (typeof body.specs === 'string') {
      data.specs = body.specs
        .split('\n')
        .map((line) => line.split(':'))
        .filter((parts) => parts.length >= 2)
        .map((parts) => ({ label: parts[0].trim(), value: parts.slice(1).join(':').trim() }));
    }
  }

  return data;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfMonth(date) {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function summarizeOrders(list) {
  return list.reduce(
    (acc, o) => {
      acc.orders += 1;
      acc.revenue += Number(o.total || 0);
      acc.discount += Number(o.discount || 0);
      acc.pairs += Number(o.shoePairs || 0);
      const freeItems = (o.items || []).filter((i) => i.isFreeGift).reduce((s, i) => s + Number(i.qty || 1), 0);
      acc.giftItems += freeItems;
      if (freeItems > 0 || o.giftBoxIncluded) acc.giftOrders += 1;
      return acc;
    },
    { orders: 0, revenue: 0, discount: 0, pairs: 0, giftOrders: 0, giftItems: 0 }
  );
}

router.get('/stats', async (req, res, next) => {
  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = startOfMonth(now);

    const [
      totalProducts,
      lowStockCount,
      lowStockProducts,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      revenueAgg,
      recentOrders,
      unreadMessages,
      subscribersCount,
      nonCancelled,
    ] = await Promise.all([
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ stock: { $lte: 5 } }),
      Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(10).lean(),
      Order.countDocuments({}),
      Order.countDocuments({ status: 'Pending' }),
      Order.countDocuments({ status: 'Delivered' }),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Order.find({}).sort({ createdAt: -1 }).limit(8).lean(),
      ContactMessage.countDocuments({ isRead: false }),
      Newsletter.countDocuments({}),
      Order.find({ status: { $ne: 'Cancelled' } }).select('createdAt total giftBoxIncluded items').lean(),
    ]);

    const revenue = revenueAgg[0]?.total || 0;
    const inRange = (from, to) =>
      nonCancelled.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= from.getTime() && (to ? t < to.getTime() : true);
      });

    res.json({
      stats: {
        totalProducts,
        lowStockCount,
        lowStockProducts,
        totalOrders,
        pendingOrders,
        deliveredOrders,
        revenue,
        todayRevenue: summarizeOrders(inRange(todayStart, null)).revenue,
        todayOrders: inRange(todayStart, null).length,
        weekRevenue: summarizeOrders(inRange(weekStart, null)).revenue,
        monthRevenue: summarizeOrders(inRange(monthStart, null)).revenue,
        pendingGiftOrders: nonCancelled.filter((o) => o.giftBoxIncluded).length,
        recentOrders,
        unreadMessages,
        subscribersCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/analytics', async (req, res, next) => {
  try {
    const now = new Date();
    const dayMs = 24 * 60 * 60 * 1000;
    const todayStart = startOfDay(now);
    const yesterdayStart = new Date(todayStart.getTime() - dayMs);
    const monthStart = startOfMonth(now);
    const lastMonthStart = new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1);

    const orders = await Order.find({ createdAt: { $gte: new Date(now.getTime() - 400 * dayMs) } })
      .select('createdAt total subtotal discount shippingFee shoePairs items giftBoxIncluded status orderNumber customer paymentMethod')
      .sort({ createdAt: -1 })
      .lean();

    const valid = orders.filter((o) => o.status !== 'Cancelled');
    const inRange = (from, to) =>
      valid.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= from.getTime() && (to ? t < to.getTime() : true);
      });

    const daily = [];
    for (let i = 13; i >= 0; i -= 1) {
      const dayStart = new Date(todayStart.getTime() - i * dayMs);
      const dayEnd = new Date(dayStart.getTime() + dayMs);
      const s = summarizeOrders(inRange(dayStart, dayEnd));
      daily.push({
        date: dayStart.toISOString().slice(0, 10),
        label: dayStart.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }),
        ...s,
      });
    }

    const weekly = [];
    for (let w = 7; w >= 0; w -= 1) {
      const weekEnd = new Date(todayStart.getTime() - w * 7 * dayMs + dayMs);
      const weekStart = new Date(weekEnd.getTime() - 7 * dayMs);
      const s = summarizeOrders(inRange(weekStart, weekEnd));
      weekly.push({
        label: `${weekStart.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} - ${new Date(weekEnd.getTime() - dayMs).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`,
        revenue: s.revenue,
        orders: s.orders,
        giftOrders: s.giftOrders,
      });
    }

    const monthly = [];
    for (let m = 5; m >= 0; m -= 1) {
      const mStart = new Date(monthStart.getFullYear(), monthStart.getMonth() - m, 1);
      const mEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() - m + 1, 1);
      const s = summarizeOrders(inRange(mStart, mEnd));
      monthly.push({
        key: `${mStart.getFullYear()}-${String(mStart.getMonth() + 1).padStart(2, '0')}`,
        label: mStart.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
        revenue: s.revenue,
        orders: s.orders,
        pairs: s.pairs,
        giftOrders: s.giftOrders,
      });
    }

    const productMap = new Map();
    for (const o of inRange(new Date(now.getTime() - 30 * dayMs), null)) {
      for (const item of o.items || []) {
        if (item.isFreeGift || item.isGiftCard) continue;
        const prev = productMap.get(item.sku) || { sku: item.sku, name: item.name, image: item.image, qty: 0, revenue: 0 };
        prev.qty += item.qty;
        prev.revenue += item.price * item.qty;
        productMap.set(item.sku, prev);
      }
    }

    const recentGiftOrders = orders
      .filter((o) => o.status !== 'Cancelled' && ((o.items || []).some((i) => i.isFreeGift) || o.giftBoxIncluded))
      .slice(0, 20)
      .map((o) => ({
        _id: o._id,
        orderNumber: o.orderNumber,
        customer: o.customer,
        status: o.status,
        createdAt: o.createdAt,
        giftBoxIncluded: o.giftBoxIncluded,
        items: (o.items || []).filter((i) => i.isFreeGift),
      }));

    res.json({
      analytics: {
        periods: {
          today: summarizeOrders(inRange(todayStart, null)),
          yesterday: summarizeOrders(inRange(yesterdayStart, todayStart)),
          last7Days: summarizeOrders(inRange(new Date(now.getTime() - 7 * dayMs), null)),
          prev7Days: summarizeOrders(inRange(new Date(now.getTime() - 14 * dayMs), new Date(now.getTime() - 7 * dayMs))),
          last30Days: summarizeOrders(inRange(new Date(now.getTime() - 30 * dayMs), null)),
          prev30Days: summarizeOrders(inRange(new Date(now.getTime() - 60 * dayMs), new Date(now.getTime() - 30 * dayMs))),
          thisMonth: summarizeOrders(inRange(monthStart, null)),
          lastMonth: summarizeOrders(inRange(lastMonthStart, monthStart)),
        },
        daily,
        weekly,
        monthly,
        topProducts: Array.from(productMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 8),
        giftSummary: {
          totalGiftOrders: valid.filter((o) => (o.items || []).some((i) => i.isFreeGift) || o.giftBoxIncluded).length,
          totalGiftItems: valid.reduce(
            (s, o) => s + (o.items || []).filter((i) => i.isFreeGift).reduce((x, i) => x + Number(i.qty || 1), 0),
            0
          ),
          recentGiftOrders,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const products = await Product.find({}).sort({ cardOrder: 1, isActive: -1, saleOrder: 1, createdAt: -1 }).lean();
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.put('/products/reorder', async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const ops = ids
      .filter((id) => mongoose.isValidObjectId(id))
      .map((id, idx) => ({
        updateOne: { filter: { _id: id }, update: { $set: { cardOrder: idx + 1 } } },
      }));
    if (ops.length) await Product.bulkWrite(ops);
    const products = await Product.find({}).sort({ cardOrder: 1, saleOrder: 1 }).lean();
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const data = await normalizeProductPayload(req.body || {});
    const product = await Product.create(data);
    res.status(201).json({ product });
  } catch (err) {
    if (err.message && err.name === 'Error') return res.status(400).json({ message: err.message });
    next(err);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    const product = mongoose.isValidObjectId(req.params.id)
      ? await Product.findById(req.params.id)
      : await Product.findOne({ sku: String(req.params.id).toLowerCase() });
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const data = await normalizeProductPayload(req.body || {}, product);
    Object.assign(product, data);
    await product.save();
    res.json({ product });
  } catch (err) {
    if (err.message && err.name === 'Error') return res.status(400).json({ message: err.message });
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Please select an image file (JPG, PNG, WEBP or SVG).' });
  if (req.file.buffer) {
    const base64 = req.file.buffer.toString('base64');
    return res.status(201).json({ url: `data:${req.file.mimetype};base64,${base64}` });
  }
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

router.get('/orders', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') filter.status = String(req.query.status);
    if (req.query.gifts === '1') filter.giftBoxIncluded = true;
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(500).lean();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.post('/orders/manual', async (req, res, next) => {
  try {
    const body = { ...(req.body || {}), source: 'manual' };
    if (!body.status) body.status = 'Confirmed';
    const order = await createOrderRecord(body);
    res.status(201).json({ success: true, order });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    next(err);
  }
});

router.put('/orders/:id', async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const allowedPayment = ['unpaid', 'pending_verification', 'paid'];
    const { status, paymentStatus, note, giftBoxIncluded, giftNote } = req.body || {};

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid order status.' });
      }
      if (status === 'Cancelled' && !order.stockRestored) {
        await restoreStock(order.items);
        order.stockRestored = true;
      } else if (status !== 'Cancelled' && order.stockRestored) {
        const result = await decrementStock(order.items);
        if (!result.ok) {
          return res.status(409).json({ message: `Cannot reopen order: insufficient stock for ${result.failedSku}.` });
        }
        order.stockRestored = false;
      }
      if (order.status !== status) {
        order.status = status;
        order.statusHistory.push({
          status,
          note: String(note || '').trim().slice(0, 300) || `Order marked ${status}`,
          at: new Date(),
        });
      } else if (note) {
        order.statusHistory.push({ status, note: String(note).trim().slice(0, 300), at: new Date() });
      }
    }

    if (paymentStatus !== undefined) {
      if (!allowedPayment.includes(paymentStatus)) {
        return res.status(400).json({ message: 'Invalid payment status.' });
      }
      order.paymentStatus = paymentStatus;
    }

    if (giftBoxIncluded !== undefined) {
      const want = Boolean(giftBoxIncluded);
      const existingFree = order.items.filter((i) => i.isFreeGift);
      if (want && existingFree.length === 0) {
        for (const g of getFreeGiftItems()) order.items.push(g);
        order.giftBoxIncluded = true;
        order.benefitChoice = 'gift';
        order.statusHistory.push({ status: order.status, note: 'Free gift trio added by admin', at: new Date() });
      } else if (!want && existingFree.length > 0) {
        order.items = order.items.filter((i) => !i.isFreeGift);
        order.giftBoxIncluded = false;
        order.benefitChoice = 'promo';
        order.statusHistory.push({ status: order.status, note: 'Free gift trio removed by admin', at: new Date() });
      } else {
        order.giftBoxIncluded = want;
      }
    }

    if (giftNote !== undefined) {
      order.giftNote = String(giftNote).trim().slice(0, 300);
    }

    await order.save();
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.get('/promos', async (req, res, next) => {
  try {
    const promos = await PromoCode.find({}).sort({ createdAt: -1 }).lean();
    res.json({ promos });
  } catch (err) {
    next(err);
  }
});

async function generateUniquePromoCode(prefix = 'BMS') {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 30; i += 1) {
    let s = '';
    for (let j = 0; j < 6; j += 1) s += alphabet[Math.floor(Math.random() * alphabet.length)];
    const candidate = `${prefix}-${s}`;
    const exists = await PromoCode.exists({ code: candidate });
    if (!exists) return candidate;
  }
  return `BMS-${Date.now().toString(36).toUpperCase()}`;
}

router.post('/promos', async (req, res, next) => {
  try {
    const body = req.body || {};
    const percent = Number(body.percent);
    if (!Number.isFinite(percent) || percent < 1 || percent > 100) {
      return res.status(400).json({ message: 'Promo percent must be between 1 and 100.' });
    }
    let code = String(body.code || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!code) code = await generateUniquePromoCode(String(body.prefix || 'BMS'));
    if (!/^[A-Z0-9-]{3,30}$/.test(code)) {
      return res.status(400).json({ message: 'Code must be 3-30 letters, numbers or hyphens (no spaces).' });
    }
    const exists = await PromoCode.exists({ code });
    if (exists) return res.status(409).json({ message: `Promo code ${code} already exists.` });

    const promo = await PromoCode.create({
      code,
      percent: Math.round(percent),
      active: body.active !== undefined ? Boolean(body.active) : true,
      label: String(body.label || '').trim().slice(0, 120),
      maxUses: Math.max(0, Math.floor(Number(body.maxUses || 0))),
      minSubtotal: Math.max(0, Number(body.minSubtotal || 0)),
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
    });
    res.status(201).json({ promo });
  } catch (err) {
    next(err);
  }
});

router.put('/promos/:id', async (req, res, next) => {
  try {
    const promo = await PromoCode.findById(req.params.id);
    if (!promo) return res.status(404).json({ message: 'Promo code not found.' });
    const body = req.body || {};
    if (body.percent !== undefined) {
      const p = Number(body.percent);
      if (!Number.isFinite(p) || p < 1 || p > 100) return res.status(400).json({ message: 'Percent must be 1-100.' });
      promo.percent = Math.round(p);
    }
    if (body.active !== undefined) promo.active = Boolean(body.active);
    if (body.label !== undefined) promo.label = String(body.label).trim().slice(0, 120);
    if (body.maxUses !== undefined) promo.maxUses = Math.max(0, Math.floor(Number(body.maxUses) || 0));
    if (body.minSubtotal !== undefined) promo.minSubtotal = Math.max(0, Number(body.minSubtotal) || 0);
    if (body.expiresAt !== undefined) promo.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
    await promo.save();
    res.json({ promo });
  } catch (err) {
    next(err);
  }
});

router.delete('/promos/:id', async (req, res, next) => {
  try {
    const promo = await PromoCode.findByIdAndDelete(req.params.id);
    if (!promo) return res.status(404).json({ message: 'Promo code not found.' });
    res.json({ message: `Promo code ${promo.code} deleted.` });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (req, res, next) => {
  try {
    res.json({ settings: getStoreSettings(), textDefaults: TEXT_DEFAULTS });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const settings = await updateStoreSettings(req.body || {});
    res.json({ settings, message: 'Store settings saved successfully.' });
  } catch (err) {
    return res.status(400).json({ message: err.message || 'Could not save settings.' });
  }
});

router.get('/collections', async (req, res, next) => {
  try {
    const cols = await Collection.find({}).sort({ order: 1, createdAt: -1 }).lean();
    const skus = [...new Set(cols.flatMap((c) => c.productSkus || []))];
    const products = skus.length ? await Product.find({ sku: { $in: skus } }).select('sku name price images').lean() : [];
    const map = new Map(products.map((p) => [p.sku, p]));
    res.json({
      collections: cols.map((c) => ({
        ...c,
        products: (c.productSkus || []).map((s) => map.get(s)).filter(Boolean),
      })),
    });
  } catch (err) {
    next(err);
  }
});

async function normalizeCollectionPayload(body, existing = null) {
  const data = {};
  if (body.name !== undefined || !existing) {
    const name = String(body.name || '').trim();
    if (!name) throw new Error('Collection name is required.');
    data.name = name;
  }
  if (body.slug !== undefined || !existing) {
    const base = slugify(!existing ? (body.slug || data.name) : (body.slug || data.name || existing.slug));
    data.slug = await uniqueSlug(base, existing?._id, Collection);
  }
  for (const f of ['subtitle', 'description', 'image', 'badge']) {
    if (body[f] !== undefined) data[f] = String(body[f] ?? '').trim();
  }
  if (body.audience !== undefined) {
    data.audience = ['all', 'men', 'women', 'kids'].includes(body.audience) ? body.audience : 'all';
  }
  if (body.order !== undefined) {
    const o = Number(body.order);
    data.order = Number.isFinite(o) && o >= 0 ? o : 99;
  }
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
  if (body.isFeatured !== undefined) data.isFeatured = Boolean(body.isFeatured);
  const skus = toStrArray(body.productSkus);
  if (skus !== undefined) {
    data.productSkus = [...new Set(skus.map((s) => s.toLowerCase()))];
  }
  return data;
}

router.post('/collections', async (req, res, next) => {
  try {
    const data = await normalizeCollectionPayload(req.body || {});
    const col = await Collection.create(data);
    res.status(201).json({ collection: col });
  } catch (err) {
    if (err.message && err.name === 'Error') return res.status(400).json({ message: err.message });
    next(err);
  }
});

router.put('/collections/:id', async (req, res, next) => {
  try {
    const col = await Collection.findById(req.params.id);
    if (!col) return res.status(404).json({ message: 'Collection not found.' });
    const data = await normalizeCollectionPayload(req.body || {}, col);
    Object.assign(col, data);
    await col.save();
    res.json({ collection: col });
  } catch (err) {
    if (err.message && err.name === 'Error') return res.status(400).json({ message: err.message });
    next(err);
  }
});

router.delete('/collections/:id', async (req, res, next) => {
  try {
    const col = await Collection.findByIdAndDelete(req.params.id);
    if (!col) return res.status(404).json({ message: 'Collection not found.' });
    res.json({ message: 'Collection deleted.' });
  } catch (err) {
    next(err);
  }
});

router.get('/newsletter', async (req, res, next) => {
  try {
    const subscribers = await Newsletter.find({}).sort({ createdAt: -1 }).lean();
    res.json({ subscribers });
  } catch (err) {
    next(err);
  }
});

router.delete('/newsletter/:id', async (req, res, next) => {
  try {
    await Newsletter.findByIdAndDelete(req.params.id);
    res.json({ message: 'Subscriber removed.' });
  } catch (err) {
    next(err);
  }
});

router.get('/messages', async (req, res, next) => {
  try {
    const messages = await ContactMessage.find({}).sort({ isRead: 1, createdAt: -1 }).limit(300).lean();
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

router.put('/messages/:id', async (req, res, next) => {
  try {
    const msg = await ContactMessage.findById(req.params.id);
    if (!msg) return res.status(404).json({ message: 'Message not found.' });
    msg.isRead = req.body?.isRead !== undefined ? Boolean(req.body.isRead) : true;
    await msg.save();
    res.json({ message: msg });
  } catch (err) {
    next(err);
  }
});

router.delete('/messages/:id', async (req, res, next) => {
  try {
    await ContactMessage.findByIdAndDelete(req.params.id);
    res.json({ message: 'Message deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
