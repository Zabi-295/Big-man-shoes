const express = require('express');
const Product = require('../models/Product');
const Collection = require('../models/Collection');
const PromoCode = require('../models/PromoCode');
const { getStoreSettings } = require('../utils/settings');

const router = express.Router();

router.get('/settings', (req, res) => {
  res.json(getStoreSettings());
});

router.get('/promos/active', async (req, res, next) => {
  try {
    const now = new Date();
    const promos = await PromoCode.find({
      active: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json({
      promos: promos.map((p) => ({ code: p.code, percent: p.percent, label: p.label || '' })),
    });
  } catch (err) {
    next(err);
  }
});

async function attachProductsToCollection(col) {
  const skus = col.productSkus || [];
  const products = skus.length
    ? await Product.find({ sku: { $in: skus }, isActive: true }).lean()
    : [];
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const ordered = skus.map((sku) => bySku.get(sku)).filter(Boolean);
  return { ...col, products: ordered, productCount: ordered.length };
}

router.get('/collections', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.all !== '1') filter.isActive = true;
    const cols = await Collection.find(filter).sort({ order: 1, createdAt: -1 }).lean();
    const result = await Promise.all(cols.map(attachProductsToCollection));
    res.json({ collections: result });
  } catch (err) {
    next(err);
  }
});

router.get('/collections/:slug', async (req, res, next) => {
  try {
    const col = await Collection.findOne({ slug: String(req.params.slug).toLowerCase(), isActive: true }).lean();
    if (!col) return res.status(404).json({ message: 'Collection not found.' });
    const withProducts = await attachProductsToCollection(col);
    res.json({ collection: withProducts });
  } catch (err) {
    next(err);
  }
});

router.get('/storefront', async (req, res, next) => {
  try {
    const [heroProducts, spotlightProducts, saleProducts] = await Promise.all([
      Product.find({ isHero: true, isActive: true }).sort({ heroOrder: 1 }).lean(),
      Product.find({ isBestSeller: true, isActive: true }).sort({ spotlightOrder: 1 }).limit(5).lean(),
      Product.find({ isFeaturedSale: true, isActive: true }).sort({ saleOrder: 1 }).limit(4).lean(),
    ]);

    const hero = heroProducts.map((p) => ({
      sku: p.sku,
      name: p.name,
      audience: p.audience || 'men',
      sizes: p.sizes || [],
      widths: p.widths || [],
      eyebrow: p.heroEyebrow || p.badge || 'BIG MAN SHOES',
      titleLead: p.heroTitleLead || p.name.split(' ')[0].toUpperCase(),
      titleAccent: p.heroTitleAccent || p.name.split(' ').slice(1).join(' ').toUpperCase(),
      desc: p.heroDesc || p.description,
      price: p.price,
      compare: p.comparePrice || 0,
      img: p.heroImage || p.images[0] || '',
      thumbLabel: p.heroThumbLabel || p.name.toUpperCase(),
      stock: p.stock,
    }));

    const spotlight = spotlightProducts.map((p) => ({
      sku: p.sku,
      name: p.name,
      sub: p.spotlightSub || p.sub,
      price: p.price,
      compare: p.comparePrice || 0,
      img: p.images[0] || p.heroImage || '',
      stock: p.stock,
      sizes: p.sizes || [],
      widths: p.widths || [],
    }));

    const homeProducts = saleProducts.map((p) => ({
      sku: p.sku,
      name: p.name,
      cat: p.cat,
      audience: p.audience || 'men',
      sub: p.sub,
      price: p.price,
      compare: p.comparePrice || 0,
      badge: p.badge,
      rating: p.rating,
      reviewCount: p.reviewCount,
      ratingLabel: `${p.rating.toFixed(1)} (${p.reviewCount})`,
      img: p.images[0] || '',
      sizes: p.cardSizes && p.cardSizes.length ? p.cardSizes : p.sizes.slice(0, 4),
      stock: p.stock,
    }));

    const categories = [
      { label: "Men's", sub: 'Sizes US 6 - 12', href: '/men', img: '/images/mayfair-1.jpg', variant: 'default' },
      { label: "Ladies'", sub: 'Sizes US 4 - 10', href: '/women', img: '/images/loafer-1.jpg', variant: 'default' },
      { label: 'Kids', sub: 'School & Play', href: '/kids', img: '/images/aero-2.jpg', variant: 'default' },
      { label: 'Winter Sale -30%', sub: 'Limited Time Offers', href: '/sale', img: '/images/aero-2.jpg', variant: 'sale' },
      { label: 'Gifts & Bundles', sub: 'Free Gifts & E-Gift Cards', href: '/gifts', img: '/images/gift-box.jpg', variant: 'gift' },
      { label: 'All Footwear', sub: 'Full Catalog', href: '/shop', img: '/images/court-4.jpg', variant: 'default' },
    ];

    res.json({
      hero,
      spotlight,
      homeProducts,
      categories,
      settings: getStoreSettings(),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
