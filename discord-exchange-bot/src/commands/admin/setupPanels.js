const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
} = require('discord.js');
const ServerSettings = require('../../models/ServerSettings');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-panels')
    .setDescription('Deploy the exchange/support ticket panels in the current channel')
    .addChannelOption(opt => opt.setName('log-channel').setDescription('Channel for credit movement logs'))
    .addChannelOption(opt => opt.setName('transcript-channel').setDescription('Channel for ticket transcripts'))
    .addStringOption(opt => opt.setName('ticket-category').setDescription('Category ID for ticket channels'))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const logChannel = interaction.options.getChannel('log-channel');
    const transcriptChannel = interaction.options.getChannel('transcript-channel');
    const ticketCategory = interaction.options.getString('ticket-category');

    await ServerSettings.findOneAndUpdate(
      { guildId: interaction.guildId },
      {
        ...(logChannel && { logChannelId: logChannel.id }),
        ...(transcriptChannel && { transcriptChannelId: transcriptChannel.id }),
        ...(ticketCategory && { ticketCategoryId: ticketCategory }),
      },
      { upsert: true }
    );

    const exchangeEmbed = new EmbedBuilder()
      .setTitle('💱 Exchange Services')
      .setDescription(
        'Welcome to our exchange service. Select an option below to get started.\n\n' +
        '**Available Services:**\n' +
        '> 🛒 **Buy** - Purchase crypto with fiat\n' +
        '> 💰 **Sell** - Sell crypto for fiat\n' +
        '> 🔄 **Swap** - Exchange between cryptocurrencies\n\n' +
        '**Payment Methods:** Bank, Revolut, Cash App, PayPal, Skrill\n' +
        '**Supported Crypto:** LTC, BTC, SOL, USDT'
      )
      .setColor(0xff0000)
      .setImage('https://i.imgur.com/placeholder.png')
      .setFooter({ text: 'A 10% security fee applies to all exchanges' });

    const exchangeMenu = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('exchange_type_select')
        .setPlaceholder('Select Exchange Type')
        .addOptions(
          { label: 'Buy Crypto', value: 'exchange_buy', emoji: '🛒', description: 'Purchase crypto with fiat currency' },
          { label: 'Sell Crypto', value: 'exchange_sell', emoji: '💰', description: 'Sell crypto for fiat currency' },
          { label: 'Swap Crypto', value: 'exchange_swap', emoji: '🔄', description: 'Exchange between cryptocurrencies' }
        )
    );

    await interaction.channel.send({ embeds: [exchangeEmbed], components: [exchangeMenu] });

    const supportEmbed = new EmbedBuilder()
      .setTitle('🎫 Support & Applications')
      .setDescription(
        'Need help or want to join our team?\n\n' +
        '> 🆘 **Support** - Get help with any issues\n' +
        '> 👤 **Apply for Staff** - Join our moderation team\n' +
        '> 💼 **Apply for Exchanger** - Become a verified exchanger'
      )
      .setColor(0xff0000);

    const supportButtons = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_support')
        .setLabel('Open Support Ticket')
        .setStyle(ButtonStyle.Danger)
        .setEmoji('🆘'),
      new ButtonBuilder()
        .setCustomId('ticket_apply_staff')
        .setLabel('Apply for Staff')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('👤'),
      new ButtonBuilder()
        .setCustomId('ticket_apply_exchanger')
        .setLabel('Apply for Exchanger')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('💼')
    );

    await interaction.channel.send({ embeds: [supportEmbed], components: [supportButtons] });
    await interaction.reply({ content: 'Panels deployed successfully.', ephemeral: true });
  },
};
