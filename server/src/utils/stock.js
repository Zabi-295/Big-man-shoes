const Product = require('../models/Product');

function getShoeQtyMap(items) {
  const map = new Map();
  for (const item of items) {
    if (item.isGiftCard || item.isFreeGift) continue;
    map.set(item.sku, (map.get(item.sku) || 0) + item.qty);
  }
  return map;
}

async function decrementStock(items) {
  const qtyMap = getShoeQtyMap(items);
  const done = [];
  for (const [sku, qty] of qtyMap.entries()) {
    const updated = await Product.findOneAndUpdate(
      { sku, isActive: true, stock: { $gte: qty } },
      { $inc: { stock: -qty } },
      { new: true }
    );
    if (!updated) {
      for (const prev of done) {
        await Product.updateOne({ sku: prev.sku }, { $inc: { stock: prev.qty } });
      }
      return { ok: false, failedSku: sku };
    }
    done.push({ sku, qty });
  }
  return { ok: true, done };
}

async function restoreStock(items) {
  const qtyMap = getShoeQtyMap(items);
  for (const [sku, qty] of qtyMap.entries()) {
    await Product.updateOne({ sku }, { $inc: { stock: qty } });
  }
}

module.exports = { decrementStock, restoreStock };
