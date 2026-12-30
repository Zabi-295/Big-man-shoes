const StoreSetting = require('../models/StoreSetting');
const Product = require('../models/Product');
const PromoCode = require('../models/PromoCode');
const Collection = require('../models/Collection');
const { ensureStoreSettingDoc, loadStoreSettings } = require('./settings');

const MENS_SIZES = ['US 6', 'US 7', 'US 8', 'US 9', 'US 10', 'US 11', 'US 12'];
const LADIES_SIZES = ['US 4', 'US 5', 'US 6', 'US 7', 'US 8', 'US 9', 'US 10'];
const KIDS_SIZES = ['US 10K', 'US 11K', 'US 12K', 'US 13K', 'US 1', 'US 2', 'US 3', 'US 4', 'US 5'];

const STARTER_PRODUCTS = [
  {
    sku: 'bella-comfort-loafer',
    slug: 'bella-comfort-loafer',
    name: 'Bella Comfort Penny Loafer',
    cat: 'dress',
    audience: 'women',
    subcategory: 'loafer',
    sub: 'Ladies Classic Loafer · Soft Nappa Leather',
    description: 'Elegant ladies slip-on penny loafer crafted with buttery-soft leather lining, cushioned footbed and non-slip sole for all-day office and daily wear.',
    price: 8500,
    comparePrice: 11000,
    badge: 'NEW LADIES',
    images: ['/images/loafer-1.jpg', '/images/loafer-2.jpg', '/images/loafer-3.jpg'],
    sizes: LADIES_SIZES,
    cardSizes: ['US 5', 'US 6', 'US 7', 'US 8'],
    widths: ['Standard', 'Comfort Fit'],
    stock: 40,
    features: ['Buttery-soft nappa leather upper', 'Cushioned memory foam insole', 'Lightweight flexible outsole'],
    specs: [{ label: 'Fit', value: 'True to size, US 4-10' }],
    isActive: true,
    isFeaturedSale: true,
    onSalePage: true,
    isBestSeller: false,
    saleOrder: 20,
  },
  {
    sku: 'luna-court-sneaker',
    slug: 'luna-court-sneaker',
    name: 'Luna Court Everyday Sneaker',
    cat: 'athletic',
    audience: 'women',
    subcategory: 'court',
    sub: 'Ladies Casual Sneaker · Clean White & Gold',
    description: 'Clean everyday women sneaker with smooth leather upper, breathable lining and ultra-light cupsole for shopping, university and casual outings.',
    price: 7900,
    comparePrice: 9900,
    badge: '-20% LADIES',
    images: ['/images/court-1.jpg', '/images/court-2.jpg', '/images/sneaker-white-1.jpg'],
    sizes: LADIES_SIZES,
    cardSizes: ['US 5', 'US 6', 'US 7', 'US 8'],
    widths: ['Standard', 'Wide'],
    stock: 45,
    features: ['Soft tumbled leather upper', 'Breathable soft lining', 'Anti-slip rubber cupsole'],
    specs: [{ label: 'Fit', value: 'True to size, US 4-10' }],
    isActive: true,
    isFeaturedSale: true,
    onSalePage: true,
    saleOrder: 21,
  },
  {
    sku: 'sofia-oxford-flat',
    slug: 'sofia-oxford-flat',
    name: 'Sofia Classic Lace-Up Oxford',
    cat: 'dress',
    audience: 'women',
    subcategory: 'oxford',
    sub: 'Ladies Formal Oxford · Polished Chestnut',
    description: 'Timeless lace-up oxford in warm chestnut polish for formal office wear and smart casual styling.',
    price: 9200,
    comparePrice: 0,
    badge: 'LADIES',
    images: ['/images/mayfair-1.jpg', '/images/mayfair-2.jpg'],
    sizes: LADIES_SIZES,
    cardSizes: ['US 5', 'US 6', 'US 7', 'US 8'],
    widths: ['Standard', 'Comfort Fit'],
    stock: 30,
    features: ['Polished leather finish', 'Padded ankle collar', 'Durable stacked heel'],
    specs: [{ label: 'Fit', value: 'US 4-10' }],
    isActive: true,
    isFeaturedSale: false,
    onSalePage: false,
    saleOrder: 22,
  },
  {
    sku: 'junior-sprint-runner',
    slug: 'junior-sprint-runner',
    name: 'Junior Sprint Runner',
    cat: 'athletic',
    audience: 'kids',
    subcategory: 'runner',
    sub: 'Kids Sports Runner · Cushioned & Non-Slip',
    description: 'Energetic kids runner with cushioned EVA midsole, breathable mesh upper and anti-slip grip for school sports, playtime and daily adventures.',
    price: 5200,
    comparePrice: 6500,
    badge: 'KIDS',
    images: ['/images/aero-2.jpg', '/images/aero-3.jpg', '/images/category-runner.jpg'],
    sizes: KIDS_SIZES,
    cardSizes: ['US 11K', 'US 12K', 'US 1', 'US 2'],
    widths: ['Standard Kids'],
    stock: 50,
    features: ['Lightweight EVA shock-absorb sole', 'Breathable mesh upper', 'Easy pull-on heel tab'],
    specs: [{ label: 'Sizes', value: 'US 10K to US 5' }],
    isActive: true,
    isFeaturedSale: true,
    onSalePage: true,
    saleOrder: 23,
  },
  {
    sku: 'little-star-court',
    slug: 'little-star-court',
    name: 'Little Star Court Sneaker',
    cat: 'athletic',
    audience: 'kids',
    subcategory: 'court',
    sub: 'Kids Everyday Sneaker · Easy Clean Upper',
    description: 'Easy-to-wipe white court sneaker for school and everyday wear with soft padded collar for small feet.',
    price: 4800,
    comparePrice: 0,
    badge: 'KIDS',
    images: ['/images/court-4.jpg', '/images/court-3.jpg'],
    sizes: KIDS_SIZES,
    cardSizes: ['US 11K', 'US 12K', 'US 1', 'US 2'],
    widths: ['Standard Kids'],
    stock: 60,
    features: ['Wipe-clean synthetic leather', 'Soft padded collar', 'Flexible non-marking sole'],
    specs: [{ label: 'Sizes', value: 'US 10K to US 5' }],
    isActive: true,
    isFeaturedSale: false,
    onSalePage: false,
    saleOrder: 24,
  },
  {
    sku: 'campus-oxford-junior',
    slug: 'campus-oxford-junior',
    name: 'Campus Junior School Oxford',
    cat: 'dress',
    audience: 'kids',
    subcategory: 'oxford',
    sub: 'Kids School Dress Shoe · Polished Black',
    description: 'Smart polished lace-up dress shoe for school uniforms, formal events and family gatherings.',
    price: 5600,
    comparePrice: 7000,
    badge: '-20% KIDS',
    images: ['/images/savile-derby.jpg', '/images/brogue-1.jpg'],
    sizes: KIDS_SIZES,
    cardSizes: ['US 12K', 'US 13K', 'US 1', 'US 3'],
    widths: ['Standard Kids'],
    stock: 35,
    features: ['High-shine scuff-resistant finish', 'Cushioned school-day footbed', 'Sturdy rubber sole'],
    specs: [{ label: 'Sizes', value: 'US 10K to US 5' }],
    isActive: true,
    isFeaturedSale: true,
    onSalePage: true,
    saleOrder: 25,
  },
];

function fixFallbackImages(docs) {
  return docs.map((d) => ({
    ...d,
    images: d.images.map((img) => (img === '/images/savile-derby.jpg' ? '/images/brogue-2.jpg' : img)),
  }));
}

function sortSizes(sizes) {
  return [...new Set(sizes)].sort((a, b) => {
    const ka = parseFloat(String(a).replace(/[^\d.]/g, '')) + (/K$/.test(String(a)) ? -50 : 0);
    const kb = parseFloat(String(b).replace(/[^\d.]/g, '')) + (/K$/.test(String(b)) ? -50 : 0);
    return ka - kb;
  });
}

async function runPostSeedSetup() {
  const settings = await ensureStoreSettingDoc();

  const defaultPromoExists = await PromoCode.exists({ code: settings.promoCode });
  if (!defaultPromoExists) {
    await PromoCode.create({
      code: settings.promoCode,
      percent: settings.promoPercent || 20,
      active: true,
      label: 'Default Store Promo',
    });
  }

  const settingDoc = await StoreSetting.findById('store').lean();
  if (!settingDoc || !settingDoc.catalogSetupV2) {
    const all = await Product.find({}).lean();
    for (const p of all) {
      const isMen = !p.audience || p.audience === 'men';
      const mergedSizes = isMen ? [...MENS_SIZES] : p.sizes;
      const mergedCard = isMen ? ['US 8', 'US 9', 'US 10', 'US 11'] : p.cardSizes;
      await Product.updateOne(
        { _id: p._id },
        {
          $set: {
            audience: p.audience || 'men',
            sizes: mergedSizes,
            cardSizes: mergedCard,
            onSalePage: Number(p.comparePrice || 0) > Number(p.price),
          },
        }
      );
    }

    const prepared = fixFallbackImages(STARTER_PRODUCTS);
    for (const item of prepared) {
      await Product.updateOne({ sku: item.sku }, { $setOnInsert: item }, { upsert: true });
    }

    const colCount = await Collection.countDocuments();
    if (colCount === 0) {
      await Collection.create({
        name: 'Winter Bestsellers',
        slug: 'winter-bestsellers',
        subtitle: 'Customer favorite leather & sneakers this season',
        description: 'A curated selection of our top-rated formal and casual shoes, handpicked for comfort and style.',
        image: '/images/mayfair-1.jpg',
        badge: 'CURATED',
        productSkus: ['mayfair-oxford', 'kensington-loafer', 'aero-runner', 'savile-derby'],
        isActive: true,
        isFeatured: true,
        order: 1,
      });
    }

    await StoreSetting.updateOne({ _id: 'store' }, { $set: { catalogSetupV2: true } });
  }

  const v3Doc = await StoreSetting.findById('store').lean();
  if (!v3Doc || !v3Doc.catalogSetupV4) {
    const menProducts = await Product.find({ audience: 'men' });
    for (const p of menProducts) {
      const validExisting = sortSizes((p.cardSizes || []).filter((s) => MENS_SIZES.includes(s)));
      const targetCard =
        validExisting.length >= 4
          ? validExisting.slice(0, 4)
          : sortSizes([...new Set([...validExisting, ...MENS_SIZES])].filter((s) => ['US 8', 'US 9', 'US 10', 'US 11'].includes(s) || validExisting.includes(s))).slice(0, 4);
      p.sizes = [...MENS_SIZES];
      p.cardSizes = targetCard.length === 4 ? targetCard : ['US 8', 'US 9', 'US 10', 'US 11'];
      if (Array.isArray(p.specs)) {
        p.specs = p.specs.map((sp) => {
          const obj = typeof sp.toObject === 'function' ? sp.toObject() : { ...sp };
          return /size/i.test(String(obj.label || '')) ? { ...obj, value: 'US 6 – US 12' } : obj;
        });
      }
      await p.save();
    }
    await StoreSetting.updateOne({ _id: 'store' }, { $set: { catalogSetupV4: true } });
  }

  await loadStoreSettings();
  console.log('[Setup] Store settings, promo codes & catalog migration ready.');
}

module.exports = { runPostSeedSetup };
