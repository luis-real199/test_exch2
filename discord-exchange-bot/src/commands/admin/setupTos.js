const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ServerSettings = require('../../models/ServerSettings');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-tos')
    .setDescription('Set the Terms of Service text for exchange tickets')
    .addStringOption(opt =>
      opt.setName('text').setDescription('The ToS text').setRequired(true).setMaxLength(2000)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const tosText = interaction.options.getString('text');

    await ServerSettings.findOneAndUpdate(
      { guildId: interaction.guildId },
      { tosText },
      { upsert: true }
    );

    const embed = new EmbedBuilder()
      .setTitle('Terms of Service Updated')
      .setColor(0xff0000)
      .setDescription(tosText)
      .setFooter({ text: `Updated by ${interaction.user.tag}` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
