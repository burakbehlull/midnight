import { PermissionsBitField, ChannelType, Events } from 'discord.js';
import { AutoRoom } from '#models';

export default {
  name: Events.GuildMemberAdd,
  async execute(client, member) {
    try {
      // Ignore bots
      if (member.user.bot) {
        return;
      }

      const { guild, user } = member;
      

      // Check if auto room is enabled for this guild
      const autoRoomConfig = await AutoRoom.findOne({ guildId: guild.id });
      
      if (!autoRoomConfig) {
        return;
      }
      
      if (!autoRoomConfig.enabled) {
        return;
      }
      

      // Determine room name: global name > username
      const roomOwnerName = user.globalName || user.username;
      const roomPrefix = autoRoomConfig.roomPrefix || '🏠';
      
      // Aggressive cleaning: remove ALL leading/trailing special chars
      let cleanName = roomOwnerName
        .trim()                           // Remove spaces
        .replace(/^[-–—_\s\|\/\\]+/g, '') // Remove leading: - – — _ | / \
        .replace(/[-–—_\s\|\/\\]+$/g, '') // Remove trailing: - – — _ | / \
        .trim();                          // Trim again
      
      // If name is empty after cleaning, use original username
      if (!cleanName || cleanName.length === 0) {
        cleanName = user.username.replace(/^[-–—_\s\|\/\\]+/g, '').replace(/[-–—_\s\|\/\\]+$/g, '').trim();
      }
      
      // Final fallback
      if (!cleanName || cleanName.length === 0) {
        cleanName = user.id.substring(0, 8); // Use user ID as last resort
      }
      

      const roomName = `${roomPrefix}${cleanName}`; // No space! Direct connection
      

      // Get or create category
      let category;
      if (autoRoomConfig.categoryId) {
        category = guild.channels.cache.get(autoRoomConfig.categoryId);
        
        // If category doesn't exist anymore, create a new one
        if (!category) {
          category = await guild.channels.create({
            name: 'Özel Odalar',
            type: ChannelType.GuildCategory,
            reason: 'Otomatik oda sistemi için kategori'
          });
          
          
          // Update config with new category
          autoRoomConfig.categoryId = category.id;
          await autoRoomConfig.save();
        } else {
        }
      } else {
        // Create new category
        
        category = await guild.channels.create({
          name: 'Özel Odalar',
          type: ChannelType.GuildCategory,
          reason: 'Otomatik oda sistemi için kategori'
        });
        
        
        // Save category to config
        autoRoomConfig.categoryId = category.id;
        await autoRoomConfig.save();
        
      }

      // Check if user already has a room
      const existingRoom = guild.channels.cache.find(
        channel => 
          channel.type === ChannelType.GuildText &&
          channel.parentId === category.id &&
          channel.topic === `Özel oda - Sahip: ${user.id}`
      );

      if (existingRoom) {
        return;
      }
      

      // Create the room (no special permissions, just a normal channel)
      const privateRoom = await guild.channels.create({
        name: roomName,
        type: ChannelType.GuildText,
        parent: category.id,
        topic: `Özel oda - Sahip: ${user.id}`,
        reason: `${user.username} için otomatik oda`
      });


      // Send simple welcome message (just mention the user)
      try {
        await privateRoom.send(`${user}`);
      } catch (error) {
        console.error('[Auto Room] ⚠️ Mesaj gönderilemedi:', error);
      }

    } catch (error) {
      console.error('[Auto Room] ❌ HATA:', error);
      console.error('[Auto Room] Stack:', error.stack);
    }
  }
};
