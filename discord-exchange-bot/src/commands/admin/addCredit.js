const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const creditService = require('../../services/creditService');
const logService = require('../../services/logService');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('add-credit')
    .setDescription('Add credits to a user\'s balance')
    .addUserOption(opt => opt.setName('user').setDescription('Target user').setRequired(true))
    .addNumberOption(opt => opt.setName('amount').setDescription('Amount of credits').setRequired(true).setMinValue(0.01))
    .addStringOption(opt => opt.setName('reason').setDescription('Reason for adding credits'))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const target = interaction.options.getUser('user');
    const amount = interaction.options.getNumber('amount');
    const reason = interaction.options.getString('reason') || 'Admin credit addition';

    await creditService.getOrCreateUser(target.id, target.username);
    const user = await creditService.addCredits(target.id, amount, interaction.user.id, reason);

    const embed = new EmbedBuilder()
      .setTitle('Credits Added')
      .setColor(0x00ff00)
      .addFields(
        { name: 'User', value: `<@${target.id}>`, inline: true },
        { name: 'Amount', value: `+${amount} credits`, inline: true },
        { name: 'New Balance', value: `${user.credits} credits`, inline: true },
        { name: 'Reason', value: reason }
      )
      .setFooter({ text: `By ${interaction.user.tag}` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    await logService.logCredit(interaction.guildId, {
      type: 'admin_add',
      to: target.id,
      amount,
      performedBy: interaction.user.id,
      note: reason,
    });
  },
};
