import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDatabase } from '@netlify/database';

export const config = {
  path: '/api/*',
};

const db = getDatabase();

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const ALLOWED_PAYMENT_STATUS = ['unpaid', 'pending_verification', 'paid'];
const WIDTHS = [];
const AUDIENCE_SIZE_PRESETS = {
  men: ['US 6', 'US 7', 'US 8', 'US 9', 'US 10', 'US 11', 'US 12'],
  women: ['US 4', 'US 5', 'US 6', 'US 7', 'US 8', 'US 9', 'US 10'],
  kids: ['US 10K', 'US 11K', 'US 12K', 'US 13K', 'US 1', 'US 2', 'US 3', 'US 4', 'US 5'],
};

const FREE_GIFT_ITEMS = [
  {
    sku: 'free-gift-socks',
    name: 'Premium Comfort Socks',
    size: 'Free Size',
    width: 'Soft Cotton',
    price: 0,
    qty: 1,
    image: '/images/gift-socks.svg',
    isGiftCard: false,
    isFreeGift: true,
  },
  {
    sku: 'free-gift-insole',
    name: 'Cushion Support Insole',
    size: 'Free Size',
    width: 'Shock-Absorbing',
    price: 0,
    qty: 1,
    image: '/images/gift-insole.svg',
    isGiftCard: false,
    isFreeGift: true,
  },
  {
    sku: 'free-gift-shiner',
    name: 'Express Shoe Shiner',
    size: 'Travel Size',
    width: 'Instant Polish',
    price: 0,
    qty: 1,
    image: '/images/gift-shiner.svg',
    isGiftCard: false,
    isFreeGift: true,
  },
];

const TEXT_DEFAULTS = {
  promoBarLeft: 'WINTER SALE: UP TO 30% OFF · FREE DELIVERY OVER RS 15,000',
  promoBarRight: 'EXTRA 20% OFF WITH CODE: PRIDE20',
  footerAbout:
    'Stride With Pride. Formal leather, casual sneakers, seasonal sales, and luxury footwear gifting for Men, Ladies and Kids.',
  saleBadge: 'Winter Sale Is Live Now',
  saleTitle: 'Winter Mega Sale',
  saleSubtitle: 'Up to 30% OFF formal leather & athletic sneakers with winter deals on selected pairs.',
  saleBonusText: 'Buy 2+ pairs and choose your FREE Gift Trio (Socks + Insole + Shiner)!',
  mensTitle: "Men's Shoes Collection",
  mensSubtitle: 'Sizes US 6 to 12 · Formal leather, casual sneakers & wide-fit comfort for men.',
  ladiesTitle: "Ladies' Shoes Collection",
  ladiesSubtitle: 'Sizes US 4 to 10 · Elegant loafers, stylish sneakers & everyday comfort for women.',
  kidsTitle: "Kids' Shoes Collection",
  kidsSubtitle: 'Play, school & casual shoes for kids in growing sizes.',
  giftPageTitle: 'Free Gifts & Care Bundles',
  giftPageSubtitle:
    'Unlock our premium Socks, Insole & Shoe Shiner trio with qualifying shoe orders, or explore digital E-Gift Cards.',
  bestSellersTitle: 'Best Sellers Spotlight',
  bestSellersSub: 'Our most-loved wide-fit styles chosen by customers.',
};

const DEFAULT_SETTINGS = {
  storeName: 'Big Man Shoes',
  storeSlogan: 'STRIDE WITH PRIDE',
  logoIcon: '/logo/logo-icon.png',
  logoFull: '/logo/logo-full.png',
  storePhone: '0326-7249731',
  storeWhatsApp: '923267249731',
  storeEmail: 'info@bigmanshoes.pk',
  storeAddress: 'Main Boulevard, Gulberg III, Lahore, Pakistan',
  jazzcashNumber: '0326-7249731',
  jazzcashTitle: 'Muhammad Jahanzaib',
  easypaisaNumber: '0326-7249731',
  easypaisaTitle: 'Muhammad Jahanzaib',
  deliveryFee: 350,
  freeShippingThreshold: 15000,
  freeGiftBoxThreshold: 20000,
  freeGiftPairsRequired: 2,
  giftEnabled: true,
  promoGiftMode: 'either',
  promoCode: 'PRIDE20',
  promoPercent: 20,
  saleEndAt: '',
  saleDurationHours: 72,
  saleAutoExtend: true,
  winterSnowEnabled: true,
  giftCardAmounts: [5000, 10000, 15000, 25000],
  currency: 'PKR',
  texts: { ...TEXT_DEFAULTS },
};

function getJwtSecret() {
  return process.env.JWT_SECRET || 'bms_stride_with_pride_jwt_secret_change_me_2026';
}

function generateId(prefix = 'id') {
  return `${prefix}-${crypto.randomUUID()}`;
}

function getFreeGiftItems() {
  return FREE_GIFT_ITEMS.map((g) => ({ ...g }));
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function slugify(text) {
  return String(text || '')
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

function normalizePhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0092')) digits = '0' + digits.slice(4);
  else if (digits.startsWith('92')) digits = '0' + digits.slice(2);
  return digits;
}

function phonesMatch(a, b) {
  const na = normalizePhone(a);
  const nb = normalizePhone(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const tailA = na.slice(-10);
  const tailB = nb.slice(-10);
  return tailA.length >= 10 && tailA === tailB;
}

function mapProduct(r) {
  if (!r) return null;
  return {
    _id: r.id,
    id: r.id,
    sku: r.sku,
    slug: r.slug,
    name: r.name,
    cat: r.cat,
    audience: r.audience || 'men',
    subcategory: r.subcategory || 'oxford',
    sub: r.sub || '',
    spotlightSub: r.spotlight_sub || '',
    description: r.description || '',
    price: Number(r.price || 0),
    comparePrice: Number(r.compare_price || 0),
    badge: r.badge || '',
    rating: Number(r.rating ?? 5),
    reviewCount: Number(r.review_count || 0),
    images: Array.isArray(r.images) ? r.images : [],
    heroImage: r.hero_image || '',
    sizes: Array.isArray(r.sizes) ? r.sizes : [],
    cardSizes: Array.isArray(r.card_sizes) ? r.card_sizes : [],
    widths: Array.isArray(r.widths) ? r.widths : [],
    stock: Number(r.stock || 0),
    features: Array.isArray(r.features) ? r.features : [],
    specs: Array.isArray(r.specs) ? r.specs : [],
    reviews: Array.isArray(r.reviews) ? r.reviews : [],
    isFeaturedSale: Boolean(r.is_featured_sale),
    onSalePage: Boolean(r.on_sale_page),
    saleOrder: Number(r.sale_order ?? 99),
    cardOrder: Number(r.card_order ?? 99),
    isBestSeller: Boolean(r.is_best_seller),
    isHero: Boolean(r.is_hero),
    spotlightOrder: Number(r.spotlight_order ?? 99),
    heroOrder: Number(r.hero_order ?? 99),
    heroTitleLead: r.hero_title_lead || '',
    heroTitleAccent: r.hero_title_accent || '',
    heroEyebrow: r.hero_eyebrow || '',
    heroThumbLabel: r.hero_thumb_label || '',
    heroDesc: r.hero_desc || '',
    giftEligible: Boolean(r.gift_eligible),
    isActive: r.is_active !== false,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapOrder(r) {
  if (!r) return null;
  return {
    _id: r.id,
    id: r.id,
    orderNumber: r.order_number,
    customer: r.customer || {},
    items: Array.isArray(r.items) ? r.items : [],
    shoePairs: Number(r.shoe_pairs || 0),
    subtotal: Number(r.subtotal || 0),
    promoCode: r.promo_code || '',
    discount: Number(r.discount || 0),
    shippingFee: Number(r.shipping_fee || 0),
    total: Number(r.total || 0),
    currency: r.currency || 'PKR',
    giftBoxIncluded: Boolean(r.gift_box_included),
    benefitChoice: r.benefit_choice || 'gift',
    giftNote: r.gift_note || '',
    source: r.source || 'online',
    paymentMethod: r.payment_method || 'cod',
    paymentDetails: r.payment_details || { senderNumber: '', transactionId: '' },
    paymentStatus: r.payment_status || 'unpaid',
    status: r.status || 'Pending',
    statusHistory: Array.isArray(r.status_history) ? r.status_history : [],
    stockRestored: Boolean(r.stock_restored),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapCollection(r) {
  if (!r) return null;
  return {
    _id: r.id,
    id: r.id,
    name: r.name,
    slug: r.slug,
    subtitle: r.subtitle || '',
    description: r.description || '',
    image: r.image || '',
    badge: r.badge || '',
    audience: r.audience || 'all',
    productSkus: Array.isArray(r.product_skus) ? r.product_skus : [],
    order: Number(r.sort_order ?? 99),
    isActive: r.is_active !== false,
    isFeatured: Boolean(r.is_featured),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapPromo(r) {
  if (!r) return null;
  return {
    _id: r.id,
    id: r.id,
    code: r.code,
    percent: Number(r.percent || 0),
    active: Boolean(r.active),
    label: r.label || '',
    maxUses: Number(r.max_uses || 0),
    usedCount: Number(r.used_count || 0),
    minSubtotal: Number(r.min_subtotal || 0),
    expiresAt: r.expires_at || null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapSubscriber(r) {
  return { _id: r.id, id: r.id, email: r.email, createdAt: r.created_at };
}

function mapMessage(r) {
  return {
    _id: r.id,
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone || '',
    subject: r.subject || 'General Inquiry',
    message: r.message,
    isRead: Boolean(r.is_read),
    createdAt: r.created_at,
  };
}

function mergeSettings(doc) {
  if (!doc || typeof doc !== 'object') return { ...DEFAULT_SETTINGS, texts: { ...TEXT_DEFAULTS } };
  return {
    ...DEFAULT_SETTINGS,
    ...doc,
    texts: { ...TEXT_DEFAULTS, ...(doc.texts || {}) },
    promoCode: String(doc.promoCode || DEFAULT_SETTINGS.promoCode).toUpperCase(),
  };
}

async function getStoreSettings() {
  const rows = await db.sql`SELECT data FROM store_settings WHERE id = 'store' LIMIT 1`;
  return mergeSettings(rows[0]?.data);
}

function sanitizeSettingsPatch(input = {}) {
  const out = {};
  const strFields = [
    'storeName', 'storeSlogan', 'logoIcon', 'logoFull', 'storePhone', 'storeWhatsApp',
    'storeEmail', 'storeAddress', 'jazzcashNumber', 'jazzcashTitle', 'easypaisaNumber',
    'easypaisaTitle', 'promoCode', 'saleEndAt',
  ];
  for (const key of strFields) {
    if (input[key] !== undefined) out[key] = String(input[key] ?? '').trim();
  }
  if (out.promoCode !== undefined) out.promoCode = (out.promoCode || 'PRIDE20').toUpperCase();
  if (out.saleEndAt !== undefined) {
    if (out.saleEndAt === '') out.saleEndAt = '';
    else {
      const t = new Date(out.saleEndAt).getTime();
      out.saleEndAt = Number.isFinite(t) ? new Date(t).toISOString() : '';
    }
  }
  const numFields = [
    'deliveryFee', 'freeShippingThreshold', 'freeGiftBoxThreshold',
    'freeGiftPairsRequired', 'promoPercent', 'saleDurationHours',
  ];
  for (const key of numFields) {
    if (input[key] !== undefined) {
      const n = Number(input[key]);
      if (!Number.isFinite(n) || n < 0) throw httpError(400, `${key} must be a non-negative number.`);
      out[key] = n;
    }
  }
  if (out.promoPercent !== undefined) out.promoPercent = Math.min(100, Math.max(0, Math.round(out.promoPercent)));
  if (out.freeGiftPairsRequired !== undefined) out.freeGiftPairsRequired = Math.max(1, Math.floor(out.freeGiftPairsRequired));
  if (out.saleDurationHours !== undefined) out.saleDurationHours = Math.max(1, Math.floor(out.saleDurationHours));

  for (const key of ['giftEnabled', 'saleAutoExtend', 'winterSnowEnabled']) {
    if (input[key] !== undefined) out[key] = Boolean(input[key]);
  }
  if (input.promoGiftMode !== undefined) out.promoGiftMode = input.promoGiftMode === 'both' ? 'both' : 'either';

  if (input.giftCardAmounts !== undefined) {
    const rawList = Array.isArray(input.giftCardAmounts)
      ? input.giftCardAmounts
      : String(input.giftCardAmounts).split(',');
    const amounts = rawList.map((n) => Math.floor(Number(n))).filter((n) => Number.isFinite(n) && n > 0);
    if (amounts.length) out.giftCardAmounts = [...new Set(amounts)];
  }
  if (input.texts && typeof input.texts === 'object') {
    out.texts = {};
    for (const [k, v] of Object.entries(input.texts)) {
      if (Object.prototype.hasOwnProperty.call(TEXT_DEFAULTS, k)) {
        out.texts[k] = String(v ?? '').trim();
      }
    }
  }
  return out;
}

async function readJsonBody(req) {
  try {
    return (await req.json()) || {};
  } catch {
    return {};
  }
}

async function requireAdmin(req) {
  const header = req.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) {
    throw httpError(401, 'Not authorized. Please log in.');
  }
  const token = header.slice(7).trim();
  let decoded;
  try {
    decoded = jwt.verify(token, getJwtSecret());
  } catch {
    throw httpError(401, 'Session expired or invalid token. Please log in again.');
  }
  const rows = await db.sql`SELECT id, name, email, role FROM users WHERE id = ${decoded.id} LIMIT 1`;
  const user = rows[0];
  if (!user || user.role !== 'admin') {
    throw httpError(403, 'Admin access required.');
  }
  return user;
}

async function validatePromo(code, subtotal = 0) {
  const settings = await getStoreSettings();
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return { valid: false, code: '', percent: 0 };

  const rows = await db.sql`SELECT * FROM promo_codes WHERE code = ${normalized} LIMIT 1`;
  if (rows[0]) {
    const doc = mapPromo(rows[0]);
    if (!doc.active) return { valid: false, code: '', percent: 0, message: 'This promo code is currently inactive.' };
    if (doc.expiresAt && new Date(doc.expiresAt).getTime() < Date.now()) {
      return { valid: false, code: '', percent: 0, message: 'This promo code has expired.' };
    }
    if (doc.maxUses > 0 && doc.usedCount >= doc.maxUses) {
      return { valid: false, code: '', percent: 0, message: 'This promo code has reached its usage limit.' };
    }
    if (subtotal > 0 && doc.minSubtotal > 0 && subtotal < doc.minSubtotal) {
      return {
        valid: false,
        code: '',
        percent: 0,
        message: `Minimum order of Rs ${doc.minSubtotal.toLocaleString('en-US')} required for code ${doc.code}.`,
      };
    }
    return { valid: true, code: doc.code, percent: doc.percent };
  }

  if (normalized === String(settings.promoCode || '').toUpperCase()) {
    return { valid: true, code: settings.promoCode, percent: settings.promoPercent };
  }
  return { valid: false, code: '', percent: 0 };
}

async function uniqueSlug(table, base, excludeId = null) {
  let candidate = base || 'item';
  let counter = 2;
  while (counter < 200) {
    const rows =
      table === 'products'
        ? excludeId
          ? await db.sql`SELECT id FROM products WHERE slug = ${candidate} AND id <> ${excludeId} LIMIT 1`
          : await db.sql`SELECT id FROM products WHERE slug = ${candidate} LIMIT 1`
        : excludeId
          ? await db.sql`SELECT id FROM collections WHERE slug = ${candidate} AND id <> ${excludeId} LIMIT 1`
          : await db.sql`SELECT id FROM collections WHERE slug = ${candidate} LIMIT 1`;
    if (!rows.length) return candidate;
    candidate = `${base}-${counter++}`;
  }
  return `${base}-${Date.now()}`;
}

async function normalizeProductPayload(body, existing = null) {
  const data = {};

  if (body.name !== undefined || !existing) {
    const name = String(body.name ?? '').trim();
    if (!name) throw httpError(400, 'Product name is required.');
    data.name = name;
  }

  if (body.sku !== undefined || !existing) {
    const rawSku = body.sku ? String(body.sku).trim() : data.name || existing.name;
    const sku = slugify(rawSku);
    if (!sku) throw httpError(400, 'Valid SKU is required.');
    const clash = existing
      ? await db.sql`SELECT id FROM products WHERE sku = ${sku} AND id <> ${existing._id} LIMIT 1`
      : await db.sql`SELECT id FROM products WHERE sku = ${sku} LIMIT 1`;
    if (clash.length) throw httpError(400, `SKU "${sku}" already exists. Please choose a unique SKU.`);
    data.sku = sku;
  }

  if (body.slug !== undefined || !existing) {
    const baseSlug = slugify(!existing ? body.slug || data.sku || body.name : body.slug || data.name || existing.sku);
    data.slug = await uniqueSlug('products', baseSlug, existing?._id || null);
  }

  if (body.cat !== undefined || !existing) {
    data.cat = body.cat === 'athletic' ? 'athletic' : 'dress';
  }
  if (body.audience !== undefined || !existing) {
    const aud = String(body.audience || existing?.audience || 'men');
    data.audience = ['men', 'women', 'kids'].includes(aud) ? aud : 'men';
  }

  const strFields = [
    'subcategory', 'sub', 'spotlightSub', 'description', 'badge', 'heroImage',
    'heroTitleLead', 'heroTitleAccent', 'heroEyebrow', 'heroThumbLabel', 'heroDesc',
  ];
  for (const field of strFields) {
    if (body[field] !== undefined) data[field] = String(body[field] ?? '').trim();
  }

  const numFields = ['price', 'comparePrice', 'rating', 'reviewCount', 'saleOrder', 'spotlightOrder', 'heroOrder', 'cardOrder'];
  for (const field of numFields) {
    if (body[field] !== undefined) {
      const n = Number(body[field]);
      if (!Number.isFinite(n) || n < 0) throw httpError(400, `${field} must be a non-negative number.`);
      data[field] = n;
    } else if (!existing && field === 'price') {
      throw httpError(400, 'Product price is required.');
    }
  }

  if (body.stock !== undefined || !existing) {
    const s = Math.floor(Number(body.stock ?? 0));
    if (!Number.isFinite(s) || s < 0) throw httpError(400, 'Stock must be a non-negative whole number.');
    data.stock = s;
  }

  for (const field of ['isFeaturedSale', 'isBestSeller', 'isHero', 'giftEligible', 'isActive', 'onSalePage']) {
    if (body[field] !== undefined) data[field] = Boolean(body[field]);
  }

  for (const field of ['images', 'sizes', 'cardSizes', 'widths', 'features']) {
    const parsed = toStrArray(body[field]);
    if (parsed !== undefined) {
      data[field] = field === 'sizes' || field === 'cardSizes' ? normalizeSizes(parsed) : parsed;
    }
  }

  const audienceForSizes = data.audience || existing?.audience || 'men';
  if (body.sizes === undefined && (!existing || body.audience !== undefined)) {
    data.sizes = [...(AUDIENCE_SIZE_PRESETS[audienceForSizes] || AUDIENCE_SIZE_PRESETS.men)];
  }
  const mergedSizes = data.sizes ?? existing?.sizes ?? [];
  if (!mergedSizes.length) data.sizes = [...(AUDIENCE_SIZE_PRESETS[audienceForSizes] || AUDIENCE_SIZE_PRESETS.men)];

  const mergedCardSizes = data.cardSizes ?? existing?.cardSizes ?? [];
  if (!mergedCardSizes.length) data.cardSizes = (data.sizes || mergedSizes).slice(0, 4);

  const mergedWidths = data.widths ?? existing?.widths ?? [];
  if (!mergedWidths.length) data.widths = [];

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

async function attachProductsToCollection(col) {
  const skus = col.productSkus || [];
  let ordered = [];
  if (skus.length) {
    const res = await db.pool.query('SELECT * FROM products WHERE is_active = TRUE AND sku = ANY($1::text[])', [skus]);
    const bySku = new Map(res.rows.map((r) => [r.sku, mapProduct(r)]));
    ordered = skus.map((s) => bySku.get(s)).filter(Boolean);
  }
  return { ...col, products: ordered, productCount: ordered.length };
}

async function generateOrderNumber(client) {
  for (let attempt = 0; attempt < 25; attempt++) {
    let suffix = '';
    for (let i = 0; i < 8; i++) suffix += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    const candidate = `BMS-${suffix}`;
    const res = await client.query('SELECT 1 FROM orders WHERE order_number = $1 LIMIT 1', [candidate]);
    if (res.rowCount === 0) return candidate;
  }
  throw httpError(500, 'Could not generate a unique order number.');
}

async function createOrderRecord(input = {}) {
  const settings = await getStoreSettings();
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
  if (String(phone).replace(/\D/g, '').length < 10) {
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
    if (!Number.isFinite(qty) || qty < 1 || qty > 50) throw httpError(400, 'Invalid quantity in bag.');
    const isGift = raw.isGiftCard === true || rawSku.startsWith('egift-');
    if (isGift) {
      const amount = Number(rawSku.startsWith('egift-') ? rawSku.split('-')[1] : raw.price);
      if (!settings.giftCardAmounts.includes(amount)) throw httpError(400, 'Invalid E-Gift Card amount.');
      giftReqs.push({ amount, qty });
    } else {
      if (!rawSku) throw httpError(400, 'Invalid product in bag.');
      shoeReqs.push({ sku: rawSku, qty, size: cleanStr(raw.size, 20), width: cleanStr(raw.width, 40) });
    }
  }
  if (shoeReqs.length === 0 && giftReqs.length === 0) {
    throw httpError(400, 'Order must include at least one shoe or E-Gift Card.');
  }

  const pm = String(paymentMethod || 'cod').toLowerCase();
  if (!['cod', 'jazzcash', 'easypaisa'].includes(pm)) {
    throw httpError(400, 'Please choose a valid payment method (COD, JazzCash or EasyPaisa).');
  }
  const senderNumber = cleanStr(paymentDetails.senderNumber, 30);
  const transactionId = cleanStr(paymentDetails.transactionId, 80).toUpperCase();
  if (pm !== 'cod') {
    if (String(senderNumber).replace(/\D/g, '').length < 10) {
      throw httpError(400, 'Please enter the sender JazzCash / EasyPaisa mobile number used for payment.');
    }
    if (transactionId.length < 6) {
      throw httpError(400, 'Please enter a valid Transaction / TID number (at least 6 characters).');
    }
  }

  const initialStatus = VALID_STATUSES.includes(status) ? status : 'Pending';
  const initialPaymentStatus =
    paymentStatus && ALLOWED_PAYMENT_STATUS.includes(paymentStatus)
      ? paymentStatus
      : pm === 'cod'
        ? 'unpaid'
        : 'pending_verification';

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const uniqueSkus = [...new Set(shoeReqs.map((s) => s.sku))];
    const productMap = new Map();
    if (uniqueSkus.length) {
      const pRes = await client.query('SELECT * FROM products WHERE is_active = TRUE AND sku = ANY($1) FOR UPDATE', [uniqueSkus]);
      for (const r of pRes.rows) productMap.set(r.sku, mapProduct(r));
    }

    const shoeTotalsBySku = new Map();
    const orderItems = [];
    for (const reqItem of shoeReqs) {
      const product = productMap.get(reqItem.sku);
      if (!product) throw httpError(400, 'One of the items in bag is no longer available.');
      shoeTotalsBySku.set(product.sku, (shoeTotalsBySku.get(product.sku) || 0) + reqItem.qty);
      const size = product.sizes.includes(reqItem.size) ? reqItem.size : product.sizes[0] || 'US 11';
      const width = product.widths.includes(reqItem.width) ? reqItem.width : product.widths[0] || '';
      orderItems.push({
        product: product._id,
        sku: product.sku,
        name: product.name,
        size,
        width,
        price: product.price,
        qty: reqItem.qty,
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
    const giftQualified = settings.giftEnabled !== false && shoePairs >= (settings.freeGiftPairsRequired || 2);
    const mode = settings.promoGiftMode || 'either';
    const requestedChoice = benefitChoice === 'promo' ? 'promo' : 'gift';

    let giveGifts = false;
    let allowPromo = true;
    let effectiveBenefit = 'promo';
    if (giftQualified) {
      if (mode === 'both' || requestedChoice === 'gift') giveGifts = true;
      if (mode === 'either' && giveGifts) allowPromo = false;
    }
    if (giveGifts) {
      orderItems.push(...getFreeGiftItems());
      effectiveBenefit = 'gift';
    } else {
      effectiveBenefit = allowPromo ? 'promo' : 'gift';
    }

    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const promo = allowPromo && promoCode ? await validatePromo(promoCode, subtotal) : { valid: false, code: '', percent: 0 };
    const discount = promo.valid ? Math.min(subtotal, Math.round((subtotal * promo.percent) / 100)) : 0;

    let shippingFee = shoePairs === 0 || subtotal - discount >= settings.freeShippingThreshold ? 0 : settings.deliveryFee;
    if (shippingFeeOverride !== undefined && shippingFeeOverride !== '' && shippingFeeOverride !== null) {
      const sf = Number(shippingFeeOverride);
      if (Number.isFinite(sf) && sf >= 0) shippingFee = shoePairs === 0 ? 0 : sf;
    }
    const total = Math.max(0, subtotal - discount + shippingFee);

    if (initialStatus !== 'Cancelled') {
      for (const [sku, totalQty] of shoeTotalsBySku.entries()) {
        const upd = await client.query(
          'UPDATE products SET stock = stock - $1, updated_at = NOW() WHERE sku = $2 AND stock >= $1 RETURNING stock',
          [totalQty, sku]
        );
        if (upd.rowCount === 0) {
          throw httpError(409, `Sorry, ${sku} just went out of stock. Please review quantities.`);
        }
      }
    }

    const orderId = generateId('ord');
    const orderNumber = await generateOrderNumber(client);
    const customerObj = {
      fullName,
      email,
      phone,
      address,
      city,
      postalCode: cleanStr(customer.postalCode, 20),
      notes: cleanStr(customer.notes, 500),
    };
    const paymentDetailsObj = pm === 'cod' ? { senderNumber: '', transactionId: '' } : { senderNumber, transactionId };
    const history = [
      {
        status: initialStatus,
        note: cleanStr(note, 300) || (source === 'manual' ? 'Manual order created by admin' : 'Order placed online'),
        at: new Date().toISOString(),
      },
    ];

    const ins = await client.query(
      `INSERT INTO orders (
        id, order_number, customer, items, shoe_pairs, subtotal, promo_code, discount,
        shipping_fee, total, currency, gift_box_included, benefit_choice, gift_note,
        source, payment_method, payment_details, payment_status, status, status_history, stock_restored
      ) VALUES (
        $1, $2, $3::jsonb, $4::jsonb, $5, $6, $7, $8,
        $9, $10, 'PKR', $11, $12, $13,
        $14, $15, $16::jsonb, $17, $18, $19::jsonb, $20
      ) RETURNING *`,
      [
        orderId, orderNumber, JSON.stringify(customerObj), JSON.stringify(orderItems), shoePairs,
        subtotal, promo.valid ? promo.code : '', discount, shippingFee, total,
        giveGifts, effectiveBenefit, cleanStr(giftNote, 300), source === 'manual' ? 'manual' : 'online',
        pm, JSON.stringify(paymentDetailsObj), initialPaymentStatus, initialStatus,
        JSON.stringify(history), initialStatus === 'Cancelled',
      ]
    );

    if (promo.valid) {
      await client.query('UPDATE promo_codes SET used_count = used_count + 1, updated_at = NOW() WHERE code = $1', [promo.code]);
    }

    await client.query('COMMIT');
    return mapOrder(ins.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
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

async function generateUniquePromoCode(prefix = 'BMS') {
  for (let i = 0; i < 30; i += 1) {
    let s = '';
    for (let j = 0; j < 6; j += 1) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    const candidate = `${prefix}-${s}`.toUpperCase();
    const exists = await db.sql`SELECT 1 FROM promo_codes WHERE code = ${candidate} LIMIT 1`;
    if (!exists.length) return candidate;
  }
  return `BMS-${Date.now().toString(36).toUpperCase()}`;
}

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '') || '/api';
  const method = req.method.toUpperCase();

  try {
    // ── HEALTH ───────────────────────────────────────────────────────────────
    if (method === 'GET' && path === '/api/health') {
      await db.sql`SELECT 1 AS ok`;
      return json({ ok: true, database: 'netlify-postgres', service: 'Big Man Shoes API' });
    }

    // ── PUBLIC STOREFRONT ────────────────────────────────────────────────────
    if (method === 'GET' && path === '/api/settings') {
      return json(await getStoreSettings());
    }

    if (method === 'GET' && path === '/api/promos/active') {
      const rows = await db.sql`
        SELECT code, percent, label FROM promo_codes
        WHERE active = TRUE AND (expires_at IS NULL OR expires_at > NOW())
        ORDER BY created_at DESC
      `;
      return json({ promos: rows.map((p) => ({ code: p.code, percent: Number(p.percent), label: p.label || '' })) });
    }

    if (method === 'GET' && path === '/api/collections') {
      const includeAll = url.searchParams.get('all') === '1';
      const rows = includeAll
        ? await db.sql`SELECT * FROM collections ORDER BY sort_order ASC, created_at DESC`
        : await db.sql`SELECT * FROM collections WHERE is_active = TRUE ORDER BY sort_order ASC, created_at DESC`;
      const collections = await Promise.all(rows.map((r) => attachProductsToCollection(mapCollection(r))));
      return json({ collections });
    }

    const colMatch = path.match(/^\/api\/collections\/([^/]+)$/);
    if (method === 'GET' && colMatch) {
      const slug = decodeURIComponent(colMatch[1]).toLowerCase();
      const rows = await db.sql`SELECT * FROM collections WHERE slug = ${slug} AND is_active = TRUE LIMIT 1`;
      if (!rows[0]) return json({ message: 'Collection not found.' }, 404);
      const collection = await attachProductsToCollection(mapCollection(rows[0]));
      return json({ collection });
    }

    if (method === 'GET' && path === '/api/storefront') {
      const [heroRows, spotRows, saleRows, settings] = await Promise.all([
        db.sql`SELECT * FROM products WHERE is_hero = TRUE AND is_active = TRUE ORDER BY hero_order ASC`,
        db.sql`SELECT * FROM products WHERE is_best_seller = TRUE AND is_active = TRUE ORDER BY spotlight_order ASC LIMIT 5`,
        db.sql`SELECT * FROM products WHERE is_featured_sale = TRUE AND is_active = TRUE ORDER BY sale_order ASC LIMIT 4`,
        getStoreSettings(),
      ]);

      const hero = heroRows.map(mapProduct).map((p) => ({
        sku: p.sku,
        name: p.name,
        audience: p.audience,
        sizes: p.sizes,
        widths: p.widths,
        eyebrow: p.heroEyebrow || p.badge || 'BIG MAN SHOES',
        titleLead: p.heroTitleLead || p.name.split(' ')[0].toUpperCase(),
        titleAccent: p.heroTitleAccent || p.name.split(' ').slice(1).join(' ').toUpperCase(),
        desc: p.heroDesc || p.description,
        price: p.price,
        compare: p.comparePrice,
        img: p.heroImage || p.images[0] || '',
        thumbLabel: p.heroThumbLabel || p.name.toUpperCase(),
        stock: p.stock,
      }));

      const spotlight = spotRows.map(mapProduct).map((p) => ({
        sku: p.sku,
        name: p.name,
        sub: p.spotlightSub || p.sub,
        price: p.price,
        compare: p.comparePrice,
        img: p.images[0] || p.heroImage || '',
        stock: p.stock,
        sizes: p.sizes,
        widths: p.widths,
      }));

      const homeProducts = saleRows.map(mapProduct).map((p) => ({
        sku: p.sku,
        name: p.name,
        cat: p.cat,
        audience: p.audience,
        sub: p.sub,
        price: p.price,
        compare: p.comparePrice,
        badge: p.badge,
        rating: p.rating,
        reviewCount: p.reviewCount,
        ratingLabel: `${p.rating.toFixed(1)} (${p.reviewCount})`,
        img: p.images[0] || '',
        sizes: p.cardSizes.length ? p.cardSizes : p.sizes.slice(0, 4),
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

      return json({ hero, spotlight, homeProducts, categories, settings });
    }

    // ── PRODUCTS ─────────────────────────────────────────────────────────────
    if (method === 'GET' && path === '/api/products') {
      const sp = url.searchParams;
      const rows = await db.sql`SELECT * FROM products WHERE is_active = TRUE`;
      let list = rows.map(mapProduct);

      const audience = sp.get('audience');
      if (audience && ['men', 'women', 'kids'].includes(audience)) {
        list = list.filter((p) => p.audience === audience);
      }
      if (sp.get('salePage') === 'true' || sp.get('salePage') === '1') {
        list = list.filter((p) => p.onSalePage);
      }
      const cat = sp.get('cat');
      if (cat && cat !== 'all') {
        const cats = cat.split(',').map((s) => s.trim()).filter(Boolean);
        list = list.filter((p) => cats.includes(p.cat));
      }
      const subParam = sp.get('sub') || sp.get('subcategory');
      if (subParam) {
        const subs = subParam.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
        if (subs.length) list = list.filter((p) => subs.includes(String(p.subcategory || '').toLowerCase()));
      }
      const term = (sp.get('q') || sp.get('search') || '').trim().toLowerCase();
      if (term) {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes(term) ||
            p.sub.toLowerCase().includes(term) ||
            p.sku.toLowerCase().includes(term) ||
            p.description.toLowerCase().includes(term) ||
            p.subcategory.toLowerCase().includes(term)
        );
      }
      const size = (sp.get('size') || '').trim().toLowerCase();
      if (size) {
        list = list.filter((p) => p.sizes.some((s) => String(s).toLowerCase() === size));
      }
      const minRaw = sp.get('minPrice');
      const maxRaw = sp.get('maxPrice');
      if (minRaw !== null && minRaw !== '' && Number.isFinite(Number(minRaw))) {
        list = list.filter((p) => p.price >= Number(minRaw));
      }
      if (maxRaw !== null && maxRaw !== '' && Number.isFinite(Number(maxRaw))) {
        list = list.filter((p) => p.price <= Number(maxRaw));
      }
      if (sp.get('sale') === 'true' || sp.get('sale') === '1') {
        list = list.filter((p) => p.comparePrice > 0);
      }

      const sort = sp.get('sort') || '';
      if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
      else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
      else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      else if (sort === 'newest') list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      else list.sort((a, b) => a.cardOrder - b.cardOrder || Number(b.isFeaturedSale) - Number(a.isFeaturedSale) || b.reviewCount - a.reviewCount);

      const total = list.length;
      const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') || '24', 10) || 24));
      const paged = list.slice((page - 1) * limit, page * limit);
      return json({ products: paged, total, page, pages: Math.ceil(total / limit) || 1 });
    }

    const reviewMatch = path.match(/^\/api\/products\/([^/]+)\/reviews$/);
    if (method === 'POST' && reviewMatch) {
      const sku = decodeURIComponent(reviewMatch[1]).toLowerCase();
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim().slice(0, 80);
      const comment = String(body.comment || '').trim().slice(0, 1000);
      const r = Number(body.rating);
      if (!name) return json({ message: 'Your name is required.' }, 400);
      if (!comment) return json({ message: 'Review comment is required.' }, 400);
      if (!Number.isFinite(r) || r < 1 || r > 5) return json({ message: 'Rating must be between 1 and 5.' }, 400);

      const rows = await db.sql`SELECT * FROM products WHERE sku = ${sku} AND is_active = TRUE LIMIT 1`;
      if (!rows[0]) return json({ message: 'Product not found.' }, 404);
      const prod = mapProduct(rows[0]);
      const reviews = [...prod.reviews, { _id: generateId('rev'), name, rating: Math.round(r), comment, createdAt: new Date().toISOString() }];
      const sum = reviews.reduce((acc, rev) => acc + Number(rev.rating || 0), 0);
      const avg = Math.round((sum / reviews.length) * 10) / 10;
      const reviewCount = Number(prod.reviewCount || 0) + 1;

      const upd = await db.sql`
        UPDATE products
        SET reviews = ${JSON.stringify(reviews)}::jsonb, rating = ${avg}, review_count = ${reviewCount}, updated_at = NOW()
        WHERE id = ${prod._id}
        RETURNING *
      `;
      return json({ product: mapProduct(upd[0]) }, 201);
    }

    const prodMatch = path.match(/^\/api\/products\/([^/]+)$/);
    if (method === 'GET' && prodMatch) {
      const param = decodeURIComponent(prodMatch[1]).trim();
      const lower = param.toLowerCase();
      const rows = await db.sql`
        SELECT * FROM products
        WHERE is_active = TRUE AND (sku = ${lower} OR slug = ${lower} OR id = ${param})
        LIMIT 1
      `;
      if (!rows[0]) return json({ message: 'Product not found.' }, 404);
      const product = mapProduct(rows[0]);
      const relRows = await db.sql`
        SELECT * FROM products
        WHERE is_active = TRUE AND id <> ${product._id}
          AND (audience = ${product.audience} OR cat = ${product.cat} OR subcategory = ${product.subcategory})
        ORDER BY is_best_seller DESC, review_count DESC
        LIMIT 4
      `;
      return json({ product, related: relRows.map(mapProduct) });
    }

    // ── ORDERS ───────────────────────────────────────────────────────────────
    if (method === 'POST' && path === '/api/orders') {
      const body = await readJsonBody(req);
      const order = await createOrderRecord(body);
      return json({ success: true, order }, 201);
    }

    if (method === 'POST' && path === '/api/orders/track') {
      const body = await readJsonBody(req);
      const orderNumber = String(body.orderNumber || '').trim().toUpperCase();
      const phone = String(body.phone || '');
      if (!orderNumber || !phone) {
        return json({ message: 'Please enter both your order number and phone number.' }, 400);
      }
      const rows = await db.sql`SELECT * FROM orders WHERE order_number = ${orderNumber} LIMIT 1`;
      if (!rows[0]) return json({ message: 'No order found matching this order number and phone number.' }, 404);
      const order = mapOrder(rows[0]);
      if (!phonesMatch(order.customer?.phone, phone)) {
        return json({ message: 'No order found matching this order number and phone number.' }, 404);
      }
      return json({ order });
    }

    const orderNumMatch = path.match(/^\/api\/orders\/([^/]+)$/);
    if (method === 'GET' && orderNumMatch) {
      const orderNumber = decodeURIComponent(orderNumMatch[1]).trim().toUpperCase();
      const rows = await db.sql`SELECT * FROM orders WHERE order_number = ${orderNumber} LIMIT 1`;
      if (!rows[0]) return json({ message: 'Order not found.' }, 404);
      return json({ order: mapOrder(rows[0]) });
    }

    // ── ENGAGEMENT ───────────────────────────────────────────────────────────
    if (method === 'POST' && path === '/api/promo/validate') {
      const body = await readJsonBody(req);
      const code = body.code;
      if (!code || !String(code).trim()) {
        return json({ valid: false, code: '', percent: 0, message: 'Please enter a promo code.' });
      }
      const result = await validatePromo(code, Number(body.subtotal) || 0);
      if (result.valid) {
        return json({ ...result, message: `Promo applied: ${result.percent}% off your order.` });
      }
      return json({
        valid: false,
        code: '',
        percent: 0,
        message: result.message || 'Invalid promo code. Please check the code and try again.',
      });
    }

    if (method === 'POST' && path === '/api/newsletter') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ message: 'Please enter a valid email address.' }, 400);
      }
      const settings = await getStoreSettings();
      const promoTip = `Use code ${settings.promoCode} for ${settings.promoPercent}% off`;
      const existing = await db.sql`SELECT id FROM newsletter_subscribers WHERE email = ${email} LIMIT 1`;
      if (existing.length) {
        return json({ message: `You are already on the VIP list! ${promoTip}.` });
      }
      await db.sql`INSERT INTO newsletter_subscribers (id, email) VALUES (${generateId('sub')}, ${email})`;
      return json({ message: `Welcome to the VIP club! ${promoTip} your first order.` }, 201);
    }

    if (method === 'POST' && path === '/api/contact') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim().slice(0, 100);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 120);
      const phone = String(body.phone || '').trim().slice(0, 30);
      const subject = String(body.subject || 'General Inquiry').trim().slice(0, 150);
      const message = String(body.message || '').trim().slice(0, 2000);
      if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
        return json({ message: 'Please provide your name, a valid email, and your message.' }, 400);
      }
      await db.sql`
        INSERT INTO contact_messages (id, name, email, phone, subject, message)
        VALUES (${generateId('msg')}, ${name}, ${email}, ${phone}, ${subject}, ${message})
      `;
      return json({ message: 'Thank you! Our team will get back to you within 24 hours.' }, 201);
    }

    // ── AUTH ─────────────────────────────────────────────────────────────────
    if (method === 'POST' && path === '/api/auth/login') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !password) return json({ message: 'Email and password are required.' }, 400);
      const rows = await db.sql`SELECT * FROM users WHERE email = ${email} LIMIT 1`;
      const user = rows[0];
      if (!user || user.role !== 'admin' || !(await bcrypt.compare(password, user.password_hash))) {
        return json({ message: 'Invalid admin email or password.' }, 401);
      }
      const token = jwt.sign({ id: user.id }, getJwtSecret(), { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
      return json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    }

    if (method === 'GET' && path === '/api/auth/me') {
      const user = await requireAdmin(req);
      return json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    }

    if (method === 'PUT' && path === '/api/auth/password') {
      const admin = await requireAdmin(req);
      const body = await readJsonBody(req);
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 8) return json({ message: 'New password must be at least 8 characters.' }, 400);
      const rows = await db.sql`SELECT password_hash FROM users WHERE id = ${admin.id} LIMIT 1`;
      if (!rows[0] || !(await bcrypt.compare(String(body.currentPassword || ''), rows[0].password_hash))) {
        return json({ message: 'Current password is incorrect.' }, 400);
      }
      const nextHash = await bcrypt.hash(newPassword, 10);
      await db.sql`UPDATE users SET password_hash = ${nextHash}, updated_at = NOW() WHERE id = ${admin.id}`;
      return json({ message: 'Password updated successfully.' });
    }

    // ── ADMIN ROUTES (ALL PROTECTED) ─────────────────────────────────────────
    if (path.startsWith('/api/admin')) {
      await requireAdmin(req);

      if (method === 'GET' && path === '/api/admin/stats') {
        const now = new Date();
        const todayStart = startOfDay(now);
        const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const monthStart = startOfMonth(now);

        const [productsRows, ordersRows, unreadRows, subRows] = await Promise.all([
          db.sql`SELECT * FROM products ORDER BY stock ASC`,
          db.sql`SELECT * FROM orders ORDER BY created_at DESC`,
          db.sql`SELECT COUNT(*)::int AS cnt FROM contact_messages WHERE is_read = FALSE`,
          db.sql`SELECT COUNT(*)::int AS cnt FROM newsletter_subscribers`,
        ]);

        const products = productsRows.map(mapProduct);
        const orders = ordersRows.map(mapOrder);
        const nonCancelled = orders.filter((o) => o.status !== 'Cancelled');
        const inRange = (from) => nonCancelled.filter((o) => new Date(o.createdAt).getTime() >= from.getTime());

        return json({
          stats: {
            totalProducts: products.filter((p) => p.isActive).length,
            lowStockCount: products.filter((p) => p.stock <= 5).length,
            lowStockProducts: products.filter((p) => p.stock <= 5).slice(0, 10),
            totalOrders: orders.length,
            pendingOrders: orders.filter((o) => o.status === 'Pending').length,
            deliveredOrders: orders.filter((o) => o.status === 'Delivered').length,
            revenue: nonCancelled.reduce((s, o) => s + Number(o.total || 0), 0),
            todayRevenue: summarizeOrders(inRange(todayStart)).revenue,
            todayOrders: inRange(todayStart).length,
            weekRevenue: summarizeOrders(inRange(weekStart)).revenue,
            monthRevenue: summarizeOrders(inRange(monthStart)).revenue,
            pendingGiftOrders: nonCancelled.filter((o) => o.giftBoxIncluded).length,
            recentOrders: orders.slice(0, 8),
            unreadMessages: unreadRows[0]?.cnt || 0,
            subscribersCount: subRows[0]?.cnt || 0,
          },
        });
      }

      if (method === 'GET' && path === '/api/admin/analytics') {
        const now = new Date();
        const dayMs = 24 * 60 * 60 * 1000;
        const todayStart = startOfDay(now);
        const yesterdayStart = new Date(todayStart.getTime() - dayMs);
        const monthStart = startOfMonth(now);
        const lastMonthStart = new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1);
        const since = new Date(now.getTime() - 400 * dayMs).toISOString();

        const rows = await db.sql`SELECT * FROM orders WHERE created_at >= ${since}::timestamptz ORDER BY created_at DESC`;
        const orders = rows.map(mapOrder);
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
          daily.push({
            date: dayStart.toISOString().slice(0, 10),
            label: dayStart.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }),
            ...summarizeOrders(inRange(dayStart, dayEnd)),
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

        const recentGiftOrders = valid
          .filter((o) => (o.items || []).some((i) => i.isFreeGift) || o.giftBoxIncluded)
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

        return json({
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
      }

      // Admin Products
      if (method === 'GET' && path === '/api/admin/products') {
        const rows = await db.sql`SELECT * FROM products ORDER BY card_order ASC, is_active DESC, sale_order ASC, created_at DESC`;
        return json({ products: rows.map(mapProduct) });
      }

      if (method === 'PUT' && path === '/api/admin/products/reorder') {
        const body = await readJsonBody(req);
        const ids = Array.isArray(body.ids) ? body.ids : [];
        for (let idx = 0; idx < ids.length; idx++) {
          await db.sql`UPDATE products SET card_order = ${idx + 1}, updated_at = NOW() WHERE id = ${String(ids[idx])}`;
        }
        const rows = await db.sql`SELECT * FROM products ORDER BY card_order ASC, sale_order ASC`;
        return json({ products: rows.map(mapProduct) });
      }

      if (method === 'POST' && path === '/api/admin/products') {
        const body = await readJsonBody(req);
        const data = await normalizeProductPayload(body, null);
        const id = generateId('prod');
        const ins = await db.sql`
          INSERT INTO products (
            id, sku, slug, name, cat, audience, subcategory, sub, spotlight_sub, description,
            price, compare_price, badge, rating, review_count, images, hero_image, sizes, card_sizes, widths,
            stock, features, specs, reviews, is_featured_sale, on_sale_page, sale_order, card_order,
            is_best_seller, is_hero, spotlight_order, hero_order, hero_title_lead, hero_title_accent,
            hero_eyebrow, hero_thumb_label, hero_desc, gift_eligible, is_active
          ) VALUES (
            ${id}, ${data.sku}, ${data.slug}, ${data.name}, ${data.cat}, ${data.audience},
            ${data.subcategory || 'oxford'}, ${data.sub || ''}, ${data.spotlightSub || ''}, ${data.description || ''},
            ${data.price}, ${data.comparePrice || 0}, ${data.badge || ''}, ${data.rating ?? 5}, ${data.reviewCount || 0},
            ${JSON.stringify(data.images || [])}::jsonb, ${data.heroImage || ''},
            ${JSON.stringify(data.sizes || [])}::jsonb, ${JSON.stringify(data.cardSizes || [])}::jsonb,
            ${JSON.stringify(data.widths || WIDTHS)}::jsonb, ${data.stock ?? 0},
            ${JSON.stringify(data.features || [])}::jsonb, ${JSON.stringify(data.specs || [])}::jsonb, '[]'::jsonb,
            ${Boolean(data.isFeaturedSale)}, ${Boolean(data.onSalePage)}, ${data.saleOrder ?? 99}, ${data.cardOrder ?? 99},
            ${Boolean(data.isBestSeller)}, ${Boolean(data.isHero)}, ${data.spotlightOrder ?? 99}, ${data.heroOrder ?? 99},
            ${data.heroTitleLead || ''}, ${data.heroTitleAccent || ''}, ${data.heroEyebrow || ''},
            ${data.heroThumbLabel || ''}, ${data.heroDesc || ''}, ${Boolean(data.giftEligible)}, ${data.isActive !== false}
          ) RETURNING *
        `;
        return json({ product: mapProduct(ins[0]) }, 201);
      }

      const adminProdMatch = path.match(/^\/api\/admin\/products\/([^/]+)$/);
      if (adminProdMatch && method === 'PUT') {
        const key = decodeURIComponent(adminProdMatch[1]);
        const found = await db.sql`SELECT * FROM products WHERE id = ${key} OR sku = ${key.toLowerCase()} LIMIT 1`;
        if (!found[0]) return json({ message: 'Product not found.' }, 404);
        const existing = mapProduct(found[0]);
        const body = await readJsonBody(req);
        const patch = await normalizeProductPayload(body, existing);
        const next = { ...existing, ...patch };
        const upd = await db.sql`
          UPDATE products SET
            sku = ${next.sku}, slug = ${next.slug}, name = ${next.name}, cat = ${next.cat},
            audience = ${next.audience}, subcategory = ${next.subcategory}, sub = ${next.sub},
            spotlight_sub = ${next.spotlightSub}, description = ${next.description},
            price = ${next.price}, compare_price = ${next.comparePrice}, badge = ${next.badge},
            rating = ${next.rating}, review_count = ${next.reviewCount},
            images = ${JSON.stringify(next.images)}::jsonb, hero_image = ${next.heroImage},
            sizes = ${JSON.stringify(next.sizes)}::jsonb, card_sizes = ${JSON.stringify(next.cardSizes)}::jsonb,
            widths = ${JSON.stringify(next.widths)}::jsonb, stock = ${next.stock},
            features = ${JSON.stringify(next.features)}::jsonb, specs = ${JSON.stringify(next.specs)}::jsonb,
            is_featured_sale = ${Boolean(next.isFeaturedSale)}, on_sale_page = ${Boolean(next.onSalePage)},
            sale_order = ${next.saleOrder}, card_order = ${next.cardOrder},
            is_best_seller = ${Boolean(next.isBestSeller)}, is_hero = ${Boolean(next.isHero)},
            spotlight_order = ${next.spotlightOrder}, hero_order = ${next.heroOrder},
            hero_title_lead = ${next.heroTitleLead}, hero_title_accent = ${next.heroTitleAccent},
            hero_eyebrow = ${next.heroEyebrow}, hero_thumb_label = ${next.heroThumbLabel},
            hero_desc = ${next.heroDesc}, gift_eligible = ${Boolean(next.giftEligible)},
            is_active = ${Boolean(next.isActive)}, updated_at = NOW()
          WHERE id = ${existing._id}
          RETURNING *
        `;
        return json({ product: mapProduct(upd[0]) });
      }

      if (adminProdMatch && method === 'DELETE') {
        const key = decodeURIComponent(adminProdMatch[1]);
        const del = await db.sql`DELETE FROM products WHERE id = ${key} RETURNING id`;
        if (!del.length) return json({ message: 'Product not found.' }, 404);
        return json({ message: 'Product deleted successfully.' });
      }

      // Admin Upload (base64 data URL, max 2 MB)
      if (method === 'POST' && path === '/api/admin/upload') {
        const form = await req.formData();
        const file = form.get('image');
        if (!file || typeof file.arrayBuffer !== 'function') {
          return json({ message: 'Please select an image file (JPG, PNG, WEBP or SVG).' }, 400);
        }
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
        if (!allowed.includes(file.type)) {
          return json({ message: 'Only JPG, PNG, WebP or SVG images are allowed.' }, 400);
        }
        const buf = Buffer.from(await file.arrayBuffer());
        if (buf.length > 2 * 1024 * 1024) {
          return json({ message: 'Image must be 2 MB or smaller.' }, 400);
        }
        return json({ url: `data:${file.type};base64,${buf.toString('base64')}` }, 201);
      }

      // Admin Orders
      if (method === 'GET' && path === '/api/admin/orders') {
        const statusFilter = url.searchParams.get('status');
        const giftsOnly = url.searchParams.get('gifts') === '1';
        const rows = await db.sql`SELECT * FROM orders ORDER BY created_at DESC LIMIT 500`;
        let list = rows.map(mapOrder);
        if (statusFilter && statusFilter !== 'all') list = list.filter((o) => o.status === statusFilter);
        if (giftsOnly) list = list.filter((o) => o.giftBoxIncluded);
        return json({ orders: list });
      }

      if (method === 'POST' && path === '/api/admin/orders/manual') {
        const body = await readJsonBody(req);
        const order = await createOrderRecord({ ...body, source: 'manual', status: body.status || 'Confirmed' });
        return json({ success: true, order }, 201);
      }

      const adminOrderMatch = path.match(/^\/api\/admin\/orders\/([^/]+)$/);
      if (method === 'PUT' && adminOrderMatch) {
        const orderId = decodeURIComponent(adminOrderMatch[1]);
        const body = await readJsonBody(req);
        const client = await db.pool.connect();
        try {
          await client.query('BEGIN');
          const res = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
          if (res.rowCount === 0) {
            await client.query('ROLLBACK');
            return json({ message: 'Order not found.' }, 404);
          }
          const order = mapOrder(res.rows[0]);
          const { status, paymentStatus, note, giftBoxIncluded, giftNote } = body;
          let items = [...order.items];
          let history = [...order.statusHistory];
          let nextStatus = order.status;
          let nextPaymentStatus = order.paymentStatus;
          let nextStockRestored = order.stockRestored;
          let nextGiftBox = order.giftBoxIncluded;
          let nextBenefit = order.benefitChoice;
          let nextGiftNote = order.giftNote;

          if (status !== undefined) {
            if (!VALID_STATUSES.includes(status)) throw httpError(400, 'Invalid order status.');
            if (status === 'Cancelled' && !nextStockRestored) {
              for (const item of items) {
                if (item.isGiftCard || item.isFreeGift) continue;
                await client.query('UPDATE products SET stock = stock + $1, updated_at = NOW() WHERE sku = $2', [item.qty, item.sku]);
              }
              nextStockRestored = true;
            } else if (status !== 'Cancelled' && nextStockRestored) {
              const qtyMap = new Map();
              for (const item of items) {
                if (item.isGiftCard || item.isFreeGift) continue;
                qtyMap.set(item.sku, (qtyMap.get(item.sku) || 0) + item.qty);
              }
              for (const [sku, q] of qtyMap.entries()) {
                const upd = await client.query(
                  'UPDATE products SET stock = stock - $1, updated_at = NOW() WHERE sku = $2 AND stock >= $1',
                  [q, sku]
                );
                if (upd.rowCount === 0) {
                  throw httpError(409, `Cannot reopen order: insufficient stock for ${sku}.`);
                }
              }
              nextStockRestored = false;
            }
            if (nextStatus !== status) {
              nextStatus = status;
              history.push({ status, note: String(note || '').trim().slice(0, 300) || `Order marked ${status}`, at: new Date().toISOString() });
            } else if (note) {
              history.push({ status, note: String(note).trim().slice(0, 300), at: new Date().toISOString() });
            }
          }

          if (paymentStatus !== undefined) {
            if (!ALLOWED_PAYMENT_STATUS.includes(paymentStatus)) throw httpError(400, 'Invalid payment status.');
            nextPaymentStatus = paymentStatus;
          }

          if (giftBoxIncluded !== undefined) {
            const want = Boolean(giftBoxIncluded);
            const hasFree = items.some((i) => i.isFreeGift);
            if (want && !hasFree) {
              items.push(...getFreeGiftItems());
              nextGiftBox = true;
              nextBenefit = 'gift';
              history.push({ status: nextStatus, note: 'Free gift trio added by admin', at: new Date().toISOString() });
            } else if (!want && hasFree) {
              items = items.filter((i) => !i.isFreeGift);
              nextGiftBox = false;
              nextBenefit = 'promo';
              history.push({ status: nextStatus, note: 'Free gift trio removed by admin', at: new Date().toISOString() });
            } else {
              nextGiftBox = want;
            }
          }

          if (giftNote !== undefined) nextGiftNote = String(giftNote).trim().slice(0, 300);

          const upd = await client.query(
            `UPDATE orders SET
              status = $1, payment_status = $2, items = $3::jsonb, status_history = $4::jsonb,
              stock_restored = $5, gift_box_included = $6, benefit_choice = $7, gift_note = $8, updated_at = NOW()
            WHERE id = $9 RETURNING *`,
            [nextStatus, nextPaymentStatus, JSON.stringify(items), JSON.stringify(history), nextStockRestored, nextGiftBox, nextBenefit, nextGiftNote, orderId]
          );
          await client.query('COMMIT');
          return json({ order: mapOrder(upd.rows[0]) });
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        } finally {
          client.release();
        }
      }

      // Admin Promos
      if (method === 'GET' && path === '/api/admin/promos') {
        const rows = await db.sql`SELECT * FROM promo_codes ORDER BY created_at DESC`;
        return json({ promos: rows.map(mapPromo) });
      }

      if (method === 'POST' && path === '/api/admin/promos') {
        const body = await readJsonBody(req);
        const percent = Number(body.percent);
        if (!Number.isFinite(percent) || percent < 1 || percent > 100) {
          return json({ message: 'Promo percent must be between 1 and 100.' }, 400);
        }
        let code = String(body.code || '').trim().toUpperCase().replace(/\s+/g, '');
        if (!code) code = await generateUniquePromoCode(String(body.prefix || 'BMS'));
        if (!/^[A-Z0-9-]{3,30}$/.test(code)) {
          return json({ message: 'Code must be 3-30 letters, numbers or hyphens (no spaces).' }, 400);
        }
        const exists = await db.sql`SELECT 1 FROM promo_codes WHERE code = ${code} LIMIT 1`;
        if (exists.length) return json({ message: `Promo code ${code} already exists.` }, 409);

        const ins = await db.sql`
          INSERT INTO promo_codes (id, code, percent, active, label, max_uses, used_count, min_subtotal, expires_at)
          VALUES (
            ${generateId('promo')}, ${code}, ${Math.round(percent)}, ${body.active !== undefined ? Boolean(body.active) : true},
            ${String(body.label || '').trim().slice(0, 120)}, ${Math.max(0, Math.floor(Number(body.maxUses || 0)))},
            0, ${Math.max(0, Number(body.minSubtotal || 0))}, ${body.expiresAt ? new Date(body.expiresAt).toISOString() : null}
          ) RETURNING *
        `;
        return json({ promo: mapPromo(ins[0]) }, 201);
      }

      const adminPromoMatch = path.match(/^\/api\/admin\/promos\/([^/]+)$/);
      if (adminPromoMatch && method === 'PUT') {
        const id = decodeURIComponent(adminPromoMatch[1]);
        const found = await db.sql`SELECT * FROM promo_codes WHERE id = ${id} LIMIT 1`;
        if (!found[0]) return json({ message: 'Promo code not found.' }, 404);
        const cur = mapPromo(found[0]);
        const body = await readJsonBody(req);
        const percent = body.percent !== undefined ? Math.round(Number(body.percent)) : cur.percent;
        if (!Number.isFinite(percent) || percent < 1 || percent > 100) return json({ message: 'Percent must be 1-100.' }, 400);
        const upd = await db.sql`
          UPDATE promo_codes SET
            percent = ${percent},
            active = ${body.active !== undefined ? Boolean(body.active) : cur.active},
            label = ${body.label !== undefined ? String(body.label).trim().slice(0, 120) : cur.label},
            max_uses = ${body.maxUses !== undefined ? Math.max(0, Math.floor(Number(body.maxUses) || 0)) : cur.maxUses},
            min_subtotal = ${body.minSubtotal !== undefined ? Math.max(0, Number(body.minSubtotal) || 0) : cur.minSubtotal},
            expires_at = ${body.expiresAt !== undefined ? (body.expiresAt ? new Date(body.expiresAt).toISOString() : null) : cur.expiresAt},
            updated_at = NOW()
          WHERE id = ${id} RETURNING *
        `;
        return json({ promo: mapPromo(upd[0]) });
      }

      if (adminPromoMatch && method === 'DELETE') {
        const id = decodeURIComponent(adminPromoMatch[1]);
        const del = await db.sql`DELETE FROM promo_codes WHERE id = ${id} RETURNING code`;
        if (!del.length) return json({ message: 'Promo code not found.' }, 404);
        return json({ message: `Promo code ${del[0].code} deleted.` });
      }

      // Admin Settings
      if (method === 'GET' && path === '/api/admin/settings') {
        return json({ settings: await getStoreSettings(), textDefaults: TEXT_DEFAULTS });
      }

      if (method === 'PUT' && path === '/api/admin/settings') {
        const body = await readJsonBody(req);
        const current = await getStoreSettings();
        const clean = sanitizeSettingsPatch(body);
        const merged = {
          ...current,
          ...clean,
          texts: { ...current.texts, ...(clean.texts || {}) },
        };
        await db.sql`
          INSERT INTO store_settings (id, data, updated_at) VALUES ('store', ${JSON.stringify(merged)}::jsonb, NOW())
          ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
        `;
        return json({ settings: merged, message: 'Store settings saved successfully.' });
      }

      // Admin Collections
      if (method === 'GET' && path === '/api/admin/collections') {
        const rows = await db.sql`SELECT * FROM collections ORDER BY sort_order ASC, created_at DESC`;
        const cols = rows.map(mapCollection);
        const skus = [...new Set(cols.flatMap((c) => c.productSkus || []))];
        const prodMap = new Map();
        if (skus.length) {
          const pRes = await db.pool.query('SELECT sku, name, price, images FROM products WHERE sku = ANY($1::text[])', [skus]);
          for (const p of pRes.rows) prodMap.set(p.sku, { sku: p.sku, name: p.name, price: Number(p.price), images: p.images || [] });
        }
        return json({
          collections: cols.map((c) => ({
            ...c,
            products: (c.productSkus || []).map((s) => prodMap.get(s)).filter(Boolean),
          })),
        });
      }

      if (method === 'POST' && path === '/api/admin/collections') {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        if (!name) return json({ message: 'Collection name is required.' }, 400);
        const slug = await uniqueSlug('collections', slugify(body.slug || name), null);
        const skus = [...new Set((toStrArray(body.productSkus) || []).map((s) => s.toLowerCase()))];
        const audience = ['all', 'men', 'women', 'kids'].includes(body.audience) ? body.audience : 'all';
        const order = Number.isFinite(Number(body.order)) && Number(body.order) >= 0 ? Number(body.order) : 99;
        const ins = await db.sql`
          INSERT INTO collections (id, name, slug, subtitle, description, image, badge, audience, product_skus, sort_order, is_active, is_featured)
          VALUES (
            ${generateId('col')}, ${name}, ${slug}, ${String(body.subtitle || '').trim()},
            ${String(body.description || '').trim()}, ${String(body.image || '').trim()},
            ${String(body.badge || '').trim()}, ${audience}, ${JSON.stringify(skus)}::jsonb,
            ${order}, ${body.isActive !== undefined ? Boolean(body.isActive) : true}, ${Boolean(body.isFeatured)}
          ) RETURNING *
        `;
        return json({ collection: mapCollection(ins[0]) }, 201);
      }

      const adminColMatch = path.match(/^\/api\/admin\/collections\/([^/]+)$/);
      if (adminColMatch && method === 'PUT') {
        const id = decodeURIComponent(adminColMatch[1]);
        const found = await db.sql`SELECT * FROM collections WHERE id = ${id} LIMIT 1`;
        if (!found[0]) return json({ message: 'Collection not found.' }, 404);
        const cur = mapCollection(found[0]);
        const body = await readJsonBody(req);
        const name = body.name !== undefined ? String(body.name || '').trim() : cur.name;
        if (!name) return json({ message: 'Collection name is required.' }, 400);
        const slug = body.slug !== undefined ? await uniqueSlug('collections', slugify(body.slug || name), id) : cur.slug;
        const skus = body.productSkus !== undefined ? [...new Set((toStrArray(body.productSkus) || []).map((s) => s.toLowerCase()))] : cur.productSkus;
        const audience = body.audience !== undefined ? (['all', 'men', 'women', 'kids'].includes(body.audience) ? body.audience : 'all') : cur.audience;
        const order = body.order !== undefined && Number.isFinite(Number(body.order)) && Number(body.order) >= 0 ? Number(body.order) : cur.order;
        const upd = await db.sql`
          UPDATE collections SET
            name = ${name}, slug = ${slug},
            subtitle = ${body.subtitle !== undefined ? String(body.subtitle).trim() : cur.subtitle},
            description = ${body.description !== undefined ? String(body.description).trim() : cur.description},
            image = ${body.image !== undefined ? String(body.image).trim() : cur.image},
            badge = ${body.badge !== undefined ? String(body.badge).trim() : cur.badge},
            audience = ${audience}, product_skus = ${JSON.stringify(skus)}::jsonb, sort_order = ${order},
            is_active = ${body.isActive !== undefined ? Boolean(body.isActive) : cur.isActive},
            is_featured = ${body.isFeatured !== undefined ? Boolean(body.isFeatured) : cur.isFeatured},
            updated_at = NOW()
          WHERE id = ${id} RETURNING *
        `;
        return json({ collection: mapCollection(upd[0]) });
      }

      if (adminColMatch && method === 'DELETE') {
        const id = decodeURIComponent(adminColMatch[1]);
        const del = await db.sql`DELETE FROM collections WHERE id = ${id} RETURNING id`;
        if (!del.length) return json({ message: 'Collection not found.' }, 404);
        return json({ message: 'Collection deleted.' });
      }

      // Admin Newsletter
      if (method === 'GET' && path === '/api/admin/newsletter') {
        const rows = await db.sql`SELECT * FROM newsletter_subscribers ORDER BY created_at DESC`;
        return json({ subscribers: rows.map(mapSubscriber) });
      }

      const adminSubMatch = path.match(/^\/api\/admin\/newsletter\/([^/]+)$/);
      if (method === 'DELETE' && adminSubMatch) {
        await db.sql`DELETE FROM newsletter_subscribers WHERE id = ${decodeURIComponent(adminSubMatch[1])}`;
        return json({ message: 'Subscriber removed.' });
      }

      // Admin Messages
      if (method === 'GET' && path === '/api/admin/messages') {
        const rows = await db.sql`SELECT * FROM contact_messages ORDER BY is_read ASC, created_at DESC LIMIT 300`;
        return json({ messages: rows.map(mapMessage) });
      }

      const adminMsgMatch = path.match(/^\/api\/admin\/messages\/([^/]+)$/);
      if (adminMsgMatch && method === 'PUT') {
        const id = decodeURIComponent(adminMsgMatch[1]);
        const body = await readJsonBody(req);
        const isRead = body.isRead !== undefined ? Boolean(body.isRead) : true;
        const upd = await db.sql`UPDATE contact_messages SET is_read = ${isRead} WHERE id = ${id} RETURNING *`;
        if (!upd[0]) return json({ message: 'Message not found.' }, 404);
        return json({ message: mapMessage(upd[0]) });
      }

      if (adminMsgMatch && method === 'DELETE') {
        await db.sql`DELETE FROM contact_messages WHERE id = ${decodeURIComponent(adminMsgMatch[1])}`;
        return json({ message: 'Message deleted.' });
      }
    }

    return json({ message: `API route not found: ${method} ${path}` }, 404);
  } catch (err) {
    const status = err?.status || 500;
    if (status >= 500) console.error('[API Error]', method, path, err);
    return json({ message: status >= 500 ? 'Internal server error. Please try again.' : err.message }, status);
  }
};
