'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Server,
  Coins,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  ChevronDown,
} from 'lucide-react';
import Link from 'next/link';
import { authAPI, economyAPI } from '@/lib/api';
import { User as UserType } from '@/lib/types';
import Cookies from 'js-cookie';
import Image from 'next/image';
import { formatNumber } from '@/lib/utils';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isLargeScreen, setIsLargeScreen] = useState(false);
  const [totalCoins, setTotalCoins] = useState<number>(0);

  useEffect(() => {
    checkAuth();
    
    // Check screen size
    const checkScreenSize = () => {
      setIsLargeScreen(window.innerWidth >= 1024);
    };
    
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);
  
  useEffect(() => {
    if (user) {
      loadEconomy();
    }
  }, [user]);

  const loadEconomy = async () => {
    try {
      const data = await economyAPI.getUserBalance();
      setTotalCoins(data.totalCoins || 0);
    } catch (error) {
      console.error('Failed to load economy:', error);
    }
  };

  const checkAuth = async () => {
    const token = Cookies.get('auth_token');
    
    if (!token) {
      console.log('No auth token found, redirecting to login...');
      router.push('/auth/login');
      return;
    }

    try {
      console.log('Checking authentication...');
      const userData = await authAPI.getUser();
      console.log('User authenticated:', userData);
      setUser(userData);
    } catch (error: any) {
      console.error('Auth check failed:', error);
      console.error('Error details:', error.response?.data);
      Cookies.remove('auth_token');
      
      // Show error message before redirecting
      if (typeof window !== 'undefined') {
        const errorMsg = error.response?.data?.error || error.message || 'Bilinmeyen hata';
        console.error('Authentication error:', errorMsg);
      }
      
      router.push('/auth/login');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    authAPI.logout();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Sunucularım', href: '/dashboard/servers', icon: Server },
    { name: 'Ekonomi', href: '/dashboard/economy', icon: Coins },
    { name: 'Profil', href: '/dashboard/profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white relative">
      {/* Animated Grid Background */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f1f2e_1px,transparent_1px),linear-gradient(to_bottom,#1f1f2e_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_50%,#000,transparent)]" />
      </div>

      {/* Mobile Menu Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="group relative p-3 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition-all duration-300"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" />
          {sidebarOpen ? <X className="w-6 h-6 relative z-10" /> : <Menu className="w-6 h-6 relative z-10" />}
        </button>
      </div>

      {/* Sidebar */}
      <AnimatePresence>
        {(sidebarOpen || isLargeScreen) && (
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed left-0 top-0 h-screen w-64 bg-black/70 backdrop-blur-2xl border-r border-white/10 z-40 flex flex-col"
          >
            {/* Logo */}
            <div className="p-6 border-b border-white/10">
              <Link href="/dashboard" className="group flex items-center gap-3 hover:scale-105 transition-transform duration-300">
                <div className="relative w-12 h-12 rounded-xl overflow-hidden">
                  {/* Animated gradient border */}
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500 via-cyan-500 to-blue-600 animate-gradient" />
                  <div className="absolute inset-[2px] bg-black rounded-[10px] flex items-center justify-center">
                    <span className="text-xl font-bold bg-gradient-to-br from-blue-400 to-cyan-400 bg-clip-text text-transparent">M</span>
                  </div>
                </div>
                <div>
                  <span className="text-xl font-bold block">Miguelity</span>
                  <span className="text-xs text-gray-400">Dashboard</span>
                </div>
              </Link>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-2 relative z-10">
              {navigation.map((item, index) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className="group relative flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 overflow-hidden"
                  onClick={() => setSidebarOpen(false)}
                >
                  {/* Animated background on hover */}
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute inset-0 border border-white/0 group-hover:border-white/10 rounded-xl transition-all duration-300" />
                  
                  {/* Icon with gradient on hover */}
                  <div className="relative z-10 p-2 rounded-lg bg-white/5 group-hover:bg-white/10 transition-all duration-300">
                    <item.icon className="w-5 h-5 group-hover:scale-110 transition-transform duration-300" />
                  </div>
                  <span className="relative z-10 font-medium group-hover:text-blue-400 transition-colors duration-300">{item.name}</span>
                  
                  {/* Slide indicator */}
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-0 group-hover:h-8 bg-gradient-to-b from-blue-500 to-cyan-500 rounded-r-full transition-all duration-300" />
                </Link>
              ))}
            </nav>

            {/* User Menu */}
            <div className="p-4 border-t border-white/10">
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="group w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 transition-all duration-300 border border-white/0 hover:border-white/10"
                >
                  {user?.avatar ? (
                    <div className="relative">
                      <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full blur opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
                      <Image
                        src={`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${user.avatar.startsWith('a_') ? 'gif' : 'png'}`}
                        alt={user.username}
                        width={32}
                        height={32}
                        className="rounded-full relative z-10 ring-2 ring-white/10 group-hover:ring-blue-500/50 transition-all duration-300"
                      />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center ring-2 ring-white/10 group-hover:ring-blue-500/50 transition-all duration-300">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                  <div className="flex-1 text-left">
                    <div className="text-sm font-medium group-hover:text-blue-400 transition-colors">{user?.username}</div>
                    <div className="text-xs text-gray-400 flex items-center gap-1">
                      <Coins className="w-3 h-3" />
                      {formatNumber(totalCoins)}
                    </div>
                  </div>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown */}
                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute bottom-full left-0 right-0 mb-2 bg-black/95 backdrop-blur-2xl border border-white/20 rounded-xl overflow-hidden shadow-2xl"
                    >
                      <Link
                        href="/dashboard/settings"
                        className="group flex items-center gap-3 px-4 py-3 hover:bg-white/10 transition-all duration-300 relative overflow-hidden"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setSidebarOpen(false);
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/5 to-blue-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                        <Settings className="w-4 h-4 relative z-10 group-hover:rotate-90 transition-transform duration-300" />
                        <span className="relative z-10">Ayarlar</span>
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="group w-full flex items-center gap-3 px-4 py-3 hover:bg-red-500/10 transition-all duration-300 text-red-400 relative overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-red-500/0 via-red-500/10 to-red-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                        <LogOut className="w-4 h-4 relative z-10 group-hover:translate-x-1 transition-transform duration-300" />
                        <span className="relative z-10">Çıkış Yap</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="lg:ml-64 relative z-10">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-black/70 backdrop-blur-2xl border-b border-white/10">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="lg:hidden" /> {/* Spacer for mobile */}
            
            <div className="flex items-center gap-4">
              {/* Coin Display */}
              <div className="group relative flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/20 hover:border-yellow-500/40 transition-all duration-300">
                <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/0 via-yellow-500/5 to-yellow-500/0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <Coins className="w-5 h-5 text-yellow-400 group-hover:rotate-180 transition-transform duration-500 relative z-10" />
                <span className="font-semibold relative z-10">{formatNumber(totalCoins)}</span>
              </div>

              {/* User Avatar (Desktop) */}
              <div className="hidden lg:flex items-center gap-3 px-4 py-2 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 transition-all duration-300 group">
                {user?.avatar ? (
                  <div className="relative">
                    <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full blur opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
                    <Image
                      src={`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${user.avatar.startsWith('a_') ? 'gif' : 'png'}`}
                      alt={user.username}
                      width={40}
                      height={40}
                      className="rounded-full relative z-10 ring-2 ring-white/10 group-hover:ring-blue-500/50 transition-all duration-300"
                    />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center ring-2 ring-white/10 group-hover:ring-blue-500/50 transition-all duration-300">
                    <User className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <div className="text-sm font-medium group-hover:text-blue-400 transition-colors">{user?.username}</div>
                  <div className="text-xs text-gray-400">#{user?.discriminator}</div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">
          {children}
        </main>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
