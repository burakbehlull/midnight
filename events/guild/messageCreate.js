import { Events } from 'discord.js';
import { afkHandler, levelMessageHandler, statsUtilsHandler, handleCooldown, handleCustomCommand } from "#handlers"
import { relationsHandler } from "#handlers";
import { Settings } from "#models";
import { checkCommandRestrictions, handleAutoDelete, normalizePrefixArgs } from "#helpers";
import Manager from "#managers";
import DirectMessage from '../../models/DirectMessage.js';
import "dotenv/config"

const recentMessages = new Map();

export default {
  name: Events.MessageCreate, 
  async execute(client, message) {
    let prefix = process.env.PREFIX;
    let settings = null;

    if (!message.guild) {
      try {
        if (message.author.id === client.user.id) return;
        
        if (message.author.bot) return;
        
        if (!message.content || message.content.trim() === '') return;

        const dm = new DirectMessage({
          userId: message.author.id,
          username: message.author.username,
          globalName: message.author.globalName || null,
          avatar: message.author.displayAvatarURL({ size: 128 }),
          messageContent: message.content,
          messageId: message.id
        });

        await dm.save();
        console.log(`[DM] Received from ${message.author.username}: ${message.content}`);

      } catch (error) {
        console.error('Error saving DM:', error);
      }
      return;
    }

    if (message.guild) {
      try {
        settings = await Settings.findOne({ guildId: message.guild.id }).lean();
        // Sadece prefix dolu ise kullan, yoksa process.env.PREFIX kullan
        if (settings?.prefix && settings.prefix.trim() !== '') {
          prefix = settings.prefix;
        }
      } catch (err) {
        console.error('[messageCreate] Prefix okunurken hata:', err);
      }
    }
	
    if(message.author.bot) return

    if (message.guild) {
      if (settings?.levelSystemStatus) {
        await levelMessageHandler(message.author.id, message.guild.id, message);
      }
      if (settings?.statSystemStatus) {
        await statsUtilsHandler.updateMessageStats(message.author.id, message.guild.id, message.channel.id, message.channel.name);
      }
      
      if (settings?.statSystemStatus) {
        const channelId = message.channel.id;
        const now = Date.now();
        const twoMinutesAgo = now - (2 * 60 * 1000);
        
        if (!recentMessages.has(channelId)) {
          recentMessages.set(channelId, []);
        }
        
        const channelMessages = recentMessages.get(channelId);
        
        const filtered = channelMessages.filter(m => m.timestamp > twoMinutesAgo && m.userId !== message.author.id);
        
        if (filtered.length > 0) {
          const lastPerson = filtered[filtered.length - 1];
          
          await relationsHandler.updateMessageFriendship(
            message.author.id,
            message.guild.id,
            message.author.displayName,
            [lastPerson] 
          );
        }
        
        filtered.push({
          userId: message.author.id,
          userName: message.author.displayName,
          timestamp: now
        });
        
        if (filtered.length > 20) {
          filtered.shift();
        }
        
        recentMessages.set(channelId, filtered);
      }
    }

    await afkHandler(message);

    if (!prefix || !message.content.startsWith(prefix)) return;

    const rawArgs = message.content.slice(prefix.length).trim().split(/\s+/);
    const commandName = rawArgs.shift().toLowerCase();

    const command = client.prefixCommands.get(commandName);

    
    if (!command) {
      const foundCustomCommand = await handleCustomCommand(message, commandName);
      if (foundCustomCommand) {
        return; 
      }
      return; 
    }

    const manager = new Manager(client, {
      action: message
    });

    const hasPerm = await manager.authority.checkPermissions(command.permissions || {});
    if (!hasPerm) {
      return message.reply('❌ Bu komutu kullanmak için yetkiniz yetersiz!');
    }
	
    const restrictionCheck = await checkCommandRestrictions(message, command.name);
    if (!restrictionCheck.allowed) {
      
      if (restrictionCheck.silent) {
        return;
      }
      return message.reply(restrictionCheck.reason);
    }
    
    // cooldown
    const passed = await handleCooldown({
        userId: message.author.id,
        commandName: command.name,
        cooldownInSeconds: command.cooldown ?? 3,
        client,
        context: message,
        send: (embed) => message.reply({ embeds: [embed] }),
      });

      if (!passed) return;

      try {
        if (command.type === 'hybrid') {
          const options = await normalizePrefixArgs(message, command, rawArgs);
          await command.execute(client, message, options);
        } else {
          await command.execute(client, message, rawArgs);
        }
      
      await handleAutoDelete(message, command.name);
      } catch (error) {
        console.error(`❌ Error executing command: ${commandName}`, error);
        message.channel.send('❌ There was an error executing that command.');
      }
  },
};
