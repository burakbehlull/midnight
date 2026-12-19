'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Server, Coins, TrendingUp, Users, ArrowRight, Shield } from 'lucide-react';
import Link from 'next/link';
import { serverAPI, economyAPI, statsAPI } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatNumber } from '@/lib/utils';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [servers, setServers] = useState<any[]>([]);
  const [economy, setEconomy] = useState<any>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [serversData, economyData] = await Promise.all([
        serverAPI.getUserServers().catch(err => {
          // Handle rate limit error gracefully
          if (err.response?.status === 429) {
            const retryAfter = err.response?.data?.retryAfter || 1;
            console.log(`Rate limited, will retry after ${retryAfter}s`);
            return new Promise(resolve => {
              setTimeout(async () => {
                try {
                  const data = await serverAPI.getUserServers();
                  resolve(data);
                } catch (retryErr) {
                  console.error('Retry failed:', retryErr);
                  resolve({ servers: [] }); // Return empty on failure
                }
              }, retryAfter * 1000);
            });
          }
          throw err;
        }),
        economyAPI.getUserBalance().catch(() => ({ totalCoins: 0, highestLevel: 0, servers: 0 })),
      ]);

      setServers(serversData.servers || []);
      setEconomy(economyData);
    } catch (err: any) {
      console.error('Load dashboard error:', err);
      const errorMsg = err.response?.data?.message || err.response?.data?.error || 'Veriler yüklenemedi';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" text="Yükleniyor..." />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} />;
  }

  const stats = [
    {
      title: 'Sunucular',
      value: servers.length,
      icon: Server,
      gradient: 'from-blue-500 via-cyan-500 to-blue-600',
      glow: 'group-hover:shadow-[0_0_30px_rgba(59,130,246,0.5)]',
    },
    {
      title: 'Toplam Coin',
      value: formatNumber(economy?.totalCoins || 0),
      icon: Coins,
      gradient: 'from-yellow-500 via-orange-500 to-yellow-600',
      glow: 'group-hover:shadow-[0_0_30px_rgba(234,179,8,0.5)]',
    },
    {
      title: 'En Yüksek Level',
      value: economy?.highestLevel || 0,
      icon: TrendingUp,
      gradient: 'from-green-500 via-emerald-500 to-green-600',
      glow: 'group-hover:shadow-[0_0_30px_rgba(34,197,94,0.5)]',
    },
    {
      title: 'Ekonomi Aktif',
      value: `${economy?.servers || 0} Sunucu`,
      icon: Users,
      gradient: 'from-purple-500 via-pink-500 to-purple-600',
      glow: 'group-hover:shadow-[0_0_30px_rgba(168,85,247,0.5)]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
        <p className="text-gray-400">Hoş geldiniz! İşte sunucu ve ekonomi istatistikleriniz.</p>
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
            <Card className={`relative bg-white/5 border-white/10 backdrop-blur-sm hover:scale-105 transition-all duration-300 overflow-hidden ${stat.glow}`}>
              {/* Animated gradient border */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className={`absolute inset-0 bg-gradient-to-r ${stat.gradient} opacity-20`} />
              </div>
              
              {/* Corner accent */}
              <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${stat.gradient} opacity-0 group-hover:opacity-10 blur-2xl transition-opacity duration-300`} />
              
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className={`relative p-3 rounded-xl bg-gradient-to-br ${stat.gradient} group-hover:scale-110 transition-transform duration-300`}>
                    {/* Icon glow */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} blur-xl opacity-50`} />
                    <stat.icon className="w-6 h-6 relative z-10 group-hover:rotate-12 transition-transform duration-300" />
                  </div>
                </div>
                <div className="text-3xl font-bold mb-1 group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:bg-clip-text group-hover:from-white group-hover:to-gray-300 transition-all duration-300">
                  {stat.value}
                </div>
                <div className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">{stat.title}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Servers Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card className="relative bg-white/5 border-white/10 backdrop-blur-sm overflow-hidden">
          {/* Background pattern */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
              backgroundSize: '32px 32px'
            }} />
          </div>
          
          <CardHeader className="relative z-10">
            <CardTitle className="flex items-center justify-between">
              <span className="text-2xl font-bold">Sunucularım</span>
              <Link
                href="/dashboard/servers"
                className="group relative text-sm font-medium flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/20 hover:border-blue-500/40 transition-all duration-300 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-blue-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                <span className="relative z-10 text-blue-400">Tümünü Gör</span>
                <ArrowRight className="w-4 h-4 relative z-10 text-blue-400 group-hover:translate-x-1 transition-transform" />
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="relative z-10">
            {servers.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <div className="relative inline-block">
                  <div className="absolute inset-0 bg-blue-500/20 blur-2xl" />
                  <Server className="w-16 h-16 mx-auto mb-4 opacity-50 relative z-10" />
                </div>
                <p className="text-lg">Henüz yönetici olduğunuz ve botun bulunduğu bir sunucu yok.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {servers.slice(0, 6).map((server, idx) => (
                  <Link
                    key={server.id}
                    href={`/dashboard/servers/${server.id}`}
                    className="group relative p-5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-500/30 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(59,130,246,0.3)] overflow-hidden"
                  >
                    {/* Hover gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/5 to-blue-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    
                    {/* Corner glow */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/20 to-purple-500/20 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    
                    <div className="flex items-center gap-4 relative z-10">
                      {server.iconUrl ? (
                        <div className="relative">
                          <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl blur opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
                          <img
                            src={server.iconUrl}
                            alt={server.name}
                            className="w-14 h-14 rounded-2xl relative z-10 ring-2 ring-white/10 group-hover:ring-blue-500/50 transition-all duration-300"
                          />
                        </div>
                      ) : (
                        <div className="relative">
                          <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl blur opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 via-purple-500 to-blue-600 flex items-center justify-center relative z-10 ring-2 ring-white/10 group-hover:ring-blue-500/50 transition-all duration-300 group-hover:scale-110">
                            <span className="text-xl font-bold">
                              {server.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold truncate group-hover:text-blue-400 transition-colors mb-1">
                          {server.name}
                        </h3>
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-gray-500" />
                          <p className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">
                            {formatNumber(server.memberCount)} Üye
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-blue-400 group-hover:translate-x-1 group-hover:scale-110 transition-all" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card className="relative bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-pink-500/10 border-white/10 backdrop-blur-sm overflow-hidden">
          {/* Animated background */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5 animate-gradient" />
          
          <CardContent className="p-8 relative z-10">
            <h3 className="text-2xl font-bold mb-6 bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Hızlı Erişim
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Link
                href="/dashboard/servers"
                className="group relative p-6 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-500/30 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(59,130,246,0.3)] overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/20 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="relative z-10">
                  <div className="w-12 h-12 mb-4 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <Server className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-lg mb-2 group-hover:text-blue-400 transition-colors">Sunucular</h4>
                  <p className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">Sunucularınızı yönetin</p>
                </div>
              </Link>
              
              <Link
                href="/dashboard/economy"
                className="group relative p-6 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-yellow-500/30 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(234,179,8,0.3)] overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 to-orange-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/20 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="relative z-10">
                  <div className="w-12 h-12 mb-4 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <Coins className="w-6 h-6 group-hover:rotate-180 transition-transform duration-500" />
                  </div>
                  <h4 className="font-bold text-lg mb-2 group-hover:text-yellow-400 transition-colors">Ekonomi</h4>
                  <p className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">Coin bakiyenizi görün</p>
                </div>
              </Link>
              
              <Link
                href="/dashboard/profile"
                className="group relative p-6 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-green-500/30 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(34,197,94,0.3)] overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/20 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="relative z-10">
                  <div className="w-12 h-12 mb-4 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <Users className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-lg mb-2 group-hover:text-green-400 transition-colors">Profil</h4>
                  <p className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">Profilinizi düzenleyin</p>
                </div>
              </Link>
            </div>

            {/* Admin Only - Panel Access Management */}
            <div className="mt-6 pt-6 border-t border-white/10">
              <Link
                href="/dashboard/panel-access"
                className="group relative block p-6 rounded-2xl bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-purple-500/10 hover:from-purple-500/20 hover:via-pink-500/20 hover:to-purple-500/20 border border-purple-500/20 hover:border-purple-500/40 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(168,85,247,0.4)] overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/20 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                      <Shield className="w-7 h-7" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg mb-1 group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:bg-clip-text group-hover:from-purple-400 group-hover:to-pink-400 transition-all">
                        Panel Erişim Yönetimi
                      </h4>
                      <p className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">
                        🔐 Admin Only - Mod & Guard panel erişimlerini yönetin
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-6 h-6 text-purple-400 group-hover:translate-x-2 group-hover:scale-125 transition-all" />
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
