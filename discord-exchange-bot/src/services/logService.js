const { EmbedBuilder } = require('discord.js');
const ServerSettings = require('../models/ServerSettings');

let logChannel = null;

function setClient(client) {
  module.exports._client = client;
}

async function getLogChannel(guildId) {
  if (logChannel) return logChannel;
  const settings = await ServerSettings.findOne({ guildId });
  if (!settings?.logChannelId || !module.exports._client) return null;
  logChannel = module.exports._client.channels.cache.get(settings.logChannelId);
  return logChannel;
}

async function logCredit(guildId, { type, from, to, amount, performedBy, note }) {
  const channel = await getLogChannel(guildId);
  if (!channel) return;

  const colors = {
    admin_add: 0x00ff00,
    admin_take: 0xff0000,
    transfer: 0x0099ff,
    fee: 0xffaa00,
    deposit: 0x00ff88,
    exchange: 0xff00ff,
  };

  const embed = new EmbedBuilder()
    .setTitle(`Credit Movement - ${type.toUpperCase()}`)
    .setColor(colors[type] || 0xffffff)
    .addFields(
      { name: 'Type', value: type, inline: true },
      { name: 'Amount', value: `${amount} credits`, inline: true },
      { name: 'From', value: from ? `<@${from}>` : 'N/A', inline: true },
      { name: 'To', value: to ? `<@${to}>` : 'N/A', inline: true },
      { name: 'Performed By', value: performedBy ? `<@${performedBy}>` : 'SYSTEM', inline: true },
      { name: 'Note', value: note || 'None', inline: true }
    )
    .setTimestamp();

  await channel.send({ embeds: [embed] });
}

async function logTicket(guildId, { action, ticketId, userId, details }) {
  const channel = await getLogChannel(guildId);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setTitle(`Ticket ${action} - ${ticketId}`)
    .setColor(0xff0000)
    .addFields(
      { name: 'Action', value: action, inline: true },
      { name: 'User', value: `<@${userId}>`, inline: true },
      { name: 'Details', value: details || 'None', inline: false }
    )
    .setTimestamp();

  await channel.send({ embeds: [embed] });
}

module.exports = {
  setClient,
  logCredit,
  logTicket,
  _client: null,
};
