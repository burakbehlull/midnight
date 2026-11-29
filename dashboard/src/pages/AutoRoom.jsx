import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api } from '../api/client';

function Toggle({ label, description, checked, onChange, disabled }) {
  return (
    <label className={`flex items-center justify-between gap-4 py-2 ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {description && <span className="block text-xs text-gray-500">{description}</span>}
      </span>
      <button
        type="button"
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        className={`relative w-12 h-6 rounded-full transition-colors flex-shrink-0 ${
          checked ? 'bg-midnight-purple' : 'bg-midnight-light'
        }`}
      >
        <span
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  );
}

export default function AutoRoom() {
  const [guilds, setGuilds] = useState([]);
  const [selectedGuildId, setSelectedGuildId] = useState('');
  const [settings, setSettings] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadGuilds();
  }, []);

  useEffect(() => {
    if (selectedGuildId) {
      loadSettings();
      loadCategories();
    }
  }, [selectedGuildId]);

  const loadGuilds = async () => {
    try {
      const response = await api.getGuilds();
      setGuilds(response.data);
      if (response.data.length > 0) {
        setSelectedGuildId(response.data[0].id);
      }
    } catch (error) {
      console.error('Sunucular yüklenemedi:', error);
      toast.error('Sunucular yüklenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await api.getAutoRoomSettings(selectedGuildId);
      setSettings(response.data || {
        enabled: false,
        categoryId: '',
        roomPrefix: '🏠'
      });
    } catch (error) {
      console.error('Ayarlar yüklenemedi:', error);
      // If settings don't exist, use defaults
      setSettings({
        enabled: false,
        categoryId: '',
        roomPrefix: '🏠'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await api.getGuildChannels(selectedGuildId);
      const categoryChannels = response.data.filter(ch => ch.type === 4); // Type 4 = Category
      setCategories(categoryChannels);
    } catch (error) {
      console.error('Kategoriler yüklenemedi:', error);
      setCategories([]);
    }
  };

  const handleSave = async () => {
    if (!selectedGuildId || !settings) return;

    try {
      setSaving(true);
      await api.updateAutoRoomSettings(selectedGuildId, settings);
      toast.success('Ayarlar başarıyla kaydedildi');
    } catch (error) {
      console.error('Ayarlar kaydedilemedi:', error);
      toast.error('Ayarlar kaydedilirken hata oluştu');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async () => {
    if (!selectedGuildId || !settings) return;

    try {
      setSaving(true);
      const response = await api.toggleAutoRoom(selectedGuildId);
      setSettings(prev => ({ ...prev, enabled: response.data.enabled }));
      toast.success(response.data.enabled ? 'Sistem aktif edildi' : 'Sistem devre dışı bırakıldı');
    } catch (error) {
      console.error('Toggle hatası:', error);
      toast.error('İşlem sırasında hata oluştu');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedGuildId) return;
    
    if (!confirm('Tüm otomatik oda ayarlarını silmek istediğinizden emin misiniz?')) {
      return;
    }

    try {
      setSaving(true);
      await api.deleteAutoRoomSettings(selectedGuildId);
      setSettings({
        enabled: false,
        categoryId: '',
        roomPrefix: '🏠'
      });
      toast.success('Ayarlar silindi');
    } catch (error) {
      console.error('Ayarlar silinemedi:', error);
      toast.error('Ayarlar silinirken hata oluştu');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !settings) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-midnight-purple mb-4"></div>
          <p className="text-gray-400">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-midnight-purple to-purple-400 bg-clip-text text-transparent">
          Otomatik Oda Sistemi
        </h1>
        <p className="text-gray-400">
          Yeni üyeler için otomatik özel kanal oluşturma sistemi
        </p>
      </div>

      {/* Guild Selector */}
      <div className="mb-6 bg-midnight-dark rounded-xl p-4 md:p-6 border border-midnight-light">
        <label className="block">
          <span className="block text-sm font-medium mb-2">Sunucu Seçin</span>
          <select
            value={selectedGuildId}
            onChange={(e) => setSelectedGuildId(e.target.value)}
            className="w-full px-4 py-2 rounded-lg bg-midnight-base border border-midnight-light focus:border-midnight-purple outline-none"
            disabled={guilds.length === 0}
          >
            {guilds.length === 0 ? (
              <option>Sunucu bulunamadı</option>
            ) : (
              guilds.map(guild => (
                <option key={guild.id} value={guild.id}>
                  {guild.name}
                </option>
              ))
            )}
          </select>
        </label>
      </div>

      {settings && (
        <>
          {/* Settings Card */}
          <div className="bg-midnight-dark rounded-xl p-4 md:p-6 border border-midnight-light mb-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Sistem Ayarları</h2>
              <div className="flex gap-2">
                <button
                  onClick={handleToggle}
                  disabled={saving}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    settings.enabled
                      ? 'bg-red-500 hover:bg-red-600'
                      : 'bg-green-500 hover:bg-green-600'
                  } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {settings.enabled ? 'Devre Dışı Bırak' : 'Aktif Et'}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {/* Status */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-midnight-base">
                <span className="text-sm font-medium">Sistem Durumu</span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  settings.enabled
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-gray-500/20 text-gray-400'
                }`}>
                  {settings.enabled ? 'Aktif' : 'Devre Dışı'}
                </span>
              </div>

              {/* Category Selection */}
              <div>
                <label className="block">
                  <span className="block text-sm font-medium mb-2">
                    Kategori
                    <span className="text-xs text-gray-500 ml-2">
                      (Boş bırakırsanız otomatik oluşturulur)
                    </span>
                  </span>
                  <select
                    value={settings.categoryId || ''}
                    onChange={(e) => setSettings(prev => ({ ...prev, categoryId: e.target.value }))}
                    className="w-full px-4 py-2 rounded-lg bg-midnight-base border border-midnight-light focus:border-midnight-purple outline-none"
                  >
                    <option value="">Otomatik Oluştur</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  Özel odaların oluşturulacağı kategori. Boş bırakırsanız "Özel Odalar" kategorisi otomatik oluşturulur.
                </p>
              </div>

              {/* Room Prefix */}
              <div>
                <label className="block">
                  <span className="block text-sm font-medium mb-2">Oda Öneki</span>
                  <input
                    type="text"
                    value={settings.roomPrefix || ''}
                    onChange={(e) => setSettings(prev => ({ ...prev, roomPrefix: e.target.value }))}
                    placeholder="🏠"
                    maxLength={10}
                    className="w-full px-4 py-2 rounded-lg bg-midnight-base border border-midnight-light focus:border-midnight-purple outline-none"
                  />
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  Oda isimlerinin başına eklenecek önek. Örnek: 🏠 kullaniciadi
                </p>
              </div>

              {/* Preview */}
              <div className="p-4 rounded-lg bg-midnight-base border border-midnight-light">
                <span className="block text-xs text-gray-500 mb-2">Oda İsmi Önizleme:</span>
                <span className="text-sm font-mono">
                  {settings.roomPrefix || '🏠'} kullaniciadi
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 px-6 py-3 bg-midnight-purple hover:bg-purple-600 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
            </button>
            <button
              onClick={handleDelete}
              disabled={saving}
              className="px-6 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Ayarları Sil
            </button>
          </div>

          {/* Info Card */}
          <div className="mt-6 p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
            <h3 className="text-sm font-semibold text-blue-400 mb-2">ℹ️ Nasıl Çalışır?</h3>
            <ul className="text-sm text-gray-400 space-y-1">
              <li>• Sunucuya yeni üye katıldığında otomatik olarak özel bir kanal oluşturulur</li>
              <li>• Kanal adı: <span className="font-mono text-xs">{settings.roomPrefix || '🏠'} üyeadı</span> formatında olur</li>
              <li>• Sadece kanal sahibi ve yöneticiler kanalı görebilir</li>
              <li>• Üye kanalını dilediği gibi yönetebilir (mesaj silme, kanal düzenleme vb.)</li>
              <li>• Kategori belirtilmezse sistem otomatik "Özel Odalar" kategorisi oluşturur</li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
