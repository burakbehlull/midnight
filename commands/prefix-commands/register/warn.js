import { Punishment } from "#models";
import Manager from "#managers";
import { PermissionFlagsBits } from "discord.js";
import { parseUser } from "#helpers";

export default {
  name: "uyarı",
  aliases: ['uyari', 'warn'],
  description: 'Belirtilen kullanıcıya uyarı verir',
  usage: 'uyarı @user sebep',
  category: 'staff',

  permissions: {
    authorities: [PermissionFlagsBits.ManageRoles, PermissionFlagsBits.Administrator],
  },
  
  async execute(client, message, args) {
	  const sender = new Manager(client, { action: message }).sender;

    if (!args[0]) {
      return sender.reply(sender.errorEmbed("Kullanıcı belirtin! (mention veya ID)"));
    }

    const result = await parseUser(args[0], message.guild);
    if (!result) {
      return sender.reply(sender.errorEmbed("Kullanıcı bulunamadı! Geçerli bir ID veya mention girin."));
    }

    const userId = result.id;
    const reason = args.slice(1).join(" ") || "Sebep belirtilmedi";
		
    await Punishment.create({
      userId: userId,
      guildId: message.guild.id,
      staffId: message.author.id,
      type: "warn",
      reason
    });
	
	  message.channel.send({ embeds: [sender.classic(`<@${userId}> adlı kullanıcı \`${reason}\` sebebiyle uyarıldı.`)] });
  }
};
