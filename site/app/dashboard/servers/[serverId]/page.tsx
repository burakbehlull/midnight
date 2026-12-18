'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Users,
  MessageSquare,
  Shield,
  Coins,
  TrendingUp,
  Activity,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { statsAPI, economyAPI } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { formatNumber } from '@/lib/utils';

export default function ServerOverviewPage() {
  const params = useParams();
  const serverId = params.serverId as string;
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadStats();
  }, [serverId]);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await statsAPI.getServerStats(serverId);
      setStats(data);
    } catch (error) {
      console.error('Load stats error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" text="İstatistikler yükleniyor..." />
      </div>
    );
  }

  const statCards = [
    {
      title: 'Toplam Üyeler',
      value: formatNumber(stats?.totalMembers || 0),
      icon: Users,
      color: 'from-blue-500 to-cyan-500',
    },
    {
      title: 'Toplam Mesaj',
      value: formatNumber(stats?.totalMessages || 0),
      icon: MessageSquare,
      color: 'from-green-500 to-emerald-500',
    },
    {
      title: 'Aktif Kullanıcı',
      value: formatNumber(stats?.activeUsers || 0),
      icon: Activity,
      color: 'from-purple-500 to-pink-500',
    },
    {
      title: 'Toplam Coin',
      value: formatNumber(stats?.economyStats?.totalCoins || 0),
      icon: Coins,
      color: 'from-yellow-500 to-orange-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="bg-white/5 border-white/10">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-lg bg-gradient-to-br ${stat.color}`}>
                    <stat.icon className="w-6 h-6" />
                  </div>
                </div>
                <div className="text-3xl font-bold mb-1">{stat.value}</div>
                <div className="text-sm text-gray-400">{stat.title}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Top Commands */}
      {stats?.topCommands && stats.topCommands.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle>En Çok Kullanılan Komutlar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats.topCommands.slice(0, 5).map((cmd: any, index: number) => (
                  <div
                    key={cmd.command}
                    className="flex items-center justify-between p-3 rounded-lg bg-white/5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-bold text-gray-500">
                        #{index + 1}
                      </span>
                      <span className="font-mono">.{cmd.command}</span>
                    </div>
                    <span className="text-blue-400 font-semibold">
                      {formatNumber(cmd.count)} kez
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Richest User */}
      {stats?.economyStats?.richestUser && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-yellow-400" />
                En Zengin Kullanıcı
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl font-bold">
                    {stats.economyStats.richestUser.username}
                  </div>
                  <div className="text-sm text-gray-400">
                    #{stats.economyStats.richestUser.userId}
                  </div>
                </div>
                <div className="text-3xl font-bold text-yellow-400">
                  {formatNumber(stats.economyStats.richestUser.balance)} 🪙
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Quick Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle>Hızlı Bilgi</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-5 h-5 text-blue-400" />
                  <span className="font-semibold">Guard Koruma</span>
                </div>
                <p className="text-sm text-gray-400">
                  Sunucunuzu otomatik olarak zararlı aktivitelerden korur
                </p>
              </div>
              
              <div className="p-4 rounded-lg bg-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <Coins className="w-5 h-5 text-yellow-400" />
                  <span className="font-semibold">Ekonomi Sistemi</span>
                </div>
                <p className="text-sm text-gray-400">
                  Kullanıcılar coin kazanabilir ve mağazadan alışveriş yapabilir
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
