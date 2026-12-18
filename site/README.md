# 🌙 Midnight Bot Dashboard

Modern Nintendo Switch tarzında tasarlanmış Discord bot yönetim paneli.

## 🚀 Hızlı Başlangıç

### Development

```bash
# Dependencies kur
npm install

# Development server başlat
npm run dev

# http://localhost:3000 adresinde çalışır
```

### Production Build

```bash
# Build
npm run build

# Start
npm start
```

## 🌐 Vercel Deploy

**Hızlı deploy:**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/midnight-bot/tree/main/site)

**Manuel deploy için:**
1. [Vercel hesabı](https://vercel.com) oluştur
2. GitHub repo'yu import et
3. Root directory: `site`
4. Environment variables ekle (aşağıda)
5. Deploy

### Environment Variables

Vercel dashboard'da eklemen gerekenler:

```bash
# Backend API URL
NEXT_PUBLIC_API_URL=https://api.your-domain.com

# Discord OAuth
NEXT_PUBLIC_DISCORD_CLIENT_ID=your_client_id
DISCORD_CLIENT_SECRET=your_client_secret
NEXT_PUBLIC_DISCORD_REDIRECT_URI=https://your-domain.vercel.app/auth/callback

# Bot Invite URLs
NEXT_PUBLIC_MAIN_BOT_INVITE_URL=your_main_bot_invite_url
NEXT_PUBLIC_GUARD_BOT_INVITE_URL=your_guard_bot_invite_url

# Bot IDs
NEXT_PUBLIC_MAIN_BOT_ID=your_main_bot_id
NEXT_PUBLIC_GUARD_BOT_ID=your_guard_bot_id
```

## 📚 Dokümantasyon

Detaylı deployment rehberi için:
- **Frontend Deploy**: [DEPLOYMENT.md](../DEPLOYMENT.md)
- **Backend Deploy**: [BACKEND_DEPLOYMENT.md](../BACKEND_DEPLOYMENT.md)

## 🎨 Özellikler
- ✅ Discord OAuth2 Login
- ✅ Sunucu Yönetimi
- ✅ Ekonomi Sistemi
- ✅ Guard Bot Kontrolü
- ✅ Responsive Tasarım
- ✅ Dark Mode
- ✅ Smooth Animations (Framer Motion)

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **HTTP Client**: Axios
- **Auth**: JWT + Cookies
- **Icons**: Lucide React

## 📁 Proje Yapısı

```
site/
├── app/
│   ├── dashboard/          # Dashboard sayfaları
│   │   ├── servers/        # Sunucu yönetimi
│   │   ├── economy/        # Ekonomi sayfası
│   │   └── profile/        # Profil sayfası
│   ├── auth/               # Login/Callback
│   ├── features/           # Komutlar sayfası
│   └── page.tsx            # Landing page
├── components/             # Reusable components
│   ├── ui/                 # UI components
│   └── LoadingSpinner.tsx
├── lib/
│   ├── api.ts              # API client
│   ├── utils.ts            # Utilities
│   └── types.ts            # TypeScript types
└── public/                 # Static assets
```

## 🔧 Development

### Gereksinimler
- Node.js 18+
- npm / yarn / pnpm

### Scripts
```bash
npm run dev      # Development server
npm run build    # Production build
npm run start    # Start production server
npm run lint     # ESLint
```

### Environment Files
- `.env.local` - Development
- `.env.production` - Production (Vercel'de manuel ekle)

## 🤝 Katkıda Bulunma

1. Fork et
2. Feature branch oluştur (`git checkout -b feature/amazing`)
3. Commit et (`git commit -m 'Add amazing feature'`)
4. Push et (`git push origin feature/amazing`)
5. Pull Request aç

## 📝 License

MIT License - detaylar için [LICENSE](../LICENSE) dosyasına bakın.

## 🔗 Links

- **Bot**: [Midnight Bot](https://discord.com/api/oauth2/authorize?client_id=1046427976973172817&permissions=8&scope=bot%20applications.commands)