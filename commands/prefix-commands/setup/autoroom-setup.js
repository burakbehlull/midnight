import { 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionFlagsBits
} from 'discord.js';
import { AutoRoom } from '#models';
import Manager from '#managers';

export default {
  name: 'otooda',
  description: 'Otomatik oda sistemini kurar ve yönetir',
  usage: '.otooda',
  aliases: ['autoroom', 'otomatikoda', 'otoroom'],
  category: 'setup',

  async execute(client, message) {
    const manager = new Manager(client, {
      action: message
    });

    const ctrl = await manager.authority.checkOwnerAndBotOwners();
    if (!ctrl) {
      return message.reply({ 
        content: '❌ Bu komutu kullanmak için owner olmalısın.', 
        ephemeral: true 
      });
    }

    // Load or create settings
    let settings = await AutoRoom.findOne({ guildId: message.guild.id });
    
    if (!settings) {
      settings = new AutoRoom({
        guildId: message.guild.id,
        enabled: false,
        categoryId: '',
        roomPrefix: '🏠'
      });
      await settings.save();
    }

    // Create embed
    const embed = createSettingsEmbed(settings, message.guild);
    const components = createComponents(settings);

    const reply = await message.reply({
      embeds: [embed],
      components
    });

    // Create collector
    const collector = reply.createMessageComponentCollector({
      filter: i => i.user.id === message.author.id,
      time: 300000 // 5 minutes
    });

    collector.on('collect', async interaction => {
      try {
        // Toggle enabled
        if (interaction.customId === 'toggle_enabled') {
          settings.enabled = !settings.enabled;
          await settings.save();

          const newEmbed = createSettingsEmbed(settings, message.guild);
          const newComponents = createComponents(settings);

          await interaction.update({
            embeds: [newEmbed],
            components: newComponents
          });

          await interaction.followUp({
            content: settings.enabled 
              ? '✅ Otomatik oda sistemi **aktif edildi**!' 
              : '❌ Otomatik oda sistemi **devre dışı bırakıldı**!',
            ephemeral: true
          });
        }

        // Set category ID
        if (interaction.customId === 'set_category') {
          const modal = new ModalBuilder()
            .setCustomId('category_modal')
            .setTitle('Kategori ID Ayarla');

          const categoryInput = new TextInputBuilder()
            .setCustomId('category_id_input')
            .setLabel('Kategori ID')
            .setPlaceholder('Örn: 1234567890123456789 (Boş = Otomatik)')
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
            .setValue(settings.categoryId || '');

          const row = new ActionRowBuilder().addComponents(categoryInput);
          modal.addComponents(row);

          await interaction.showModal(modal);
        }

        // Set room prefix
        if (interaction.customId === 'set_prefix') {
          const modal = new ModalBuilder()
            .setCustomId('prefix_modal')
            .setTitle('Oda Öneki Ayarla');

          const prefixInput = new TextInputBuilder()
            .setCustomId('prefix_input')
            .setLabel('Oda Öneki')
            .setPlaceholder('Örn: 🏠 veya 🎮')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(10)
            .setRequired(true)
            .setValue(settings.roomPrefix || '🏠');

          const row = new ActionRowBuilder().addComponents(prefixInput);
          modal.addComponents(row);

          await interaction.showModal(modal);
        }

        // Test system
        if (interaction.customId === 'test_system') {
          await interaction.deferReply({ ephemeral: true });

          if (!settings.enabled) {
            return interaction.editReply({
              content: '❌ Sistemi test etmek için önce aktif edin!'
            });
          }

          try {
            // Check bot permissions
            const botMember = message.guild.members.cache.get(client.user.id);
            if (!botMember.permissions.has(PermissionFlagsBits.ManageChannels)) {
              return interaction.editReply({
                content: '❌ Botun **Kanalları Yönet** yetkisi yok!'
              });
            }

            // Get or create category
            let category;
            if (settings.categoryId) {
              category = message.guild.channels.cache.get(settings.categoryId);
              if (!category) {
                return interaction.editReply({
                  content: `❌ Belirtilen kategori bulunamadı! (ID: ${settings.categoryId})\n\nKategori ID'yi kontrol edin veya boş bırakın.`
                });
              }
            } else {
              return interaction.editReply({
                content: '⚠️ Kategori ID belirtilmemiş. İlk üye katıldığında otomatik "Özel Odalar" kategorisi oluşturulacak.'
              });
            }

            await interaction.editReply({
              content: `✅ Test başarılı!\n\n` +
                `📁 Kategori: ${category.name}\n` +
                `🏷️ Oda formatı: \`${settings.roomPrefix} kullanıcıadı\`\n\n` +
                `Sistem çalışmaya hazır! Yeni üyeler katıldığında otomatik oda oluşturulacak.`
            });

          } catch (error) {
            console.error('[AutoRoom Test] Hata:', error);
            await interaction.editReply({
              content: '❌ Test sırasında hata oluştu: ' + error.message
            });
          }
        }

        // Reset settings
        if (interaction.customId === 'reset_settings') {
          settings.enabled = false;
          settings.categoryId = '';
          settings.roomPrefix = '🏠';
          await settings.save();

          const newEmbed = createSettingsEmbed(settings, message.guild);
          const newComponents = createComponents(settings);

          await interaction.update({
            embeds: [newEmbed],
            components: newComponents
          });

          await interaction.followUp({
            content: '🔄 Ayarlar sıfırlandı!',
            ephemeral: true
          });
        }

        // Close panel
        if (interaction.customId === 'close_panel') {
          await interaction.update({ components: [] });
          collector.stop();
        }

      } catch (error) {
        console.error('[AutoRoom Panel] Hata:', error);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({
            content: '❌ Bir hata oluştu!',
            ephemeral: true
          }).catch(() => {});
        }
      }
    });

    // Modal submit handler
    client.on('interactionCreate', async interaction => {
      if (!interaction.isModalSubmit()) return;
      if (interaction.user.id !== message.author.id) return;

      try {
        // Category modal
        if (interaction.customId === 'category_modal') {
          const categoryId = interaction.fields.getTextInputValue('category_id_input').trim();

          // Validate category ID if provided
          if (categoryId) {
            const category = message.guild.channels.cache.get(categoryId);
            if (!category) {
              return interaction.reply({
                content: `❌ Geçersiz kategori ID! Discord'da geliştirici modunu açıp kategoriye sağ tıklayarak ID'yi kopyalayın.`,
                ephemeral: true
              });
            }

            if (category.type !== ChannelType.GuildCategory) {
              return interaction.reply({
                content: '❌ Bu bir kategori değil! Lütfen kategori ID\'si girin.',
                ephemeral: true
              });
            }
          }

          settings.categoryId = categoryId;
          await settings.save();

          const newEmbed = createSettingsEmbed(settings, message.guild);
          const newComponents = createComponents(settings);

          await reply.edit({
            embeds: [newEmbed],
            components: newComponents
          });

          await interaction.reply({
            content: categoryId 
              ? `✅ Kategori ID güncellendi: <#${categoryId}>` 
              : '✅ Kategori ID kaldırıldı - Otomatik oluşturulacak',
            ephemeral: true
          });
        }

        // Prefix modal
        if (interaction.customId === 'prefix_modal') {
          const prefix = interaction.fields.getTextInputValue('prefix_input').trim();

          if (!prefix) {
            return interaction.reply({
              content: '❌ Önek boş olamaz!',
              ephemeral: true
            });
          }

          settings.roomPrefix = prefix;
          await settings.save();

          const newEmbed = createSettingsEmbed(settings, message.guild);
          const newComponents = createComponents(settings);

          await reply.edit({
            embeds: [newEmbed],
            components: newComponents
          });

          await interaction.reply({
            content: `✅ Oda öneki güncellendi: \`${prefix}\`\n\nÖrnek: \`${prefix} kullanıcıadı\``,
            ephemeral: true
          });
        }

      } catch (error) {
        console.error('[AutoRoom Modal] Hata:', error);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({
            content: '❌ Bir hata oluştu!',
            ephemeral: true
          }).catch(() => {});
        }
      }
    });

    collector.on('end', () => {
      reply.edit({ components: [] }).catch(() => {});
    });
  }
};

function createSettingsEmbed(settings, guild) {
  const embed = new EmbedBuilder()
    .setTitle('🚪 Otomatik Oda Sistemi')
    .setDescription('Yeni üyeler sunucuya katıldığında otomatik olarak özel bir kanal oluşturulur.')
    .setColor(settings.enabled ? '#5865F2' : '#ED4245')
    .setTimestamp();

  // Status
  const statusText = settings.enabled ? '✅ Aktif' : '❌ Pasif';
  embed.addFields({ 
    name: '🔘 Durum', 
    value: statusText, 
    inline: true 
  });

  // Category
  let categoryText = '📁 Otomatik Oluşturulacak';
  if (settings.categoryId) {
    const category = guild.channels.cache.get(settings.categoryId);
    if (category) {
      categoryText = `📁 ${category.name}\n\`ID: ${settings.categoryId}\``;
    } else {
      categoryText = `⚠️ Kategori bulunamadı\n\`ID: ${settings.categoryId}\``;
    }
  }
  embed.addFields({ 
    name: '📂 Kategori', 
    value: categoryText, 
    inline: true 
  });

  // Prefix
  embed.addFields({ 
    name: '🏷️ Oda Öneki', 
    value: `\`${settings.roomPrefix}\``, 
    inline: true 
  });

  // Preview
  embed.addFields({
    name: '👁️ Önizleme',
    value: `\`\`\`${settings.roomPrefix} kullanıcıadı\`\`\``,
    inline: false
  });

  // Info
  embed.addFields({
    name: '💡 Bilgi',
    value: 
      '• Sistem aktif olduğunda yeni üyeler için otomatik oda oluşturulur\n' +
      '• Her üyenin kendi odası olur\n' +
      '• Odalar herkese açıktır (sunucu izinleri geçerlidir)\n' +
      '• Kategori boş bırakılırsa "Özel Odalar" oluşturulur',
    inline: false
  });

  return embed;
}

function createComponents(settings) {
  const toggleButton = new ButtonBuilder()
    .setCustomId('toggle_enabled')
    .setLabel(settings.enabled ? 'Devre Dışı Bırak' : 'Aktif Et')
    .setStyle(settings.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
    .setEmoji(settings.enabled ? '❌' : '✅');

  const categoryButton = new ButtonBuilder()
    .setCustomId('set_category')
    .setLabel('Kategori Ayarla')
    .setStyle(ButtonStyle.Primary)
    .setEmoji('📂');

  const prefixButton = new ButtonBuilder()
    .setCustomId('set_prefix')
    .setLabel('Önek Ayarla')
    .setStyle(ButtonStyle.Primary)
    .setEmoji('🏷️');

  const testButton = new ButtonBuilder()
    .setCustomId('test_system')
    .setLabel('Test Et')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('🧪');

  const resetButton = new ButtonBuilder()
    .setCustomId('reset_settings')
    .setLabel('Sıfırla')
    .setStyle(ButtonStyle.Danger)
    .setEmoji('🔄');

  const closeButton = new ButtonBuilder()
    .setCustomId('close_panel')
    .setLabel('Kapat')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('🗑️');

  return [
    new ActionRowBuilder().addComponents(toggleButton, categoryButton, prefixButton),
    new ActionRowBuilder().addComponents(testButton, resetButton, closeButton)
  ];
}
