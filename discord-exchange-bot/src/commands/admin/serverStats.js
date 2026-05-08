const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const User = require('../../models/User');
const Transaction = require('../../models/Transaction');
const Ticket = require('../../models/Ticket');
const ServerSettings = require('../../models/ServerSettings');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('server-stats')
    .setDescription('View server exchange statistics')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const settings = await ServerSettings.findOne({ guildId: interaction.guildId });
    const totalUsers = await User.countDocuments();
    const totalExchangers = await User.countDocuments({ isExchanger: true });
    const totalCreditsInCirculation = await User.aggregate([
      { $group: { _id: null, total: { $sum: '$credits' } } },
    ]);
    const totalTransactions = await Transaction.countDocuments();
    const totalTickets = await Ticket.countDocuments();
    const openTickets = await Ticket.countDocuments({ status: { $in: ['open', 'claimed', 'in_progress'] } });

    const recentFees = await Transaction.aggregate([
      { $match: { type: 'fee', createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const embed = new EmbedBuilder()
      .setTitle('Server Statistics')
      .setColor(0xff0000)
      .addFields(
        { name: 'Total Users', value: `${totalUsers}`, inline: true },
        { name: 'Active Exchangers', value: `${totalExchangers}`, inline: true },
        { name: 'Credits in Circulation', value: `${totalCreditsInCirculation[0]?.total || 0}`, inline: true },
        { name: 'Total Transactions', value: `${totalTransactions}`, inline: true },
        { name: 'Total Tickets', value: `${totalTickets}`, inline: true },
        { name: 'Open Tickets', value: `${openTickets}`, inline: true },
        { name: 'Total Fees Collected', value: `${settings?.totalFeesCollected || 0} credits`, inline: true },
        { name: 'Fees (24h)', value: `${recentFees[0]?.total || 0} credits`, inline: true },
        { name: 'Fee Rate', value: `${settings?.securityFeePercent || 10}%`, inline: true },
        { name: 'Total Exchanges', value: `${settings?.totalExchangesCompleted || 0}`, inline: true }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  },
};
