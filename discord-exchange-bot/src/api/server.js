const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const path = require('path');
const config = require('../../config/config');

const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Ticket = require('../models/Ticket');
const ServerSettings = require('../models/ServerSettings');
const creditService = require('../services/creditService');
const cryptoService = require('../services/cryptoService');

function start(discordClient) {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(express.json());

  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
  app.use('/api/', limiter);

  function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access denied' });

    jwt.verify(token, config.dashboard.jwtSecret, (err, payload) => {
      if (err) return res.status(403).json({ error: 'Invalid token' });
      req.user = payload;
      next();
    });
  }

  function requireAdmin(req, res, next) {
    if (!req.user.isAdmin) return res.status(403).json({ error: 'Admin access required' });
    next();
  }

  // Auth
  app.post('/api/auth/login', async (req, res) => {
    const { discordId, username } = req.body;
    if (!discordId) return res.status(400).json({ error: 'Discord ID required' });

    const user = await creditService.getOrCreateUser(discordId, username || 'Unknown');
    const guild = discordClient.guilds.cache.get(config.discord.guildId);
    let isAdmin = false;
    let isExchanger = false;

    if (guild) {
      try {
        const member = await guild.members.fetch(discordId);
        isAdmin = member.roles.cache.has(config.roles.admin) || member.permissions.has('Administrator');
        isExchanger = member.roles.cache.has(config.roles.exchanger);
      } catch {}
    }

    const token = jwt.sign(
      { discordId, username: user.username, isAdmin, isExchanger },
      config.dashboard.jwtSecret,
      { expiresIn: '24h' }
    );

    res.json({ token, user: { ...user.toObject(), isAdmin, isExchanger } });
  });

  // User routes
  app.get('/api/user/profile', authenticateToken, async (req, res) => {
    const user = await User.findOne({ discordId: req.user.discordId });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  });

  app.get('/api/user/transactions', authenticateToken, async (req, res) => {
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const transactions = await creditService.getTransactionHistory(req.user.discordId, limit);
    res.json(transactions);
  });

  app.get('/api/user/wallet', authenticateToken, async (req, res) => {
    const user = await User.findOne({ discordId: req.user.discordId });
    if (!user || !user.ltcAddress) return res.json({ ltcAddress: null, balance: 0 });

    let ltcBalance = { balanceLtc: 0, unconfirmedLtc: 0 };
    let ltcPrice = 0;
    try {
      [ltcBalance, ltcPrice] = await Promise.all([
        cryptoService.getLtcBalance(user.ltcAddress),
        cryptoService.getLtcPrice(),
      ]);
    } catch {}

    res.json({
      ltcAddress: user.ltcAddress,
      credits: user.credits,
      ltcBalance: ltcBalance.balanceLtc,
      ltcUnconfirmed: ltcBalance.unconfirmedLtc,
      ltcPriceUsd: ltcPrice,
      ltcValueUsd: ltcBalance.balanceLtc * ltcPrice,
    });
  });

  // Admin routes
  app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req, res) => {
    const settings = await ServerSettings.findOne({ guildId: config.discord.guildId });
    const totalUsers = await User.countDocuments();
    const totalExchangers = await User.countDocuments({ isExchanger: true });
    const creditsAgg = await User.aggregate([{ $group: { _id: null, total: { $sum: '$credits' } } }]);
    const totalTransactions = await Transaction.countDocuments();
    const totalTickets = await Ticket.countDocuments();
    const openTickets = await Ticket.countDocuments({ status: { $in: ['open', 'claimed', 'in_progress'] } });

    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const feesAgg = await Transaction.aggregate([
      { $match: { type: 'fee', createdAt: { $gte: last24h } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    res.json({
      totalUsers,
      totalExchangers,
      creditsInCirculation: creditsAgg[0]?.total || 0,
      totalTransactions,
      totalTickets,
      openTickets,
      totalFeesCollected: settings?.totalFeesCollected || 0,
      fees24h: feesAgg[0]?.total || 0,
      feeRate: settings?.securityFeePercent || 10,
      totalExchanges: settings?.totalExchangesCompleted || 0,
    });
  });

  app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
    const users = await User.find().sort({ credits: -1 }).limit(100);
    res.json(users);
  });

  app.get('/api/admin/transactions', authenticateToken, requireAdmin, async (req, res) => {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const type = req.query.type;
    const filter = type ? { type } : {};
    const transactions = await Transaction.find(filter).sort({ createdAt: -1 }).limit(limit);
    res.json(transactions);
  });

  app.post('/api/admin/credits/add', authenticateToken, requireAdmin, async (req, res) => {
    const { discordId, amount, note } = req.body;
    try {
      const user = await creditService.addCredits(discordId, amount, req.user.discordId, note);
      res.json({ success: true, newBalance: user.credits });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/admin/credits/take', authenticateToken, requireAdmin, async (req, res) => {
    const { discordId, amount, note } = req.body;
    try {
      const user = await creditService.takeCredits(discordId, amount, req.user.discordId, note);
      res.json({ success: true, newBalance: user.credits });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/admin/tickets', authenticateToken, requireAdmin, async (req, res) => {
    const tickets = await Ticket.find().sort({ createdAt: -1 }).limit(50);
    res.json(tickets);
  });

  // Serve dashboard in production
  app.use(express.static(path.join(__dirname, '../../dashboard/build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../../dashboard/build', 'index.html'));
  });

  app.listen(config.dashboard.apiPort, () => {
    console.log(`[API] Dashboard API running on port ${config.dashboard.apiPort}`);
  });
}

module.exports = { start };
