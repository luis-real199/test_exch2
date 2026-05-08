const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerSettings = require('../../models/ServerSettings');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('set-securityfee')
    .setDescription('Set the security fee percentage for exchanges')
    .addNumberOption(opt =>
      opt.setName('percent').setDescription('Fee percentage (e.g. 10 for 10%)').setRequired(true).setMinValue(0).setMaxValue(50)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const percent = interaction.options.getNumber('percent');

    await ServerSettings.findOneAndUpdate(
      { guildId: interaction.guildId },
      { securityFeePercent: percent },
      { upsert: true }
    );

    const embed = new EmbedBuilder()
      .setTitle('Security Fee Updated')
      .setColor(0xff0000)
      .setDescription(`The exchange security fee has been set to **${percent}%**.`)
      .setFooter({ text: `Updated by ${interaction.user.tag}` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
