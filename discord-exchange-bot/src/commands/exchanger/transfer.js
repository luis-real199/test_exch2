const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const creditService = require('../../services/creditService');
const logService = require('../../services/logService');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('transfer')
    .setDescription('Transfer credits to another user')
    .addUserOption(opt => opt.setName('user').setDescription('Recipient').setRequired(true))
    .addNumberOption(opt => opt.setName('amount').setDescription('Amount to transfer').setRequired(true).setMinValue(0.01))
    .addStringOption(opt => opt.setName('note').setDescription('Optional note')),

  async execute(interaction) {
    const target = interaction.options.getUser('user');
    const amount = interaction.options.getNumber('amount');
    const note = interaction.options.getString('note') || '';

    if (target.id === interaction.user.id) {
      return interaction.reply({ content: 'You cannot transfer credits to yourself.', ephemeral: true });
    }

    if (target.bot) {
      return interaction.reply({ content: 'You cannot transfer credits to a bot.', ephemeral: true });
    }

    try {
      await creditService.getOrCreateUser(target.id, target.username);
      const { sender, receiver } = await creditService.transferCredits(
        interaction.user.id,
        target.id,
        amount,
        note
      );

      const embed = new EmbedBuilder()
        .setTitle('Credit Transfer Successful')
        .setColor(0x00ff00)
        .addFields(
          { name: 'From', value: `<@${interaction.user.id}>`, inline: true },
          { name: 'To', value: `<@${target.id}>`, inline: true },
          { name: 'Amount', value: `${amount} credits`, inline: true },
          { name: 'Your Balance', value: `${sender.credits} credits`, inline: true },
          { name: 'Note', value: note || 'None', inline: true }
        )
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });

      await logService.logCredit(interaction.guildId, {
        type: 'transfer',
        from: interaction.user.id,
        to: target.id,
        amount,
        performedBy: interaction.user.id,
        note,
      });
    } catch (err) {
      await interaction.reply({ content: `Transfer failed: ${err.message}`, ephemeral: true });
    }
  },
};
