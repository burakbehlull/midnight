'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Gavel, Shield, Users, BarChart3, Settings, 
  Trash2, MessageSquare, DollarSign, Search,
  Filter, Calendar, Ban, AlertTriangle, XCircle,
  Clock, Info, Save
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

type TabType = 'punishments' | 'staff' | 'stats' | 'users' | 'bans' | 'deleted' | 'economy' | 'settings' | 'voice' | 'actions' | 'commands';

interface Punishment {
  _id: string;
  userId: string;
  guildId: string;
  type: 'ban' | 'kick' | 'mute' | 'warn' | 'jail' | 'timeout';
  reason: string;
  staffId: string;
  date: string;
  expiresAt?: string;
  active: boolean;
  deleted: boolean;
}

const PUNISHMENT_TYPES = {
  ban: { label: 'Ban', icon: Ban, color: 'text-red-400', bgColor: 'bg-red-500/10', borderColor: 'border-red-500/30' },
  kick: { label: 'Kick', icon: XCircle, color: 'text-orange-400', bgColor: 'bg-orange-500/10', borderColor: 'border-orange-500/30' },
  mute: { label: 'Mute', icon: AlertTriangle, color: 'text-yellow-400', bgColor: 'bg-yellow-500/10', borderColor: 'border-yellow-500/30' },
  warn: { label: 'Warn', icon: Info, color: 'text-blue-400', bgColor: 'bg-blue-500/10', borderColor: 'border-blue-500/30' },
  jail: { label: 'Jail', icon: Shield, color: 'text-purple-400', bgColor: 'bg-purple-500/10', borderColor: 'border-purple-500/30' },
  timeout: { label: 'Timeout', icon: Clock, color: 'text-gray-400', bgColor: 'bg-gray-500/10', borderColor: 'border-gray-500/30' },
};

export default function ModerationPage() {
  const params = useParams();
  const serverId = params.serverId as string;
  const [activeTab, setActiveTab] = useState<TabType>('punishments');

  const tabs = [
    { id: 'punishments', label: '📋 Siciller', icon: Gavel },
    { id: 'staff', label: '👮 Yetkililer', icon: Shield },
    { id: 'stats', label: '📊 Stats', icon: BarChart3 },
    { id: 'users', label: '👤 Kullanıcılar', icon: Users },
    { id: 'bans', label: '🚫 Banlılar', icon: Ban },
    { id: 'deleted', label: '🗑️ Silinen Mesajlar', icon: Trash2 },
    { id: 'economy', label: '💰 Ekonomi', icon: DollarSign },
    { id: 'voice', label: '🎤 Ses Yönetimi', icon: MessageSquare },
    { id: 'actions', label: '⚡ Actions', icon: AlertTriangle },
    { id: 'commands', label: '🔧 Komut Paneli', icon: Settings },
    { id: 'settings', label: '⚙️ Ayarlar', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <h2 className="text-2xl font-bold">Moderasyon Paneli</h2>
          <p className="text-gray-400">Sunucu moderasyon araçları ve ayarları</p>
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
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap flex items-center gap-2 ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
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
        {activeTab === 'punishments' && <PunishmentsTab serverId={serverId} />}
        {activeTab === 'staff' && <StaffTab serverId={serverId} />}
        {activeTab === 'stats' && <StatsTab serverId={serverId} />}
        {activeTab === 'users' && <UsersTab serverId={serverId} />}
        {activeTab === 'bans' && <BansTab serverId={serverId} />}
        {activeTab === 'deleted' && <DeletedMessagesTab serverId={serverId} />}
        {activeTab === 'economy' && <EconomyTab serverId={serverId} />}
        {activeTab === 'voice' && <VoiceManagementTab serverId={serverId} />}
        {activeTab === 'actions' && <ActionsTab serverId={serverId} />}
        {activeTab === 'commands' && <CommandPanelTab serverId={serverId} />}
        {activeTab === 'settings' && <SettingsTab serverId={serverId} />}
      </motion.div>
    </div>
  );
}

/* ========== PUNISHMENTS TAB ========== */
function PunishmentsTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [punishments, setPunishments] = useState<Punishment[]>([]);
  const [filteredPunishments, setFilteredPunishments] = useState<Punishment[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    loadPunishments();
  }, [serverId]);

  useEffect(() => {
    filterPunishments();
  }, [punishments, search, typeFilter, statusFilter]);

  const loadPunishments = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/moderation/punishments`);
      setPunishments(response.data);
    } catch (error: any) {
      console.error('Load punishments error:', error);
      toast.error('Siciller yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const filterPunishments = () => {
    let filtered = [...punishments];

    // Type filter
    if (typeFilter !== 'all') {
      filtered = filtered.filter(p => p.type === typeFilter);
    }

    // Status filter
    if (statusFilter === 'active') {
      filtered = filtered.filter(p => p.active && !p.deleted);
    } else if (statusFilter === 'expired') {
      filtered = filtered.filter(p => !p.active && !p.deleted);
    } else if (statusFilter === 'deleted') {
      filtered = filtered.filter(p => p.deleted);
    }

    // Search filter
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(p =>
        p.userId.includes(searchLower) ||
        p.staffId.includes(searchLower) ||
        p.reason.toLowerCase().includes(searchLower)
      );
    }

    setFilteredPunishments(filtered);
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Siciller yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Kullanıcı ID, yetkili ID veya sebep ara..."
                  className="pl-10 bg-white/5 border-white/10"
                />
              </div>
            </div>

            {/* Type Filter */}
            <div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white"
              >
                <option value="all">Tüm Tipler</option>
                <option value="ban">Ban</option>
                <option value="kick">Kick</option>
                <option value="mute">Mute</option>
                <option value="warn">Warn</option>
                <option value="jail">Jail</option>
                <option value="timeout">Timeout</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white"
              >
                <option value="all">Tüm Durumlar</option>
                <option value="active">Aktif</option>
                <option value="expired">Süresi Dolmuş</option>
                <option value="deleted">Silinmiş</option>
              </select>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-white/10">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">{punishments.length}</div>
              <div className="text-xs text-gray-400">Toplam Ceza</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">
                {punishments.filter(p => p.active && !p.deleted).length}
              </div>
              <div className="text-xs text-gray-400">Aktif</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-400">
                {punishments.filter(p => !p.active && !p.deleted).length}
              </div>
              <div className="text-xs text-gray-400">Süresi Dolmuş</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">
                {punishments.filter(p => p.deleted).length}
              </div>
              <div className="text-xs text-gray-400">Silinmiş</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Punishments List */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Ceza Kayıtları ({filteredPunishments.length})</span>
            <Button
              onClick={loadPunishments}
              size="sm"
              variant="outline"
              className="border-white/10"
            >
              🔄 Yenile
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredPunishments.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Info className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Kayıt bulunamadı</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPunishments.map((punishment) => {
                const typeInfo = PUNISHMENT_TYPES[punishment.type];
                const TypeIcon = typeInfo.icon;

                return (
                  <div
                    key={punishment._id}
                    className={`p-4 rounded-lg border ${typeInfo.bgColor} ${typeInfo.borderColor}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      {/* Left Side */}
                      <div className="flex items-start gap-3 flex-1">
                        <div className={`p-2 rounded-lg ${typeInfo.bgColor}`}>
                          <TypeIcon className={`w-5 h-5 ${typeInfo.color}`} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`font-semibold ${typeInfo.color}`}>
                              {typeInfo.label}
                            </span>
                            {punishment.active && !punishment.deleted && (
                              <span className="px-2 py-0.5 rounded text-xs bg-green-500/20 text-green-400 border border-green-500/30">
                                Aktif
                              </span>
                            )}
                            {punishment.deleted && (
                              <span className="px-2 py-0.5 rounded text-xs bg-red-500/20 text-red-400 border border-red-500/30">
                                Silinmiş
                              </span>
                            )}
                          </div>

                          <div className="text-sm text-gray-300 mb-2">
                            <strong>Kullanıcı:</strong> <code className="text-xs bg-white/10 px-1.5 py-0.5 rounded">{punishment.userId}</code>
                          </div>

                          <div className="text-sm text-gray-400">
                            <strong>Sebep:</strong> {punishment.reason || 'Belirtilmemiş'}
                          </div>

                          <div className="text-xs text-gray-500 mt-2">
                            <strong>Yetkili:</strong> <code>{punishment.staffId}</code> • {' '}
                            <strong>Tarih:</strong> {new Date(punishment.date).toLocaleString('tr-TR')}
                            {punishment.expiresAt && (
                              <>
                                {' '} • <strong>Bitiş:</strong> {new Date(punishment.expiresAt).toLocaleString('tr-TR')}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/* ========== STAFF TAB ========== */
function StaffTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [staff, setStaff] = useState<any[]>([]);

  useEffect(() => {
    loadStaff();
  }, [serverId]);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/moderation/staff`);
      setStaff(response.data || []);
    } catch (error: any) {
      console.error('Load staff error:', error);
      toast.error('Yetkili verileri yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Yetkili verileri yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5" />
          Yetkili İstatistikleri
        </CardTitle>
      </CardHeader>
      <CardContent>
        {staff.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Yetkili verisi bulunamadı</p>
          </div>
        ) : (
          <div className="space-y-3">
            {staff.map((member: any) => (
              <div
                key={member.userId}
                className="p-4 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                    {member.username?.[0] || '?'}
                  </div>
                  <div>
                    <div className="font-medium">{member.username || member.userId}</div>
                    <div className="text-xs text-gray-400">
                      Kayıt: {member.registerCount || 0} • Yetkili: {member.startedStaffCount || 0}
                    </div>
                  </div>
                </div>
                <div className="text-right text-sm text-gray-400">
                  {member.startedAt && (
                    <div>Başlangıç: {new Date(member.startedAt).toLocaleDateString('tr-TR')}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StatsTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadStats();
  }, [serverId]);

  const loadStats = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/stats?type=levels&limit=50`);
      setStats(response.data);
    } catch (error: any) {
      console.error('Load stats error:', error);
      toast.error('İstatistikler yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="İstatistikler yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  if (!stats || stats.length === 0) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h3 className="text-xl font-semibold mb-2">İstatistik Bulunamadı</h3>
          <p className="text-gray-400">Henüz level verisi yok</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Level Sıralaması (Top {stats.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {stats.map((user: any, index: number) => (
              <div
                key={user.userId}
                className="p-4 rounded-lg bg-white/5 border border-white/10 flex items-center gap-4"
              >
                <div className="text-2xl font-bold text-gray-400 w-8 text-center">
                  #{index + 1}
                </div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                  {user.username?.[0] || '?'}
                </div>
                <div className="flex-1">
                  <div className="font-medium">{user.username || user.userId}</div>
                  <div className="text-xs text-gray-400">
                    Level: {user.messageLevel || 0} • XP: {user.messageXP || 0}
                  </div>
                </div>
                <div className="text-right text-sm">
                  <div className="text-green-400">{user.totalMessages || 0} mesaj</div>
                  <div className="text-blue-400">{user.totalVoice || 0}dk ses</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function UsersTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showActionModal, setShowActionModal] = useState(false);

  const searchUsers = async () => {
    if (!search.trim()) {
      toast.error('Lütfen bir kullanıcı adı girin');
      return;
    }

    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/members?search=${search}`);
      setUsers(response.data || []);
    } catch (error: any) {
      console.error('Search users error:', error);
      toast.error('Kullanıcılar aranamadı');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: 'ban' | 'kick' | 'timeout', reason: string) => {
    if (!selectedUser) return;

    try {
      if (action === 'ban') {
        await api.post(`/api/servers/${serverId}/members/${selectedUser.userId}/ban`, { reason });
        toast.success(`${selectedUser.username} banlandı`);
      } else if (action === 'kick') {
        await api.post(`/api/servers/${serverId}/members/${selectedUser.userId}/kick`, { reason });
        toast.success(`${selectedUser.username} kicklendi`);
      } else if (action === 'timeout') {
        await api.post(`/api/servers/${serverId}/members/${selectedUser.userId}/timeout`, { reason, duration: 60 });
        toast.success(`${selectedUser.username} timeout aldı`);
      }
      setShowActionModal(false);
      setSelectedUser(null);
    } catch (error: any) {
      console.error('Action error:', error);
      toast.error('İşlem başarısız');
    }
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <div className="flex gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchUsers()}
              placeholder="Kullanıcı adı ara..."
              className="bg-white/5 border-white/10"
            />
            <Button onClick={searchUsers} disabled={loading}>
              {loading ? '⏳' : '🔍'} Ara
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Users List */}
      {users.length > 0 && (
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle>Kullanıcılar ({users.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {users.map((user: any) => (
                <div
                  key={user.userId}
                  className="p-4 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    {user.avatar && (
                      <img src={user.avatar} alt="" className="w-10 h-10 rounded-full" />
                    )}
                    <div>
                      <div className="font-medium">{user.username}</div>
                      <div className="text-xs text-gray-400">ID: {user.userId}</div>
                    </div>
                  </div>
                  <Button
                    onClick={() => {
                      setSelectedUser(user);
                      setShowActionModal(true);
                    }}
                    size="sm"
                    variant="outline"
                    className="border-white/10"
                  >
                    ⚡ İşlemler
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Modal */}
      {showActionModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="bg-midnight-dark border-white/10 w-full max-w-md">
            <CardHeader>
              <CardTitle>İşlem Seç - {selectedUser.username}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={() => handleAction('ban', 'Web panel üzerinden ban')}
                className="w-full bg-red-500 hover:bg-red-600"
              >
                🚫 Ban
              </Button>
              <Button
                onClick={() => handleAction('kick', 'Web panel üzerinden kick')}
                className="w-full bg-orange-500 hover:bg-orange-600"
              >
                👢 Kick
              </Button>
              <Button
                onClick={() => handleAction('timeout', 'Web panel üzerinden timeout')}
                className="w-full bg-yellow-500 hover:bg-yellow-600"
              >
                ⏱️ Timeout (1 dakika)
              </Button>
              <Button
                onClick={() => {
                  setShowActionModal(false);
                  setSelectedUser(null);
                }}
                variant="outline"
                className="w-full border-white/10"
              >
                ❌ İptal
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function BansTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [bans, setBans] = useState<any[]>([]);

  useEffect(() => {
    loadBans();
  }, [serverId]);

  const loadBans = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/bans`);
      setBans(response.data || []);
    } catch (error: any) {
      console.error('Load bans error:', error);
      toast.error('Ban listesi yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const handleUnban = async (userId: string, username: string) => {
    if (!confirm(`${username} kullanıcısının banını kaldırmak istediğinize emin misiniz?`)) {
      return;
    }

    try {
      await api.delete(`/api/servers/${serverId}/bans/${userId}`);
      toast.success(`${username} banı kaldırıldı`);
      loadBans();
    } catch (error: any) {
      console.error('Unban error:', error);
      toast.error('Ban kaldırma başarısız');
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Ban listesi yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Ban className="w-5 h-5" />
            Banlı Kullanıcılar ({bans.length})
          </span>
          <Button onClick={loadBans} size="sm" variant="outline" className="border-white/10">
            🔄 Yenile
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {bans.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Ban className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Banlı kullanıcı yok</p>
          </div>
        ) : (
          <div className="space-y-3">
            {bans.map((ban: any) => (
              <div
                key={ban.user?.id || ban.userId}
                className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white font-bold">
                    {ban.user?.username?.[0] || '?'}
                  </div>
                  <div>
                    <div className="font-medium">{ban.user?.username || ban.user?.tag || 'Bilinmeyen'}</div>
                    <div className="text-xs text-gray-400">
                      Sebep: {ban.reason || 'Belirtilmemiş'}
                    </div>
                  </div>
                </div>
                <Button
                  onClick={() => handleUnban(ban.user?.id || ban.userId, ban.user?.username || 'Kullanıcı')}
                  size="sm"
                  variant="outline"
                  className="border-green-500/30 text-green-400 hover:bg-green-500/20"
                >
                  ✅ Banı Kaldır
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DeletedMessagesTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadMessages();
  }, [serverId]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/deleted-messages?limit=100`);
      setMessages(response.data || []);
    } catch (error: any) {
      console.error('Load deleted messages error:', error);
      toast.error('Silinen mesajlar yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const filteredMessages = messages.filter(msg =>
    !search || 
    msg.content?.toLowerCase().includes(search.toLowerCase()) ||
    msg.authorId?.includes(search) ||
    msg.authorTag?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Silinen mesajlar yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Kullanıcı veya mesaj içeriği ara..."
              className="pl-10 bg-white/5 border-white/10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Messages List */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              Silinen Mesajlar ({filteredMessages.length})
            </span>
            <Button onClick={loadMessages} size="sm" variant="outline" className="border-white/10">
              🔄 Yenile
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredMessages.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Trash2 className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Silinen mesaj bulunamadı</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMessages.map((msg: any) => (
                <div
                  key={msg._id}
                  className="p-4 rounded-lg bg-red-500/5 border border-red-500/20"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                      {msg.authorTag?.[0] || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">{msg.authorTag || 'Bilinmeyen'}</span>
                        <span className="text-xs text-gray-500">
                          {msg.deletedAt && new Date(msg.deletedAt).toLocaleString('tr-TR')}
                        </span>
                      </div>
                      <div className="text-sm text-gray-300 bg-black/20 p-2 rounded">
                        {msg.content || '<boş mesaj>'}
                      </div>
                      {msg.channelId && (
                        <div className="text-xs text-gray-500 mt-2">
                          Kanal ID: <code>{msg.channelId}</code>
                        </div>
                      )}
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

function EconomyTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [economy, setEconomy] = useState<any[]>([]);

  useEffect(() => {
    loadEconomy();
  }, [serverId]);

  const loadEconomy = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/stats?type=economy&limit=50`);
      setEconomy(response.data || []);
    } catch (error: any) {
      console.error('Load economy error:', error);
      toast.error('Ekonomi verileri yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Ekonomi verileri yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  if (economy.length === 0) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <DollarSign className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h3 className="text-xl font-semibold mb-2">Ekonomi Verisi Yok</h3>
          <p className="text-gray-400">Henüz ekonomi sistemi kullanılmamış</p>
        </CardContent>
      </Card>
    );
  }

  const totalWealth = economy.reduce((sum, user) => sum + (user.money || 0), 0);

  return (
    <div className="space-y-4">
      {/* Stats Card */}
      <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/30">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-400">{economy.length}</div>
              <div className="text-sm text-gray-400">Toplam Kullanıcı</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400">
                {totalWealth.toLocaleString('tr-TR')}₺
              </div>
              <div className="text-sm text-gray-400">Toplam Para</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-400">
                {economy[0]?.money?.toLocaleString('tr-TR') || 0}₺
              </div>
              <div className="text-sm text-gray-400">En Zengin</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Leaderboard */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Zenginler Sıralaması (Top {economy.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {economy.map((user: any, index: number) => {
              const medals = ['🥇', '🥈', '🥉'];
              return (
                <div
                  key={user.userId}
                  className="p-4 rounded-lg bg-white/5 border border-white/10 flex items-center gap-4"
                >
                  <div className="text-2xl font-bold w-8 text-center">
                    {medals[index] || `#${index + 1}`}
                  </div>
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center text-white font-bold">
                    {user.username?.[0] || '?'}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{user.username || user.userId}</div>
                    <div className="text-xs text-gray-400">
                      Level: {user.level || 0} • XP: {user.xp || 0}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-green-400">
                      {user.money?.toLocaleString('tr-TR') || 0}₺
                    </div>
                    <div className="text-xs text-gray-400">
                      Cookies: {user.cookies || 0} • Hearts: {user.hearts || 0}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SettingsTab({ serverId }: { serverId: string }) {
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
        api.get(`/api/servers/${serverId}/settings`),
        api.get(`/api/servers/${serverId}/channels`),
        api.get(`/api/servers/${serverId}/roles`),
      ]);
      setSettings(settingsRes.data);
      setChannels(channelsRes.data || []);
      setRoles(rolesRes.data || []);
    } catch (error: any) {
      console.error('Load settings error:', error);
      toast.error('Ayarlar yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await api.put(`/api/servers/${serverId}/settings`, settings);
      toast.success('Ayarlar kaydedildi!');
    } catch (error: any) {
      console.error('Save settings error:', error);
      toast.error('Ayarlar kaydedilemedi');
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = (key: string, value: any) => {
    setSettings((prev: any) => ({ ...prev, [key]: value }));
  };

  const toggleSystem = (key: string) => {
    updateSetting(key, !settings?.[key]);
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Ayarlar yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  if (!settings) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center text-gray-400">
          Ayarlar yüklenemedi
        </CardContent>
      </Card>
    );
  }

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

      {/* GENEL AYARLAR */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle>⚙️ Genel Ayarlar</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Prefix */}
          <div>
            <label className="block text-sm font-medium mb-2">Bot Prefix</label>
            <Input
              value={settings.prefix || '.'}
              onChange={(e) => updateSetting('prefix', e.target.value)}
              placeholder="."
              className="bg-white/5 border-white/10 max-w-xs"
            />
            <p className="text-xs text-gray-400 mt-1">Komutları çalıştırmak için kullanılacak prefix</p>
          </div>

          {/* Server Tag */}
          <div>
            <label className="block text-sm font-medium mb-2">Sunucu Tag</label>
            <Input
              value={settings.serverTag || ''}
              onChange={(e) => updateSetting('serverTag', e.target.value)}
              placeholder="TAG"
              className="bg-white/5 border-white/10 max-w-xs"
            />
            <p className="text-xs text-gray-400 mt-1">Sunucu tag sistemi için kullanılacak tag</p>
          </div>

          {/* Kelime Türetme Kanalı */}
          <div>
            <label className="block text-sm font-medium mb-2">📝 Kelime Türetme Kanalı</label>
            <select
              value={settings.wordGameChannel || ''}
              onChange={(e) => updateSetting('wordGameChannel', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
            >
              <option value="">Seçilmedi</option>
              {channels.filter(c => c.type === 0).map(c => (
                <option key={c.id} value={c.id}>#{c.name}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* SİSTEM AÇMA/KAPATMA */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle>🎚️ Sistem Yönetimi</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Toggle
              label="Tag Sistemi"
              description="Sunucu tag sistemini etkinleştir"
              checked={settings.tagSystemEnabled || false}
              onChange={() => toggleSystem('tagSystemEnabled')}
            />
            <Toggle
              label="Spotify Eşleşme"
              description="Spotify dinleyen kullanıcıları eşleştir"
              checked={settings.spotifyMatchEnabled || false}
              onChange={() => toggleSystem('spotifyMatchEnabled')}
            />
            <Toggle
              label="Otorol Sistemi"
              description="Yeni üyelere otomatik rol ver"
              checked={settings.autoRoleEnabled || false}
              onChange={() => toggleSystem('autoRoleEnabled')}
            />
            <Toggle
              label="Level Sistemi"
              description="Mesaj/ses XP ve level sistemi"
              checked={settings.levelSystemEnabled || false}
              onChange={() => toggleSystem('levelSystemEnabled')}
            />
            <Toggle
              label="Davet Sistemi"
              description="Davet takip sistemini etkinleştir"
              checked={settings.inviteSystemEnabled || false}
              onChange={() => toggleSystem('inviteSystemEnabled')}
            />
            <Toggle
              label="İstatistik Sistemi"
              description="Kullanıcı istatistiklerini kaydet"
              checked={settings.statsSystemEnabled || false}
              onChange={() => toggleSystem('statsSystemEnabled')}
            />
          </div>
        </CardContent>
      </Card>

      {/* KAYIT SİSTEMİ */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle>📝 Kayıt Sistemi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Kayıt Formatı */}
          <div>
            <label className="block text-sm font-medium mb-2">Kayıt Formatı</label>
            <select
              value={settings.registerFormat || 'name-age'}
              onChange={(e) => updateSetting('registerFormat', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
            >
              <option value="name-age">İsim Yaş</option>
              <option value="tag-name-age">Tag İsim Yaş</option>
              <option value="name-only">Sadece İsim</option>
              <option value="tag-name">Tag İsim</option>
              <option value="none">Format Yok</option>
            </select>
          </div>

          {/* Kayıt Modu */}
          <div>
            <label className="block text-sm font-medium mb-2">Kayıt Modu</label>
            <select
              value={settings.registerMode || 'gender'}
              onChange={(e) => updateSetting('registerMode', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
            >
              <option value="gender">Cinsiyet (Erkek/Kız)</option>
              <option value="single">Tek Rol</option>
            </select>
          </div>

          {/* Roller */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">👦 Erkek Rolü</label>
              <select
                value={settings.maleRole || ''}
                onChange={(e) => updateSetting('maleRole', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
              >
                <option value="">Seçilmedi</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">👧 Kadın Rolü</label>
              <select
                value={settings.femaleRole || ''}
                onChange={(e) => updateSetting('femaleRole', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
              >
                <option value="">Seçilmedi</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">⭐ VIP Rolü</label>
              <select
                value={settings.vipRole || ''}
                onChange={(e) => updateSetting('vipRole', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
              >
                <option value="">Seçilmedi</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">❓ Kayıtsız Rolü</label>
              <select
                value={settings.unregisteredRole || ''}
                onChange={(e) => updateSetting('unregisteredRole', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
              >
                <option value="">Seçilmedi</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">📸 Photo Rolü</label>
              <select
                value={settings.photoRole || ''}
                onChange={(e) => updateSetting('photoRole', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
              >
                <option value="">Seçilmedi</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">👮 Staff Rolü</label>
              <select
                value={settings.staffRole || ''}
                onChange={(e) => updateSetting('staffRole', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
              >
                <option value="">Seçilmedi</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">📺 Streamer Rolü</label>
              <select
                value={settings.streamerRole || ''}
                onChange={(e) => updateSetting('streamerRole', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
              >
                <option value="">Seçilmedi</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* LOG SİSTEMİ */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle>📋 Log Sistemi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Toggle
            label="Log Sistemini Etkinleştir"
            description="Tüm log kayıtlarını tut"
            checked={settings.logSystemEnabled || false}
            onChange={() => toggleSystem('logSystemEnabled')}
          />

          {settings.logSystemEnabled && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/10">
              <div>
                <label className="block text-sm font-medium mb-2">📝 Genel Log Kanalı</label>
                <select
                  value={settings.generalLogChannel || ''}
                  onChange={(e) => updateSetting('generalLogChannel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
                >
                  <option value="">Seçilmedi</option>
                  {channels.filter(c => c.type === 0).map(c => (
                    <option key={c.id} value={c.id}>#{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">💬 Komut Log Kanalı</label>
                <select
                  value={settings.commandLogChannel || ''}
                  onChange={(e) => updateSetting('commandLogChannel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
                >
                  <option value="">Seçilmedi</option>
                  {channels.filter(c => c.type === 0).map(c => (
                    <option key={c.id} value={c.id}>#{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">🚪 Join/Leave Log Kanalı</label>
                <select
                  value={settings.joinLeaveLogChannel || ''}
                  onChange={(e) => updateSetting('joinLeaveLogChannel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
                >
                  <option value="">Seçilmedi</option>
                  {channels.filter(c => c.type === 0).map(c => (
                    <option key={c.id} value={c.id}>#{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">💬 Mesaj Log Kanalı</label>
                <select
                  value={settings.messageLogChannel || ''}
                  onChange={(e) => updateSetting('messageLogChannel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
                >
                  <option value="">Seçilmedi</option>
                  {channels.filter(c => c.type === 0).map(c => (
                    <option key={c.id} value={c.id}>#{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">🎤 Ses Log Kanalı</label>
                <select
                  value={settings.voiceLogChannel || ''}
                  onChange={(e) => updateSetting('voiceLogChannel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
                >
                  <option value="">Seçilmedi</option>
                  {channels.filter(c => c.type === 0).map(c => (
                    <option key={c.id} value={c.id}>#{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">🔨 Kick/Ban Log Kanalı</label>
                <select
                  value={settings.kickBanLogChannel || ''}
                  onChange={(e) => updateSetting('kickBanLogChannel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
                >
                  <option value="">Seçilmedi</option>
                  {channels.filter(c => c.type === 0).map(c => (
                    <option key={c.id} value={c.id}>#{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">🎭 Rol Log Kanalı</label>
                <select
                  value={settings.roleLogChannel || ''}
                  onChange={(e) => updateSetting('roleLogChannel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
                >
                  <option value="">Seçilmedi</option>
                  {channels.filter(c => c.type === 0).map(c => (
                    <option key={c.id} value={c.id}>#{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">📺 Kanal Log Kanalı</label>
                <select
                  value={settings.channelLogChannel || ''}
                  onChange={(e) => updateSetting('channelLogChannel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
                >
                  <option value="">Seçilmedi</option>
                  {channels.filter(c => c.type === 0).map(c => (
                    <option key={c.id} value={c.id}>#{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">👮 Moderasyon Log Kanalı</label>
                <select
                  value={settings.moderationLogChannel || ''}
                  onChange={(e) => updateSetting('moderationLogChannel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
                >
                  <option value="">Seçilmedi</option>
                  {channels.filter(c => c.type === 0).map(c => (
                    <option key={c.id} value={c.id}>#{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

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
      <div>
        <div className="font-medium group-hover:text-blue-400 transition-colors">
          {label}
        </div>
        {description && (
          <div className="text-sm text-gray-400 mt-1">{description}</div>
        )}
      </div>
      <button
        type="button"
        onClick={onChange}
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


/* ========== COMMAND PANEL TAB ========== */
function CommandPanelTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [commands, setCommands] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  useEffect(() => {
    loadCommands();
  }, [serverId]);

  const loadCommands = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/command-settings`);
      setCommands(response.data || []);
    } catch (error: any) {
      console.error('Load commands error:', error);
      toast.error('Komutlar yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const toggleCommand = async (commandName: string, currentState: boolean) => {
    try {
      await api.put(`/api/servers/${serverId}/command-settings/${commandName}`, {
        enabled: !currentState,
      });
      toast.success(`${commandName} ${!currentState ? 'aktif' : 'pasif'} edildi`);
      loadCommands();
    } catch (error: any) {
      console.error('Toggle command error:', error);
      toast.error('Komut durumu değiştirilemedi');
    }
  };

  const filteredCommands = commands.filter((cmd: any) => {
    const matchesSearch = !search || cmd.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || cmd.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(commands.map((cmd: any) => cmd.category)));

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Komutlar yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Komut ara..."
                className="bg-white/5 border-white/10"
              />
            </div>
            <div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10"
              >
                <option value="all">Tüm Kategoriler</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Commands List */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle>🔧 Komut Yönetimi ({filteredCommands.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredCommands.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Komut bulunamadı</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCommands.map((cmd: any) => (
                <div
                  key={cmd.name}
                  className="p-4 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">.{cmd.name}</span>
                      <span className="px-2 py-0.5 rounded text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30">
                        {cmd.category}
                      </span>
                    </div>
                    <div className="text-sm text-gray-400">
                      {cmd.description || 'Açıklama yok'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleCommand(cmd.name, cmd.enabled !== false)}
                      className={`relative w-14 h-7 rounded-full transition-colors ${
                        cmd.enabled !== false ? 'bg-green-500' : 'bg-gray-600'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-6 h-6 rounded-full bg-white transition-transform ${
                          cmd.enabled !== false ? 'translate-x-7' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                    <Button size="sm" variant="outline" className="border-white/10">
                      ⚙️
                    </Button>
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

/* ========== VOICE MANAGEMENT TAB ========== */
function VoiceManagementTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [voiceStats, setVoiceStats] = useState<any>(null);

  useEffect(() => {
    loadVoiceStats();
  }, [serverId]);

  const loadVoiceStats = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/voice/stats`);
      setVoiceStats(response.data);
    } catch (error: any) {
      console.error('Load voice stats error:', error);
      toast.error('Ses kanalı bilgileri yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const moveUser = async (userId: string, channelId: string) => {
    try {
      await api.post(`/api/servers/${serverId}/voice/move`, { userId, channelId });
      toast.success('Kullanıcı taşındı');
      loadVoiceStats();
    } catch (error: any) {
      console.error('Move user error:', error);
      toast.error('Kullanıcı taşınamadı');
    }
  };

  const disconnectUser = async (userId: string) => {
    try {
      await api.post(`/api/servers/${serverId}/voice/disconnect`, { userId });
      toast.success('Kullanıcı atıldı');
      loadVoiceStats();
    } catch (error: any) {
      console.error('Disconnect user error:', error);
      toast.error('Kullanıcı atılamadı');
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Ses kanalları yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-6">
            <div className="text-3xl font-bold">{voiceStats?.activeChannels || 0}</div>
            <div className="text-sm text-gray-400">Aktif Kanal</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-6">
            <div className="text-3xl font-bold">{voiceStats?.totalMembers || 0}</div>
            <div className="text-sm text-gray-400">Ses Kanalındaki Üyeler</div>
          </CardContent>
        </Card>
      </div>

      {/* Voice Channels */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🎤 Ses Kanalları
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!voiceStats?.channels || voiceStats.channels.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Aktif ses kanalı yok</p>
            </div>
          ) : (
            <div className="space-y-3">
              {voiceStats.channels.map((channel: any) => (
                <div
                  key={channel.id}
                  className="p-4 rounded-lg bg-white/5 border border-white/10"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">🔊 {channel.name}</div>
                      <div className="text-sm text-gray-400">
                        {channel.members} üye
                        {channel.limit > 0 && ` / ${channel.limit} limit`}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" className="border-white/10">
                      Yönet
                    </Button>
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

/* ========== ACTIONS TAB ========== */
function ActionsTab({ serverId }: { serverId: string }) {
  const [loading, setLoading] = useState(true);
  const [actions, setActions] = useState<any[]>([]);

  useEffect(() => {
    loadActions();
  }, [serverId]);

  const loadActions = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/actions`);
      setActions(response.data || []);
    } catch (error: any) {
      console.error('Load actions error:', error);
      toast.error('Actions yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const toggleAction = async (actionId: string, currentState: boolean) => {
    try {
      const action = actions.find((a) => a.id === actionId);
      await api.put(`/api/servers/${serverId}/actions/${actionId}`, {
        ...action,
        enabled: !currentState,
      });
      toast.success(`Action ${!currentState ? 'aktif' : 'pasif'} edildi`);
      loadActions();
    } catch (error: any) {
      console.error('Toggle action error:', error);
      toast.error('Action durumu değiştirilemedi');
    }
  };

  const deleteAction = async (actionId: string) => {
    if (!confirm('Bu action\'ı silmek istediğinizden emin misiniz?')) return;

    try {
      await api.delete(`/api/servers/${serverId}/actions/${actionId}`);
      toast.success('Action silindi');
      loadActions();
    } catch (error: any) {
      console.error('Delete action error:', error);
      toast.error('Action silinemedi');
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-12 text-center">
          <LoadingSpinner size="lg" text="Actions yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  const actionTypes: Record<string, { icon: string; label: string; color: string }> = {
    autorole: { icon: '🎭', label: 'Otorol', color: 'text-blue-400' },
    welcome: { icon: '👋', label: 'Karşılama', color: 'text-green-400' },
    leave: { icon: '👋', label: 'Ayrılma', color: 'text-red-400' },
    autoresponse: { icon: '🤖', label: 'Oto Cevap', color: 'text-purple-400' },
    levelup: { icon: '⬆️', label: 'Level Up', color: 'text-yellow-400' },
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold">⚡ Actions Yönetimi</h3>
            <p className="text-sm text-gray-400">Otomatik eylemler ve tetikleyiciler</p>
          </div>
          <Button size="sm" className="bg-gradient-to-r from-blue-500 to-purple-500">
            ➕ Yeni Action
          </Button>
        </CardContent>
      </Card>

      {/* Actions List */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle>Aktif Actions ({actions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {actions.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Henüz action oluşturulmamış</p>
            </div>
          ) : (
            <div className="space-y-3">
              {actions.map((action: any) => {
                const typeInfo = actionTypes[action.type] || {
                  icon: '⚡',
                  label: action.type,
                  color: 'text-gray-400',
                };

                return (
                  <div
                    key={action.id}
                    className="p-4 rounded-lg bg-white/5 border border-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="text-2xl">{typeInfo.icon}</div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">{action.name}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-xs ${typeInfo.color} bg-white/5 border border-white/10`}
                            >
                              {typeInfo.label}
                            </span>
                          </div>
                          <div className="text-sm text-gray-400">
                            {action.config?.message || action.config?.roleId || 'Yapılandırılmış'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleAction(action.id, action.enabled !== false)}
                          className={`relative w-14 h-7 rounded-full transition-colors ${
                            action.enabled !== false ? 'bg-green-500' : 'bg-gray-600'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 w-6 h-6 rounded-full bg-white transition-transform ${
                              action.enabled !== false ? 'translate-x-7' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-white/10"
                          onClick={() => deleteAction(action.id)}
                        >
                          🗑️
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
