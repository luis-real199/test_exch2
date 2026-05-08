const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const creditService = require('../../services/creditService');
const logService = require('../../services/logService');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('take-credit')
    .setDescription('Remove credits from a user\'s balance')
    .addUserOption(opt => opt.setName('user').setDescription('Target user').setRequired(true))
    .addNumberOption(opt => opt.setName('amount').setDescription('Amount of credits').setRequired(true).setMinValue(0.01))
    .addStringOption(opt => opt.setName('reason').setDescription('Reason for taking credits'))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const target = interaction.options.getUser('user');
    const amount = interaction.options.getNumber('amount');
    const reason = interaction.options.getString('reason') || 'Admin credit removal';

    try {
      const user = await creditService.takeCredits(target.id, amount, interaction.user.id, reason);

      const embed = new EmbedBuilder()
        .setTitle('Credits Removed')
        .setColor(0xff0000)
        .addFields(
          { name: 'User', value: `<@${target.id}>`, inline: true },
          { name: 'Amount', value: `-${amount} credits`, inline: true },
          { name: 'New Balance', value: `${user.credits} credits`, inline: true },
          { name: 'Reason', value: reason }
        )
        .setFooter({ text: `By ${interaction.user.tag}` })
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });

      await logService.logCredit(interaction.guildId, {
        type: 'admin_take',
        from: target.id,
        amount,
        performedBy: interaction.user.id,
        note: reason,
      });
    } catch (err) {
      await interaction.reply({ content: `Error: ${err.message}`, ephemeral: true });
    }
  },
};
