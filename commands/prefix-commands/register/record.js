import Manager from "#managers";
import { Punishment } from "#models";
import { PermissionFlagsBits } from "discord.js";
import { parseUser } from "#helpers";

export default {
  name: "sicil",
  aliases: ['record', 'penals'],
  description: 'Belirtilen kullanıcının sicilini gösterir, temizler veya siler',
  usage: 'sicil me/@user | sicil clear @user | sicil remove @user <id>',
  category: 'staff',

  permissions: {
    enabled: false
  },
  
  async execute(client, message, args) {
    const sender = new Manager(client, { action: message }).sender;
    
    const subCommand = args[0]?.toLowerCase();
    
    if (subCommand === 'clear' || subCommand === 'temizle') {
      if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return sender.reply(sender.errorEmbed("Bu komutu kullanmak için yönetici yetkisine sahip olmalısın!"));
      }

      // Parse user from mention or ID
      const userInput = args[1];
      if (!userInput) {
        return sender.reply(sender.errorEmbed("Geçerli bir kullanıcı belirtin!\n\nKullanım: `.sicil clear @user` veya `.sicil clear 123456789`"));
      }

      const result = await parseUser(userInput, message.guild);
      if (!result) {
        return sender.reply(sender.errorEmbed("Kullanıcı bulunamadı! Geçerli bir ID veya mention girin."));
      }

      const userId = result.id;

      const updateResult = await Punishment.updateMany(
        { 
          userId: userId, 
          guildId: message.guild.id,
          deleted: { $ne: true }
        },
        {
          $set: {
            deleted: true,
            deletedAt: new Date(),
            deletedBy: message.author.id
          }
        }
      );

      return sender.reply(sender.embed({
        title: "Sicil Temizlendi",
        description: `<@${userId}> kullanıcısının tüm sicil kayıtları temizlendi!\n\n` +
          `**Gizlenen Kayıt:** ${updateResult.modifiedCount}`,
        color: "Green"
      }));
    }
    
    if (subCommand === 'remove' || subCommand === 'sil') {
      if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return sender.reply(sender.errorEmbed("Bu komutu kullanmak için yönetici yetkisine sahip olmalısın!"));
      }

      // Parse user from mention or ID
      const userInput = args[1];
      if (!userInput) {
        return sender.reply(sender.errorEmbed("Geçerli bir kullanıcı belirtin!\n\nKullanım: `.sicil remove @user <id>` veya `.sicil remove 123456789 <id>`"));
      }

      const result = await parseUser(userInput, message.guild);
      if (!result) {
        return sender.reply(sender.errorEmbed("Kullanıcı bulunamadı! Geçerli bir ID veya mention girin."));
      }

      const userId = result.id;

      const recordId = parseInt(args[2]);
      if (!recordId || isNaN(recordId)) {
        return sender.reply(sender.errorEmbed("Geçerli bir sicil ID numarası belirtin!\n\nKullanım: `.sicil remove @user <id>`"));
      }

      const record = await Punishment.findOneAndUpdate(
        { 
          userId: userId, 
          guildId: message.guild.id,
          recordId: recordId,
          deleted: { $ne: true }
        },
        {
          $set: {
            deleted: true,
            deletedAt: new Date(),
            deletedBy: message.author.id
          }
        },
        { new: false }
      );

      if (!record) {
        return sender.reply(sender.errorEmbed(`❌ <@${userId}> kullanıcısının \`#${recordId}\` numaralı sicil kaydı bulunamadı veya zaten silinmiş!`));
      }

      return sender.reply(sender.embed({
        title: "Sicil Kaydı Silindi",
        description: `<@${userId}> kullanıcısının \`#${recordId}\` numaralı sicil kaydı silindi!\n\n` +
          `**Tip:** ${record.type}\n` +
          `**Sebep:** ${record.reason}\n` +
          `**Tarih:** ${new Date(record.date).toLocaleDateString()}`,
        color: "Green"
      }));
    }

    // Main viewing logic - parse user from mention or ID
    const isSelf = !args[0] || args[0].toLowerCase() === 'me';
    
    let targetUser;
    let userId;
    
    if (isSelf) {
      targetUser = message.author;
      userId = message.author.id;
    } else {
      const result = await parseUser(args[0], message.guild);
      if (!result) {
        return sender.reply(sender.errorEmbed("Kullanıcı bulunamadı! Geçerli bir ID veya mention girin."));
      }
      // Result can be GuildMember or User
      targetUser = result.user || result;
      userId = result.id;
    }
    const thumbnailURL = targetUser.displayAvatarURL({ dynamic: true, size: 256 });

    const data = await Punishment.find({ 
      userId, 
      guildId: message.guild.id,
      deleted: { $ne: true }
    }).sort({ recordId: 1 });

    if (!data.length) return sender.reply(sender.errorEmbed("Kaydın yok."));
    
    const warns = data.filter(d => d.type === 'warn');
    const jails = data.filter(d => d.type === 'jail');
    const manuals = data.filter(d => d.type === 'manual');

    const ban = data.filter(d => d.type === 'ban');
    const kick = data.filter(d => d.type === 'kick');
    const timeouts = data.filter(d => d.type === 'timeout');
    const vmute = data.filter(d => d.type === 'vmute');
    const mute = data.filter(d => d.type === 'mute');

    const manualsText = manuals.length
      ? manuals.map(m => `\`#${m.recordId || '?'}\` • ${m.reason} (${new Date(m.date).toLocaleDateString()})`).join("\n")
      : "Yok";
    const warnsText = warns.length
      ? warns.map(w => `\`#${w.recordId || '?'}\` • ${w.reason} (${new Date(w.date).toLocaleDateString()})`).join("\n")
      : "Yok";
    const jailsText = jails.length
      ? jails.map(j => `\`#${j.recordId || '?'}\` • ${j.reason} (${new Date(j.date).toLocaleDateString()}) - ${j.duration}`).join("\n")
      : "Yok";

    const timeoutsText = timeouts.length
      ? timeouts.map(t => `\`#${t.recordId || '?'}\` • ${t.reason} (${new Date(t.date).toLocaleDateString()}) - ${t.duration || ' '}`).join("\n")
      : "Yok";

    const banText = ban.length
      ? ban.map(b => `\`#${b.recordId || '?'}\` • ${b.reason} (${new Date(b.date).toLocaleDateString()})`).join("\n")
      : "Yok";

    const kickText = kick.length
      ? kick.map(k => `\`#${k.recordId || '?'}\` • ${k.reason} (${new Date(k.date).toLocaleDateString()})`).join("\n")
      : "Yok";

    const vmuteText = vmute.length
      ? vmute.map(v => `\`#${v.recordId || '?'}\` • ${v.reason} (${new Date(v.date).toLocaleDateString()}) - ${v.duration || ' '}`).join("\n")
      : "Yok";
    
    const muteText = mute.length
      ? mute.map(m => `\`#${m.recordId || '?'}\` • ${m.reason} (${new Date(m.date).toLocaleDateString()}) - ${m.duration || ' '}`).join("\n")
      : "Yok";

    const embed = sender.embed({
      author: { name: message.guild.name, iconURL: message.guild.iconURL() ?? undefined },
      title: "Kullanıcı Sicili",
      thumbnail: thumbnailURL,
      description: `<@${userId}> kullanıcısının ceza geçmişi:`,
      fields: [
        { name: `Genel Cezalar [${manuals.length}]`, value: manualsText, inline: true },
        { name: `Uyarılar [${warns.length}]`, value: warnsText, inline: true },
        { name: `Jail Cezaları [${jails.length}]`, value: jailsText, inline: true },
        { name: `Timeout Cezaları [${timeouts.length}]`, value: timeoutsText, inline: true },
        { name: `Ban Cezaları [${ban.length}]`, value: banText, inline: true },
        { name: `Kick Cezaları [${kick.length}]`, value: kickText, inline: true },
        { name: `VMute Cezaları [${vmute.length}]`, value: vmuteText, inline: true },
        { name: `Mute Cezaları [${mute.length}]`, value: muteText, inline: true }
      ],
      color: 0xe74c3c
    });

    message.channel.send({ embeds: [embed] });
  }
};
