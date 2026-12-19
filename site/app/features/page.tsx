'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { 
  Bot, Shield, ArrowLeft, Sparkles, Users, Mic, Settings, 
  Gamepad2, TrendingUp, Coins, Lock, AlertTriangle, Database,
  MessageSquare, Clock, FileText, Ban, UserCheck, Zap, Link2,
  Eye, ShieldAlert, Archive, Command, Terminal
} from 'lucide-react';

const modFeatures = [
  {
    id: 'private-rooms',
    icon: Users,
    title: 'Özel Oda Sistemi',
    category: 'Ses Sistemi',
    description: 'Kullanıcılarınız kendi özel ses odalarını oluşturabilir ve tam kontrol sahibi olabilir.',
    howTo: [
      {
        step: '1. Ayarları Yapın',
        detail: 'Dashboard\'dan Moderasyon > Ayarlar > Özel Oda Sistemi bölümüne gidin.',
        commands: []
      },
      {
        step: '2. Ana Kanalı Seçin',
        detail: 'Kullanıcıların katılması gereken ses kanalını seçin. Bu kanala katılan herkes otomatik olarak yeni bir oda alır.',
        commands: []
      },
      {
        step: '3. Oda Kategorisini Belirleyin',
        detail: 'Oluşturulacak özel odaların hangi kategoride açılacağını seçin.',
        commands: []
      },
      {
        step: '4. Kullanıcı Komutları',
        detail: 'Kullanıcılar odalarını yönetmek için bu komutları kullanabilir:',
        commands: [
          '.oda limit <sayı> - Oda kullanıcı limitini ayarla (1-99)',
          '.oda isim <isim> - Oda ismini değiştir',
          '.oda kilit - Odayı kilitle/aç',
          '.oda gizle - Odayı gizle/göster',
          '.oda yetkili <@kullanıcı> - Kullanıcıya oda yetkisi ver',
          '.oda kick <@kullanıcı> - Kullanıcıyı odadan at',
        ]
      }
    ],
    tips: [
      'Oda sahibi ses kanalından ayrılınca oda otomatik kapanır',
      'Oda boş kalırsa 5 dakika içinde silinir',
      'Kullanıcılar kendi odalarında tam yetkiye sahiptir',
    ]
  },
  {
    id: 'russian-roulette',
    icon: Gamepad2,
    title: 'Rus Ruleti Oyunu',
    category: 'Oyunlar',
    description: 'Coinlerini riske at! 6 kurşundan birini çek. Şansın yaver giderse coinlerin katlanır!',
    howTo: [
      {
        step: '1. Oyunu Başlat',
        detail: 'Rus ruleti oynamak için komutu kullan:',
        commands: ['.rusrulet <miktar> - Belirtilen miktar ile rus ruleti oyna']
      },
      {
        step: '2. Nasıl Çalışır?',
        detail: '6 mermi yuvasından 1 tanesi dolu. Her oyunda:',
        commands: [
          '• 1/6 şans ile kaybedersin (Coinler gider)',
          '• 5/6 şans ile kazanırsın (Coinler 1.5x artar)',
          '• Minimum bahis: 100 coin',
          '• Maximum bahis: 50,000 coin'
        ]
      },
      {
        step: '3. İstatistikler',
        detail: 'Oyun geçmişini görüntüle:',
        commands: ['.gamestat - Tüm oyun istatistiklerini göster']
      }
    ],
    tips: [
      'Küçük miktarlarla başla ve tecrübe kazan',
      'Yüksek risk = yüksek ödül!',
      'Liderlik tablosunda en iyi oyuncular gösterilir',
      'Sorumlu oyna - bütün coinlerini riske atma!',
    ]
  },
  {
    id: 'level-system',
    icon: TrendingUp,
    title: 'Seviye Sistemi',
    category: 'Ekonomi & Aktivite',
    description: 'Mesaj atarak XP kazan, seviye atla ve ödüller kazan. Liderlik tablosunda zirveye çık!',
    howTo: [
      {
        step: '1. Sistemi Aktifleştir',
        detail: 'Dashboard > Moderasyon > Stats sekmesinden seviye sistemini aktifleştirin.',
        commands: []
      },
      {
        step: '2. XP Kazanımı',
        detail: 'Kullanıcılar her mesaj attığında XP kazanır:',
        commands: [
          '• Her mesaj: 15-25 XP',
          '• Spam koruması: 60 saniye cooldown',
          '• Seviye atlama formülü: XP = seviye² × 100',
        ]
      },
      {
        step: '3. Liderlik Tablosu',
        detail: 'En aktif kullanıcıları görüntüle:',
        commands: [
          '.top level - Seviye liderlik tablosu',
          '.rank [@kullanıcı] - Seviye ve rank bilgisi',
        ]
      },
      {
        step: '4. Seviye Rolleri',
        detail: 'Dashboard\'dan belirli seviyelere özel rol ödülleri ayarlayın (Yakında!)',
        commands: []
      }
    ],
    tips: [
      'Kaliteli içerik üret, spam yapma',
      'Aktif ol, sohbete katıl',
      'Level 100\'e ulaşan ilk 10 kişi özel rozet kazanır!',
    ]
  },
  {
    id: 'custom-commands',
    icon: Terminal,
    title: 'Özel Komutlar',
    category: 'Özelleştirme',
    description: 'Kendi özel komutlarınızı oluşturun. Basit yanıtlardan karmaşık işlemlere kadar her şey!',
    howTo: [
      {
        step: '1. Dashboard\'dan Ekle',
        detail: 'Dashboard > Sunucu > Özel Komutlar bölümünden yeni komut oluştur.',
        commands: []
      },
      {
        step: '2. API ile Ekle',
        detail: 'Özel komut API endpoint\'i kullan (Gelişmiş):',
        commands: [
          'POST /api/custom-commands',
          'Body: { name, response, description }',
        ]
      },
      {
        step: '3. Değişkenler',
        detail: 'Yanıtlarınızda kullanabileceğiniz dinamik değişkenler:',
        commands: [
          '{user} - Komutu kullanan kişinin adı',
          '{mention} - Kullanıcıyı mention et',
          '{server} - Sunucu adı',
          '{members} - Toplam üye sayısı',
          '{random:1-100} - Rastgele sayı',
        ]
      },
      {
        step: '4. Örnek Komutlar',
        detail: 'İşte popüler özel komut örnekleri:',
        commands: [
          '.kurallar → Sunucu kurallarını göster',
          '.merhaba → "Merhaba {mention}! Hoş geldin!"',
          '.sayı → "Rastgele sayın: {random:1-100}"',
        ]
      }
    ],
    tips: [
      'Komut isimleri benzersiz olmalı',
      'Spam komutları oluşturma',
      'Embed mesajlar için Dashboard\'u kullan',
    ]
  },
  {
    id: 'economy',
    icon: Coins,
    title: 'Ekonomi Sistemi',
    category: 'Ekonomi',
    description: 'Coin kazan, harca, yatırım yap! Tam teşekküllü ekonomi sistemi.',
    howTo: [
      {
        step: '1. Coin Kazanma',
        detail: 'Farklı yollarla coin kazanabilirsin:',
        commands: [
          '.daily - Günlük 1000 coin',
          '.cash [@kullanıcı] - Bakiye görüntüle',
          'Oyunlar - Blackjack, slot, coinflip',
          'Aktivite - Mesaj atarak XP ve coin kazan',
        ]
      },
      {
        step: '2. Mağaza',
        detail: 'Coinlerle alışveriş yap:',
        commands: [
          '.shop - Mağazayı görüntüle',
          '.buy <ürün> - Ürün satın al',
          '.envanter - Envanterini gör',
          '.use <ürün> - Ürünü kullan',
        ]
      },
      {
        step: '3. Para Transferi',
        detail: 'Kullanıcılar arası işlemler:',
        commands: [
          '.send <@kullanıcı> <miktar> - Para gönder',
          '.rich - En zenginler listesi',
        ]
      },
      {
        step: '4. Banka',
        detail: 'Coinlerini güvende tut:',
        commands: [
          '.bank - Banka bakiyesi',
          '.deposit <miktar> - Bankaya yatır',
          '.withdraw <miktar> - Bankadan çek',
          'Bankada günlük %2 faiz kazanırsın!',
        ]
      }
    ],
    tips: [
      'Coinlerini bankaya yatır, faiz kazan',
      'Günlük ödülünü unutma!',
      'Oyunlarla risk alarak daha fazla coin kazan',
    ]
  },
];

const guardFeatures = [
  {
    id: 'url-protection',
    icon: Link2,
    title: 'URL Koruması',
    category: 'Koruma',
    description: 'Zararlı ve izinsiz linkleri otomatik tespit edip engelleyin. Phishing ve scam koruması.',
    howTo: [
      {
        step: '1. Korumayı Aktifleştir',
        detail: 'Dashboard > Guard > Ayarlar > URL Koruması bölümünden açın.',
        commands: []
      },
      {
        step: '2. Whitelist Ekle',
        detail: 'Güvenli siteleri whitelist\'e ekleyin:',
        commands: [
          'Dashboard > Guard > URL Whitelist',
          'Discord.com, YouTube.com gibi güvenli siteler otomatik whitelist\'te',
        ]
      },
      {
        step: '3. Ceza Ayarları',
        detail: 'İhlal durumunda ne olacağını ayarlayın:',
        commands: [
          '• Mesajı sil',
          '• Kullanıcıyı uyar',
          '• Timeout ver (1 saat)',
          '• Otomatik ban',
        ]
      },
      {
        step: '4. İstisna Rolleri',
        detail: 'Belirli rollere izin verin (Moderatör, Yönetici vs.)',
        commands: []
      }
    ],
    tips: [
      'Phishing saldırılarından %99 koruma',
      'Yeni zararlı domainler otomatik eklenir',
      'Whitelist\'e kendi sitenizi ekleyin',
      'Mod loglarından ihlalleri takip edin',
    ]
  },
  {
    id: 'punishment-system',
    icon: Ban,
    title: 'Ceza Sistemi',
    category: 'Moderasyon',
    description: 'Tüm ceza komutlarını tek yerden yönetin. Otomatik log, süre bitimi ve daha fazlası!',
    howTo: [
      {
        step: '1. Ceza Komutları',
        detail: 'Guard Bot\'un güçlü ceza komutları:',
        commands: [
          '.ban <@kullanıcı> [süre] [sebep] - Kullanıcıyı banla',
          '.unban <user-id> - Banı kaldır',
          '.kick <@kullanıcı> [sebep] - Kullanıcıyı at',
          '.mute <@kullanıcı> [süre] [sebep] - Sustur',
          '.unmute <@kullanıcı> - Susturmayı kaldır',
          '.warn <@kullanıcı> [sebep] - Uyar',
          '.sicil <@kullanıcı> - Ceza geçmişini gör',
        ]
      },
      {
        step: '2. Süre Formatları',
        detail: 'Esnek süre sistemi:',
        commands: [
          's = saniye (örn: 30s)',
          'm = dakika (örn: 15m)',
          'h = saat (örn: 24h)',
          'd = gün (örn: 7d)',
          'Süre belirtmezsen kalıcı olur',
        ]
      },
      {
        step: '3. Dashboard Yönetimi',
        detail: 'Dashboard > Moderasyon > Siciller sekmesinden:',
        commands: [
          '• Tüm cezaları görüntüle',
          '• Filtrele (tip, durum, yetkili)',
          '• Ceza sil veya düzenle',
          '• İstatistikleri incele',
        ]
      },
      {
        step: '4. Otomatik İşlemler',
        detail: 'Guard Bot otomatik olarak:',
        commands: [
          '✓ Süresi biten cezaları kaldırır',
          '✓ Mod log\'a tüm işlemleri kaydeder',
          '✓ DM ile kullanıcıyı bilgilendirir',
          '✓ Sicil sistemine işler',
        ]
      }
    ],
    tips: [
      'Sebep yazmayı unutma - mod logda gözükür',
      'Süre belirtmezsen kalıcı olur!',
      'Sicil sisteminden kullanıcı geçmişini takip et',
      '3+ uyarısı olan kullanıcılar otomatik mute yiyebilir',
    ]
  },
  {
    id: 'backup-system',
    icon: Archive,
    title: 'Yedekleme Sistemi',
    category: 'Güvenlik',
    description: 'Sunucunuzu otomatik yedekleyin. Rol, kanal ve izinleriniz güvende!',
    howTo: [
      {
        step: '1. Otomatik Yedekleme',
        detail: 'Dashboard > Guard > Yedekler bölümünden:',
        commands: [
          '• Otomatik yedekleme aralığı seç (1h, 6h, 12h, 24h)',
          '• Maximum 10 yedek saklanır',
          '• En eski yedek otomatik silinir',
        ]
      },
      {
        step: '2. Manuel Yedek',
        detail: 'İstediğin zaman manuel yedek al:',
        commands: [
          '.backup create [isim] - Yeni yedek oluştur',
          '.backup list - Yedekleri listele',
        ]
      },
      {
        step: '3. Yedeklenen Veriler',
        detail: 'Neleri yedekliyoruz:',
        commands: [
          '✓ Tüm roller ve renkleri',
          '✓ Rol izinleri',
          '✓ Kanal yapısı',
          '✓ Kanal izinleri',
          '✓ Emoji ve stickerlar',
          '✓ Sunucu ayarları',
        ]
      },
      {
        step: '4. Geri Yükleme',
        detail: 'Disaster recovery:',
        commands: [
          'Dashboard\'dan yedek seç → "Geri Yükle"',
          'Sadece eksik olanları geri yükle (önerilen)',
          'veya tümünü sıfırdan yükle',
        ]
      }
    ],
    tips: [
      'Büyük değişiklikler yapmadan önce yedek al!',
      'Yedeklemeler saniyeler içinde tamamlanır',
      'Raid durumunda hızlıca geri yükle',
      'Yedekler sunucu dışında güvenli şekilde saklanır',
    ]
  },
  {
    id: 'anti-raid',
    icon: ShieldAlert,
    title: 'Raid Koruması',
    category: 'Koruma',
    description: 'Sunucunuzu raid saldırılarından koruyun. Otomatik tespit ve engelleme.',
    howTo: [
      {
        step: '1. Korumayı Yapılandır',
        detail: 'Dashboard > Guard > Ayarlar > Raid Koruması:',
        commands: [
          'Koruma seviyesi: Düşük, Orta, Yüksek',
          'Yeni hesap limiti: 7 gün (ayarlanabilir)',
          'Maksimum katılım: 5 kişi / 10 saniye',
        ]
      },
      {
        step: '2. Otomatik İşlemler',
        detail: 'Raid tespit edildiğinde Guard Bot:',
        commands: [
          '🛡️ Sunucuyu kilitle (yeni katılım kapalı)',
          '🚫 Şüpheli hesapları banla',
          '📢 Yöneticileri bilgilendir',
          '📊 Raid logunu kaydet',
        ]
      },
      {
        step: '3. Whitelist',
        detail: 'Güvenilir kullanıcıları whitelist\'e ekle:',
        commands: [
          'Dashboard > Guard > Whitelist',
          'Whitelist\'tekiler raid korumasından muaf',
        ]
      },
      {
        step: '4. Manuel Müdahale',
        detail: 'Acil durumda komutlar:',
        commands: [
          '.guard lock - Sunucuyu kilitle',
          '.guard unlock - Kilidi aç',
          '.guard raidmode - Raid modunu aktif et',
        ]
      }
    ],
    tips: [
      'Raid tespit algoritması sürekli güncellenir',
      'Yanlış pozitif oranı %0.1\'den düşük',
      'Önemli: Whitelist\'e güvendiğin kişileri ekle',
      'Raid sonrası logları incele, öğren',
    ]
  },
  {
    id: 'mod-log',
    icon: FileText,
    title: 'Mod Log Sistemi',
    category: 'Loglama',
    description: 'Sunucudaki her şey kaydedilir. Kim, ne zaman, ne yaptı - hepsi burada!',
    howTo: [
      {
        step: '1. Log Kanalları',
        detail: 'Dashboard > Guard > Log Ayarları\'ndan kanalları seçin:',
        commands: [
          '📝 Mesaj Log - Silinen/düzenlenen mesajlar',
          '👤 Üye Log - Katılım/ayrılma',
          '⚠️ Mod Log - Moderasyon işlemleri',
          '🔧 Sunucu Log - Sunucu değişiklikleri',
          '🎭 Rol Log - Rol işlemleri',
        ]
      },
      {
        step: '2. Mesaj Logları',
        detail: 'Silinen ve düzenlenen mesajlar:',
        commands: [
          '• Mesaj içeriği (eski ve yeni)',
          '• Kim sildi/düzenledi',
          '• Hangi kanalda',
          '• Zaman damgası',
          '• Ekleri (resim, dosya)',
        ]
      },
      {
        step: '3. Mod İşlemleri',
        detail: 'Tüm moderasyon aktiviteleri:',
        commands: [
          'Ban, kick, mute işlemleri',
          'Rol verme/alma',
          'Kanal oluşturma/silme',
          'İzin değişiklikleri',
        ]
      },
      {
        step: '4. Dashboard Görüntüleme',
        detail: 'Dashboard > Moderasyon > Silinen Mesajlar:',
        commands: [
          'Son 30 günün mesajlarını ara',
          'Kullanıcıya, kanala göre filtrele',
          'Ekleri görüntüle',
        ]
      }
    ],
    tips: [
      'Loglar 30 gün saklanır',
      'Özel mesajlar loglanmaz (gizlilik)',
      'Bot mesajları loglanmaz (spam önleme)',
      'Logları düzenli incele, trendleri yakala',
    ]
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Background */}
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#1a1a2e_1px,transparent_1px),linear-gradient(to_bottom,#1a1a2e_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-20" />
      <div className="fixed inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-red-500/5" />

      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-black/40 backdrop-blur-xl border-b border-white/5">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Bot className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold">Miguelity</span>
          </Link>
          
          <Link
            href="/"
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Ana Sayfa
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-16 px-6">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 mb-6">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-purple-300">Detaylı Dokümantasyon</span>
            </div>
            
            <h1 className="text-6xl md:text-7xl font-black mb-6">
              <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                Bot Özellikleri
              </span>
            </h1>
            
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Miguelity Bot'un tüm özelliklerini keşfedin. Nasıl kullanılır, ipuçları ve daha fazlası!
            </p>
          </motion.div>
        </div>
      </section>

      {/* Mod Bot Features */}
      <section className="relative py-12 px-6">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="mb-12"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500">
                <Bot className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-4xl font-black">Mod Bot Özellikleri</h2>
                <p className="text-gray-400">Eğlence, ekonomi ve topluluk için</p>
              </div>
            </div>
          </motion.div>

          <div className="space-y-8">
            {modFeatures.map((feature, index) => (
              <motion.div
                key={feature.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="relative group"
              >
                <div className="p-8 rounded-3xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 hover:border-white/20 transition-all backdrop-blur-sm">
                  {/* Header */}
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-8">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex-shrink-0">
                        <feature.icon className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-3xl font-bold">{feature.title}</h3>
                          <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/30">
                            {feature.category}
                          </span>
                        </div>
                        <p className="text-gray-400 text-lg leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* How To */}
                  <div className="space-y-6 mb-6">
                    <h4 className="text-xl font-bold text-blue-400 flex items-center gap-2">
                      <Settings className="w-5 h-5" />
                      Nasıl Kullanılır?
                    </h4>
                    
                    {feature.howTo.map((step, i) => (
                      <div key={i} className="pl-6 border-l-2 border-blue-500/30">
                        <div className="font-bold text-lg mb-2">{step.step}</div>
                        <p className="text-gray-400 mb-3">{step.detail}</p>
                        {step.commands.length > 0 && (
                          <div className="space-y-2">
                            {step.commands.map((cmd, j) => (
                              <code 
                                key={j}
                                className="block px-4 py-2 rounded-lg bg-black/40 text-cyan-300 text-sm font-mono border border-white/5"
                              >
                                {cmd}
                              </code>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Tips */}
                  {feature.tips.length > 0 && (
                    <div className="p-6 rounded-2xl bg-blue-500/10 border border-blue-500/20">
                      <h4 className="text-lg font-bold text-blue-400 mb-3 flex items-center gap-2">
                        <Sparkles className="w-5 h-5" />
                        İpuçları
                      </h4>
                      <ul className="space-y-2">
                        {feature.tips.map((tip, i) => (
                          <li key={i} className="flex items-start gap-2 text-gray-300">
                            <span className="text-blue-400 mt-1">💡</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Guard Bot Features */}
      <section className="relative py-12 px-6">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="mb-12"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-red-500 to-orange-500">
                <Shield className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-4xl font-black">Guard Bot Özellikleri</h2>
                <p className="text-gray-400">Güvenlik ve koruma sistemleri</p>
              </div>
            </div>
          </motion.div>

          <div className="space-y-8">
            {guardFeatures.map((feature, index) => (
              <motion.div
                key={feature.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="relative group"
              >
                <div className="p-8 rounded-3xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 hover:border-white/20 transition-all backdrop-blur-sm">
                  {/* Header */}
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-8">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="p-3 rounded-2xl bg-gradient-to-br from-red-500 to-orange-500 flex-shrink-0">
                        <feature.icon className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-3xl font-bold">{feature.title}</h3>
                          <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-300 text-xs font-bold border border-red-500/30">
                            {feature.category}
                          </span>
                        </div>
                        <p className="text-gray-400 text-lg leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* How To */}
                  <div className="space-y-6 mb-6">
                    <h4 className="text-xl font-bold text-red-400 flex items-center gap-2">
                      <Settings className="w-5 h-5" />
                      Nasıl Kullanılır?
                    </h4>
                    
                    {feature.howTo.map((step, i) => (
                      <div key={i} className="pl-6 border-l-2 border-red-500/30">
                        <div className="font-bold text-lg mb-2">{step.step}</div>
                        <p className="text-gray-400 mb-3">{step.detail}</p>
                        {step.commands.length > 0 && (
                          <div className="space-y-2">
                            {step.commands.map((cmd, j) => (
                              <code 
                                key={j}
                                className="block px-4 py-2 rounded-lg bg-black/40 text-orange-300 text-sm font-mono border border-white/5"
                              >
                                {cmd}
                              </code>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Tips */}
                  {feature.tips.length > 0 && (
                    <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20">
                      <h4 className="text-lg font-bold text-red-400 mb-3 flex items-center gap-2">
                        <ShieldAlert className="w-5 h-5" />
                        Güvenlik İpuçları
                      </h4>
                      <ul className="space-y-2">
                        {feature.tips.map((tip, i) => (
                          <li key={i} className="flex items-start gap-2 text-gray-300">
                            <span className="text-red-400 mt-1">🛡️</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-20 px-6">
        <div className="container mx-auto max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center p-12 rounded-3xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-white/10 backdrop-blur-sm"
          >
            <Sparkles className="w-16 h-16 mx-auto mb-6 text-blue-400" />
            <h2 className="text-4xl font-black mb-4">Hemen Başla!</h2>
            <p className="text-gray-400 text-lg mb-8 max-w-2xl mx-auto">
              Miguelity Bot'u sunucunuza ekleyin ve tüm bu özelliklerin keyfini çıkarın.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/"
                className="group relative px-10 py-5 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 transition-all duration-300 font-bold text-lg overflow-hidden"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <Bot className="w-5 h-5" />
                  Bot Davet Et
                </span>
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              </Link>
              
              <Link
                href="/auth/login"
                className="px-10 py-5 rounded-2xl bg-white/5 hover:bg-white/10 border-2 border-white/10 hover:border-white/20 backdrop-blur-sm transition-all duration-300 font-bold text-lg"
              >
                Dashboard
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative py-12 px-6 border-t border-white/5">
        <div className="container mx-auto text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Bot className="w-6 h-6 text-blue-400" />
            <span className="text-xl font-bold">Miguelity Bot</span>
          </div>
          <p className="text-gray-500 text-sm">© 2024 Miguelity Bot - Tüm hakları saklıdır</p>
        </div>
      </footer>
    </div>
  );
}
