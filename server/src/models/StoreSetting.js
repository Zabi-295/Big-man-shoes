const mongoose = require('mongoose');

const storeSettingSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'store' },
  },
  { strict: false, timestamps: true }
);

module.exports = mongoose.model('StoreSetting', storeSettingSchema);
