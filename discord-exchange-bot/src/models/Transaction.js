const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['deposit', 'withdrawal', 'transfer', 'fee', 'admin_add', 'admin_take', 'exchange'],
    required: true,
  },
  fromUserId: { type: String, default: null },
  toUserId: { type: String, default: null },
  amount: { type: Number, required: true },
  fee: { type: Number, default: 0 },
  currency: { type: String, default: 'credits' },
  ltcAmount: { type: Number, default: null },
  ltcTxHash: { type: String, default: null },
  ticketId: { type: String, default: null },
  note: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled'],
    default: 'completed',
  },
  performedBy: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
});

transactionSchema.index({ fromUserId: 1, createdAt: -1 });
transactionSchema.index({ toUserId: 1, createdAt: -1 });
transactionSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
