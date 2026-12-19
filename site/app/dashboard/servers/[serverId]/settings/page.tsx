'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Save, Settings as SettingsIcon, Users, Trash2, UserPlus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

export default function ServerSettingsPage() {
  const params = useParams();
  const serverId = params.serverId as string;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadSettings();
  }, [serverId]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/settings`);
      setSettings(response.data);
    } catch (error) {
      console.error('Load settings error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage(null);
      await api.put(`/api/servers/${serverId}/settings`, settings);
      setMessage({ type: 'success', text: 'Ayarlar başarıyla kaydedildi!' });
    } catch (error: any) {
      console.error('Save settings error:', error);
      setMessage({ type: 'error', text: 'Ayarlar kaydedilemedi.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" text="Ayarlar yükleniyor..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SettingsIcon className="w-5 h-5" />
              Sunucu Ayarları
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Prefix Setting */}
            <div className="space-y-2">
              <Label htmlFor="prefix">Komut Öneki</Label>
              <Input
                id="prefix"
                value={settings?.prefix || '.'}
                onChange={(e) => setSettings({ ...settings, prefix: e.target.value })}
                placeholder="."
                className="bg-white/5 border-white/10"
              />
              <p className="text-sm text-gray-400">
                Botun komutları için kullanılacak önek (örn: .yardım)
              </p>
            </div>

            {/* Language Setting */}
            <div className="space-y-2">
              <Label htmlFor="language">Dil</Label>
              <select
                id="language"
                value={settings?.language || 'tr'}
                onChange={(e) => setSettings({ ...settings, language: e.target.value })}
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="tr">Türkçe</option>
                <option value="en">English</option>
              </select>
            </div>

            {/* Save Button */}
            <div className="pt-4 border-t border-white/10">
              {message && (
                <div
                  className={`mb-4 p-3 rounded-lg ${
                    message.type === 'success'
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                      : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}
                >
                  {message.text}
                </div>
              )}
              
              <Button
                onClick={handleSave}
                disabled={saving}
                className="w-full bg-blue-500 hover:bg-blue-600"
              >
                {saving ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span className="ml-2">Kaydediliyor...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Ayarları Kaydet
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Panel Access Management */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <PanelAccessCard serverId={serverId} />
      </motion.div>

      {/* Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/20">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-2">ℹ️ Bilgi</h3>
            <p className="text-sm text-gray-400">
              Ayarları değiştirdikten sonra botun komutları hemen etkilenecektir.
              Bazı ayarlar için botun yeniden başlatılması gerekmez.
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

/* ========== PANEL ACCESS CARD ========== */
function PanelAccessCard({ serverId }: { serverId: string }) {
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
      const response = await api.get(`/api/servers/${serverId}/settings/panel-access`);
      setAllowedUsers(response.data.panelAllowedUsers || []);
    } catch (error: any) {
      console.error('Load panel access error:', error);
      toast.error('Panel erişim bilgileri yüklenemedi');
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
      await api.post(`/api/servers/${serverId}/settings/panel-access/add`, { userId });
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
      await api.post(`/api/servers/${serverId}/settings/panel-access/remove`, { userId });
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
        <CardContent className="p-6 text-center">
          <LoadingSpinner size="md" text="Panel erişim bilgileri yükleniyor..." />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5" />
          Panel Erişim İzni
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-gray-400">
          Bu panele erişebilecek kullanıcıları yönetin. İzinli kullanıcılar panelin tüm özelliklerini kullanabilir, ancak panel erişim iznini sadece Owner ve Bot Owner yönetebilir.
        </p>

        {/* Add User Input */}
        <div className="flex gap-2">
          <Input
            value={newUserId}
            onChange={(e) => setNewUserId(e.target.value)}
            placeholder="Kullanıcı ID'si girin..."
            className="bg-white/5 border-white/10"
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

        {/* User List */}
        <div className="border-t border-white/10 pt-4">
          <div className="text-sm font-semibold mb-3 text-gray-300">
            İzinli Kullanıcılar ({allowedUsers.length})
          </div>
          
          {allowedUsers.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Henüz izin verilmiş kullanıcı yok</p>
            </div>
          ) : (
            <div className="space-y-2">
              {allowedUsers.map((userId) => (
                <div
                  key={userId}
                  className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-mono text-sm">{userId}</div>
                      <div className="text-xs text-gray-400">Kullanıcı ID</div>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleRemoveUser(userId)}
                    size="sm"
                    variant="outline"
                    className="border-red-500/30 hover:bg-red-500/20 hover:border-red-500/50"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
          <p className="text-xs text-blue-300">
            💡 <strong>Not:</strong> Sunucu owner'ı ve bot owner'ları her zaman panel erişimine sahiptir. Bu liste sadece ek yetkili kullanıcılar içindir.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
