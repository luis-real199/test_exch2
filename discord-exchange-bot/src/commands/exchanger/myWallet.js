const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const User = require('../../models/User');
const cryptoService = require('../../services/cryptoService');
const creditService = require('../../services/creditService');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('my-wallet')
    .setDescription('View your wallet, LTC address, and balance'),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const member = interaction.member;
    if (!member.roles.cache.has(config.roles.exchanger)) {
      return interaction.editReply({ content: 'You must be an Exchanger to use this command.' });
    }

    let user = await creditService.getOrCreateUser(interaction.user.id, interaction.user.username);

    if (!user.ltcAddress) {
      const wallet = await cryptoService.generateLtcAddress(interaction.guildId);
      user.ltcAddress = wallet.address;
      user.ltcPrivateKey = wallet.privateKey;
      user.ltcAddressIndex = wallet.index;
      user.isExchanger = true;
      await user.save();
    }

    let ltcBalance = { balanceLtc: 0, unconfirmedLtc: 0 };
    let ltcPrice = 0;
    try {
      [ltcBalance, ltcPrice] = await Promise.all([
        cryptoService.getLtcBalance(user.ltcAddress),
        cryptoService.getLtcPrice(),
      ]);
    } catch {
      // API may be unavailable
    }

    const transactions = await creditService.getTransactionHistory(interaction.user.id, 5);
    const txList = transactions.length > 0
      ? transactions.map(tx => {
          const dir = tx.fromUserId === interaction.user.id ? '⬆️ OUT' : '⬇️ IN';
          return `${dir} | ${tx.amount} credits | ${tx.type} | ${tx.createdAt.toLocaleDateString()}`;
        }).join('\n')
      : 'No recent transactions';

    const embed = new EmbedBuilder()
      .setTitle(`💼 ${interaction.user.username}'s Wallet`)
      .setColor(0xff0000)
      .setThumbnail(interaction.user.displayAvatarURL())
      .addFields(
        { name: '💳 Credit Balance', value: `\`${user.credits}\` credits`, inline: true },
        { name: '🪙 LTC Balance', value: `\`${ltcBalance.balanceLtc}\` LTC`, inline: true },
        { name: '💵 LTC Value', value: `$${(ltcBalance.balanceLtc * ltcPrice).toFixed(2)} USD`, inline: true },
        { name: '📬 LTC Deposit Address', value: `\`\`\`${user.ltcAddress}\`\`\`` },
        { name: '⏳ Unconfirmed', value: `${ltcBalance.unconfirmedLtc} LTC`, inline: true },
        { name: '💰 LTC Price', value: `$${ltcPrice.toFixed(2)}`, inline: true },
        { name: '📊 Total Exchanges', value: `${user.totalExchanges}`, inline: true },
        { name: '💸 Total Fees Paid', value: `${user.totalFeesPaid} credits`, inline: true },
        { name: '📜 Recent Transactions', value: `\`\`\`${txList}\`\`\`` }
      )
      .setFooter({ text: 'Deposit LTC to your address to convert to credits' })
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  },
};
