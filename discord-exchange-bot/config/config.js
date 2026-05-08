require('dotenv').config();

module.exports = {
  discord: {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.DISCORD_CLIENT_ID,
    guildId: process.env.GUILD_ID,
  },
  mongo: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/exchange-bot',
  },
  crypto: {
    blockcypherToken: process.env.BLOCKCYPHER_API_TOKEN,
    ltcNetwork: process.env.LTC_NETWORK || 'ltc/main',
    adminLtcAddress: process.env.ADMIN_LTC_ADDRESS,
  },
  dashboard: {
    jwtSecret: process.env.JWT_SECRET,
    port: parseInt(process.env.DASHBOARD_PORT) || 3001,
    apiPort: parseInt(process.env.API_PORT) || 3002,
  },
  roles: {
    exchanger: process.env.EXCHANGER_ROLE_ID,
    admin: process.env.ADMIN_ROLE_ID,
  },
  fees: {
    defaultSecurityFee: 10,
  },
  encryption: {
    key: process.env.ENCRYPTION_KEY,
  },
};
