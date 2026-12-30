const StoreSetting = require('../models/StoreSetting');

function toNum(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

const TEXT_DEFAULTS = {
  promoBarLeft: 'WINTER SALE: UP TO 30% OFF · FREE DELIVERY OVER RS 15,000',
  promoBarRight: 'EXTRA 20% OFF WITH CODE: PRIDE20',
  footerAbout: 'Stride With Pride. Formal leather, casual sneakers, seasonal sales, and luxury footwear gifting for Men, Ladies and Kids.',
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
  giftPageSubtitle: 'Unlock our premium Socks, Insole & Shoe Shiner trio with qualifying shoe orders, or explore digital E-Gift Cards.',
  bestSellersTitle: 'Best Sellers Spotlight',
  bestSellersSub: 'Our most-loved wide-fit styles chosen by customers.',
};

function buildEnvDefaults() {
  return {
    storeName: process.env.STORE_NAME || 'Big Man Shoes',
    storeSlogan: process.env.STORE_SLOGAN || 'STRIDE WITH PRIDE',
    logoIcon: '/logo/logo-icon.png',
    logoFull: '/logo/logo-full.png',
    storePhone: process.env.STORE_PHONE || '0300-1234567',
    storeWhatsApp: process.env.STORE_WHATSAPP || '923001234567',
    storeEmail: process.env.STORE_EMAIL || 'info@bigmanshoes.pk',
    storeAddress: process.env.STORE_ADDRESS || 'Main Boulevard, Gulberg III, Lahore, Pakistan',
    jazzcashNumber: process.env.JAZZCASH_NUMBER || process.env.STORE_PHONE || '0300-1234567',
    jazzcashTitle: process.env.JAZZCASH_ACCOUNT_TITLE || 'Big Man Shoes',
    easypaisaNumber: process.env.EASYPAISA_NUMBER || process.env.STORE_PHONE || '0300-1234567',
    easypaisaTitle: process.env.EASYPAISA_ACCOUNT_TITLE || 'Big Man Shoes',
    deliveryFee: toNum(process.env.DELIVERY_FEE, 350),
    freeShippingThreshold: toNum(process.env.FREE_SHIPPING_THRESHOLD, 15000),
    freeGiftBoxThreshold: toNum(process.env.FREE_GIFT_BOX_THRESHOLD, 20000),
    freeGiftPairsRequired: toNum(process.env.FREE_GIFT_PAIRS_REQUIRED, 2),
    giftEnabled: true,
    promoGiftMode: 'either',
    promoCode: (process.env.PROMO_CODE || 'PRIDE20').toUpperCase(),
    promoPercent: toNum(process.env.PROMO_PERCENT, 20),
    saleTitleText: '',
    saleEndAt: '',
    saleDurationHours: 72,
    saleAutoExtend: true,
    winterSnowEnabled: true,
    giftCardAmounts: [5000, 10000, 15000, 25000],
    currency: 'PKR',
    texts: { ...TEXT_DEFAULTS },
  };
}

let cachedSettings = buildEnvDefaults();

function sanitizeSettingsPatch(input = {}) {
  const out = {};

  const strFields = [
    'storeName',
    'storeSlogan',
    'logoIcon',
    'logoFull',
    'storePhone',
    'storeWhatsApp',
    'storeEmail',
    'storeAddress',
    'jazzcashNumber',
    'jazzcashTitle',
    'easypaisaNumber',
    'easypaisaTitle',
    'promoCode',
    'saleEndAt',
  ];
  for (const key of strFields) {
    if (input[key] !== undefined) {
      out[key] = String(input[key] ?? '').trim();
    }
  }
  if (out.promoCode !== undefined) out.promoCode = (out.promoCode || 'PRIDE20').toUpperCase();
  if (out.saleEndAt !== undefined) {
    if (out.saleEndAt === '') {
      out.saleEndAt = '';
    } else {
      const t = new Date(out.saleEndAt).getTime();
      out.saleEndAt = Number.isFinite(t) ? new Date(t).toISOString() : '';
    }
  }

  const numFields = [
    'deliveryFee',
    'freeShippingThreshold',
    'freeGiftBoxThreshold',
    'freeGiftPairsRequired',
    'promoPercent',
    'saleDurationHours',
  ];
  for (const key of numFields) {
    if (input[key] !== undefined) {
      const n = Number(input[key]);
      if (!Number.isFinite(n) || n < 0) throw new Error(`${key} must be a non-negative number.`);
      out[key] = n;
    }
  }
  if (out.promoPercent !== undefined) {
    out.promoPercent = Math.min(100, Math.max(0, Math.round(out.promoPercent)));
  }
  if (out.freeGiftPairsRequired !== undefined) {
    out.freeGiftPairsRequired = Math.max(1, Math.floor(out.freeGiftPairsRequired));
  }
  if (out.saleDurationHours !== undefined) {
    out.saleDurationHours = Math.max(1, Math.floor(out.saleDurationHours));
  }

  const boolFields = ['giftEnabled', 'saleAutoExtend', 'winterSnowEnabled'];
  for (const key of boolFields) {
    if (input[key] !== undefined) out[key] = Boolean(input[key]);
  }

  if (input.promoGiftMode !== undefined) {
    out.promoGiftMode = input.promoGiftMode === 'both' ? 'both' : 'either';
  }

  if (input.giftCardAmounts !== undefined) {
    const rawList = Array.isArray(input.giftCardAmounts) ? input.giftCardAmounts : String(input.giftCardAmounts).split(',');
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

function mergeSettings(base, doc) {
  if (!doc) return base;
  const merged = { ...base };
  for (const key of Object.keys(base)) {
    if (key === 'texts') continue;
    if (doc[key] !== undefined && doc[key] !== null) merged[key] = doc[key];
  }
  merged.texts = { ...base.texts, ...(doc.texts || {}) };
  merged.promoCode = String(merged.promoCode || 'PRIDE20').toUpperCase();
  return merged;
}

function getStoreSettings() {
  return cachedSettings;
}

async function loadStoreSettings() {
  const envDefaults = buildEnvDefaults();
  try {
    const doc = await StoreSetting.findById('store').lean();
    cachedSettings = mergeSettings(envDefaults, doc);
  } catch {
    cachedSettings = envDefaults;
  }
  return cachedSettings;
}

async function updateStoreSettings(patch) {
  const clean = sanitizeSettingsPatch(patch);
  const setFields = { ...clean };
  if (clean.texts) {
    delete setFields.texts;
    for (const [k, v] of Object.entries(clean.texts)) {
      setFields[`texts.${k}`] = v;
    }
  }
  await StoreSetting.findByIdAndUpdate('store', { $set: setFields }, { upsert: true, new: true });
  return loadStoreSettings();
}

async function ensureStoreSettingDoc() {
  const envDefaults = buildEnvDefaults();
  const existing = await StoreSetting.findById('store').lean();
  if (!existing) {
    await StoreSetting.create({ _id: 'store', ...envDefaults });
  } else {
    const missing = {};
    for (const [k, v] of Object.entries(envDefaults)) {
      if (existing[k] === undefined) missing[k] = v;
    }
    if (existing.texts) {
      for (const [k, v] of Object.entries(envDefaults.texts)) {
        if (existing.texts[k] === undefined) missing[`texts.${k}`] = v;
      }
    } else {
      missing.texts = envDefaults.texts;
    }
    if (Object.keys(missing).length) {
      await StoreSetting.updateOne({ _id: 'store' }, { $set: missing });
    }
  }
  return loadStoreSettings();
}

module.exports = {
  getStoreSettings,
  loadStoreSettings,
  updateStoreSettings,
  ensureStoreSettingDoc,
  TEXT_DEFAULTS,
};
