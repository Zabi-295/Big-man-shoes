require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const mongoose = require('mongoose');
const Product = require('../models/Product');
const User = require('../models/User');
const connectDB = require('../config/db');
const { SEED_PRODUCTS } = require('./seedData');

function makeSlug(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@bigmanshoes.pk').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const name = process.env.ADMIN_NAME || 'Big Man Shoes Admin';

  let admin = await User.findOne({ email });
  if (!admin) {
    admin = new User({ name, email, password, role: 'admin' });
    await admin.save();
    console.log(`[Seed] Admin user created: ${email}`);
  } else if (admin.role !== 'admin') {
    admin.role = 'admin';
    await admin.save();
  }
  return admin;
}

async function seedDatabase({ force = false } = {}) {
  await seedAdmin();

  const count = await Product.countDocuments();
  if (count > 0 && !force) {
    console.log(`[Seed] Products already exist (${count}). Skipping product seed.`);
    return { seeded: false, count };
  }

  if (force) {
    await Product.deleteMany({});
  }

  const docs = SEED_PRODUCTS.map((p) => ({
    ...p,
    slug: makeSlug(p.sku),
  }));
  await Product.insertMany(docs, { ordered: true });
  console.log(`[Seed] Inserted ${docs.length} products into MongoDB.`);
  return { seeded: true, count: docs.length };
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase({ force: true });
      await mongoose.connection.close();
      console.log('[Seed] Done.');
      process.exit(0);
    } catch (err) {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
