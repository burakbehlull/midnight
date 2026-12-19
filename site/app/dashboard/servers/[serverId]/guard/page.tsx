'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Shield, Save, Settings, FileText, Archive, 
  Users, Key, AlertTriangle, Info, Calendar, UserPlus, Trash2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

type GuardTab = 'settings' | 'logs' | 'moderators' | 'backups' | 'commands' | 'panel-access';

export default function GuardPage() {
  const params = useParams();
  const serverId = params.serverId as string;
  const [activeTab, setActiveTab] = useState<GuardTab>('settings');

  const tabs = [
    { id: 'settings', label: '⚙️ Guard Ayarları', icon: Settings },
    { id: 'logs', label: '📋 Guard Logları', icon: FileText },
    { id: 'moderators', label: '👮 Moderatörler', icon: Users },
    { id: 'backups', label: '💾 Yedekler', icon: Archive },
    { id: 'commands', label: '🔑 Komut Yetkileri', icon: Key },
    { id: 'panel-access', label: '🔐 Panel Erişimi', icon: UserPlus },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Guard Bot</h2>
            <p className="text-gray-400">Sunucu koruma ve güvenlik sistemi</p>
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-2">
            <div className="flex gap-2 overflow-x-auto scrollbar-thin scrollbar-thumb-white/10">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as GuardTab)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap flex items-center gap-2 ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        {activeTab === 'settings' && <GuardSettingsTab serverId={serverId} />}
        {activeTab === 'logs' && <GuardLogsTab serverId={serverId} />}
        {activeTab === 'moderators' && <GuardModeratorsTab serverId={serverId} />}
        {activeTab === 'backups' && <GuardBackupsTab serverId={serverId} />}
        {activeTab === 'commands' && <GuardCommandsTab serverId={serverId} />}
        {activeTab === 'panel-access' && <GuardPanelAccessTab serverId={serverId} />}
      </motion.div>
    </div>
  );
}

/* ========== GUARD SETTINGS TAB ========== */
function GuardSettingsTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);

  useEffect(() => {
    loadAll();
  }, [serverId]);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [settingsRes, channelsRes, rolesRes] = await Promise.all([
        api.get(`/api/servers/${serverId}/guard`),
        api.get(`/api/servers/${serverId}/channels`),
        api.get(`/api/servers/${serverId}/roles`),
      ]);
      setSettings(settingsRes.data);
      setChannels(channelsRes.data || []);
      setRoles(rolesRes.data || []);
    } catch (error: any) {
      console.error('Load guard settings error:', error);
      toast.error('Guard ayarları yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await api.put(`/api/servers/${serverId}/guard`, settings);
      toast.success('Guard ayarları kaydedildi!');
    } catch (error: any) {
      console.error('Save guard settings error:', error);
      toast.error('Kaydetme başarısız');
    } finally {
      setSaving(false);
    }
  };

  const toggleGuard = (key: string) => {
    setSettings((prev: any) => ({
      ...prev,
      guards: {
        ...prev.guards,
        [key]: !prev.guards?.[key],
      },
    }));
  };

  const updateSafeguard = (key: string, value: any) => {
    setSettings((prev: any) => ({
      ...prev,
      safeguard: {
        ...prev.safeguard,
        [key]: value,
      },
    }));
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Guard ayarları yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  if (!settings) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center text-gray-400">
          Guard ayarları yüklenemedi
        </CardContent>
      </Card>
    );
  }

  const guards = settings.guards || {};

  return (
    <div className="space-y-6">
      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-green-500 hover:bg-green-600"
        >
          {saving ? (
            <>
              <LoadingSpinner size="sm" className="mr-2" />
              Kaydediliyor...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Ayarları Kaydet
            </>
          )}
        </Button>
      </div>

      {/* Master Toggle */}
      <Card className={`border-2 ${settings.safeguard?.enabled ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
        <CardContent className="p-6">
          <Toggle
            label={
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                <span className="text-lg font-bold">Guard Sistemi</span>
              </div>
            }
            description={
              settings.safeguard?.enabled
                ? '✅ Guard sistemi aktif - Sunucunuz korunuyor'
                : '❌ Guard sistemi kapalı - Sunucunuz korunmuyor'
            }
            checked={settings.safeguard?.enabled || false}
            onChange={(value: boolean) => updateSafeguard('enabled', value)}
          />
        </CardContent>
      </Card>

      {settings.safeguard?.enabled && (
        <>
          {/* Log Channel */}
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle>📋 Log Kanalı</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                value={settings.logChannel || ''}
                onChange={(e) => setSettings({ ...settings, logChannel: e.target.value || null })}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
              >
                <option value="">Log Kapalı</option>
                {channels.filter(c => c.type === 0).map(c => (
                  <option key={c.id} value={c.id}>#{c.name}</option>
                ))}
              </select>
            </CardContent>
          </Card>

          {/* Guards */}
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle>🛡️ Korumalar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Toggle
                  label="Ban Guard"
                  description="Yetkisiz ban işlemlerini engelle"
                  checked={guards.banGuard || false}
                  onChange={() => toggleGuard('banGuard')}
                />
                <Toggle
                  label="Kick Guard"
                  description="Yetkisiz kick işlemlerini engelle"
                  checked={guards.kickGuard || false}
                  onChange={() => toggleGuard('kickGuard')}
                />
                <Toggle
                  label="Rol Verme Guard"
                  description="Yetkisiz rol vermeyi engelle"
                  checked={guards.roleAssignGuard || false}
                  onChange={() => toggleGuard('roleAssignGuard')}
                />
                <Toggle
                  label="Bot Guard"
                  description="İzinsiz bot eklemeyi engelle"
                  checked={guards.botGuard || false}
                  onChange={() => toggleGuard('botGuard')}
                />
                <Toggle
                  label="Sunucu Güncelleme Guard"
                  description="Sunucu ayarlarını koru"
                  checked={guards.guildUpdateGuard || false}
                  onChange={() => toggleGuard('guildUpdateGuard')}
                />
                <Toggle
                  label="Vanity Guard"
                  description="Özel URL değişikliğini engelle"
                  checked={guards.vanityGuard || false}
                  onChange={() => toggleGuard('vanityGuard')}
                />
                <Toggle
                  label="Webhook Guard"
                  description="Yetkisiz webhook oluşturmayı engelle"
                  checked={guards.webhookGuard || false}
                  onChange={() => toggleGuard('webhookGuard')}
                />
                <Toggle
                  label="Spam Guard"
                  description="Spam mesajları engelle"
                  checked={guards.spamGuard || false}
                  onChange={() => toggleGuard('spamGuard')}
                />
                <Toggle
                  label="Reklam Guard"
                  description="Reklam mesajlarını engelle"
                  checked={guards.advertisementGuard || false}
                  onChange={() => toggleGuard('advertisementGuard')}
                />
              </div>
            </CardContent>
          </Card>

          {/* Rol Guard */}
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle>🎭 Rol Guard</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Toggle
                  label="Rol Oluşturma"
                  checked={guards.roleGuard?.create || false}
                  onChange={() => setSettings((prev: any) => ({
                    ...prev,
                    guards: {
                      ...prev.guards,
                      roleGuard: {
                        ...prev.guards?.roleGuard,
                        create: !prev.guards?.roleGuard?.create,
                      },
                    },
                  }))}
                />
                <Toggle
                  label="Rol Silme"
                  checked={guards.roleGuard?.delete || false}
                  onChange={() => setSettings((prev: any) => ({
                    ...prev,
                    guards: {
                      ...prev.guards,
                      roleGuard: {
                        ...prev.guards?.roleGuard,
                        delete: !prev.guards?.roleGuard?.delete,
                      },
                    },
                  }))}
                />
                <Toggle
                  label="Rol Güncelleme"
                  checked={guards.roleGuard?.update || false}
                  onChange={() => setSettings((prev: any) => ({
                    ...prev,
                    guards: {
                      ...prev.guards,
                      roleGuard: {
                        ...prev.guards?.roleGuard,
                        update: !prev.guards?.roleGuard?.update,
                      },
                    },
                  }))}
                />
              </div>
            </CardContent>
          </Card>

          {/* Kanal Guard */}
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle>📺 Kanal Guard</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Toggle
                  label="Kanal Oluşturma"
                  checked={guards.channelGuard?.create || false}
                  onChange={() => setSettings((prev: any) => ({
                    ...prev,
                    guards: {
                      ...prev.guards,
                      channelGuard: {
                        ...prev.guards?.channelGuard,
                        create: !prev.guards?.channelGuard?.create,
                      },
                    },
                  }))}
                />
                <Toggle
                  label="Kanal Silme"
                  checked={guards.channelGuard?.delete || false}
                  onChange={() => setSettings((prev: any) => ({
                    ...prev,
                    guards: {
                      ...prev.guards,
                      channelGuard: {
                        ...prev.guards?.channelGuard,
                        delete: !prev.guards?.channelGuard?.delete,
                      },
                    },
                  }))}
                />
                <Toggle
                  label="Kanal Güncelleme"
                  checked={guards.channelGuard?.update || false}
                  onChange={() => setSettings((prev: any) => ({
                    ...prev,
                    guards: {
                      ...prev.guards,
                      channelGuard: {
                        ...prev.guards?.channelGuard,
                        update: !prev.guards?.channelGuard?.update,
                      },
                    },
                  }))}
                />
              </div>
            </CardContent>
          </Card>

          {/* Warning */}
          <Card className="bg-yellow-500/10 border-yellow-500/30">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold mb-1">⚠️ Önemli Uyarı</p>
                  <p className="text-gray-300">
                    Guard sistemi güçlü koruma sağlar ancak yanlış yapılandırma sunucu yönetimini zorlaştırabilir.
                    Güvenli kullanıcı ve roller ekleyerek yetkililerinizi koruyun.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Save Button (Bottom) */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          size="lg"
          className="bg-green-500 hover:bg-green-600"
        >
          {saving ? 'Kaydediliyor...' : '💾 Ayarları Kaydet'}
        </Button>
      </div>
    </div>
  );
}

function Toggle({ label, description, checked, onChange }: any) {
  return (
    <label className="flex items-center justify-between gap-4 py-3 cursor-pointer group">
      <div className="flex-1">
        {typeof label === 'string' ? (
          <div className="font-medium group-hover:text-purple-400 transition-colors">
            {label}
          </div>
        ) : (
          label
        )}
        {description && (
          <div className="text-sm text-gray-400 mt-1">{description}</div>
        )}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative w-14 h-7 rounded-full transition-colors flex-shrink-0 ${
          checked ? 'bg-green-500' : 'bg-gray-600'
        }`}
      >
        <span
          className={`absolute top-0.5 w-6 h-6 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-7' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  );
}

/* ========== GUARD LOGS TAB ========== */
function GuardLogsTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);
  const [eventFilter, setEventFilter] = useState('');

  useEffect(() => {
    loadLogs();
  }, [serverId, eventFilter]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const params = eventFilter ? `?eventType=${eventFilter}` : '';
      const response = await api.get(`/api/servers/${serverId}/guard/logs${params}`);
      setLogs(response.data || []);
    } catch (error: any) {
      console.error('Load guard logs error:', error);
      toast.error('Guard logları yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Guard logları yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
          >
            <option value="">Tüm Olaylar</option>
            <option value="roleCreate">Rol Oluşturma</option>
            <option value="roleDelete">Rol Silme</option>
            <option value="channelCreate">Kanal Oluşturma</option>
            <option value="channelDelete">Kanal Silme</option>
            <option value="ban">Ban</option>
            <option value="kick">Kick</option>
          </select>
        </CardContent>
      </Card>

      {/* Logs List */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Guard Logları ({logs.length})</span>
            <Button onClick={loadLogs} size="sm" variant="outline" className="border-white/10">
              🔄 Yenile
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Info className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Log kaydı bulunamadı</p>
            </div>
          ) : (
            <div className="space-y-3">
              {logs.map((log: any) => (
                <div
                  key={log._id}
                  className="p-4 rounded-lg bg-white/5 border border-white/10"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-purple-400">{log.eventType}</span>
                        <span className="px-2 py-0.5 rounded text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30">
                          {log.status}
                        </span>
                      </div>
                      <div className="text-sm text-gray-400">
                        {log.executor?.tag || 'Bilinmeyen'} tarafından gerçekleştirildi
                      </div>
                      <div className="text-xs text-gray-500 mt-2">
                        {new Date(log.timestamp).toLocaleString('tr-TR')}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/* ========== PLACEHOLDER TABS ========== */
function GuardModeratorsTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [moderators, setModerators] = useState<any>({ moderators: [] });

  useEffect(() => {
    loadModerators();
  }, [serverId]);

  const loadModerators = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/guard/moderators`);
      setModerators(response.data);
    } catch (error: any) {
      console.error('Load moderators error:', error);
      toast.error('Moderatör verileri yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Moderatörler yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle>👮 Guard Moderatörleri ({moderators.moderators?.length || 0})</CardTitle>
      </CardHeader>
      <CardContent>
        {moderators.moderators?.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Moderatör verisi bulunamadı</p>
          </div>
        ) : (
          <div className="space-y-3">
            {moderators.moderators.map((mod: any) => (
              <div key={mod.moderatorId} className="p-4 rounded-lg bg-white/5 border border-white/10">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Moderatör ID: {mod.moderatorId}</div>
                    <div className="text-sm text-gray-400">Toplam İşlem: {mod.total}</div>
                  </div>
                  <div className="text-right text-xs text-gray-500">
                    {Object.entries(mod.actions).map(([action, count]) => (
                      <div key={action}>{action}: {count as number}</div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function GuardBackupsTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [backups, setBackups] = useState<any[]>([]);

  useEffect(() => {
    loadBackups();
  }, [serverId]);

  const loadBackups = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/guard/backups`);
      setBackups(response.data || []);
    } catch (error: any) {
      console.error('Load backups error:', error);
      toast.error('Yedekler yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Yedekler yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>💾 Sunucu Yedekleri ({backups.length})</span>
          <Button onClick={loadBackups} size="sm" variant="outline" className="border-white/10">
            🔄 Yenile
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {backups.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Archive className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Yedek bulunamadı</p>
          </div>
        ) : (
          <div className="space-y-3">
            {backups.map((backup: any) => (
              <div key={backup.id} className="p-4 rounded-lg bg-white/5 border border-white/10">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="font-medium mb-2">{backup.guildName || 'Yedek'}</div>
                    <div className="text-sm text-gray-400 space-y-1">
                      <div>🎭 Roller: {backup.roles}</div>
                      <div>📺 Kanallar: {backup.channels}</div>
                      <div>😀 Emojiler: {backup.emojis}</div>
                      <div>🚫 Banlar: {backup.bans}</div>
                    </div>
                    <div className="text-xs text-gray-500 mt-2">
                      {new Date(backup.backupDate).toLocaleString('tr-TR')}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function GuardCommandsTab({ serverId }: { serverId: string }) {
  return (
    <Card className="bg-white/5 border-white/10">
      <CardContent className="p-12 text-center">
        <Key className="w-16 h-16 mx-auto mb-4 text-gray-400" />
        <h3 className="text-xl font-semibold mb-2">Komut Yetkileri</h3>
        <p className="text-gray-400">Guard komut yetkileri yakında eklenecek</p>
      </CardContent>
    </Card>
  );
}

/* ========== GUARD PANEL ACCESS TAB ========== */
function GuardPanelAccessTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [allowedUsers, setAllowedUsers] = useState<string[]>([]);
  const [newUserId, setNewUserId] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    loadPanelAccess();
  }, [serverId]);

  const loadPanelAccess = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/guard/panel-access`);
      setAllowedUsers(response.data.guardPanelAllowedUsers || []);
    } catch (error: any) {
      console.error('Load guard panel access error:', error);
      toast.error('Guard panel erişim bilgileri yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async () => {
    const userId = newUserId.replace(/[<@!>]/g, '').trim();
    
    if (!/^\d{17,20}$/.test(userId)) {
      toast.error('Geçersiz kullanıcı ID\'si!');
      return;
    }

    if (allowedUsers.includes(userId)) {
      toast.error('Bu kullanıcı zaten listede!');
      return;
    }

    try {
      setAdding(true);
      await api.post(`/api/servers/${serverId}/guard/panel-access/add`, { userId });
      setAllowedUsers([...allowedUsers, userId]);
      setNewUserId('');
      toast.success('Kullanıcı eklendi!');
    } catch (error: any) {
      console.error('Add user error:', error);
      toast.error(error.response?.data?.message || 'Kullanıcı eklenemedi');
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveUser = async (userId: string) => {
    try {
      await api.post(`/api/servers/${serverId}/guard/panel-access/remove`, { userId });
      setAllowedUsers(allowedUsers.filter(id => id !== userId));
      toast.success('Kullanıcı çıkarıldı!');
    } catch (error: any) {
      console.error('Remove user error:', error);
      toast.error(error.response?.data?.message || 'Kullanıcı çıkarılamadı');
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Panel erişim bilgileri yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="w-6 h-6" />
          Guard Panel Erişim İzni
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-4">
          <p className="text-sm text-purple-200">
            Bu panele erişebilecek kullanıcıları yönetin. İzinli kullanıcılar guard panelinin tüm özelliklerini kullanabilir, ancak panel erişim iznini sadece Owner ve Bot Owner yönetebilir.
          </p>
        </div>

        {/* Add User Section */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Yeni Kullanıcı Ekle</Label>
          <div className="flex gap-2">
            <Input
              value={newUserId}
              onChange={(e) => setNewUserId(e.target.value)}
              placeholder="Kullanıcı ID'si (örn: 123456789012345678)"
              className="bg-white/5 border-white/10 flex-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !adding) {
                  handleAddUser();
                }
              }}
            />
            <Button
              onClick={handleAddUser}
              disabled={adding || !newUserId.trim()}
              className="bg-green-500 hover:bg-green-600"
            >
              {adding ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Ekle
                </>
              )}
            </Button>
          </div>
          <p className="text-xs text-gray-400">
            💡 Kullanıcının Discord ID'sini buraya girin. Kullanıcı ID'sini öğrenmek için Discord'da geliştirici modunu açın ve kullanıcıya sağ tıklayıp "ID'yi Kopyala" seçeneğini kullanın.
          </p>
        </div>

        {/* User List Section */}
        <div className="border-t border-white/10 pt-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Users className="w-5 h-5" />
              İzinli Kullanıcılar ({allowedUsers.length})
            </h3>
            <Button
              onClick={loadPanelAccess}
              size="sm"
              variant="outline"
              className="border-white/10 hover:bg-white/5"
            >
              🔄 Yenile
            </Button>
          </div>

          {allowedUsers.length === 0 ? (
            <div className="text-center py-12 bg-white/5 rounded-lg border border-white/10">
              <Users className="w-16 h-16 mx-auto mb-4 text-gray-400 opacity-50" />
              <p className="text-gray-400 mb-2">Henüz izin verilmiş kullanıcı yok</p>
              <p className="text-sm text-gray-500">
                Yukarıdaki formu kullanarak kullanıcı ekleyin
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {allowedUsers.map((userId, index) => (
                <motion.div
                  key={userId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 hover:border-purple-500/40 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      <Users className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="font-mono text-sm font-medium">{userId}</div>
                      <div className="text-xs text-gray-400">Kullanıcı ID</div>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleRemoveUser(userId)}
                    size="sm"
                    variant="outline"
                    className="border-red-500/30 hover:bg-red-500/20 hover:border-red-500/50 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-4 h-4 mr-2 text-red-400" />
                    Çıkar
                  </Button>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-200">
              <p className="font-semibold mb-1">ℹ️ Önemli Bilgiler</p>
              <ul className="space-y-1 text-xs">
                <li>• Sunucu owner'ı ve bot owner'ları her zaman guard paneline erişebilir</li>
                <li>• İzinli kullanıcılar panelin tüm özelliklerini kullanabilir</li>
                <li>• Sadece owner ve bot owner, kullanıcı ekleyip çıkarabilir</li>
                <li>• Discord Bot (.guard-panel komutu) ile de yönetilebilir</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
