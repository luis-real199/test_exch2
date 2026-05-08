const User = require('../models/User');
const Transaction = require('../models/Transaction');
const ServerSettings = require('../models/ServerSettings');

async function getOrCreateUser(discordId, username) {
  let user = await User.findOne({ discordId });
  if (!user) {
    user = await User.create({ discordId, username });
  }
  return user;
}

async function getBalance(discordId) {
  const user = await User.findOne({ discordId });
  return user ? user.credits : 0;
}

async function addCredits(discordId, amount, performedBy, note = '') {
  const user = await User.findOneAndUpdate(
    { discordId },
    { $inc: { credits: amount } },
    { new: true }
  );

  await Transaction.create({
    type: 'admin_add',
    toUserId: discordId,
    amount,
    note,
    performedBy,
  });

  await logCreditMovement('admin_add', null, discordId, amount, performedBy, note);
  return user;
}

async function takeCredits(discordId, amount, performedBy, note = '') {
  const user = await User.findOne({ discordId });
  if (!user || user.credits < amount) {
    throw new Error('Insufficient credits');
  }

  user.credits -= amount;
  await user.save();

  await Transaction.create({
    type: 'admin_take',
    fromUserId: discordId,
    amount,
    note,
    performedBy,
  });

  await logCreditMovement('admin_take', discordId, null, amount, performedBy, note);
  return user;
}

async function transferCredits(fromDiscordId, toDiscordId, amount, note = '') {
  const sender = await User.findOne({ discordId: fromDiscordId });
  if (!sender || sender.credits < amount) {
    throw new Error('Insufficient credits');
  }

  const receiver = await User.findOne({ discordId: toDiscordId });
  if (!receiver) {
    throw new Error('Recipient not found');
  }

  sender.credits -= amount;
  receiver.credits += amount;

  await sender.save();
  await receiver.save();

  await Transaction.create({
    type: 'transfer',
    fromUserId: fromDiscordId,
    toUserId: toDiscordId,
    amount,
    note,
  });

  await logCreditMovement('transfer', fromDiscordId, toDiscordId, amount, fromDiscordId, note);
  return { sender, receiver };
}

async function deductFee(exchangerDiscordId, exchangeAmount, guildId, ticketId = null) {
  const settings = await ServerSettings.findOne({ guildId });
  const feePercent = settings ? settings.securityFeePercent : 10;
  const feeAmount = Math.round((exchangeAmount * feePercent) / 100 * 100) / 100;

  const exchanger = await User.findOne({ discordId: exchangerDiscordId });
  if (!exchanger || exchanger.credits < feeAmount) {
    throw new Error(`Insufficient credits for fee. Need ${feeAmount}, have ${exchanger?.credits || 0}`);
  }

  exchanger.credits -= feeAmount;
  exchanger.totalFeesPaid += feeAmount;
  exchanger.totalExchanges += 1;
  await exchanger.save();

  if (settings) {
    settings.totalFeesCollected += feeAmount;
    settings.totalExchangesCompleted += 1;
    await settings.save();
  }

  await Transaction.create({
    type: 'fee',
    fromUserId: exchangerDiscordId,
    toUserId: 'ADMIN_WALLET',
    amount: feeAmount,
    ticketId,
    note: `${feePercent}% fee on ${exchangeAmount} credits`,
  });

  await logCreditMovement(
    'fee',
    exchangerDiscordId,
    'ADMIN_WALLET',
    feeAmount,
    'SYSTEM',
    `Auto fee: ${feePercent}% of ${exchangeAmount} (ticket: ${ticketId})`
  );

  return { feeAmount, feePercent, remainingBalance: exchanger.credits };
}

async function depositLtcCredits(discordId, ltcAmount, ltcPriceUsd, txHash) {
  const creditsToAdd = Math.floor(ltcAmount * ltcPriceUsd * 100) / 100;

  const user = await User.findOneAndUpdate(
    { discordId },
    {
      $inc: { credits: creditsToAdd, totalDeposited: creditsToAdd },
    },
    { new: true }
  );

  await Transaction.create({
    type: 'deposit',
    toUserId: discordId,
    amount: creditsToAdd,
    ltcAmount,
    ltcTxHash: txHash,
    currency: 'LTC',
    note: `LTC deposit: ${ltcAmount} LTC @ $${ltcPriceUsd}/LTC`,
  });

  return { user, creditsAdded: creditsToAdd };
}

async function getTransactionHistory(discordId, limit = 20) {
  return Transaction.find({
    $or: [{ fromUserId: discordId }, { toUserId: discordId }],
  })
    .sort({ createdAt: -1 })
    .limit(limit);
}

async function logCreditMovement(type, from, to, amount, performedBy, note) {
  console.log(
    `[CREDIT LOG] ${new Date().toISOString()} | Type: ${type} | From: ${from} | To: ${to} | Amount: ${amount} | By: ${performedBy} | Note: ${note}`
  );
}

module.exports = {
  getOrCreateUser,
  getBalance,
  addCredits,
  takeCredits,
  transferCredits,
  deductFee,
  depositLtcCredits,
  getTransactionHistory,
};
