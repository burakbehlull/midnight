import { Punishment, Settings } from "#models";
import Manager from "#managers";
import { PermissionFlagsBits } from "discord.js";
import { parseUser } from "#helpers";

export default {
  name: "unjail",
  aliases: ['unjaill', 'cezakaldır'],
  description: 'Belirtilen kullanıcının jail cezasını kaldırır',
  usage: 'unjail @user/userId',
  category: 'staff',

  permissions: {
    authorities: [PermissionFlagsBits.ManageRoles, PermissionFlagsBits.Administrator],
  },

  async execute(client, message, args) {
    const sender = new Manager(client, { action: message }).sender;

    if (!args[0]) {
      return sender.reply(sender.errorEmbed("❌ Lütfen bir kullanıcı belirtin! (mention veya ID)"));
    }

    const target = await parseUser(args[0], message.guild);
    if (!target) {
      return sender.reply(sender.errorEmbed("❌ Kullanıcı bulunamadı! Geçerli bir ID veya mention girin."));
    }

    const settings = await Settings.findOne({ guildId: message.guild.id });
    if (!settings?.jailRoleId) {
      return sender.reply(sender.errorEmbed("❌ Jail rolü ayarlanmamış."));
    }

    // Check if target is a GuildMember (in guild) or just a User
    const targetMember = target.roles ? target : await message.guild.members.fetch(target.id).catch(() => null);
    if (!targetMember) {
      return sender.reply(sender.errorEmbed("❌ Bu kullanıcı sunucuda değil!"));
    }

    if (!targetMember.roles.cache.has(settings.jailRoleId)) {
      return sender.reply(sender.errorEmbed("❌ Bu kullanıcıda jail rolü yok!"));
    }

    try {
      
      await targetMember.roles.remove(settings.jailRoleId);

     
      await Punishment.updateMany(
        {
          userId: target.id,
          guildId: message.guild.id,
          type: "jail",
          active: true
        },
        {
          $set: {
            active: false,
            removedAt: new Date(),
            removedBy: message.author.id
          }
        }
      );

      message.channel.send({
        embeds: [sender.classic(`<@${target.id}> adlı kullanıcının jail cezası kaldırıldı.`)]
      });
    } catch (err) {
      console.error('Unjail hatası:', err);
      return sender.reply(sender.errorEmbed("❌ Jail rolü kaldırılırken bir hata oluştu!"));
    }
  }
};
