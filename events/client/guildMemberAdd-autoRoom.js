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
      
      // Clean the name: remove leading/trailing dashes, spaces, and underscores
      let cleanName = roomOwnerName.trim();
      // Remove leading special chars
      cleanName = cleanName.replace(/^[-_\s]+/, '');
      // Remove trailing special chars
      cleanName = cleanName.replace(/[-_\s]+$/, '');
      // If still empty, use username
      if (!cleanName) cleanName = user.username;
      
      const roomName = `${roomPrefix} ${cleanName}`;
      
      console.log(`[Auto Room] 📝 Original: "${roomOwnerName}" → Clean: "${cleanName}" → Oda: "${roomName}"`);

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

      // Create the room (no special permissions, just a normal channel)
      const privateRoom = await guild.channels.create({
        name: roomName,
        type: ChannelType.GuildText,
        parent: category.id,
        topic: `Özel oda - Sahip: ${user.id}`,
        reason: `${user.username} için otomatik oda`
      });

      console.log(`[Auto Room] ✅ ${user.username} için özel oda oluşturuldu: ${privateRoom.name} (${privateRoom.id})`);

      // Send simple welcome message (just mention the user)
      try {
        await privateRoom.send(`${user}`);
        console.log(`[Auto Room] 💬 Kullanıcı etiketlendi`);
      } catch (error) {
        console.error('[Auto Room] ⚠️ Mesaj gönderilemedi:', error);
      }

    } catch (error) {
      console.error('[Auto Room] ❌ HATA:', error);
      console.error('[Auto Room] Stack:', error.stack);
    }
  }
};
