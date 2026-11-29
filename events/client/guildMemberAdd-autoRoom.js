import { PermissionsBitField, ChannelType, Events } from 'discord.js';
import { AutoRoom } from '#models';

export default {
  name: Events.GuildMemberAdd,
  async execute(client, member) {
    try {
      // Ignore bots
      if (member.user.bot) {
        console.log(`[Auto Room] Bot üye atlandı: ${member.user.username}`);
        return;
      }

      const { guild, user } = member;
      
      console.log(`[Auto Room] 🔄 Yeni üye: ${user.username} (${user.id}) - Sunucu: ${guild.name}`);

      // Check if auto room is enabled for this guild
      const autoRoomConfig = await AutoRoom.findOne({ guildId: guild.id });
      
      if (!autoRoomConfig) {
        console.log(`[Auto Room] ⏭️ ${guild.name} için AutoRoom ayarı yok`);
        return;
      }
      
      if (!autoRoomConfig.enabled) {
        console.log(`[Auto Room] ⏭️ ${guild.name} için AutoRoom devre dışı`);
        return;
      }
      
      console.log(`[Auto Room] ✅ ${guild.name} için AutoRoom aktif - İşleniyor...`);

      // Determine room name: global name > username
      const roomOwnerName = user.globalName || user.username;
      const roomPrefix = autoRoomConfig.roomPrefix || '🏠';
      const roomName = `${roomPrefix} ${roomOwnerName}`;
      
      console.log(`[Auto Room] 📝 Oda ismi: ${roomName}`);

      // Get or create category
      let category;
      if (autoRoomConfig.categoryId) {
        console.log(`[Auto Room] 🔍 Kategori aranıyor: ${autoRoomConfig.categoryId}`);
        category = guild.channels.cache.get(autoRoomConfig.categoryId);
        
        // If category doesn't exist anymore, create a new one
        if (!category) {
          console.log(`[Auto Room] ⚠️ Kategori bulunamadı, yeni oluşturuluyor...`);
          category = await guild.channels.create({
            name: 'Özel Odalar',
            type: ChannelType.GuildCategory,
            reason: 'Otomatik oda sistemi için kategori'
          });
          
          console.log(`[Auto Room] ✅ Yeni kategori oluşturuldu: ${category.name} (${category.id})`);
          
          // Update config with new category
          autoRoomConfig.categoryId = category.id;
          await autoRoomConfig.save();
        } else {
          console.log(`[Auto Room] ✅ Kategori bulundu: ${category.name}`);
        }
      } else {
        // Create new category
        console.log(`[Auto Room] 📁 Kategori ID yok, yeni oluşturuluyor...`);
        category = await guild.channels.create({
          name: 'Özel Odalar',
          type: ChannelType.GuildCategory,
          reason: 'Otomatik oda sistemi için kategori'
        });
        
        console.log(`[Auto Room] ✅ Kategori oluşturuldu: ${category.name} (${category.id})`);
        
        // Save category to config
        autoRoomConfig.categoryId = category.id;
        await autoRoomConfig.save();
        console.log(`[Auto Room] 💾 Kategori ID kaydedildi`);
      }

      // Check if user already has a room
      const existingRoom = guild.channels.cache.find(
        channel => 
          channel.type === ChannelType.GuildText &&
          channel.parentId === category.id &&
          channel.topic === `Özel oda - Sahip: ${user.id}`
      );

      if (existingRoom) {
        console.log(`[Auto Room] ⏭️ ${user.username} zaten bir odaya sahip: ${existingRoom.name}`);
        return;
      }
      
      console.log(`[Auto Room] 🏗️ Özel oda oluşturuluyor...`);

      // Create the private room
      const privateRoom = await guild.channels.create({
        name: roomName,
        type: ChannelType.GuildText,
        parent: category.id,
        topic: `Özel oda - Sahip: ${user.id}`,
        reason: `${user.username} için otomatik özel oda`,
        permissionOverwrites: [
          {
            id: guild.id, // @everyone
            deny: [PermissionsBitField.Flags.ViewChannel]
          },
          {
            id: user.id, // Room owner
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.SendMessages,
              PermissionsBitField.Flags.ReadMessageHistory,
              PermissionsBitField.Flags.AttachFiles,
              PermissionsBitField.Flags.EmbedLinks,
              PermissionsBitField.Flags.ManageMessages,
              PermissionsBitField.Flags.ManageChannels
            ]
          }
        ]
      });

      console.log(`[Auto Room] ✅ ${user.username} için özel oda oluşturuldu: ${privateRoom.name} (${privateRoom.id})`);

      // Send welcome message
      try {
        await privateRoom.send({
          embeds: [{
            color: 0x5865F2,
            title: `${roomPrefix} Hoş Geldin!`,
            description: `Merhaba ${user}! Bu senin özel odan.\n\n` +
              `🔧 **Kullanım:**\n` +
              `• Bu odayı dilediğin gibi özelleştirebilirsin\n` +
              `• Kanal izinlerini değiştirebilirsin\n` +
              `• Arkadaşlarını davet edebilirsin\n` +
              `• Kanal adını değiştirebilirsin\n\n` +
              `💡 **İpucu:** Kanal ayarlarından diğer üyelere izin verebilirsin!`,
            footer: {
              text: `Oda sahibi: ${roomOwnerName}`
            },
            timestamp: new Date()
          }]
        });
        console.log(`[Auto Room] 💬 Hoş geldin mesajı gönderildi`);
      } catch (error) {
        console.error('[Auto Room] ⚠️ Welcome mesajı gönderilemedi:', error);
      }

      // Try to send DM to user
      try {
        await user.send({
          embeds: [{
            color: 0x57F287,
            title: `${roomPrefix} Özel Odan Hazır!`,
            description: `**${guild.name}** sunucusunda senin için özel bir oda oluşturduk!\n\n` +
              `📍 **Oda:** ${privateRoom}\n` +
              `📝 **Özellikler:**\n` +
              `• Tamamen senin kontrolünde\n` +
              `• Özelleştirilebilir izinler\n` +
              `• Arkadaşlarını davet edebilirsin\n\n` +
              `Keyifli sohbetler! 🎉`,
            footer: {
              text: guild.name,
              iconURL: guild.iconURL({ dynamic: true })
            }
          }]
        });
        console.log(`[Auto Room] 📬 DM bildirimi gönderildi`);
      } catch (error) {
        // User has DMs disabled, that's okay
        console.log(`[Auto Room] ⏭️ ${user.username} DM kapalı, bildirim gönderilemedi`);
      }

    } catch (error) {
      console.error('[Auto Room] ❌ HATA:', error);
      console.error('[Auto Room] Stack:', error.stack);
    }
  }
};
