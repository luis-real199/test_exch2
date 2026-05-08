const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('website')
    .setDescription('Get the link to the web dashboard'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setTitle('🌐 Web Dashboard')
      .setColor(0xff0000)
      .setDescription(
        `Access the exchange dashboard to view your wallet, transaction history, and more.\n\n` +
        `**Dashboard:** \`http://localhost:${config.dashboard.port}\`\n\n` +
        `Login with your Discord account to access your panel.`
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
