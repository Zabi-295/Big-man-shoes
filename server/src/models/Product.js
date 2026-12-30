const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const specSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    value: { type: String, required: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    slug: { type: String, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    cat: { type: String, required: true, enum: ['dress', 'athletic'], index: true },
    audience: { type: String, enum: ['men', 'women', 'kids'], default: 'men', index: true },
    subcategory: { type: String, default: 'oxford', index: true },
    sub: { type: String, default: '' },
    spotlightSub: { type: String, default: '' },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    comparePrice: { type: Number, default: 0 },
    badge: { type: String, default: '' },
    rating: { type: Number, default: 5, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    images: [{ type: String }],
    heroImage: { type: String, default: '' },
    sizes: [{ type: String }],
    cardSizes: [{ type: String }],
    widths: [{ type: String, default: [] }],
    stock: { type: Number, default: 50, min: 0 },
    features: [{ type: String }],
    specs: [specSchema],
    reviews: [reviewSchema],
    isFeaturedSale: { type: Boolean, default: false },
    onSalePage: { type: Boolean, default: false, index: true },
    saleOrder: { type: Number, default: 99 },
    cardOrder: { type: Number, default: 99 },
    isBestSeller: { type: Boolean, default: false },
    isHero: { type: Boolean, default: false },
    spotlightOrder: { type: Number, default: 99 },
    heroOrder: { type: Number, default: 99 },
    heroTitleLead: { type: String, default: '' },
    heroTitleAccent: { type: String, default: '' },
    heroEyebrow: { type: String, default: '' },
    heroThumbLabel: { type: String, default: '' },
    heroDesc: { type: String, default: '' },
    giftEligible: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', sub: 'text', description: 'text', sku: 'text' });

module.exports = mongoose.model('Product', productSchema);
