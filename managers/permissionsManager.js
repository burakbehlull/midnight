import { GuildPermission } from '#models';
import { PermissionsBitField } from 'discord.js';
import config from '../config.json' with { type: 'json' };

class PermissionsManager {
  constructor(data) {
    if (!data) {
      console.log('Interaction veya Message belirtilmemiş!');
      return;
    }
    this.config = config;
    this.interaction = data?.isChatInputCommand?.() ? data : null;
    this.message = data?.content ? data : null;

    this.user = this.interaction?.user || this.message?.author;
    this.guild = this.interaction?.guild || this.message?.guild;
    this.member = this.interaction?.member || this.message?.member || null;

    this.flags = PermissionsBitField.Flags;
    this.permissionSettings = null;
  }

  async loadSettings() {
    if (!this.guild) return false;

    this.permissionSettings = await GuildPermission.findOne({ guildId: this.guild.id });
    if (!this.permissionSettings) {
      this.permissionSettings = {
        isOwners: false,
        owners: [],
        isRole: false,
        roles: [],
        isAuthority: true,
      };
    } 
  }

  async control(...authorityFlags) {
    await this.loadSettings();

    const IsRoles = await this.isRoles();
    const IsOwner = await this.isOwner();
    const IsAuthority = await this.isAuthority(authorityFlags);
  
    const IsCreater = await this.selectOwnerIds("470548458072440842");
    const IsBotOwner = await this.selectOwnerIds(...config.BOT_OWNER_IDS);
    
    const checks = [];
    if (IsCreater) checks.push(IsCreater);
    if (IsBotOwner) checks.push(IsBotOwner);
    if (this.permissionSettings.isRole) checks.push(IsRoles);
    if (this.permissionSettings.isOwners) checks.push(IsOwner);
    if (this.permissionSettings.isAuthority) checks.push(IsAuthority);

    return checks.includes(true);
  }

  async checkPermissions(cmdPermissions = {}) {
    if (!this.user || !this.guild) return true;

    if (cmdPermissions?.enabled === false) return true;

    const isCreator = await this.selectOwnerIds("470548458072440842");
    if (isCreator) return true;

    const isBotOwner = await this.selectOwnerIds(...config.BOT_OWNER_IDS);
    if (isBotOwner) return true;

    await this.loadSettings();

    const dbOwnerOk = await this.isOwner();
    const dbRoleOk  = await this.isRoles();

    if (dbOwnerOk) return true;
    if (dbRoleOk)  return true;

    const { authorities = [], user = [], roles = [] } = cmdPermissions || {};
    const authFlagEnabled = this.permissionSettings?.isAuthority !== false;

    const cmdUserOk = Array.isArray(user) && user.length > 0 && user.includes(this.user.id);
    const cmdRoleOk = Array.isArray(roles) && roles.length > 0 && this.member?.roles?.cache?.some(r => roles.includes(r.id));
    const cmdAuthOk = authFlagEnabled && Array.isArray(authorities) && authorities.length > 0 &&
      Boolean(this.member) && this.member.permissions.any(authorities);

    if (cmdUserOk) return true;
    if (cmdRoleOk) return true;
    if (cmdAuthOk) return true;

    return false;
  }

  async isOwner() {
    if (!this.permissionSettings || !this.permissionSettings.isOwners) return false;
    const userId = this.user?.id;
    return this.permissionSettings.owners.includes(userId);
  }

  async isRoles() {
    if (!this.permissionSettings || !this.permissionSettings.isRole) return false;
    if (!this.guild || !this.user) return false;

    let member = this.guild.members.cache.get(this.user.id);
    if (!member) {
      member = await this.guild.members.fetch(this.user.id).catch(() => null);
    }
    if (!member) return false;

    const roles = this.permissionSettings.roles || [];
    return roles.some(roleId => member.roles.cache.has(roleId));
  }

  async isAuthority(...authorities) {
    if (!this.permissionSettings || !this.permissionSettings.isAuthority) return false;
    if (!this.member) return false;

    const flags = authorities.flat(Infinity).filter(Boolean);
    if (!flags.length) return false;

    return this.member.permissions.any(flags);
  }
  
  async isGuildOwner() {
    if (!this.guild || !this.user) return false;
    return this.guild.ownerId === this.user.id;
  }
  
  async selectOwnerIds(...userIds) {
    if (!this.guild || !this.user) return false;
    const flatIds = [];
    for (const item of userIds) {
      if (Array.isArray(item)) flatIds.push(...item);
      else if (item != null) flatIds.push(item);
    }
    return flatIds.includes(this.user.id);
  }

  async checkOwnerAndBotOwners(...isSelects) {
    const isOwner = await this.isGuildOwner();
    const isCreator = await this.selectOwnerIds("470548458072440842");
    const selects = await this.selectOwnerIds(...isSelects);
    const isBotOwner = await this.selectOwnerIds(...config.BOT_OWNER_IDS);
    return isOwner || isBotOwner || isCreator || selects;
  }

  async checkIsBotOwners(...isSelects) {
    const leon = await this.selectOwnerIds("470548458072440842");
    const miguel = await this.selectOwnerIds("677194506621288448");
    const selects = await this.selectOwnerIds(...isSelects);
    const isBotOwner = await this.selectOwnerIds(...config.BOT_OWNER_IDS);
    return isBotOwner || leon || miguel || selects;
  }

  /**
   * Panel erişim kontrolü - Owner + Bot Owners + İzin verilen kullanıcılar
   * @param {string} panelType - 'mod' veya 'guard'
   * @returns {Promise<boolean>}
   */
  async checkPanelAccess(panelType = 'mod') {
    const userId = this.user?.id;
    const guildId = this.guild?.id;
    
    if (!userId || !guildId) return false;
    
    // 1. Bot Owner kontrolü
    const isBotOwner = await this.checkIsBotOwners();
    if (isBotOwner) return true;
    
    // 2. Sunucu Owner kontrolü
    const isGuildOwner = await this.isGuildOwner();
    if (isGuildOwner) return true;
    
    // 3. İzin listesi kontrolü
    try {
      if (panelType === 'mod') {
        const { Settings } = await import('../models/index.js');
        const settings = await Settings.findOne({ guildId }).lean();
        return settings?.panelAllowedUsers?.includes(userId) || false;
        
      } else if (panelType === 'guard') {
        const { default: GuildSettings } = await import('../guard/models/GuildSettings.js');
        const guardSettings = await GuildSettings.findOne({ guildId }).lean();
        return guardSettings?.guardPanelAllowedUsers?.includes(userId) || false;
      }
    } catch (error) {
      console.error(`[PANEL ACCESS] ${panelType} kontrolü hatası:`, error);
      return false;
    }
    
    return false;
  }

  /**
   * Panel yönetim yetkisi kontrolü - Sadece Owner + Bot Owners
   * Kullanıcı ekleme/çıkarma yetkisi için
   * @returns {Promise<boolean>}
   */
  async checkPanelManagementPermission() {
    const isBotOwner = await this.checkIsBotOwners();
    if (isBotOwner) return true;
    
    const isGuildOwner = await this.isGuildOwner();
    if (isGuildOwner) return true;
    
    return false;
  }

 
  async canModerate(executor, target) {
    if (!executor || !target || !this.guild) return false;

    const targetId = target.id || target.userId || target;
    const executorId = executor.id || executor.userId || executor;

    const executorIsBotOwner = config.BOT_OWNER_IDS.includes(executorId) || executorId === "470548458072440842";
    if (executorIsBotOwner) return true;

    if (executorId === targetId) return false;

    if (executorId === this.guild.ownerId) return true;

    if (targetId === this.guild.ownerId) return false;

    const executorMember = await this.guild.members.fetch(executorId).catch(() => null);
    const targetMember = await this.guild.members.fetch(targetId).catch(() => null);

    if (!executorMember || !targetMember) return false;

    if (executorMember.roles.highest.position > targetMember.roles.highest.position) {
      return true;
    }

    return false;
  }

}

export default PermissionsManager;