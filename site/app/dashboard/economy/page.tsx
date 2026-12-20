'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Coins, TrendingUp, Server, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { economyAPI } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorMessage } from '@/components/ErrorMessage';
import { formatNumber } from '@/lib/utils';

export default function EconomyPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [economy, setEconomy] = useState<any>(null);

  useEffect(() => {
    loadEconomy();
  }, []);

  const loadEconomy = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await economyAPI.getUserBalance();
      setEconomy(data);
    } catch (err: any) {
      console.error('Load economy error:', err);
      setError(err.response?.data?.error || 'Ekonomi verileri yüklenemedi');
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

  if (error) {
    return <ErrorMessage message={error} />;
  }

  const stats = [
    {
      title: 'Toplam Coin',
      value: formatNumber(economy?.totalCoins || 0),
      description: 'Tüm sunuculardaki toplam coinleriniz',
      icon: Coins,
      gradient: 'from-yellow-500 via-orange-500 to-yellow-600',
    },
    {
      title: 'Kurabiye',
      value: formatNumber(economy?.totalCookies || 0),
      description: 'Topladığınız kurabiyeler',
      icon: Wallet,
      gradient: 'from-orange-500 via-red-500 to-orange-600',
    },
    {
      title: 'Kalp',
      value: formatNumber(economy?.totalHearts || 0),
      description: 'Topladığınız kalpler',
      icon: TrendingUp,
      gradient: 'from-red-500 via-pink-500 to-red-600',
    },
    {
      title: 'En Yüksek Level',
      value: economy?.highestLevel || 0,
      description: 'Ulaştığınız en yüksek seviye',
      icon: TrendingUp,
      gradient: 'from-purple-500 via-pink-500 to-purple-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-bold mb-2">Ekonomim</h1>
        <p className="text-gray-400">
          Tüm sunuculardaki ekonomi verilerinizi görüntüleyin
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group"
          >
            <Card className="relative bg-white/5 border-white/10 backdrop-blur-sm hover:scale-105 transition-all duration-300 overflow-hidden hover:shadow-[0_0_30px_rgba(234,179,8,0.3)]">
              {/* Animated gradient border */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className={`absolute inset-0 bg-gradient-to-r ${stat.gradient} opacity-20`} />
              </div>
              
              {/* Corner accent */}
              <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${stat.gradient} opacity-0 group-hover:opacity-10 blur-2xl transition-opacity duration-300`} />
              
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className={`relative p-3 rounded-xl bg-gradient-to-br ${stat.gradient} group-hover:scale-110 transition-transform duration-300`}>
                    <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} blur-xl opacity-50`} />
                    <stat.icon className="w-6 h-6 relative z-10" />
                  </div>
                </div>
                <div className="text-3xl font-bold mb-1">{stat.value}</div>
                <div className="text-sm font-medium text-gray-400 mb-1">{stat.title}</div>
                <div className="text-xs text-gray-500">{stat.description}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Server Breakdown */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card className="relative bg-white/5 border-white/10 backdrop-blur-sm overflow-hidden">
          <div className="absolute inset-0 opacity-5">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
              backgroundSize: '32px 32px'
            }} />
          </div>
          
          <CardHeader className="relative z-10">
            <CardTitle className="flex items-center gap-2">
              <Server className="w-5 h-5 text-blue-400" />
              Sunucu Bazlı Ekonomi
            </CardTitle>
          </CardHeader>
          <CardContent className="relative z-10">
            {economy?.breakdown && economy.breakdown.length > 0 ? (
              <div className="space-y-3">
                {economy.breakdown.map((item: any, index: number) => (
                  <motion.div
                    key={item.guildId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-4 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-semibold">Sunucu #{index + 1}</div>
                      <div className="text-sm text-gray-400">Level {item.level}</div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <div className="text-gray-400">Coin</div>
                        <div className="font-semibold text-yellow-400">{formatNumber(item.money)} 🪙</div>
                      </div>
                      <div>
                        <div className="text-gray-400">Kurabiye</div>
                        <div className="font-semibold text-orange-400">{formatNumber(item.cookies)} 🍪</div>
                      </div>
                      <div>
                        <div className="text-gray-400">Kalp</div>
                        <div className="font-semibold text-red-400">{formatNumber(item.hearts)} ❤️</div>
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-gray-500">
                      XP: {formatNumber(item.xp)}
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                <Coins className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Henüz hiçbir sunucuda ekonomi veriniz yok</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/20">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-2">💰 Coin Nasıl Kazanılır?</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>• Sunucularda mesaj atarak</li>
              <li>• Günlük ödül komutunu kullanarak (.daily)</li>
              <li>• Oyunlar oynayarak (blackjack, slots, coinflip, vb.)</li>
              <li>• Mağazadan eşya satın alıp kullanarak</li>
            </ul>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
