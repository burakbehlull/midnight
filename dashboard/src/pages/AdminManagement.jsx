import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const AdminManagement = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  
  const [newAdmin, setNewAdmin] = useState({
    username: '',
    password: '',
    passwordConfirm: '',
    role: 'admin'
  });

  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');

  const { user } = useAuth();

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      setLoading(true);
      const response = await api.getAdmins();
      setAdmins(response.admins || []);
      setError('');
    } catch (err) {
      setError('Admin listesi yüklenemedi: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();

    if (newAdmin.password !== newAdmin.passwordConfirm) {
      setError('Şifreler eşleşmiyor');
      return;
    }

    if (newAdmin.password.length < 6) {
      setError('Şifre en az 6 karakter olmalı');
      return;
    }

    try {
      await api.createAdmin(newAdmin.username, newAdmin.password, newAdmin.role);
      setShowCreateModal(false);
      setNewAdmin({ username: '', password: '', passwordConfirm: '', role: 'admin' });
      loadAdmins();
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteAdmin = async (adminId, username) => {
    if (!confirm(`${username} kullanıcısını silmek istediğinizden emin misiniz?`)) {
      return;
    }

    try {
      await api.deleteAdmin(adminId);
      loadAdmins();
      setError('');
    } catch (err) {
      setError('Silme hatası: ' + err.message);
    }
  };

  const handleToggleActive = async (adminId) => {
    try {
      await api.toggleAdminActive(adminId);
      loadAdmins();
      setError('');
    } catch (err) {
      setError('Durum değiştirme hatası: ' + err.message);
    }
  };

  const handleUpdateRole = async (adminId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'superadmin' : 'admin';
    
    if (!confirm(`Bu kullanıcının rolünü "${newRole}" olarak değiştirmek istediğinizden emin misiniz?`)) {
      return;
    }

    try {
      await api.updateAdminRole(adminId, newRole);
      loadAdmins();
      setError('');
    } catch (err) {
      setError('Rol değiştirme hatası: ' + err.message);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();

    if (newPassword !== newPasswordConfirm) {
      setError('Şifreler eşleşmiyor');
      return;
    }

    if (newPassword.length < 6) {
      setError('Şifre en az 6 karakter olmalı');
      return;
    }

    try {
      await api.updateAdminPassword(selectedAdmin._id, newPassword);
      setShowPasswordModal(false);
      setSelectedAdmin(null);
      setNewPassword('');
      setNewPasswordConfirm('');
      setError('');
      alert('Şifre başarıyla güncellendi');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-midnight-purple"></div>
          <p className="mt-4 text-gray-400">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Admin Yönetimi</h1>
          <p className="text-gray-400">Kullanıcıları yönet, rol ata ve hesap kontrolü</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-6 py-3 bg-gradient-to-r from-midnight-purple to-midnight-pink text-white font-semibold rounded-xl hover:shadow-lg transition-all"
        >
          + Yeni Admin
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400">
          {error}
        </button>
      )}

      {/* Admins Table */}
      <div className="glass-strong rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-white/5">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Kullanıcı Adı</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Rol</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Durum</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Son Giriş</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Oluşturulma</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-300">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {admins.map((admin) => (
              <tr key={admin._id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-midnight-purple to-midnight-pink flex items-center justify-center text-white font-bold">
                      {admin.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-white font-medium">{admin.username}</div>
                      {admin._id === user._id && (
                        <span className="text-xs text-midnight-purple">(Siz)</span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                    admin.role === 'superadmin' 
                      ? 'bg-purple-500/20 text-purple-300' 
                      : 'bg-blue-500/20 text-blue-300'
                  }`}>
                    {admin.role === 'superadmin' ? '👑 SuperAdmin' : '🛡️ Admin'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                    admin.isActive 
                      ? 'bg-green-500/20 text-green-300' 
                      : 'bg-red-500/20 text-red-300'
                  }`}>
                    {admin.isActive ? '✓ Aktif' : '✗ Pasif'}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-400 text-sm">
                  {admin.lastLogin 
                    ? new Date(admin.lastLogin).toLocaleString('tr-TR') 
                    : 'Hiç giriş yapmadı'}
                </td>
                <td className="px-6 py-4 text-gray-400 text-sm">
                  {new Date(admin.createdAt).toLocaleString('tr-TR')}
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-end gap-2">
                    {/* Rol Değiştir */}
                    {admin._id !== user._id && admin.role !== 'superadmin' && (
                      <button
                        onClick={() => handleUpdateRole(admin._id, admin.role)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors text-blue-400"
                        title="Rol Değiştir"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                        </svg>
                      </button>
                    )}

                    {/* Şifre Değiştir */}
                    <button
                      onClick={() => {
                        setSelectedAdmin(admin);
                        setShowPasswordModal(true);
                      }}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors text-yellow-400"
                      title="Şifre Değiştir"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                      </svg>
                    </button>

                    {/* Aktif/Pasif */}
                    {admin._id !== user._id && admin.role !== 'superadmin' && (
                      <button
                        onClick={() => handleToggleActive(admin._id)}
                        className={`p-2 hover:bg-white/10 rounded-lg transition-colors ${
                          admin.isActive ? 'text-orange-400' : 'text-green-400'
                        }`}
                        title={admin.isActive ? 'Pasif Yap' : 'Aktif Yap'}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                        </svg>
                      </button>
                    )}

                    {/* Sil */}
                    {admin._id !== user._id && admin.role !== 'superadmin' && (
                      <button
                        onClick={() => handleDeleteAdmin(admin._id, admin.username)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors text-red-400"
                        title="Sil"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {admins.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            Henüz admin kullanıcısı yok
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-strong rounded-2xl p-6 max-w-md w-full">
            <h2 className="text-2xl font-bold text-white mb-4">Yeni Admin Oluştur</h2>
            
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Kullanıcı Adı</label>
                <input
                  type="text"
                  value={newAdmin.username}
                  onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-midnight-purple"
                  required
                  minLength={3}
                  maxLength={30}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Şifre</label>
                <input
                  type="password"
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-midnight-purple"
                  required
                  minLength={6}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Şifre (Tekrar)</label>
                <input
                  type="password"
                  value={newAdmin.passwordConfirm}
                  onChange={(e) => setNewAdmin({ ...newAdmin, passwordConfirm: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-midnight-purple"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Rol</label>
                <select
                  value={newAdmin.role}
                  onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-midnight-purple"
                >
                  <option value="admin">Admin</option>
                  <option value="superadmin">SuperAdmin</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-midnight-purple to-midnight-pink text-white font-semibold rounded-lg hover:shadow-lg transition-all"
                >
                  Oluştur
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setNewAdmin({ username: '', password: '', passwordConfirm: '', role: 'admin' });
                  }}
                  className="flex-1 px-4 py-2 bg-white/5 text-white font-semibold rounded-lg hover:bg-white/10 transition-colors"
                >
                  İptal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Modal */}
      {showPasswordModal && selectedAdmin && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-strong rounded-2xl p-6 max-w-md w-full">
            <h2 className="text-2xl font-bold text-white mb-4">
              Şifre Değiştir: {selectedAdmin.username}
            </h2>
            
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Yeni Şifre</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-midnight-purple"
                  required
                  minLength={6}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Yeni Şifre (Tekrar)</label>
                <input
                  type="password"
                  value={newPasswordConfirm}
                  onChange={(e) => setNewPasswordConfirm(e.target.value)}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-midnight-purple"
                  required
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-midnight-purple to-midnight-pink text-white font-semibold rounded-lg hover:shadow-lg transition-all"
                >
                  Güncelle
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setSelectedAdmin(null);
                    setNewPassword('');
                    setNewPasswordConfirm('');
                  }}
                  className="flex-1 px-4 py-2 bg-white/5 text-white font-semibold rounded-lg hover:bg-white/10 transition-colors"
                >
                  İptal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminManagement;
