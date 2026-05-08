const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  ticketId: { type: String, required: true, unique: true },
  channelId: { type: String, required: true },
  type: {
    type: String,
    enum: ['exchange_buy', 'exchange_sell', 'exchange_swap', 'support', 'apply_staff', 'apply_exchanger'],
    required: true,
  },
  userId: { type: String, required: true },
  exchangerId: { type: String, default: null },
  paymentMethod: { type: String, default: null },
  cryptoType: { type: String, default: null },
  amount: { type: Number, default: null },
  feeAmount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['open', 'claimed', 'in_progress', 'completed', 'closed', 'cancelled'],
    default: 'open',
  },
  tosAccepted: { type: Boolean, default: false },
  transcriptUrl: { type: String, default: null },
  closedBy: { type: String, default: null },
  closedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ticketSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('Ticket', ticketSchema);
