const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const User = require('../../models/User');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('add-notes')
    .setDescription('Add personal notes to your profile')
    .addStringOption(opt => opt.setName('note').setDescription('Note text').setRequired(true).setMaxLength(500)),

  async execute(interaction) {
    const note = interaction.options.getString('note');

    const user = await User.findOneAndUpdate(
      { discordId: interaction.user.id },
      { $set: { notes: note } },
      { new: true }
    );

    if (!user) {
      return interaction.reply({ content: 'Profile not found. Use /my-wallet first.', ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setTitle('Notes Updated')
      .setColor(0xff0000)
      .setDescription(`Your notes have been updated:\n\`\`\`${note}\`\`\``)
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
