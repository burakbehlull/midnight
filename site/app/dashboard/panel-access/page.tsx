'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, Users, Trash2, UserPlus, Search, 
  RefreshCw, ChevronDown, ChevronUp, ArrowLeft 
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import toast from 'react-hot-toast';

interface GuildPanelAccess {
  guildId: string;
  guildName: string;
  guildIcon: string | null;
  memberCount: number;
  modPanelUsers: string[];
  guardPanelUsers: string[];
}

export default function PanelAccessManagementPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [guilds, setGuilds] = useState<GuildPanelAccess[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedGuilds, setExpandedGuilds] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Admin kontrolü - gerekirse ekleyin
    loadPanelAccess();
  }, []);

  const loadPanelAccess = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin-management/panel-access', {
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to load');
      
      const data = await response.json();
      setGuilds(data.guilds || []);
    } catch (error) {
      console.error('Load error:', error);
      toast.error('Panel erişim listesi yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const toggleGuild = (guildId: string) => {
    const newExpanded = new Set(expandedGuilds);
    if (newExpanded.has(guildId)) {
      newExpanded.delete(guildId);
    } else {
      newExpanded.add(guildId);
    }
    setExpandedGuilds(newExpanded);
  };

  const handleAddUser = async (guildId: string, panelType: 'mod' | 'guard') => {
    const userId = prompt(`${panelType === 'mod' ? 'Mod' : 'Guard'} Panel'e eklenecek kullanıcı ID'si:`);
    
    if (!userId) return;
    
    if (!/^\d{17,20}$/.test(userId.trim())) {
      toast.error('Geçersiz kullanıcı ID\'si!');
      return;
    }

    try {
      const response = await fetch(
        `/api/admin-management/panel-access/${guildId}/${panelType}/add`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({ userId: userId.trim() })
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed');
      }

      toast.success('Kullanıcı eklendi!');
      await loadPanelAccess();
    } catch (error: any) {
      console.error('Add error:', error);
      toast.error(error.message || 'Kullanıcı eklenemedi');
    }
  };

  const handleRemoveUser = async (
    guildId: string, 
    panelType: 'mod' | 'guard', 
    userId: string
  ) => {
    if (!confirm(`Bu kullanıcıyı ${panelType === 'mod' ? 'Mod' : 'Guard'} Panel'den çıkarmak istediğinize emin misiniz?`)) {
      return;
    }

    try {
      const response = await fetch(
        `/api/admin-management/panel-access/${guildId}/${panelType}/remove`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({ userId })
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed');
      }

      toast.success('Kullanıcı çıkarıldı!');
      await loadPanelAccess();
    } catch (error: any) {
      console.error('Remove error:', error);
      toast.error(error.message || 'Kullanıcı çıkarılamadı');
    }
  };

  const filteredGuilds = guilds.filter(guild =>
    guild.guildName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    guild.guildId.includes(searchTerm)
  );

  const guildsWithAccess = filteredGuilds.filter(
    g => g.modPanelUsers.length > 0 || g.guardPanelUsers.length > 0
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[600px]">
        <LoadingSpinner size="lg" text="Panel erişim listesi yükleniyor..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-500/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  onClick={() => router.push('/dashboard')}
                  variant="outline"
                  size="sm"
                  className="border-white/10"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Geri
                </Button>
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                  <Shield className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold">Panel Erişim Yönetimi</h1>
                  <p className="text-gray-400">Tüm sunucuların panel erişim listelerini yönetin</p>
                </div>
              </div>
              <Button
                onClick={loadPanelAccess}
                variant="outline"
                className="border-purple-500/30 hover:bg-purple-500/20"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Yenile
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Toplam Sunucu</p>
                <p className="text-2xl font-bold">{guilds.length}</p>
              </div>
              <Shield className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Erişim Verilen</p>
                <p className="text-2xl font-bold">{guildsWithAccess.length}</p>
              </div>
              <Users className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Toplam İzinli</p>
                <p className="text-2xl font-bold">
                  {guilds.reduce((sum, g) => sum + g.modPanelUsers.length + g.guardPanelUsers.length, 0)}
                </p>
              </div>
              <UserPlus className="w-8 h-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Sunucu ara (isim veya ID)..."
              className="pl-10 bg-white/5 border-white/10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Guild List */}
      <div className="space-y-3">
        {filteredGuilds.length === 0 ? (
          <Card className="bg-white/5 border-white/10">
            <CardContent className="p-12 text-center">
              <Shield className="w-16 h-16 mx-auto mb-4 text-gray-400 opacity-50" />
              <p className="text-gray-400">
                {searchTerm ? 'Sunucu bulunamadı' : 'Henüz sunucu yok'}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredGuilds.map((guild) => (
            <GuildCard
              key={guild.guildId}
              guild={guild}
              isExpanded={expandedGuilds.has(guild.guildId)}
              onToggle={() => toggleGuild(guild.guildId)}
              onAddUser={handleAddUser}
              onRemoveUser={handleRemoveUser}
            />
          ))
        )}
      </div>
    </div>
  );
}

function GuildCard({ 
  guild, 
  isExpanded, 
  onToggle, 
  onAddUser, 
  onRemoveUser 
}: {
  guild: GuildPanelAccess;
  isExpanded: boolean;
  onToggle: () => void;
  onAddUser: (guildId: string, panelType: 'mod' | 'guard') => void;
  onRemoveUser: (guildId: string, panelType: 'mod' | 'guard', userId: string) => void;
}) {
  const hasAccess = guild.modPanelUsers.length > 0 || guild.guardPanelUsers.length > 0;

  return (
    <Card className={`bg-white/5 border-white/10 hover:border-white/20 transition-all ${
      hasAccess ? 'border-l-4 border-l-purple-500' : ''
    }`}>
      <CardContent className="p-0">
        {/* Header */}
        <div
          onClick={onToggle}
          className="p-4 cursor-pointer hover:bg-white/5 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-4 flex-1">
            {guild.guildIcon ? (
              <img
                src={guild.guildIcon}
                alt={guild.guildName}
                className="w-12 h-12 rounded-full"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
            )}
            <div className="flex-1">
              <h3 className="font-semibold">{guild.guildName}</h3>
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <span>👥 {guild.memberCount} üye</span>
                <span>🔑 Mod: {guild.modPanelUsers.length}</span>
                <span>🛡️ Guard: {guild.guardPanelUsers.length}</span>
              </div>
            </div>
          </div>
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </div>

        {/* Expanded Content */}
        {isExpanded && (
          <div className="border-t border-white/10 p-4 space-y-4 bg-black/20">
            {/* Mod Panel */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm text-purple-400 flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Mod Bot Panel Erişimi
                </h4>
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddUser(guild.guildId, 'mod');
                  }}
                  size="sm"
                  className="bg-purple-500 hover:bg-purple-600"
                >
                  <UserPlus className="w-4 h-4 mr-1" />
                  Ekle
                </Button>
              </div>
              {guild.modPanelUsers.length === 0 ? (
                <p className="text-sm text-gray-500 italic">Henüz izinli kullanıcı yok</p>
              ) : (
                <div className="space-y-2">
                  {guild.modPanelUsers.map((userId) => (
                    <div
                      key={userId}
                      className="flex items-center justify-between p-3 rounded-lg bg-purple-500/10 border border-purple-500/20"
                    >
                      <span className="text-sm font-mono">{userId}</span>
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveUser(guild.guildId, 'mod', userId);
                        }}
                        size="sm"
                        variant="outline"
                        className="border-red-500/30 hover:bg-red-500/20"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Guard Panel */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm text-pink-400 flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Guard Bot Panel Erişimi
                </h4>
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddUser(guild.guildId, 'guard');
                  }}
                  size="sm"
                  className="bg-pink-500 hover:bg-pink-600"
                >
                  <UserPlus className="w-4 h-4 mr-1" />
                  Ekle
                </Button>
              </div>
              {guild.guardPanelUsers.length === 0 ? (
                <p className="text-sm text-gray-500 italic">Henüz izinli kullanıcı yok</p>
              ) : (
                <div className="space-y-2">
                  {guild.guardPanelUsers.map((userId) => (
                    <div
                      key={userId}
                      className="flex items-center justify-between p-3 rounded-lg bg-pink-500/10 border border-pink-500/20"
                    >
                      <span className="text-sm font-mono">{userId}</span>
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveUser(guild.guildId, 'guard', userId);
                        }}
                        size="sm"
                        variant="outline"
                        className="border-red-500/30 hover:bg-red-500/20"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
