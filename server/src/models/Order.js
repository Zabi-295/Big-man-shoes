const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    sku: { type: String, required: true },
    name: { type: String, required: true },
    size: { type: String, default: 'US 11' },
    width: { type: String, default: 'Wide 2E' },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
    image: { type: String, default: '' },
    isGiftCard: { type: Boolean, default: false },
    isFreeGift: { type: Boolean, default: false },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    customer: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, default: '', trim: true },
      phone: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      postalCode: { type: String, default: '', trim: true },
      notes: { type: String, default: '', trim: true },
    },
    items: [orderItemSchema],
    shoePairs: { type: Number, default: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    promoCode: { type: String, default: '' },
    discount: { type: Number, default: 0 },
    shippingFee: { type: Number, default: 0 },
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'PKR' },
    giftBoxIncluded: { type: Boolean, default: false },
    benefitChoice: { type: String, enum: ['gift', 'promo'], default: 'gift' },
    giftNote: { type: String, default: '' },
    source: { type: String, enum: ['online', 'manual'], default: 'online' },
    paymentMethod: { type: String, enum: ['cod', 'jazzcash', 'easypaisa'], default: 'cod' },
    paymentDetails: {
      senderNumber: { type: String, default: '' },
      transactionId: { type: String, default: '' },
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending_verification', 'paid'],
      default: 'unpaid',
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Pending',
    },
    statusHistory: [statusHistorySchema],
    stockRestored: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
