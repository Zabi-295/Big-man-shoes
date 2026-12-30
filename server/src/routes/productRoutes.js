const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');

const router = express.Router();

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/', async (req, res, next) => {
  try {
    const { cat, sub, subcategory, q, search, size, minPrice, maxPrice, sale, salePage, audience, sort } = req.query;
    const filter = { isActive: true };

    if (audience && ['men', 'women', 'kids'].includes(String(audience))) {
      filter.audience = String(audience);
    }

    if (salePage === 'true' || salePage === '1') {
      filter.onSalePage = true;
    }

    if (cat && cat !== 'all') {
      const cats = String(cat).split(',').map((s) => s.trim()).filter(Boolean);
      filter.cat = cats.length > 1 ? { $in: cats } : cats[0];
    }

    const subParam = sub || subcategory;
    if (subParam) {
      const subs = String(subParam).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      if (subs.length) filter.subcategory = { $in: subs };
    }

    const term = q || search;
    if (term && String(term).trim()) {
      const rx = new RegExp(escapeRegex(String(term).trim()), 'i');
      filter.$or = [{ name: rx }, { sub: rx }, { sku: rx }, { description: rx }, { subcategory: rx }];
    }

    if (size && String(size).trim()) {
      filter.sizes = { $regex: new RegExp('^' + escapeRegex(String(size).trim()) + '$', 'i') };
    }

    const min = Number(minPrice);
    const max = Number(maxPrice);
    if (Number.isFinite(min) || Number.isFinite(max)) {
      filter.price = {};
      if (Number.isFinite(min)) filter.price.$gte = min;
      if (Number.isFinite(max)) filter.price.$lte = max;
    }

    if (sale === 'true' || sale === '1') {
      filter.comparePrice = { $gt: 0 };
    }

    let sortSpec = { cardOrder: 1, isFeaturedSale: -1, reviewCount: -1 };
    if (sort === 'price-asc') sortSpec = { price: 1 };
    else if (sort === 'price-desc') sortSpec = { price: -1 };
    else if (sort === 'rating') sortSpec = { rating: -1, reviewCount: -1 };
    else if (sort === 'newest') sortSpec = { createdAt: -1 };

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 24));

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortSpec).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:sku', async (req, res, next) => {
  try {
    const param = String(req.params.sku).trim();
    const query = mongoose.isValidObjectId(param)
      ? { $or: [{ sku: param.toLowerCase() }, { slug: param.toLowerCase() }, { _id: param }], isActive: true }
      : { $or: [{ sku: param.toLowerCase() }, { slug: param.toLowerCase() }], isActive: true };
    const product = await Product.findOne(query);
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const related = await Product.find({
      _id: { $ne: product._id },
      isActive: true,
      $or: [{ audience: product.audience || 'men' }, { cat: product.cat }, { subcategory: product.subcategory }],
    })
      .sort({ isBestSeller: -1, reviewCount: -1 })
      .limit(4)
      .lean();

    res.json({ product, related });
  } catch (err) {
    next(err);
  }
});

router.post('/:sku/reviews', async (req, res, next) => {
  try {
    const { name, rating, comment } = req.body || {};
    if (!name || !String(name).trim()) return res.status(400).json({ message: 'Your name is required.' });
    if (!comment || !String(comment).trim()) return res.status(400).json({ message: 'Review comment is required.' });
    const r = Number(rating);
    if (!Number.isFinite(r) || r < 1 || r > 5) return res.status(400).json({ message: 'Rating must be between 1 and 5.' });

    const product = await Product.findOne({ sku: String(req.params.sku).toLowerCase(), isActive: true });
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    product.reviews.push({
      name: String(name).trim().slice(0, 80),
      rating: Math.round(r),
      comment: String(comment).trim().slice(0, 1000),
      createdAt: new Date(),
    });
    const sum = product.reviews.reduce((acc, rev) => acc + rev.rating, 0);
    product.rating = Math.round((sum / product.reviews.length) * 10) / 10;
    product.reviewCount = Number(product.reviewCount || 0) + 1;
    await product.save();

    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
