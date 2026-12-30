const Order = require('../models/Order');
const Product = require('../models/Product');
const { getStoreSettings } = require('./settings');
const { validatePromo, recordPromoUsage } = require('./pricing');
const { decrementStock, restoreStock } = require('./stock');
const { getFreeGiftItems } = require('./gifts');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '');
}

async function generateOrderNumber() {
  for (let attempt = 0; attempt < 20; attempt++) {
    let suffix = '';
    for (let i = 0; i < 8; i++) {
      suffix += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    const candidate = `BMS-${suffix}`;
    const exists = await Order.exists({ orderNumber: candidate });
    if (!exists) return candidate;
  }
  throw httpError(500, 'Could not generate a unique order number.');
}

async function createOrderRecord(input = {}) {
  const settings = getStoreSettings();
  const {
    customer = {},
    items,
    promoCode,
    paymentMethod = 'cod',
    paymentDetails = {},
    benefitChoice = 'gift',
    status = 'Pending',
    paymentStatus,
    source = 'online',
    note = '',
    giftNote = '',
    shippingFeeOverride,
  } = input;

  const cleanStr = (v, max = 200) => String(v || '').trim().slice(0, max);
  const fullName = cleanStr(customer.fullName, 100);
  const phone = cleanStr(customer.phone, 40);
  const address = cleanStr(customer.address, 300);
  const city = cleanStr(customer.city, 80);

  if (!fullName || !phone || !address || !city) {
    throw httpError(400, 'Please provide full name, phone number, delivery address, and city.');
  }
  if (normalizePhoneDigits(phone).length < 10) {
    throw httpError(400, 'Please enter a valid phone number (at least 10 digits).');
  }

  const email = cleanStr(customer.email, 120).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError(400, 'Please enter a valid email address.');
  }

  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw httpError(400, 'Order bag is empty or contains too many items.');
  }

  const shoeReqs = [];
  const giftReqs = [];
  for (const raw of items) {
    const rawSku = String(raw.sku || '').trim().toLowerCase();
    if (raw.isFreeGift === true || rawSku.startsWith('free-gift-')) continue;
    const qty = Math.floor(Number(raw.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
      throw httpError(400, 'Invalid quantity in bag.');
    }
    const isGift = raw.isGiftCard === true || rawSku.startsWith('egift-');
    if (isGift) {
      const amount = Number(rawSku.startsWith('egift-') ? rawSku.split('-')[1] : raw.price);
      if (!settings.giftCardAmounts.includes(amount)) {
        throw httpError(400, 'Invalid E-Gift Card amount.');
      }
      giftReqs.push({ amount, qty });
    } else {
      if (!rawSku) throw httpError(400, 'Invalid product in bag.');
      shoeReqs.push({ sku: rawSku, qty, size: cleanStr(raw.size, 20), width: cleanStr(raw.width, 40) });
    }
  }

  if (shoeReqs.length === 0 && giftReqs.length === 0) {
    throw httpError(400, 'Order must include at least one shoe or E-Gift Card.');
  }

  const uniqueSkus = [...new Set(shoeReqs.map((s) => s.sku))];
  const dbProducts = uniqueSkus.length ? await Product.find({ sku: { $in: uniqueSkus }, isActive: true }) : [];
  const productMap = new Map(dbProducts.map((p) => [p.sku, p]));

  const shoeTotalsBySku = new Map();
  const orderItems = [];
  for (const req of shoeReqs) {
    const product = productMap.get(req.sku);
    if (!product) throw httpError(400, 'One of the items in bag is no longer available.');
    shoeTotalsBySku.set(product.sku, (shoeTotalsBySku.get(product.sku) || 0) + req.qty);
    const size = product.sizes.includes(req.size) ? req.size : product.sizes[0] || 'US 11';
    const width = product.widths.includes(req.width) ? req.width : product.widths[0] || 'Standard D';
    orderItems.push({
      product: product._id,
      sku: product.sku,
      name: product.name,
      size,
      width,
      price: product.price,
      qty: req.qty,
      image: product.images[0] || '',
      isGiftCard: false,
    });
  }

  for (const [sku, totalQty] of shoeTotalsBySku.entries()) {
    const product = productMap.get(sku);
    if (product.stock < totalQty) {
      throw httpError(409, `Insufficient stock for ${product.name}. Only ${product.stock} pair(s) left in stock.`);
    }
  }

  for (const g of giftReqs) {
    orderItems.push({
      sku: `egift-${g.amount}`,
      name: `Big Man Shoes E-Gift Card (Rs ${g.amount.toLocaleString('en-US')})`,
      size: 'Digital',
      width: 'E-Delivery',
      price: g.amount,
      qty: g.qty,
      image: '/images/gift-box.jpg',
      isGiftCard: true,
    });
  }

  const shoePairs = orderItems.reduce((sum, item) => sum + (item.isGiftCard ? 0 : item.qty), 0);
  const giftsEnabled = settings.giftEnabled !== false;
  const giftTierCount = !giftsEnabled ? 0 : shoePairs >= 4 ? 3 : shoePairs >= 3 ? 2 : 0;
  const giftQualified = giftTierCount > 0;
  const mode = settings.promoGiftMode || 'either';
  const requestedChoice = benefitChoice === 'promo' ? 'promo' : 'gift';

  let giveGifts = false;
  let allowPromo = true;
  let effectiveBenefit = 'promo';

  if (giftQualified) {
    if (mode === 'both' || requestedChoice === 'gift') {
      giveGifts = true;
    }
    if (mode === 'either' && giveGifts) {
      allowPromo = false;
    }
  }

  if (giveGifts) {
    orderItems.push(...getFreeGiftItems().slice(0, giftTierCount));
    effectiveBenefit = 'gift';
  } else {
    effectiveBenefit = allowPromo ? 'promo' : 'gift';
  }

  const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const promo = allowPromo && promoCode ? await validatePromo(promoCode, subtotal) : { valid: false, code: '', percent: 0 };
  const discount = promo.valid ? Math.min(subtotal, Math.round((subtotal * promo.percent) / 100)) : 0;

  let shippingFee =
    shoePairs === 0 || subtotal - discount >= settings.freeShippingThreshold ? 0 : settings.deliveryFee;
  if (shippingFeeOverride !== undefined && shippingFeeOverride !== '' && shippingFeeOverride !== null) {
    const sf = Number(shippingFeeOverride);
    if (Number.isFinite(sf) && sf >= 0) shippingFee = shoePairs === 0 ? 0 : sf;
  }

  const total = Math.max(0, subtotal - discount + shippingFee);

  const pm = String(paymentMethod || 'cod').toLowerCase();
  if (!['cod', 'jazzcash', 'easypaisa'].includes(pm)) {
    throw httpError(400, 'Please choose a valid payment method (COD, JazzCash or EasyPaisa).');
  }

  const senderNumber = cleanStr(paymentDetails.senderNumber, 30);
  const transactionId = cleanStr(paymentDetails.transactionId, 80).toUpperCase();
  if (pm !== 'cod') {
    if (normalizePhoneDigits(senderNumber).length < 10) {
      throw httpError(400, 'Please enter the sender JazzCash / EasyPaisa mobile number used for payment.');
    }
    if (transactionId.length < 6) {
      throw httpError(400, 'Please enter a valid Transaction / TID number (at least 6 characters).');
    }
  }

  const initialStatus = VALID_STATUSES.includes(status) ? status : 'Pending';
  const allowedPayment = ['unpaid', 'pending_verification', 'paid'];
  const initialPaymentStatus =
    paymentStatus && allowedPayment.includes(paymentStatus)
      ? paymentStatus
      : pm === 'cod'
        ? 'unpaid'
        : 'pending_verification';

  let stockDecremented = false;
  if (initialStatus !== 'Cancelled') {
    const stockResult = await decrementStock(orderItems);
    if (!stockResult.ok) {
      throw httpError(409, `Sorry, ${stockResult.failedSku} just went out of stock. Please review quantities.`);
    }
    stockDecremented = true;
  }

  try {
    const orderNumber = await generateOrderNumber();
    const order = await Order.create({
      orderNumber,
      customer: {
        fullName,
        email,
        phone,
        address,
        city,
        postalCode: cleanStr(customer.postalCode, 20),
        notes: cleanStr(customer.notes, 500),
      },
      items: orderItems,
      shoePairs,
      subtotal,
      promoCode: promo.valid ? promo.code : '',
      discount,
      shippingFee,
      total,
      currency: 'PKR',
      giftBoxIncluded: giveGifts,
      benefitChoice: effectiveBenefit,
      giftNote: cleanStr(giftNote, 300),
      source: source === 'manual' ? 'manual' : 'online',
      paymentMethod: pm,
      paymentDetails: pm === 'cod' ? { senderNumber: '', transactionId: '' } : { senderNumber, transactionId },
      paymentStatus: initialPaymentStatus,
      status: initialStatus,
      stockRestored: initialStatus === 'Cancelled',
      statusHistory: [
        {
          status: initialStatus,
          note: cleanStr(note, 300) || (source === 'manual' ? 'Manual order created by admin' : 'Order placed online'),
          at: new Date(),
        },
      ],
    });
    if (promo.valid) await recordPromoUsage(promo.code);
    return order;
  } catch (createErr) {
    if (stockDecremented) await restoreStock(orderItems);
    throw createErr;
  }
}

module.exports = { createOrderRecord, VALID_STATUSES };
