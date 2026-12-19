import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Miguelity Bot - Discord\'ta En İyi Deneyim',
  description: 'Sunucunuzu yönetin, oyunlar oynayın, ekonomi sistemiyle eğlenin. Miguelity Bot ile Discord deneyiminizi bir üst seviyeye taşıyın.',
  keywords: 'discord bot, discord ekonomi, discord oyunlar, discord moderasyon, discord guard',
  authors: [{ name: 'Miguelity Bot Team' }],
  openGraph: {
    title: 'Miguelity Bot',
    description: 'Discord\'ta En İyi Deneyim',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className={inter.className}>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#1F2937',
              color: '#fff',
              border: '1px solid rgba(255, 255, 255, 0.1)',
            },
            success: {
              iconTheme: {
                primary: '#10B981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#EF4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </body>
    </html>
  );
}
