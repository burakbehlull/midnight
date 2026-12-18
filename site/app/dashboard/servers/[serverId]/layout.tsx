'use client';

import { useEffect, useState } from 'react';
import { useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Home,
  Settings,
  Shield,
  Gavel,
  MessageSquare,
  Coins,
  Users,
  UserPlus,
  ScrollText,
  DoorOpen,
  Bot,
} from 'lucide-react';
import { serverAPI } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export default function ServerLayout({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const pathname = usePathname();
  const serverId = params.serverId as string;
  const [server, setServer] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadServer();
  }, [serverId]);

  const loadServer = async () => {
    try {
      const servers = await serverAPI.getUserServers();
      const found = servers.servers.find((s: any) => s.id === serverId);
      setServer(found);
    } catch (error) {
      console.error('Load server error:', error);
    } finally {
      setLoading(false);
    }
  };

  const navigation = [
    { name: 'Genel Bakış', href: `/dashboard/servers/${serverId}`, icon: Home },
    { name: 'Ayarlar', href: `/dashboard/servers/${serverId}/settings`, icon: Settings },
    { name: 'Guard', href: `/dashboard/servers/${serverId}/guard`, icon: Shield },
    { name: 'Moderasyon', href: `/dashboard/servers/${serverId}/moderation`, icon: Gavel },
    { name: 'Karşılama', href: `/dashboard/servers/${serverId}/welcome`, icon: UserPlus },
    { name: 'Otomatik Oda', href: `/dashboard/servers/${serverId}/autoroom`, icon: DoorOpen },
    { name: 'Özel Komutlar', href: `/dashboard/servers/${serverId}/commands`, icon: Bot },
    { name: 'Ekonomi', href: `/dashboard/servers/${serverId}/economy`, icon: Coins },
    { name: 'Adminler', href: `/dashboard/servers/${serverId}/admins`, icon: Users },
    { name: 'Audit Log', href: `/dashboard/servers/${serverId}/audit`, icon: ScrollText },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!server) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Sunucu bulunamadı</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Server Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4 pb-6 border-b border-white/10"
      >
        {server.iconUrl ? (
          <img
            src={server.iconUrl}
            alt={server.name}
            className="w-16 h-16 rounded-2xl"
          />
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
            <span className="text-2xl font-bold">{server.name.charAt(0).toUpperCase()}</span>
          </div>
        )}
        <div>
          <h1 className="text-3xl font-bold">{server.name}</h1>
          <p className="text-gray-400">{server.memberCount} Üye</p>
        </div>
      </motion.div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-blue-500 text-white'
                  : 'bg-white/5 hover:bg-white/10 text-gray-300'
              }`}
            >
              <item.icon className="w-4 h-4" />
              <span className="text-sm font-medium">{item.name}</span>
            </Link>
          );
        })}
      </div>

      {/* Page Content */}
      {children}
    </div>
  );
}
