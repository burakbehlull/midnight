#!/bin/bash
# Ubuntu/Debian için Chromium Kurulum Script'i
# Midnight Bot - Puppeteer için Chrome/Chromium

echo "🚀 Midnight Bot - Chromium Kurulum Script'i"
echo "=========================================="
echo ""

# Root kontrolü
if [ "$EUID" -ne 0 ]; then 
    echo "⚠️  Bu script'i root olarak çalıştırın veya sudo kullanın:"
    echo "   sudo bash ubuntu-chromium-setup.sh"
    exit 1
fi

echo "📦 Sistem güncelleniyor..."
apt update -qq

echo ""
echo "🌐 Chromium kuruluyor..."
echo ""

# Chromium kurulum seçenekleri
echo "Hangi yöntemi tercih edersiniz?"
echo "1) chromium-browser (APT - Önerilen)"
echo "2) google-chrome-stable (Google'ın resmi Chrome'u)"
echo "3) chromium (Snap)"
echo ""
read -p "Seçiminiz (1-3): " choice

case $choice in
    1)
        echo "📥 chromium-browser kuruluyor..."
        apt install -y chromium-browser
        CHROME_PATH="/usr/bin/chromium-browser"
        ;;
    2)
        echo "📥 Google Chrome kuruluyor..."
        # Google Chrome repository ekle
        wget -q -O - https://dl-ssl.google.com/linux/linux_signing_key.pub | apt-key add -
        echo "deb [arch=amd64] http://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/google-chrome.list
        apt update -qq
        apt install -y google-chrome-stable
        CHROME_PATH="/usr/bin/google-chrome-stable"
        ;;
    3)
        echo "📥 Chromium (Snap) kuruluyor..."
        snap install chromium
        CHROME_PATH="/snap/bin/chromium"
        ;;
    *)
        echo "❌ Geçersiz seçim!"
        exit 1
        ;;
esac

# Kurulum kontrolü
if [ -f "$CHROME_PATH" ]; then
    echo ""
    echo "✅ Chromium başarıyla kuruldu!"
    echo "📍 Yolu: $CHROME_PATH"
    
    # Versiyon göster
    if [ "$choice" = "1" ]; then
        chromium-browser --version 2>/dev/null || echo "(Versiyon bilgisi alınamadı)"
    elif [ "$choice" = "2" ]; then
        google-chrome --version 2>/dev/null || echo "(Versiyon bilgisi alınamadı)"
    else
        chromium --version 2>/dev/null || echo "(Versiyon bilgisi alınamadı)"
    fi
    
    echo ""
    echo "📝 .env dosyasına eklenecek satır:"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "PUPPETEER_EXECUTABLE_PATH=$CHROME_PATH"
    echo "PUPPETEER_NO_SANDBOX=1"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
    
    # .env dosyasına otomatik ekle
    ENV_PATH="$(pwd)/.env"
    if [ -f "$ENV_PATH" ]; then
        read -p "🤔 .env dosyasına otomatik olarak eklemek ister misiniz? (y/n): " add_env
        if [ "$add_env" = "y" ] || [ "$add_env" = "Y" ]; then
            # Mevcut satırları kontrol et ve güncelle
            if grep -q "PUPPETEER_EXECUTABLE_PATH" "$ENV_PATH"; then
                sed -i "s|PUPPETEER_EXECUTABLE_PATH=.*|PUPPETEER_EXECUTABLE_PATH=$CHROME_PATH|" "$ENV_PATH"
                echo "✅ PUPPETEER_EXECUTABLE_PATH güncellendi!"
            else
                echo "" >> "$ENV_PATH"
                echo "PUPPETEER_EXECUTABLE_PATH=$CHROME_PATH" >> "$ENV_PATH"
                echo "✅ PUPPETEER_EXECUTABLE_PATH eklendi!"
            fi
            
            if grep -q "PUPPETEER_NO_SANDBOX" "$ENV_PATH"; then
                sed -i "s|PUPPETEER_NO_SANDBOX=.*|PUPPETEER_NO_SANDBOX=1|" "$ENV_PATH"
                echo "✅ PUPPETEER_NO_SANDBOX güncellendi!"
            else
                echo "PUPPETEER_NO_SANDBOX=1" >> "$ENV_PATH"
                echo "✅ PUPPETEER_NO_SANDBOX eklendi!"
            fi
        fi
    fi
    
    echo ""
    echo "🎉 Kurulum tamamlandı!"
    echo ""
    echo "📌 Sonraki Adımlar:"
    echo "1. Eğer .env dosyasını manuel güncellediyseniz, bot'u yeniden başlatın:"
    echo "   pm2 restart midnight-bot"
    echo ""
    echo "2. Test için şu komutları deneyin:"
    echo "   .profile"
    echo "   .game"
    echo ""
else
    echo ""
    echo "❌ Chromium kurulumu başarısız oldu!"
    echo "Manuel kurulum için:"
    echo "  sudo apt install chromium-browser"
    exit 1
fi

# Gerekli bağımlılıkları da kur
echo ""
echo "📦 Ek bağımlılıklar kuruluyor..."
apt install -y \
    fonts-liberation \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libatspi2.0-0 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libdrm2 \
    libgbm1 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libx11-6 \
    libxcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxkbcommon0 \
    libxrandr2 \
    xdg-utils \
    2>/dev/null

echo "✅ Bağımlılıklar kuruldu!"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✨ Tüm işlemler tamamlandı!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
