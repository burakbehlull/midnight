'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { 
  Bot, 
  Shield, 
  Gamepad2, 
  Coins, 
  Users, 
  Zap,
  ArrowRight,
  Sparkles,
  Lock,
  TrendingUp,
} from 'lucide-react';

const botFeatures = [
  {
    id: 'main',
    name: 'Ana Bot',
    tagline: 'Eğlence & Ekonomi',
    color: 'from-blue-500 via-cyan-500 to-blue-600',
    icon: Bot,
    rating: 4.9,
    inviteUrl: process.env.NEXT_PUBLIC_MAIN_BOT_INVITE_URL,
    features: [
      { icon: Gamepad2, text: '15+ Oyun' },
      { icon: Coins, text: 'Ekonomi Sistemi' },
      { icon: TrendingUp, text: 'Leveling' },
      { icon: Sparkles, text: 'Özel Komutlar' },
    ],
    description: 'Ekonomi sistemi, 15+ farklı oyun, leveling, özel komutlar ve daha fazlası!',
  },
  {
    id: 'guard',
    name: 'Guard Bot',
    tagline: 'Güvenlik & Koruma',
    color: 'from-red-500 via-pink-500 to-red-600',
    icon: Shield,
    rating: 5.0,
    inviteUrl: process.env.NEXT_PUBLIC_GUARD_BOT_INVITE_URL,
    features: [
      { icon: Shield, text: 'Raid Koruması' },
      { icon: Lock, text: 'Anti-Spam' },
      { icon: Users, text: 'Whitelist' },
      { icon: Zap, text: 'Otomatik Ban' },
    ],
    description: 'Sunucunuzu raid, spam ve zararlı aktivitelerden korur. 7/24 güvenlik.',
  },
];

const stats = [
  { value: '10K+', label: 'Aktif Sunucu' },
  { value: '500K+', label: 'Kullanıcı' },
  { value: '99.9%', label: 'Uptime' },
  { value: '1M+', label: 'Günlük Komut' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-hidden">
      {/* Animated Background Grid */}
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#1a1a2e_1px,transparent_1px),linear-gradient(to_bottom,#1a1a2e_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-20" />
      <div className="fixed inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-red-500/5" />

      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-black/40 backdrop-blur-xl border-b border-white/5">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Bot className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold">Midnight</span>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-6"
          >
            <Link href="/features" className="text-gray-400 hover:text-white transition-colors hidden md:block">
              Özellikler
            </Link>
            <Link href="/features#docs" className="text-gray-400 hover:text-white transition-colors hidden md:block">
              Dokümantasyon
            </Link>
            <Link href="#bots" className="text-gray-400 hover:text-white transition-colors hidden md:block">
              Botlar
            </Link>
            <Link
              href="/auth/login"
              className="group relative px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 transition-all duration-300 font-semibold overflow-hidden"
            >
              <span className="relative z-10">Dashboard</span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </Link>
          </motion.div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 mb-6">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span className="text-sm text-blue-300">Discord'ta En İyi Deneyim</span>
            </div>
            
            <h1 className="text-7xl md:text-8xl font-black mb-6 leading-tight">
              <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500 bg-clip-text text-transparent">
                Midnight Bot
              </span>
            </h1>
            
            <p className="text-xl text-gray-400 mb-12 max-w-2xl mx-auto leading-relaxed">
              Discord sunucunuz için en güçlü bot ekosistemi. Ekonomi, oyunlar ve tam güvenlik.
            </p>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto mb-16">
              {stats.map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + index * 0.1 }}
                  className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm"
                >
                  <div className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-400">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Bot Cards - Nintendo Switch Style */}
          <div id="bots" className="relative">
            <div className="flex flex-col md:flex-row items-center justify-center gap-8">
              {botFeatures.map((bot, index) => (
                <motion.div
                  key={bot.id}
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + index * 0.2, duration: 0.8 }}
                  whileHover={{ y: -10, scale: 1.02 }}
                  className="w-full max-w-md"
                >
                  <Link
                    href={bot.inviteUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <div className={`relative p-8 rounded-3xl bg-gradient-to-br ${bot.color} shadow-2xl overflow-hidden group cursor-pointer transform transition-all duration-500 hover:scale-[1.02]`}>
                      {/* Animated Border */}
                      <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-white/0 via-white/20 to-white/0 opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-500" />
                      
                      {/* Pattern Overlay */}
                      <div className="absolute inset-0 opacity-10">
                        <div className="absolute inset-0" style={{
                          backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)',
                          backgroundSize: '20px 20px'
                        }} />
                      </div>
                      
                      {/* Content */}
                      <div className="relative z-10">
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                          <div className="p-3 rounded-2xl bg-black/20 backdrop-blur-sm group-hover:scale-110 transition-transform duration-300">
                            <bot.icon className="w-10 h-10" />
                          </div>
                          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/30 backdrop-blur-sm border border-white/20">
                            <Sparkles className="w-4 h-4 animate-pulse" />
                            <span className="font-bold text-lg">{bot.rating}</span>
                          </div>
                        </div>

                        {/* Title */}
                        <div className="mb-6">
                          <h3 className="text-4xl font-black mb-2 group-hover:scale-105 transition-transform duration-300 origin-left">
                            {bot.name}
                          </h3>
                          <p className="text-white/90 text-sm font-medium">{bot.tagline}</p>
                        </div>

                        {/* Features Grid */}
                        <div className="grid grid-cols-2 gap-3 mb-6">
                          {bot.features.map((feature, i) => (
                            <div 
                              key={i} 
                              className="flex items-center gap-2 p-2 rounded-lg bg-black/20 backdrop-blur-sm border border-white/10 group-hover:bg-black/30 transition-colors"
                            >
                              <feature.icon className="w-5 h-5 flex-shrink-0" />
                              <span className="font-semibold text-sm">{feature.text}</span>
                            </div>
                          ))}
                        </div>

                        {/* Description */}
                        <p className="text-sm text-white/80 mb-6 leading-relaxed">
                          {bot.description}
                        </p>

                        {/* CTA Button with 3D effect */}
                        <div className="relative">
                          <div className="absolute inset-0 bg-black/40 rounded-2xl blur-lg transform translate-y-2" />
                          <div className="relative flex items-center justify-between p-5 rounded-2xl bg-black/40 backdrop-blur-md group-hover:bg-black/50 transition-all duration-300 border border-white/20">
                            <span className="font-black text-lg">Davet Et</span>
                            <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform duration-300" />
                          </div>
                        </div>
                      </div>

                      {/* Shine Effect - Multiple Layers */}
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                      <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Dashboard CTA */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="text-center mt-16 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              href="/features"
              className="group relative px-10 py-5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 transition-all duration-300 font-bold text-lg overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                Tüm Özellikleri Gör
              </span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </Link>
            
            <Link
              href="/auth/login"
              className="group relative px-10 py-5 rounded-2xl bg-white/5 hover:bg-white/10 border-2 border-white/10 hover:border-white/20 backdrop-blur-sm transition-all duration-300 font-bold text-lg"
            >
              <span className="flex items-center gap-2">
                Dashboard'a Git
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative py-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-5xl font-black mb-4">Öne Çıkan Özellikler</h2>
            <p className="text-gray-400 text-xl">Midnight Bot ile sunucunuzu bir üst seviyeye taşıyın</p>
          </motion.div>

          {/* Featured Highlights - 3 Main Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {[
              {
                icon: Users,
                title: 'Özel Oda Sistemi',
                badge: 'MOD BOT',
                desc: 'Kullanıcılar kendi özel ses odalarını oluşturabilir. Oda ismi, limit, kilit ve daha fazlası!',
                color: 'from-blue-500 to-cyan-500',
                features: ['Otomatik oda oluşturma', 'Özelleştirilebilir ayarlar', 'Yönetim paneli']
              },
              {
                icon: Gamepad2,
                title: 'Rus Ruleti Oyunu',
                badge: 'MOD BOT',
                desc: '15+ oyun arasından en heyecanlı! Coinlerini riske at, büyük ödüller kazan veya kaybet.',
                color: 'from-purple-500 to-pink-500',
                features: ['Yüksek risk/ödül', 'Ekonomi entegrasyonu', 'Liderlik tablosu']
              },
              {
                icon: Shield,
                title: 'URL Koruması',
                badge: 'GUARD BOT',
                desc: 'Zararlı linkleri otomatik tespit edip engelleyin. Whitelist ile güvenli sitelere izin verin.',
                color: 'from-red-500 to-orange-500',
                features: ['Otomatik link tarama', 'Whitelist sistemi', 'Anlık bildirimler']
              },
            ].map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8 }}
                className="group relative"
              >
                <div className="relative h-full p-8 rounded-3xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 backdrop-blur-sm hover:border-white/20 transition-all overflow-hidden">
                  {/* Gradient Glow */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-10 blur-2xl transition-opacity duration-500`} />
                  
                  {/* Badge */}
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r ${feature.color} text-xs font-bold mb-4`}>
                    <Sparkles className="w-3 h-3" />
                    {feature.badge}
                  </div>
                  
                  {/* Icon */}
                  <div className="relative mb-6">
                    <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-br ${feature.color} group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                      <feature.icon className="w-10 h-10" />
                    </div>
                  </div>
                  
                  {/* Content */}
                  <div className="relative space-y-4">
                    <h3 className="text-2xl font-bold group-hover:text-white transition-colors">
                      {feature.title}
                    </h3>
                    <p className="text-gray-400 leading-relaxed">{feature.desc}</p>
                    
                    {/* Feature List */}
                    <ul className="space-y-2">
                      {feature.features.map((item, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-gray-500">
                          <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${feature.color}`} />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  {/* Shine Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                </div>
              </motion.div>
            ))}
          </div>

          {/* Why Midnight Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: 'Hızlı & Güvenilir', desc: '99.9% uptime, düşük gecikme', color: 'from-yellow-500 to-orange-500' },
              { icon: Shield, title: 'Güvenli', desc: 'Sunucunuz 7/24 koruması altında', color: 'from-green-500 to-emerald-500' },
              { icon: Sparkles, title: 'Özelleştirilebilir', desc: 'Her şey sizin kontrolünüzde', color: 'from-purple-500 to-pink-500' },
            ].map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8, scale: 1.02 }}
                className="group relative p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-white/20 transition-all overflow-hidden"
              >
                {/* Gradient Glow */}
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-20 transition-opacity duration-500`} />
                
                {/* Icon Container */}
                <div className="relative mb-6">
                  <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-br ${feature.color} group-hover:scale-110 transition-transform duration-300`}>
                    <feature.icon className="w-8 h-8" />
                  </div>
                </div>
                
                {/* Content */}
                <div className="relative">
                  <h3 className="text-2xl font-bold mb-3 group-hover:text-white transition-colors">{feature.title}</h3>
                  <p className="text-gray-400 leading-relaxed">{feature.desc}</p>
                </div>
                
                {/* Corner Accent */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-white/5 to-transparent rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative py-12 px-6 border-t border-white/5">
        <div className="container mx-auto text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Bot className="w-6 h-6 text-blue-400" />
            <span className="text-xl font-bold">Midnight Bot</span>
          </div>
          <p className="text-gray-400 text-sm mb-4">Discord'ta en iyi bot deneyimi</p>
          <div className="flex items-center justify-center gap-6 text-sm text-gray-500">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Gizlilik
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Şartlar
            </Link>
          </div>
          <p className="mt-6 text-xs text-gray-600">© 2024 Midnight Bot</p>
        </div>
      </footer>
    </div>
  );
}
