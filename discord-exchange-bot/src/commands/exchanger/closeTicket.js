const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const Ticket = require('../../models/Ticket');
const ticketService = require('../../services/ticketService');
const creditService = require('../../services/creditService');
const logService = require('../../services/logService');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('close-ticket')
    .setDescription('Close the current ticket and process the exchange')
    .addNumberOption(opt =>
      opt.setName('exchange-amount').setDescription('Total exchange amount in credits (fee will be deducted)')
    ),

  async execute(interaction) {
    const ticket = await Ticket.findOne({ channelId: interaction.channel.id });
    if (!ticket) {
      return interaction.reply({ content: 'This command can only be used inside a ticket channel.', ephemeral: true });
    }

    const member = interaction.member;
    const isExchanger = member.roles.cache.has(config.roles.exchanger);
    const isAdmin = member.roles.cache.has(config.roles.admin) || member.permissions.has('Administrator');

    if (!isExchanger && !isAdmin) {
      return interaction.reply({ content: 'Only exchangers or admins can close tickets.', ephemeral: true });
    }

    const exchangeAmount = interaction.options.getNumber('exchange-amount');

    if (exchangeAmount && exchangeAmount > 0 && ticket.type.startsWith('exchange_')) {
      try {
        const feeResult = await creditService.deductFee(
          interaction.user.id,
          exchangeAmount,
          interaction.guildId,
          ticket.ticketId
        );

        ticket.amount = exchangeAmount;
        ticket.feeAmount = feeResult.feeAmount;
        await ticket.save();

        const feeEmbed = new EmbedBuilder()
          .setTitle('Exchange Fee Processed')
          .setColor(0xffaa00)
          .addFields(
            { name: 'Exchange Amount', value: `${exchangeAmount} credits`, inline: true },
            { name: 'Fee Deducted', value: `${feeResult.feeAmount} credits (${feeResult.feePercent}%)`, inline: true },
            { name: 'Remaining Balance', value: `${feeResult.remainingBalance} credits`, inline: true }
          )
          .setTimestamp();

        await interaction.channel.send({ embeds: [feeEmbed] });

        await logService.logCredit(interaction.guildId, {
          type: 'fee',
          from: interaction.user.id,
          to: 'ADMIN_WALLET',
          amount: feeResult.feeAmount,
          performedBy: 'SYSTEM',
          note: `${feeResult.feePercent}% fee on ${exchangeAmount} credits (${ticket.ticketId})`,
        });
      } catch (err) {
        return interaction.reply({ content: `Fee processing failed: ${err.message}`, ephemeral: true });
      }
    }

    await interaction.reply({ content: 'Closing ticket and generating transcript...' });
    await ticketService.closeTicket(ticket.ticketId, interaction.user.id, interaction.guild);
  },
};
