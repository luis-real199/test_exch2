const mongoose = require('mongoose');

const serverSettingsSchema = new mongoose.Schema({
  guildId: { type: String, required: true, unique: true },
  securityFeePercent: { type: Number, default: 10 },
  tosText: {
    type: String,
    default: 'By proceeding with this exchange, you agree to our Terms of Service. All transactions are final. The 10% security fee is non-refundable. Any attempt at fraud will result in a permanent ban.',
  },
  ticketCategoryId: { type: String, default: null },
  logChannelId: { type: String, default: null },
  transcriptChannelId: { type: String, default: null },
  welcomeChannelId: { type: String, default: null },
  totalFeesCollected: { type: Number, default: 0 },
  totalExchangesCompleted: { type: Number, default: 0 },
  ltcMasterSeed: { type: String, default: null }, // encrypted HD wallet seed
  nextAddressIndex: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('ServerSettings', serverSettingsSchema);
