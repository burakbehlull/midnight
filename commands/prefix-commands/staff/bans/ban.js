import { PermissionFlagsBits } from 'discord.js';
import Manager from '#managers';
import { Punishment, ForceBan } from '#models';
import { createMugshot, logModeratorAction, enforceActionLimit, formatPunishments, parseUser } from '#helpers';

export default {
  name: 'ban',
  description: 'Kullanıcıyı banlar. m!ban @kullanıcı sebep veya m!ban kullanıcıID sebep',
  aliases: ['hüplet', 'yargı', 'primdog', 'orospu'],
  usage: 'ban <@user / userID> <sebep>',
  cooldown: 10,
  category: 'bans',

  permissions: {
    authorities: [PermissionFlagsBits.BanMembers, PermissionFlagsBits.Administrator],
  },

  async execute(client, message, args) {
    const manager = new Manager(client, { action: message });
    const sender = manager.sender;
    let banSucceeded = false;

    if (!message.guild || !message.member) {
      return sender.reply(sender.errorEmbed('❌ Bu komut sadece sunucularda kullanılabilir.'));
    }

    try {
      // Parse user from mention or ID
      const userInput = args[0];
      if (!userInput) {
        return sender.reply(sender.errorEmbed('❌ Banlanacak kullanıcıyı etiketleyin veya ID girin.\n\n**Kullanım:** `.ban @user sebep` veya `.ban 123456789 sebep`'));
      }

      const result = await parseUser(userInput, message.guild);
      if (!result) {
        return sender.reply(sender.errorEmbed('❌ Kullanıcı bulunamadı. Geçerli bir mention veya 17-20 haneli Discord ID girin.\n\n**Kullanım:** `.ban @user sebep` veya `.ban 636881743856533505 sebep`'));
      }

      // Check if result is a GuildMember (in guild) or User (not in guild)
      const isInGuild = !!result.roles; // GuildMember has roles property
      const user = isInGuild ? result.user : result;
      const target = isInGuild ? result : null;
      
      const reason = args.slice(1).join(' ') || 'Sebep belirtilmedi.';

      // Check ForceBan/GodBan protection before banning (both in-guild and off-server)
      const existingProtection = await ForceBan.findOne({
        userId: user.id,
        guildId: message.guild.id,
      });
      if (existingProtection && ['forceban', 'godban'].includes(existingProtection.banType)) {
        const label = existingProtection.banType === 'godban' ? 'GOD BAN' : 'FORCE BAN';
        const cmd = existingProtection.banType === 'godban' ? 'ungodban' : 'unforceban';
        return sender.reply(sender.errorEmbed(
          `❌ **${user.tag}** şu anda **${label}** koruması altında.\n` +
          `Bu koruma normal ban komutuyla değiştirilemez. Kaldırmak için \`.${cmd}\` kullanılmalıdır.`,
        ));
      }

      if (target) {
        const canMod = await manager.permissions.canModerate(message.author, target.user);
        if (!canMod) {
          return sender.reply(sender.errorEmbed('❌ Bu kullanıcıya işlem yapamazsınız. Rolünüz onunkinden yüksek değil.'));
        }
      }

      const limit = await enforceActionLimit(client, message.guild, message.member, 'ban');
      if (limit.blocked) {
        const penalty = limit.applied.length > 0
          ? `\n⚔️ Uygulanan ceza: **${formatPunishments(limit.applied)}**`
          : '';
        return sender.reply(sender.errorEmbed(
          `⛔ **Ban limitiniz doldu!** (${limit.current}/${limit.max})${penalty}\n` +
          `Lütfen bekleyip tekrar deneyin.`
        ));
      }

      const botMember = message.guild.members.me ?? await message.guild.members.fetchMe();

      if (!botMember.permissions.has(PermissionFlagsBits.BanMembers)) {
        return sender.reply(sender.errorEmbed('❌ Botun ban yetkisi yok.'));
      }

      if (target) {
        if (botMember.roles.highest.position <= target.roles.highest.position) {
          return sender.reply(sender.errorEmbed('❌ Botun rolü, banlayacağın kişiden yüksek olmalı.'));
        }
        if (!target.bannable) {
          return sender.reply(sender.errorEmbed('❌ Bu kullanıcıyı banlayamam. Botun yetkisi veya rolü yetersiz olabilir.'));
        }
        await target.ban({ reason });
      } else {
        const existingBan = await message.guild.bans.fetch(user.id).catch(() => null);
        if (existingBan) {
          return sender.reply(sender.errorEmbed('❌ Bu kullanıcı zaten banlanmış.'));
        }
        await message.guild.members.ban(user.id, { reason });
      }
      banSucceeded = true;

      let punishmentRecord = null;
      try {
        punishmentRecord = await Punishment.create({
          userId: user.id,
          guildId: message.guild.id,
          staffId: message.author.id,
          type: 'ban',
          duration: null,
          reason,
        });
      } catch (error) {
        console.error('[ban] Punishment kaydedilemedi:', error);
      }

      await logModeratorAction({
        guildId: message.guild.id,
        moderatorId: message.author.id,
        botId: client.user.id,
        action: 'ban',
        targetId: user.id,
        reason,
      });

      try {
        await ForceBan.findOneAndUpdate(
          { userId: user.id, guildId: message.guild.id },
          {
            userId: user.id,
            guildId: message.guild.id,
            bannedBy: message.author.id,
            bannedAt: new Date(),
            reason,
            banType: 'ban',
          },
          { upsert: true, new: true },
        );
      } catch (error) {
        console.error('[ban] ForceBan kaydedilemedi:', error);
      }

      const recordId = punishmentRecord?.recordId ?? punishmentRecord?._id?.toString() ?? null;
      const recordIdText = recordId == null ? '' : `\n**Ceza No:** #${recordId}`;

      let attachment = null;
      try {
        attachment = await createMugshot({
          user,
          userId: user.id,
          title: message.guild.name,
          fields: {
            name: user.username.toLocaleUpperCase('tr-TR'),
            id: user.id,
            recordId: recordId,
          },
          fileName: 'banned-mugshot.png'
        });
      } catch (error) {
        console.error('[ban] Mugshot görseli oluşturulamadı:', error);
      }

      const fields = [
        {
          name: 'Banlanan Kullanıcı',
          value: `**${user.tag}**\n(${user.id})${recordIdText}`,
          inline: true,
        },
        {
          name: 'Banlayan',
          value: `**${message.author.tag}**\n(${message.author.id})`,
          inline: true,
        },
        { name: 'Sebep', value: reason, inline: false },
      ];
      if (!target) {
        fields.push({ name: 'Not', value: 'Kullanıcı sunucuda değildi, ID ile banlandı.', inline: false });
      }

      const embed = sender.embed({
        author: { name: message.guild.name, iconURL: message.guild.iconURL() },
        title: 'Kullanıcı Banlandı',
        description: ' ',
        ...(attachment ? { image: 'attachment://banned-mugshot.png' } : {}),
        fields,
      });

      return message.reply({
        embeds: [embed],
        files: attachment ? [attachment] : [],
      });
    } catch (error) {
      console.error('[ban] Ban komutu hatası:', error);
      if (banSucceeded) {
        return sender.reply(sender.errorEmbed(
          '⚠️ Kullanıcı banlandı; fakat sonuç mesajı gönderilirken bir hata oluştu.',
        )).catch(() => null);
      }
      return sender.reply(sender.errorEmbed('❌ Ban işlemi sırasında bir hata oluştu.'));
    }
  },
};
