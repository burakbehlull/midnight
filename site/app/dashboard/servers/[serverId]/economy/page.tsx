'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Coins, TrendingUp, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { formatNumber } from '@/lib/utils';
import { api } from '@/lib/api';

export default function EconomyPage() {
  const params = useParams();
  const serverId = params.serverId as string;
  const [loading, setLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadEconomy();
  }, [serverId]);

  const loadEconomy = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/servers/${serverId}/economy`);
      setLeaderboard(response.data.leaderboard || []);
      
      // Calculate stats
      const totalCoins = response.data.leaderboard.reduce(
        (sum: number, user: any) => sum + user.total,
        0
      );
      setStats({
        totalCoins,
        totalUsers: response.data.leaderboard.length,
      });
    } catch (error) {
      console.error('Load economy error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" text="Ekonomi verileri yükleniyor..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="bg-white/5 border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-gradient-to-br from-yellow-500 to-orange-500">
                  <Coins className="w-6 h-6" />
                </div>
              </div>
              <div className="text-3xl font-bold mb-1">{formatNumber(stats?.totalCoins || 0)}</div>
              <div className="text-sm text-gray-400">Toplam Coin</div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="bg-white/5 border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500">
                  <Users className="w-6 h-6" />
                </div>
              </div>
              <div className="text-3xl font-bold mb-1">{stats?.totalUsers || 0}</div>
              <div className="text-sm text-gray-400">Aktif Kullanıcı</div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="bg-white/5 border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500">
                  <TrendingUp className="w-6 h-6" />
                </div>
              </div>
              <div className="text-3xl font-bold mb-1">
                {leaderboard[0] ? formatNumber(leaderboard[0].total) : 0}
              </div>
              <div className="text-sm text-gray-400">En Yüksek Bakiye</div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Leaderboard */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-yellow-400" />
              Liderlik Tablosu
            </CardTitle>
          </CardHeader>
          <CardContent>
            {leaderboard.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Coins className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Henüz ekonomi verisi yok</p>
              </div>
            ) : (
              <div className="space-y-3">
                {leaderboard.map((user, index) => (
                  <motion.div
                    key={user.userId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-4 p-4 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    {/* Rank */}
                    <div
                      className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                        index === 0
                          ? 'bg-gradient-to-br from-yellow-500 to-yellow-600 text-white'
                          : index === 1
                          ? 'bg-gradient-to-br from-gray-400 to-gray-500 text-white'
                          : index === 2
                          ? 'bg-gradient-to-br from-orange-600 to-orange-700 text-white'
                          : 'bg-white/10 text-gray-400'
                      }`}
                    >
                      #{index + 1}
                    </div>

                    {/* User Avatar */}
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.username}
                        className="w-12 h-12 rounded-full"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                        <span className="text-lg font-bold">{user.username.charAt(0).toUpperCase()}</span>
                      </div>
                    )}

                    {/* User Info */}
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{user.username}</div>
                      <div className="text-sm text-gray-400">
                        Level {user.level} • {formatNumber(user.xp)} XP
                      </div>
                    </div>

                    {/* Balance */}
                    <div className="text-right">
                      <div className="text-xl font-bold text-yellow-400">
                        {formatNumber(user.total)} 🪙
                      </div>
                      <div className="text-xs text-gray-400">
                        💰 {formatNumber(user.balance)} | 🏦 {formatNumber(user.bank)}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Info */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/20">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-2">💰 Ekonomi Sistemi</h3>
            <p className="text-sm text-gray-400">
              Kullanıcılar mesaj atarak, günlük ödül alarak ve oyunlar oynayarak coin kazanabilir.
              Kazandıkları coinleri mağazadan eşya satın almak için kullanabilirler.
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
