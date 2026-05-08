const {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const { v4: uuidv4 } = require('uuid');
const Ticket = require('../models/Ticket');
const ServerSettings = require('../models/ServerSettings');
const config = require('../../config/config');

async function createTicket(guild, user, type, options = {}) {
  const settings = await ServerSettings.findOne({ guildId: guild.id });
  const ticketId = `ticket-${uuidv4().slice(0, 8)}`;

  const channel = await guild.channels.create({
    name: ticketId,
    type: ChannelType.GuildText,
    parent: settings?.ticketCategoryId || null,
    permissionOverwrites: [
      {
        id: guild.id,
        deny: [PermissionFlagsBits.ViewChannel],
      },
      {
        id: user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
        ],
      },
    ],
  });

  if (config.roles.exchanger) {
    await channel.permissionOverwrites.create(config.roles.exchanger, {
      ViewChannel: true,
      SendMessages: true,
      ReadMessageHistory: true,
    });
  }

  const ticket = await Ticket.create({
    ticketId,
    channelId: channel.id,
    type,
    userId: user.id,
    paymentMethod: options.paymentMethod || null,
    cryptoType: options.cryptoType || null,
  });

  const tosEmbed = new EmbedBuilder()
    .setTitle('Terms of Service')
    .setDescription(settings?.tosText || 'By proceeding, you agree to our Terms of Service.')
    .setColor(0xff0000)
    .setTimestamp();

  const tosRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`tos_accept_${ticketId}`)
      .setLabel('I Accept the ToS')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`tos_decline_${ticketId}`)
      .setLabel('Decline')
      .setStyle(ButtonStyle.Danger)
  );

  const infoEmbed = new EmbedBuilder()
    .setTitle(`${formatTicketType(type)} - ${ticketId}`)
    .setDescription(buildTicketDescription(type, options))
    .setColor(0xff0000)
    .addFields(
      { name: 'Created By', value: `<@${user.id}>`, inline: true },
      { name: 'Status', value: 'Awaiting ToS Acceptance', inline: true },
      { name: 'Payment Method', value: options.paymentMethod || 'N/A', inline: true }
    )
    .setTimestamp();

  await channel.send({ embeds: [infoEmbed] });
  await channel.send({ embeds: [tosEmbed], components: [tosRow] });

  return { ticket, channel };
}

async function claimTicket(ticketId, exchangerId) {
  const ticket = await Ticket.findOne({ ticketId });
  if (!ticket) throw new Error('Ticket not found');
  if (ticket.status !== 'open') throw new Error('Ticket is not available for claiming');

  ticket.exchangerId = exchangerId;
  ticket.status = 'claimed';
  await ticket.save();
  return ticket;
}

async function closeTicket(ticketId, closedBy, guild) {
  const ticket = await Ticket.findOne({ ticketId });
  if (!ticket) throw new Error('Ticket not found');

  ticket.status = 'closed';
  ticket.closedBy = closedBy;
  ticket.closedAt = new Date();
  await ticket.save();

  const channel = guild.channels.cache.get(ticket.channelId);
  if (channel) {
    const transcript = await generateTranscript(channel);

    const settings = await ServerSettings.findOne({ guildId: guild.id });
    if (settings?.transcriptChannelId) {
      const transcriptChannel = guild.channels.cache.get(settings.transcriptChannelId);
      if (transcriptChannel) {
        const transcriptEmbed = new EmbedBuilder()
          .setTitle(`Transcript - ${ticketId}`)
          .setDescription(`Type: ${ticket.type}\nUser: <@${ticket.userId}>\nExchanger: <@${ticket.exchangerId || 'N/A'}>\nClosed by: <@${closedBy}>`)
          .setColor(0xff0000)
          .setTimestamp();

        await transcriptChannel.send({
          embeds: [transcriptEmbed],
          files: [{ attachment: Buffer.from(transcript), name: `${ticketId}-transcript.html` }],
        });
      }
    }

    const closeEmbed = new EmbedBuilder()
      .setTitle('Ticket Closed')
      .setDescription('This ticket will be deleted in 10 seconds.')
      .setColor(0xff0000);

    await channel.send({ embeds: [closeEmbed] });
    setTimeout(() => channel.delete().catch(() => {}), 10000);
  }

  return ticket;
}

async function generateTranscript(channel) {
  const messages = await channel.messages.fetch({ limit: 100 });
  const sorted = [...messages.values()].reverse();

  let html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Transcript - ${channel.name}</title>
<style>
  body { background: #1a1a1a; color: #e0e0e0; font-family: 'Segoe UI', sans-serif; padding: 20px; }
  .message { padding: 10px; margin: 5px 0; border-left: 3px solid #ff0000; background: #2a2a2a; border-radius: 4px; }
  .author { color: #ff4444; font-weight: bold; }
  .timestamp { color: #888; font-size: 0.8em; }
  .content { margin-top: 5px; }
  h1 { color: #ff0000; }
</style></head><body>
<h1>Ticket Transcript - ${channel.name}</h1>
<p>Generated: ${new Date().toISOString()}</p><hr>`;

  for (const msg of sorted) {
    html += `<div class="message">
  <span class="author">${msg.author.tag}</span>
  <span class="timestamp">${msg.createdAt.toISOString()}</span>
  <div class="content">${msg.content || '[embed/attachment]'}</div>
</div>`;
  }

  html += '</body></html>';
  return html;
}

function formatTicketType(type) {
  const map = {
    exchange_buy: 'Exchange - Buy',
    exchange_sell: 'Exchange - Sell',
    exchange_swap: 'Exchange - Swap',
    support: 'Support',
    apply_staff: 'Staff Application',
    apply_exchanger: 'Exchanger Application',
  };
  return map[type] || type;
}

function buildTicketDescription(type, options) {
  if (type.startsWith('exchange_')) {
    return `**Type:** ${formatTicketType(type)}\n**Payment:** ${options.paymentMethod || 'Not specified'}\n**Crypto:** ${options.cryptoType || 'Not specified'}\n\nAn exchanger will be with you shortly. Please accept the Terms of Service to proceed.`;
  }
  if (type === 'support') {
    return 'A staff member will assist you shortly. Please describe your issue.';
  }
  return 'Your application has been submitted. Please wait for a staff member to review it.';
}

module.exports = {
  createTicket,
  claimTicket,
  closeTicket,
  generateTranscript,
};
