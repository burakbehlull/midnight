#!/bin/bash

# Midnight PM2 Başlatma Script'i
# Ubuntu Server için

echo "🚀 Midnight servisleri başlatılıyor..."

# PM2 kurulu mu kontrol et
if ! command -v pm2 &> /dev/null; then
    echo "❌ PM2 kurulu değil! Kuruluyor..."
    npm install -g pm2
fi

# Logs klasörünü oluştur
mkdir -p logs
mkdir -p dashboard/logs

# Eski process'leri durdur
echo "🛑 Eski process'ler durduruluyor..."
pm2 delete midnight-bot 2>/dev/null || true
pm2 delete midnight-dashboard 2>/dev/null || true
pm2 delete midnight-api 2>/dev/null || true
pm2 delete midnight-all 2>/dev/null || true

# Ecosystem config dosyası var mı kontrol et
if [ ! -f "ecosystem.config.cjs" ]; then
    echo "❌ ecosystem.config.cjs bulunamadı!"
    exit 1
fi

# PM2 ecosystem ile başlat
echo "✅ Servisler başlatılıyor..."
pm2 start ecosystem.config.cjs

# Process'leri kaydet
echo "💾 Process'ler kaydediliyor..."
pm2 save

# Startup script'i ayarla (ilk kurulumda)
echo "⚙️ Startup script'i ayarlanıyor..."
pm2 startup

# Durum göster
echo ""
echo "📊 Servis Durumu:"
pm2 list

echo ""
echo "✅ Tamamlandı!"
echo ""
echo "📝 Faydalı Komutlar:"
echo "  pm2 list              - Tüm servisleri listele"
echo "  pm2 logs              - Tüm logları göster"
echo "  pm2 logs midnight-bot - Bot logları"
echo "  pm2 logs midnight-dashboard - Dashboard logları"
echo "  pm2 logs midnight-api - API logları"
echo "  pm2 restart all       - Tümünü yeniden başlat"
echo "  pm2 stop all          - Tümünü durdur"
echo "  pm2 delete all        - Tümünü sil"
echo ""
