const PromoCode = require('../models/PromoCode');
const { getStoreSettings } = require('./settings');

async function validatePromo(code, subtotal = 0) {
  const settings = getStoreSettings();
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return { valid: false, code: '', percent: 0 };

  try {
    const doc = await PromoCode.findOne({ code: normalized }).lean();
    if (doc) {
      if (!doc.active) {
        return { valid: false, code: '', percent: 0, message: 'This promo code is currently inactive.' };
      }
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
  } catch {}

  if (normalized === String(settings.promoCode || '').toUpperCase()) {
    return { valid: true, code: settings.promoCode, percent: settings.promoPercent };
  }

  return { valid: false, code: '', percent: 0 };
}

async function recordPromoUsage(code) {
  if (!code) return;
  try {
    await PromoCode.updateOne({ code: String(code).toUpperCase() }, { $inc: { usedCount: 1 } });
  } catch {}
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

module.exports = { validatePromo, recordPromoUsage, normalizePhone, phonesMatch };
