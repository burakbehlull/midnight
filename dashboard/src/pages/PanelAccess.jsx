import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  Search, ChevronDown, ChevronUp, UserPlus, 
  Trash2, Shield, RefreshCw 
} from 'lucide-react';

const PanelAccess = () => {
  const [guilds, setGuilds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedGuilds, setExpandedGuilds] = useState(new Set());
  
  const { user } = useAuth();

  useEffect(() => {
    loadPanelAccess();
  }, []);

  const loadPanelAccess = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin-management/panel-access');
      setGuilds(response.guilds || []);
      setError('');
    } catch (err) {
      setError('Panel erişim listesi yüklenemedi: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleGuild = (guildId) => {
    const newExpanded = new Set(expandedGuilds);
    if (newExpanded.has(guildId)) {
      newExpanded.delete(guildId);
    } else {
      newExpanded.add(guildId);
    }
    setExpandedGuilds(newExpanded);
  };

  const handleAddUser = async (guildId, panelType) => {
    const userId = prompt(`${panelType === 'mod' ? 'Mod' : 'Guard'} Panel'e eklenecek kullanıcı ID'si:`);
    
    if (!userId) return;
    
    if (!/^\d{17,20}$/.test(userId.trim())) {
      alert('Geçersiz kullanıcı ID\'si!');
      return;
    }

    try {
      await api.post(`/admin-management/panel-access/${guildId}/${panelType}/add`, {
        userId: userId.trim()
      });
      loadPanelAccess();
      setError('');
    } catch (err) {
      setError('Kullanıcı eklenemedi: ' + err.message);
    }
  };

  const handleRemoveUser = async (guildId, panelType, userId) => {
    if (!confirm(`Bu kullanıcıyı ${panelType === 'mod' ? 'Mod' : 'Guard'} Panel'den çıkarmak istediğinize emin misiniz?`)) {
      return;
    }

    try {
      await api.post(`/admin-management/panel-access/${guildId}/${panelType}/remove`, {
        userId
      });
      loadPanelAccess();
      setError('');
    } catch (err) {
      setError('Kullanıcı çıkarılamadı: ' + err.message);
    }
  };

  const filteredGuilds = guilds.filter(guild =>
    guild.guildName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    guild.guildId.includes(searchTerm)
  );

  const guildsWithAccess = filteredGuilds.filter(
    g => g.modPanelUsers.length > 0 || g.guardPanelUsers.length > 0
  );

  const totalUsers = guilds.reduce(
    (sum, g) => sum + g.modPanelUsers.length + g.guardPanelUsers.length, 
    0
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Panel Erişim Yönetimi</h1>
              <p className="text-white/80">Mod & Guard Bot panel erişim listelerini yönetin</p>
            </div>
          </div>
          <button
            onClick={loadPanelAccess}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Yenile
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500 text-red-500 p-4 rounded-lg">
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gray-800 rounded-lg p-6 shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Toplam Sunucu</p>
              <p className="text-3xl font-bold text-white mt-1">{guilds.length}</p>
            </div>
            <Shield className="w-10 h-10 text-blue-400" />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Erişim Verilen</p>
              <p className="text-3xl font-bold text-white mt-1">{guildsWithAccess.length}</p>
            </div>
            <Shield className="w-10 h-10 text-green-400" />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Toplam İzinli Kullanıcı</p>
              <p className="text-3xl font-bold text-white mt-1">{totalUsers}</p>
            </div>
            <UserPlus className="w-10 h-10 text-purple-400" />
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-gray-800 rounded-lg p-4 shadow">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Sunucu ara (isim veya ID)..."
            className="w-full pl-10 pr-4 py-2 bg-gray-700 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>

      {/* Guild List */}
      <div className="space-y-3">
        {filteredGuilds.length === 0 ? (
          <div className="bg-gray-800 rounded-lg p-12 text-center shadow">
            <Shield className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400">
              {searchTerm ? 'Sunucu bulunamadı' : 'Henüz sunucu yok'}
            </p>
          </div>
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
};

const GuildCard = ({ guild, isExpanded, onToggle, onAddUser, onRemoveUser }) => {
  const hasAccess = guild.modPanelUsers.length > 0 || guild.guardPanelUsers.length > 0;

  return (
    <div className={`bg-gray-800 rounded-lg shadow overflow-hidden ${
      hasAccess ? 'border-l-4 border-purple-500' : ''
    }`}>
      {/* Header */}
      <div
        onClick={onToggle}
        className="p-4 cursor-pointer hover:bg-gray-700 transition-colors flex items-center justify-between"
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
            <h3 className="font-semibold text-white">{guild.guildName}</h3>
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
        <div className="border-t border-gray-700 p-4 space-y-4 bg-gray-900/50">
          {/* Mod Panel */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm text-purple-400 flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Mod Bot Panel Erişimi
              </h4>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddUser(guild.guildId, 'mod');
                }}
                className="flex items-center gap-1 px-3 py-1 bg-purple-500 hover:bg-purple-600 text-white text-sm rounded transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Ekle
              </button>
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
                    <span className="text-sm font-mono text-gray-300">{userId}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveUser(guild.guildId, 'mod', userId);
                      }}
                      className="p-1 text-red-400 hover:bg-red-500/20 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddUser(guild.guildId, 'guard');
                }}
                className="flex items-center gap-1 px-3 py-1 bg-pink-500 hover:bg-pink-600 text-white text-sm rounded transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Ekle
              </button>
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
                    <span className="text-sm font-mono text-gray-300">{userId}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveUser(guild.guildId, 'guard', userId);
                      }}
                      className="p-1 text-red-400 hover:bg-red-500/20 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PanelAccess;
