import Manager from '#managers';
import { PermissionFlagsBits } from 'discord.js';

export default {
    name: "kilit",
	aliases: ["lock"],
	usage: "kilit",
	category: 'moderation',
	permissions: {
		authorities: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.Administrator],
	},
	
    async execute(client, message) {
        const channel = message.channel;
		
		const manager = new Manager(client, { action: message });
		
		// Tüm rolleri al (@everyone dahil)
		const allRoles = message.guild.roles.cache;
		
		// @everyone rolünün durumunu kontrol et (kilit durumunu belirlemek için)
		const everyone = message.guild.roles.everyone;
		const channelPerms = channel.permissionsFor(everyone);
		const canSend = channelPerms ? channelPerms.has(PermissionFlagsBits.SendMessages) : true;
		const isLocked = !canSend;

		if (isLocked) {
			// KİLİT AÇMA: Tüm rollerin SEND_MESSAGES iznini null yap (varsayılana dön)
			const promises = allRoles.map(role => 
				channel.permissionOverwrites.edit(role, {
					SendMessages: null
				}).catch(err => {
					console.error(`[LOCK] ${role.name} rolü için izin açılamadı:`, err.message);
				})
			);
			
			await Promise.all(promises);
			
			const IEmbed = manager.sender.classic("🔓 Kanal kilidi açıldı! Tüm rollerin yazma izni varsayılana döndürüldü.");
			return message.channel.send({ embeds: [IEmbed] });
		}
		
		// KİLİT KAPAMA: Tüm rollerin SEND_MESSAGES iznini false yap
		const promises = allRoles.map(role => 
			channel.permissionOverwrites.edit(role, {
				SendMessages: false
			}).catch(err => {
				console.error(`[LOCK] ${role.name} rolü için izin kapatılamadı:`, err.message);
			})
		);
		
		await Promise.all(promises);
		
		const IEmbed = manager.sender.classic(`🔒 Kanal kilitlendi! **${allRoles.size}** rolün yazma izni kapatıldı.`);
        return message.channel.send({ embeds: [IEmbed] });
    }
};
