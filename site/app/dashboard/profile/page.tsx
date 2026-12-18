'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { User, Calendar, Hash, Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { authAPI } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorMessage } from '@/components/ErrorMessage';
import Image from 'next/image';

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await authAPI.getUser();
      setUser(data);
    } catch (err: any) {
      console.error('Load profile error:', err);
      setError(err.response?.data?.error || 'Profil yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" text="Profil yükleniyor..." />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} />;
  }

  const userInfo = [
    {
      label: 'Kullanıcı Adı',
      value: user?.username,
      icon: User,
      color: 'text-blue-400',
    },
    {
      label: 'Discriminator',
      value: `#${user?.discriminator}`,
      icon: Hash,
      color: 'text-gray-400',
    },
    {
      label: 'Kullanıcı ID',
      value: user?.id,
      icon: Shield,
      color: 'text-purple-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-bold mb-2">Profilim</h1>
        <p className="text-gray-400">Discord hesap bilgilerinizi görüntüleyin</p>
      </motion.div>

      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="relative bg-white/5 border-white/10 backdrop-blur-sm overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
              backgroundSize: '32px 32px'
            }} />
          </div>

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-pink-500/10" />

          <CardContent className="relative z-10 p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              {/* Avatar */}
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full blur opacity-75 group-hover:opacity-100 transition duration-300" />
                {user?.avatarUrl ? (
                  <Image
                    src={user.avatarUrl}
                    alt={user.username}
                    width={128}
                    height={128}
                    className="relative rounded-full ring-4 ring-white/10"
                  />
                ) : (
                  <div className="relative w-32 h-32 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center ring-4 ring-white/10">
                    <User className="w-16 h-16" />
                  </div>
                )}
              </div>

              {/* User Info */}
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-3xl font-bold mb-2">
                  {user?.username}
                  <span className="text-gray-400">#{user?.discriminator}</span>
                </h2>
                <p className="text-gray-400 mb-4">Discord Kullanıcısı</p>
                
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/20">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-sm font-medium text-green-400">Aktif</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {userInfo.map((info, index) => (
          <motion.div
            key={info.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.1 }}
          >
            <Card className="bg-white/5 border-white/10 hover:bg-white/10 transition-colors">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 rounded-lg bg-white/5">
                    <info.icon className={`w-5 h-5 ${info.color}`} />
                  </div>
                  <span className="text-sm text-gray-400">{info.label}</span>
                </div>
                <p className="text-xl font-semibold truncate">{info.value}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Additional Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-400" />
              Hesap Bilgileri
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                <span className="text-sm text-gray-400">Dashboard Erişimi</span>
                <span className="text-sm font-semibold text-green-400">✓ Aktif</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                <span className="text-sm text-gray-400">Discord Bağlantısı</span>
                <span className="text-sm font-semibold text-green-400">✓ Bağlı</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                <span className="text-sm text-gray-400">Hesap Durumu</span>
                <span className="text-sm font-semibold text-green-400">✓ Aktif</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/20">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-2">ℹ️ Bilgi</h3>
            <p className="text-sm text-gray-400">
              Bu bilgiler Discord hesabınızdan alınmaktadır. Discord hesabınızda
              yaptığınız değişiklikler otomatik olarak buraya yansıyacaktır.
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
