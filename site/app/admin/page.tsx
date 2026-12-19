'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Shield, Users, Settings, FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function AdminDashboard() {
  const router = useRouter();

  useEffect(() => {
    // Check if admin is logged in
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/auth/login');
    }
  }, [router]);

  const adminPages = [
    {
      title: 'Panel Erişim Yönetimi',
      description: 'Sunucu panel erişim listelerini yönet',
      icon: Shield,
      href: '/admin/panel-access',
      color: 'from-purple-500 to-pink-500'
    },
    {
      title: 'Admin Yönetimi',
      description: 'Admin kullanıcılarını yönet',
      icon: Users,
      href: '/admin/admins',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      title: 'Sistem Ayarları',
      description: 'Genel sistem ayarları',
      icon: Settings,
      href: '/admin/settings',
      color: 'from-green-500 to-emerald-500'
    },
    {
      title: 'Audit Logs',
      description: 'Sistem loglarını görüntüle',
      icon: FileText,
      href: '/admin/logs',
      color: 'from-orange-500 to-red-500'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-gray-400">Sistem yönetim paneline hoş geldiniz</p>
        </div>

        {/* Admin Pages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12">
          {adminPages.map((page) => {
            const Icon = page.icon;
            return (
              <Card
                key={page.href}
                onClick={() => router.push(page.href)}
                className="bg-white/5 border-white/10 hover:border-white/20 cursor-pointer transition-all hover:scale-105"
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${page.color} flex items-center justify-center`}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-white mb-2">{page.title}</h3>
                      <p className="text-sm text-gray-400">{page.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
