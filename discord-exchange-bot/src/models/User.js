const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  discordId: { type: String, required: true, unique: true, index: true },
  username: { type: String, required: true },
  credits: { type: Number, default: 0, min: 0 },
  isExchanger: { type: Boolean, default: false },
  isAdmin: { type: Boolean, default: false },
  ltcAddress: { type: String, default: null },
  ltcPrivateKey: { type: String, default: null }, // encrypted
  ltcAddressIndex: { type: Number, default: null },
  totalDeposited: { type: Number, default: 0 },
  totalWithdrawn: { type: Number, default: 0 },
  totalFeesPaid: { type: Number, default: 0 },
  totalExchanges: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  tosAccepted: { type: Boolean, default: false },
  tosAcceptedAt: { type: Date, default: null },
  verified: { type: Boolean, default: false },
  verifiedAt: { type: Date, default: null },
  banned: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

userSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('User', userSchema);
