import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api } from '../api/client';
import { UserPlus, Trash2, Users } from 'lucide-react';

export default function PermissionsTab({ guildId }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [panelAllowedUsers, setPanelAllowedUsers] = useState([]);
  const [userNames, setUserNames] = useState({});
  const [userInput, setUserInput] = useState('');

  useEffect(() => {
    load();
  }, [guildId]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.getSettings(guildId);
      setPanelAllowedUsers(res.data.panelAllowedUsers || []);
      
      // Kullanıcı isimlerini yükle
      const users = res.data.panelAllowedUsers || [];
      if (users.length > 0) {
        const names = {};
        for (const userId of users) {
          try {
            const userRes = await api.getGuildMember(guildId, userId);
            if (userRes.data) {
              names[userId] = {
                label: userRes.data.globalName || userRes.data.username,
                avatar: userRes.data.avatar
              };
            }
          } catch (err) {
            // Kullanıcı bulunamadı, ID'yi göster
            names[userId] = { label: userId, avatar: null };
          }
        }
        setUserNames(names);
      }
    } catch (error) {
      console.error(error);
      toast.error('Panel erişim ayarları yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    
    const userId = userInput.trim();
    if (!userId) {
      toast.error('Kullanıcı ID\'si giriniz');
      return;
    }

    if (!/^\d{17,20}$/.test(userId)) {
      toast.error('Geçersiz kullanıcı ID\'si');
      return;
    }

    if (panelAllowedUsers.includes(userId)) {
      toast.error('Bu kullanıcı zaten listede');
      return;
    }

    try {
      setSaving(true);
      const res = await api.updateSettings(guildId, {
        panelAllowedUsers: [...panelAllowedUsers, userId]
      });
      
      setPanelAllowedUsers(res.data.settings.panelAllowedUsers || []);
      setUserInput('');
      
      // Yeni kullanıcının ismini yükle
      try {
        const userRes = await api.getGuildMember(guildId, userId);
        if (userRes.data) {
          setUserNames(prev => ({
            ...prev,
            [userId]: {
              label: userRes.data.globalName || userRes.data.username,
              avatar: userRes.data.avatar
            }
          }));
        }
      } catch (err) {
        setUserNames(prev => ({
          ...prev,
          [userId]: { label: userId, avatar: null }
        }));
      }
      
      toast.success('Kullanıcı panel erişim listesine eklendi');
    } catch (error) {
      console.error(error);
      toast.error('Kullanıcı eklenemedi: ' + (error.response?.data?.message || error.message));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveUser = async (userId) => {
    if (!confirm('Bu kullanıcıyı panel erişim listesinden çıkarmak istediğinize emin misiniz?')) {
      return;
    }

    try {
      setSaving(true);
      const newList = panelAllowedUsers.filter(id => id !== userId);
      const res = await api.updateSettings(guildId, {
        panelAllowedUsers: newList
      });
      
      setPanelAllowedUsers(res.data.settings.panelAllowedUsers || []);
      toast.success('Kullanıcı panel erişim listesinden çıkarıldı');
    } catch (error) {
      console.error(error);
      toast.error('Kullanıcı çıkarılamadı');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-gray-400">Yükleniyor...</p>;

  return (
    <div className="space-y-6 max-w-3xl">
      <section>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Mod Bot Panel Erişim İzni</h3>
            <p className="text-xs text-gray-400">
              Bu listeye eklenen kullanıcılar mod bot paneline tam erişim sağlar (kullanıcı yönetimi hariç)
            </p>
          </div>
        </div>

        {/* Add User Form */}
        <form onSubmit={handleAddUser} className="mb-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="Kullanıcı ID'si girin (örn: 123456789012345678)"
              disabled={saving}
              className="flex-1 px-4 py-2 rounded-lg bg-midnight-base border border-midnight-light focus:border-purple-500 outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={saving || !userInput.trim()}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              Ekle
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Kullanıcı ID'sini almak için kullanıcıya sağ tıklayıp <b>Kullanıcı ID'sini Kopyala</b> seçeneğini
            kullanın (Geliştirici Modu açık olmalı).
          </p>
        </form>

        {/* User List */}
        <div className="space-y-2">
          {panelAllowedUsers.length === 0 ? (
            <div className="text-center py-8 bg-midnight-base rounded-lg border border-midnight-light">
              <Users className="w-12 h-12 mx-auto mb-2 text-gray-600" />
              <p className="text-gray-400">Henüz panel erişim izni verilmiş kullanıcı yok</p>
              <p className="text-xs text-gray-500 mt-1">
                Yukarıdaki formu kullanarak kullanıcı ekleyebilirsiniz
              </p>
            </div>
          ) : (
            panelAllowedUsers.map((userId) => {
              const userData = userNames[userId];
              return (
                <div
                  key={userId}
                  className="flex items-center justify-between p-3 rounded-lg bg-purple-500/10 border border-purple-500/20 hover:border-purple-500/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {userData?.avatar ? (
                      <img
                        src={userData.avatar}
                        alt={userData.label}
                        className="w-8 h-8 rounded-full"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm">
                        {userData?.label?.charAt(0).toUpperCase() || '?'}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium text-white">
                        {userData?.label || userId}
                      </p>
                      <p className="text-xs font-mono text-gray-400">{userId}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveUser(userId)}
                    disabled={saving}
                    className="p-2 text-red-400 hover:bg-red-500/20 rounded transition-colors disabled:opacity-50"
                    title="Kullanıcıyı çıkar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

      <div className="pt-4 border-t border-midnight-light">
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
          <p className="text-sm text-blue-400 font-medium mb-2">ℹ️ Bilgilendirme</p>
          <ul className="text-xs text-gray-400 space-y-1">
            <li>• Panel erişim izni verilen kullanıcılar mod bot panelindeki tüm ayarlara erişebilir</li>
            <li>• Sadece sunucu sahibi ve bot sahipleri panel erişim listesini düzenleyebilir</li>
            <li>• Panel erişim izni olan kullanıcılar başka kullanıcılara panel erişimi veremez</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
