'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { DoorOpen, Save, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { api } from '@/lib/api';

export default function AutoRoomPage() {
  const params = useParams();
  const serverId = params.serverId as string;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadSettings();
    loadChannels();
  }, [serverId]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/autoroom`);
      setSettings(response.data);
    } catch (error) {
      console.error('Load autoroom settings error:', error);
      setSettings({ enabled: false, channels: [] });
    } finally {
      setLoading(false);
    }
  };

  const loadChannels = async () => {
    try {
      const response = await api.get(`/api/servers/${serverId}/channels`);
      setChannels(response.data.filter((ch: any) => ch.type === 'voice'));
    } catch (error) {
      console.error('Load channels error:', error);
    }
  };

  const handleToggle = async () => {
    try {
      setSaving(true);
      setMessage(null);
      const response = await api.patch(`/api/servers/${serverId}/autoroom/toggle`, {
        enabled: !settings.enabled,
      });
      setSettings(response.data);
      setMessage({
        type: 'success',
        text: `Otomatik Oda ${!settings.enabled ? 'aktif' : 'deaktif'} edildi!`,
      });
    } catch (error) {
      console.error('Toggle autoroom error:', error);
      setMessage({ type: 'error', text: 'Ayar değiştirilemedi.' });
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
              <DoorOpen className="w-5 h-5" />
              Otomatik Oda Sistemi
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Enable/Disable Toggle */}
            <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
              <div>
                <h3 className="font-semibold">Otomatik Oda Sistemi</h3>
                <p className="text-sm text-gray-400">
                  Kullanıcılar için otomatik sesli kanal oluşturma
                </p>
              </div>
              <Button
                onClick={handleToggle}
                disabled={saving}
                className={`${
                  settings?.enabled
                    ? 'bg-green-500 hover:bg-green-600'
                    : 'bg-gray-500 hover:bg-gray-600'
                }`}
              >
                {saving ? (
                  <LoadingSpinner size="sm" />
                ) : settings?.enabled ? (
                  'Aktif'
                ) : (
                  'Deaktif'
                )}
              </Button>
            </div>

            {message && (
              <div
                className={`p-3 rounded-lg ${
                  message.type === 'success'
                    ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                    : 'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}
              >
                {message.text}
              </div>
            )}

            {/* Channel Selection */}
            {settings?.enabled && (
              <div className="space-y-4">
                <Label>Ana Ses Kanalı</Label>
                <select
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={settings?.parentChannel || ''}
                  onChange={(e) => setSettings({ ...settings, parentChannel: e.target.value })}
                >
                  <option value="">Kanal Seçin</option>
                  {channels.map((channel) => (
                    <option key={channel.id} value={channel.id}>
                      🔊 {channel.name}
                    </option>
                  ))}
                </select>
                <p className="text-sm text-gray-400">
                  Kullanıcılar bu kanala katıldığında otomatik olarak yeni bir oda oluşturulacak
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/20">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-2">ℹ️ Nasıl Çalışır?</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>• Kullanıcı ana kanala katıldığında otomatik olarak özel bir oda oluşturulur</li>
              <li>• Oda sahibi kanalın tüm ayarlarını yönetebilir</li>
              <li>• Oda boşaldığında otomatik olarak silinir</li>
              <li>• Her kullanıcı için ayrı bir oda oluşturulur</li>
            </ul>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
