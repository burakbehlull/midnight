'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Save, Settings as SettingsIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { api } from '@/lib/api';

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
