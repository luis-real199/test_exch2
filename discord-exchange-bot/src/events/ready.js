const { ActivityType } = require('discord.js');
const ServerSettings = require('../models/ServerSettings');
const logService = require('../services/logService');
const config = require('../../config/config');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    console.log(`[BOT] Logged in as ${client.user.tag}`);

    client.user.setActivity('exchanges', { type: ActivityType.Watching });

    logService.setClient(client);

    if (config.discord.guildId) {
      await ServerSettings.findOneAndUpdate(
        { guildId: config.discord.guildId },
        {},
        { upsert: true, setDefaultsOnInsert: true }
      );
    }

    console.log(`[BOT] Serving ${client.guilds.cache.size} guild(s)`);
    console.log(`[BOT] ${client.commands.size} commands loaded`);
  },
};
