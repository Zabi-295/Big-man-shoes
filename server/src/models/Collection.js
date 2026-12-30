const mongoose = require('mongoose');

const collectionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    subtitle: { type: String, default: '', trim: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    badge: { type: String, default: '' },
    audience: { type: String, enum: ['all', 'men', 'women', 'kids'], default: 'all' },
    productSkus: [{ type: String }],
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: true },
    order: { type: Number, default: 99 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Collection', collectionSchema);
