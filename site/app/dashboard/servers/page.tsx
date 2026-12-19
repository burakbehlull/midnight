'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Server, Users, ArrowRight, Search } from 'lucide-react';
import Link from 'next/link';
import { serverAPI } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatNumber } from '@/lib/utils';

export default function ServersPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [servers, setServers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadServers();
  }, []);

  const loadServers = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await serverAPI.getUserServers().catch(async (err) => {
        // Handle rate limit error with auto-retry
        if (err.response?.status === 429) {
          const retryAfter = err.response?.data?.retryAfter || 1;
          console.log(`Rate limited, retrying after ${retryAfter}s`);
          setError(`Discord API sınırına ulaşıldı. ${Math.ceil(retryAfter)} saniye sonra tekrar denenecek...`);
          await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
          return serverAPI.getUserServers();
        }
        throw err;
      });
      
      setServers(data.servers || []);
    } catch (err: any) {
      console.error('Load servers error:', err);
      const errorMsg = err.response?.data?.message || err.response?.data?.error || 'Sunucular yüklenemedi';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const filteredServers = servers.filter((server) =>
    server.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" text="Sunucular yükleniyor..." />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-bold mb-2">Sunucularım</h1>
        <p className="text-gray-400">
          Yönetici olduğunuz ve Miguelity Bot'un bulunduğu sunucular
        </p>
      </motion.div>

      {/* Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="relative group"
      >
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-400 transition-colors z-10" />
        <Input
          type="text"
          placeholder="Sunucu ara..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-12 pr-4 py-6 bg-white/5 border-white/10 hover:border-white/20 focus:border-blue-500/50 rounded-2xl transition-all duration-300 backdrop-blur-sm"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-blue-500/5 rounded-2xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none" />
      </motion.div>

      {/* Servers Grid */}
      {filteredServers.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="relative bg-white/5 border-white/10 overflow-hidden">
            {/* Background pattern */}
            <div className="absolute inset-0 opacity-5">
              <div className="absolute inset-0" style={{
                backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
                backgroundSize: '32px 32px'
              }} />
            </div>
            
            <CardContent className="p-16 text-center relative z-10">
              <div className="relative inline-block mb-6">
                <div className="absolute inset-0 bg-blue-500/20 blur-3xl" />
                <Server className="w-20 h-20 mx-auto text-gray-400 relative z-10" />
              </div>
              <h3 className="text-2xl font-bold mb-3">
                {searchQuery ? 'Sunucu bulunamadı' : 'Henüz sunucunuz yok'}
              </h3>
              <p className="text-gray-400 text-lg">
                {searchQuery
                  ? 'Farklı bir arama terimi deneyin'
                  : 'Yönetici olduğunuz ve botun bulunduğu bir sunucu yok'}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServers.map((server, index) => (
            <motion.div
              key={server.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link href={`/dashboard/servers/${server.id}`}>
                <Card className="group relative bg-white/5 border-white/10 hover:border-blue-500/30 hover:scale-105 transition-all duration-300 cursor-pointer overflow-hidden hover:shadow-[0_0_30px_rgba(59,130,246,0.3)]">
                  {/* Hover gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/0 via-blue-500/5 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  
                  {/* Corner glow */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/20 to-purple-500/20 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  <CardContent className="p-6 relative z-10">
                    {/* Server Icon & Name */}
                    <div className="flex items-start gap-4 mb-5">
                      {server.iconUrl ? (
                        <div className="relative shrink-0">
                          <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl blur opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
                          <img
                            src={server.iconUrl}
                            alt={server.name}
                            className="w-16 h-16 rounded-2xl relative z-10 ring-2 ring-white/10 group-hover:ring-blue-500/50 transition-all duration-300"
                          />
                        </div>
                      ) : (
                        <div className="relative shrink-0">
                          <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl blur opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 via-purple-500 to-blue-600 flex items-center justify-center relative z-10 ring-2 ring-white/10 group-hover:ring-blue-500/50 transition-all duration-300 group-hover:scale-110">
                            <span className="text-2xl font-bold">
                              {server.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold truncate group-hover:text-blue-400 transition-colors mb-2">
                          {server.name}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                          <Users className="w-4 h-4 group-hover:text-blue-400 transition-colors" />
                          <span className="group-hover:text-gray-300 transition-colors">{formatNumber(server.memberCount)} Üye</span>
                        </div>
                      </div>
                    </div>

                    {/* Features */}
                    {server.features && server.features.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-5">
                        {server.features.slice(0, 3).map((feature: string) => (
                          <span
                            key={feature}
                            className="px-3 py-1.5 text-xs font-medium rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 group-hover:border-blue-500/40 group-hover:bg-blue-500/20 transition-all"
                          >
                            {feature}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Action */}
                    <div className="flex items-center justify-between pt-4 border-t border-white/10 group-hover:border-white/20 transition-colors">
                      <span className="text-sm font-medium text-gray-400 group-hover:text-blue-400 transition-colors">Yönet</span>
                      <div className="relative">
                        <div className="absolute inset-0 bg-blue-500/20 blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-blue-400 group-hover:translate-x-2 transition-all relative z-10" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
