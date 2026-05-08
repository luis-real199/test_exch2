const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('View all available commands'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setTitle('📖 Exchange Bot Commands')
      .setColor(0xff0000)
      .addFields(
        {
          name: '🔧 Admin Commands',
          value: [
            '`/add-credit` - Add credits to a user',
            '`/take-credit` - Remove credits from a user',
            '`/set-securityfee` - Set the exchange fee percentage',
            '`/server-stats` - View server statistics',
            '`/setup-tos` - Set Terms of Service text',
            '`/setup-panels` - Deploy ticket panels',
          ].join('\n'),
        },
        {
          name: '💼 Exchanger Commands',
          value: [
            '`/my-wallet` - View your wallet and LTC address',
            '`/transfer` - Transfer credits to another user',
            '`/add-notes` - Add notes to your profile',
            '`/close-ticket` - Close ticket and process fee',
          ].join('\n'),
        },
        {
          name: '📋 General Commands',
          value: [
            '`/help` - Show this help menu',
            '`/website` - Get the dashboard link',
          ].join('\n'),
        },
        {
          name: '💱 Exchange Info',
          value: [
            '**Payment Methods:** Bank, Revolut, Cash App, PayPal, Skrill',
            '**Crypto:** LTC, BTC, SOL, USDT',
            '**Fee:** 10% security fee on all exchanges',
          ].join('\n'),
        }
      )
      .setFooter({ text: 'Use the panels to open exchange or support tickets' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
