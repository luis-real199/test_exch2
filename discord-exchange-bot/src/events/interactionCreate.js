const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const Ticket = require('../models/Ticket');
const User = require('../models/User');
const ticketService = require('../services/ticketService');
const creditService = require('../services/creditService');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction) {
    if (interaction.isChatInputCommand()) {
      const command = interaction.client.commands.get(interaction.commandName);
      if (!command) return;
      try {
        await command.execute(interaction);
      } catch (err) {
        console.error(`Error executing ${interaction.commandName}:`, err);
        const reply = { content: 'An error occurred while executing this command.', ephemeral: true };
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(reply);
        } else {
          await interaction.reply(reply);
        }
      }
      return;
    }

    if (interaction.isStringSelectMenu()) {
      await handleSelectMenu(interaction);
      return;
    }

    if (interaction.isButton()) {
      await handleButton(interaction);
      return;
    }
  },
};

async function handleSelectMenu(interaction) {
  if (interaction.customId === 'exchange_type_select') {
    const type = interaction.values[0];

    const paymentRow = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(`payment_select_${type}`)
        .setPlaceholder('Select Payment Method')
        .addOptions(
          { label: 'Bank Transfer', value: 'bank', emoji: '🏦' },
          { label: 'Revolut', value: 'revolut', emoji: '💳' },
          { label: 'Cash App', value: 'cashapp', emoji: '💵' },
          { label: 'PayPal', value: 'paypal', emoji: '🅿️' },
          { label: 'Skrill', value: 'skrill', emoji: '💰' }
        )
    );

    await interaction.reply({
      content: 'Select your preferred payment method:',
      components: [paymentRow],
      ephemeral: true,
    });
    return;
  }

  if (interaction.customId.startsWith('payment_select_')) {
    const type = interaction.customId.replace('payment_select_', '');
    const paymentMethod = interaction.values[0];

    const cryptoRow = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(`crypto_select_${type}_${paymentMethod}`)
        .setPlaceholder('Select Cryptocurrency')
        .addOptions(
          { label: 'Litecoin (LTC)', value: 'LTC', emoji: '🪙' },
          { label: 'Bitcoin (BTC)', value: 'BTC', emoji: '₿' },
          { label: 'Solana (SOL)', value: 'SOL', emoji: '◎' },
          { label: 'Tether (USDT)', value: 'USDT', emoji: '💲' }
        )
    );

    await interaction.update({
      content: 'Select the cryptocurrency:',
      components: [cryptoRow],
    });
    return;
  }

  if (interaction.customId.startsWith('crypto_select_')) {
    const parts = interaction.customId.replace('crypto_select_', '').split('_');
    const type = parts[0] + '_' + parts[1];
    const paymentMethod = parts[2];
    const cryptoType = interaction.values[0];

    await interaction.update({ content: 'Creating your ticket...', components: [] });

    await creditService.getOrCreateUser(interaction.user.id, interaction.user.username);
    const { ticket, channel } = await ticketService.createTicket(
      interaction.guild,
      interaction.user,
      type,
      { paymentMethod, cryptoType }
    );

    await interaction.editReply({
      content: `Your ticket has been created: <#${channel.id}>`,
    });
  }
}

async function handleButton(interaction) {
  if (interaction.customId.startsWith('tos_accept_')) {
    const ticketId = interaction.customId.replace('tos_accept_', '');
    const ticket = await Ticket.findOne({ ticketId });
    if (!ticket) return;

    ticket.tosAccepted = true;
    ticket.status = 'open';
    await ticket.save();

    await User.findOneAndUpdate(
      { discordId: interaction.user.id },
      { tosAccepted: true, tosAcceptedAt: new Date() }
    );

    const embed = new EmbedBuilder()
      .setTitle('ToS Accepted')
      .setDescription(`<@${interaction.user.id}> has accepted the Terms of Service.\n\nAn exchanger will claim this ticket shortly.`)
      .setColor(0x00ff00)
      .setTimestamp();

    const claimRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`claim_ticket_${ticketId}`)
        .setLabel('Claim Ticket')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('✋')
    );

    await interaction.update({ embeds: [embed], components: [claimRow] });
    return;
  }

  if (interaction.customId.startsWith('tos_decline_')) {
    const ticketId = interaction.customId.replace('tos_decline_', '');
    await interaction.update({
      embeds: [
        new EmbedBuilder()
          .setTitle('ToS Declined')
          .setDescription('You declined the Terms of Service. This ticket will be closed.')
          .setColor(0xff0000),
      ],
      components: [],
    });

    const ticket = await Ticket.findOne({ ticketId });
    if (ticket) {
      ticket.status = 'cancelled';
      await ticket.save();
      setTimeout(() => interaction.channel?.delete().catch(() => {}), 5000);
    }
    return;
  }

  if (interaction.customId.startsWith('claim_ticket_')) {
    const ticketId = interaction.customId.replace('claim_ticket_', '');
    try {
      const ticket = await ticketService.claimTicket(ticketId, interaction.user.id);

      const embed = new EmbedBuilder()
        .setTitle('Ticket Claimed')
        .setDescription(`<@${interaction.user.id}> has claimed this ticket.\n\nYou may now proceed with the exchange.`)
        .setColor(0x00ff00)
        .setTimestamp();

      await interaction.update({ embeds: [embed], components: [] });

      await interaction.channel.send(
        `<@${ticket.userId}> — Your exchanger <@${interaction.user.id}> is ready. Please discuss the details of your exchange.`
      );
    } catch (err) {
      await interaction.reply({ content: err.message, ephemeral: true });
    }
    return;
  }

  if (interaction.customId === 'ticket_support') {
    await creditService.getOrCreateUser(interaction.user.id, interaction.user.username);
    const { channel } = await ticketService.createTicket(interaction.guild, interaction.user, 'support');
    await interaction.reply({ content: `Support ticket created: <#${channel.id}>`, ephemeral: true });
    return;
  }

  if (interaction.customId === 'ticket_apply_staff') {
    await creditService.getOrCreateUser(interaction.user.id, interaction.user.username);
    const { channel } = await ticketService.createTicket(interaction.guild, interaction.user, 'apply_staff');
    await interaction.reply({ content: `Application submitted: <#${channel.id}>`, ephemeral: true });
    return;
  }

  if (interaction.customId === 'ticket_apply_exchanger') {
    await creditService.getOrCreateUser(interaction.user.id, interaction.user.username);
    const { channel } = await ticketService.createTicket(interaction.guild, interaction.user, 'apply_exchanger');
    await interaction.reply({ content: `Application submitted: <#${channel.id}>`, ephemeral: true });
    return;
  }
}
