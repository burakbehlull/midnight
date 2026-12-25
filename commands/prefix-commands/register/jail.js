import { Punishment, Settings } from "#models";
import Manager from "#managers";
import { PermissionFlagsBits } from "discord.js";
import { parseUser } from "#helpers";


export default {
  name: "jail",
  aliases: ['hapis'],
  description: 'Belirtilen kullanıcıyu jaile atar',
  usage: 'jail @user süre sebep',
  category: 'staff',

  permissions: {
    authorities: [PermissionFlagsBits.ManageRoles, PermissionFlagsBits.Administrator],
  },


  async execute(client, message, args) {
	  const sender = new Manager(client, { action: message }).sender;

    if (!args[0]) {
      return sender.reply(sender.errorEmbed("❌ Kullanıcı belirtin! (mention veya ID)"));
    }

    const result = await parseUser(args[0], message.guild);
    if (!result) {
      return sender.reply(sender.errorEmbed("❌ Kullanıcı bulunamadı! Geçerli bir ID veya mention girin."));
    }

    const duration = args[1];
    const reason = args.slice(2).join(" ") || "Sebep belirtilmedi";

    const settings = await Settings.findOne({ guildId: message.guild.id });
    if (!settings?.jailRoleId) return sender.reply(sender.errorEmbed("❌ Jail rolü ayarlanmamış."));

    // Check if result is a GuildMember (in guild) or just User
    const target = result.roles ? result : await message.guild.members.fetch(result.id).catch(() => null);
    if (!target) {
      return sender.reply(sender.errorEmbed("❌ Bu kullanıcı sunucuda değil!"));
    }

    if (target.roles.cache.has(settings.jailRoleId)) {
      return sender.reply(sender.errorEmbed("❌ Bu kullanıcı zaten jail'de!"));
    }

    try {
      await target.roles.set([settings.jailRoleId]);

      await Punishment.create({
        userId: target.id,
        guildId: message.guild.id,
        staffId: message.author.id,
        type: "jail",
        reason,
        duration,
        active: true
      });

      message.channel.send({ 
        embeds: [sender.classic(`<@${target.id}> adlı kullanıcı ${duration} boyunca jail'e atıldı.\n**Sebep:** ${reason}`)] 
      });
    } catch (err) {
      console.error('Jail hatası:', err);
      return sender.reply(sender.errorEmbed("❌ Jail rolü verilirken bir hata oluştu!"));
    }
  }
};
