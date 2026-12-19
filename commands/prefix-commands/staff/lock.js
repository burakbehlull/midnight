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
		
		// Bu kanalda izin override'ı olan rolleri al
		const channelOverwrites = channel.permissionOverwrites.cache;
		
		// @everyone rolünün durumunu kontrol et (kilit durumunu belirlemek için)
		const everyone = message.guild.roles.everyone;
		const everyoneOverwrite = channelOverwrites.get(everyone.id);
		const canSend = everyoneOverwrite?.deny?.has(PermissionFlagsBits.SendMessages) ? false : true;
		const isLocked = !canSend;

		if (isLocked) {
			// KİLİT AÇMA: Sadece bu kanalda override'ı olan rollerin SEND_MESSAGES iznini null yap
			const promises = channelOverwrites
				.filter(overwrite => overwrite.type === 0) // 0 = Role
				.map(overwrite => 
					channel.permissionOverwrites.edit(overwrite.id, {
						SendMessages: null
					}).catch(err => {
						console.error(`[LOCK] ${overwrite.id} rolü için izin açılamadı:`, err.message);
					})
				);
			
			await Promise.all(promises);
			
			const IEmbed = manager.sender.classic(`🔓 Kanal kilidi açıldı! ${promises.length} rolün yazma izni varsayılana döndürüldü.`);
			return message.channel.send({ embeds: [IEmbed] });
		}
		
		// KİLİT KAPAMA: Sadece bu kanalda override'ı olan rollerin + @everyone'ın SEND_MESSAGES iznini false yap
		const rolesToLock = [
			...channelOverwrites.filter(overwrite => overwrite.type === 0).values(),
		];
		
		// @everyone'ı da ekle (eğer override'da yoksa)
		if (!channelOverwrites.has(everyone.id)) {
			rolesToLock.push({ id: everyone.id });
		}
		
		const promises = rolesToLock.map(overwrite => 
			channel.permissionOverwrites.edit(overwrite.id, {
				SendMessages: false
			}).catch(err => {
				console.error(`[LOCK] ${overwrite.id} rolü için izin kapatılamadı:`, err.message);
			})
		);
		
		await Promise.all(promises);
		
		const IEmbed = manager.sender.classic(`🔒 Kanal kilitlendi! **${promises.length}** rolün yazma izni kapatıldı.`);
        return message.channel.send({ embeds: [IEmbed] });
    }
};
