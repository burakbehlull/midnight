import { PermissionFlagsBits } from 'discord.js';
import Manager from '#managers';
import { Settings } from '#models';

export default {
    name: "prefix",
    aliases: ["önek"],
    usage: "prefix <yeni_prefix | sıfırla>",
    description: "Sunucu için özel prefix ayarla veya varsayılana döndür",
    category: "setup",
    cooldown: 5,
    
    async execute(client, message, args) {
        // Yetki kontrolü
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            const manager = new Manager(client, { action: message });
            return message.reply({ 
                embeds: [manager.sender.errorEmbed("Bu komutu kullanmak için **Yönetici** yetkisine sahip olmalısın!")] 
            });
        }

        const manager = new Manager(client, { action: message });
        
        // Argüman kontrolü
        if (!args[0]) {
            const settings = await Settings.findOne({ guildId: message.guild.id });
            const currentPrefix = settings?.prefix || process.env.PREFIX;
            
            return message.reply({
                embeds: [manager.sender.classic(
                    `📝 **Mevcut Prefix:** \`${currentPrefix}\`\n\n` +
                    `**Kullanım:**\n` +
                    `• \`${currentPrefix}prefix <yeni_prefix>\` - Yeni prefix ayarla\n` +
                    `• \`${currentPrefix}prefix sıfırla\` - Varsayılan prefix'e dön (\`${process.env.PREFIX}\`)`
                )]
            });
        }

        const newPrefix = args[0];

        // Prefix sıfırlama
        if (newPrefix.toLowerCase() === 'sıfırla' || newPrefix.toLowerCase() === 'reset') {
            try {
                await Settings.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { $unset: { prefix: "" } }, // prefix field'ını sil
                    { upsert: true, new: true }
                );

                return message.reply({
                    embeds: [manager.sender.classic(
                        `✅ Prefix varsayılana döndürüldü!\n\n` +
                        `🔹 **Yeni Prefix:** \`${process.env.PREFIX}\``
                    )]
                });
            } catch (error) {
                console.error('[PREFIX] Sıfırlama hatası:', error);
                return message.reply({
                    embeds: [manager.sender.errorEmbed("Prefix sıfırlanırken bir hata oluştu!")]
                });
            }
        }

        // Prefix validasyonu
        if (newPrefix.length > 5) {
            return message.reply({
                embeds: [manager.sender.errorEmbed("Prefix en fazla 5 karakter olabilir!")]
            });
        }

        if (newPrefix.includes(' ')) {
            return message.reply({
                embeds: [manager.sender.errorEmbed("Prefix boşluk içeremez!")]
            });
        }

        // Yeni prefix ayarla
        try {
            await Settings.findOneAndUpdate(
                { guildId: message.guild.id },
                { prefix: newPrefix },
                { upsert: true, new: true }
            );

            return message.reply({
                embeds: [manager.sender.classic(
                    `✅ Prefix başarıyla değiştirildi!\n\n` +
                    `🔹 **Eski Prefix:** \`${process.env.PREFIX}\`\n` +
                    `🔹 **Yeni Prefix:** \`${newPrefix}\`\n\n` +
                    `Artık komutları \`${newPrefix}komut\` şeklinde kullanabilirsiniz.`
                )]
            });
        } catch (error) {
            console.error('[PREFIX] Kaydetme hatası:', error);
            return message.reply({
                embeds: [manager.sender.errorEmbed("Prefix ayarlanırken bir hata oluştu!")]
            });
        }
    }
};
