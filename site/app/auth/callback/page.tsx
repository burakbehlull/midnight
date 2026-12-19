'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Loader2, AlertCircle } from 'lucide-react';
import { authAPI } from '@/lib/api';
import Cookies from 'js-cookie';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

function CallbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const hasProcessed = useRef(false); // Prevent double execution

  useEffect(() => {
    // Skip if already processed (React Strict Mode double render)
    if (hasProcessed.current) {
      return;
    }

    const code = searchParams.get('code');
    const errorParam = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    if (errorParam) {
      const errorMsg = errorDescription 
        ? `${errorParam}: ${errorDescription}` 
        : `Discord OAuth Error: ${errorParam}`;
      setError(errorMsg);
      setTimeout(() => router.push('/auth/login'), 5000);
      return;
    }

    if (!code) {
      setError('Yetkilendirme kodu bulunamadı.');
      setTimeout(() => router.push('/auth/login'), 5000);
      return;
    }

    // Mark as processed before making the request
    hasProcessed.current = true;
    handleCallback(code);
  }, [searchParams, router]);

  const handleCallback = async (code: string) => {
    try {
      const data = await authAPI.handleCallback(code);
      
      if (data.token) {
        // Store token in cookie
        Cookies.set('auth_token', data.token, { 
          expires: 7, // 7 days
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
        });

        // Redirect to dashboard
        setTimeout(() => {
          router.push('/dashboard');
        }, 1000);
      } else {
        throw new Error('Token alınamadı');
      }
    } catch (err: any) {
      // Don't show error if we got the token anyway (race condition)
      if (Cookies.get('auth_token')) {
        setTimeout(() => {
          router.push('/dashboard');
        }, 1000);
        return;
      }
      
      const errorMsg = err.response?.data?.details || err.response?.data?.error || 'Giriş yapılırken bir hata oluştu.';
      setError(errorMsg);
      setTimeout(() => router.push('/auth/login'), 5000);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center"
      >
        {error ? (
          <div className="space-y-4">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto" />
            <h2 className="text-2xl font-bold">Hata!</h2>
            <p className="text-gray-400">{error}</p>
            <p className="text-sm text-gray-500">Giriş sayfasına yönlendiriliyorsunuz...</p>
          </div>
        ) : (
          <div className="space-y-4">
            <Loader2 className="w-16 h-16 text-blue-500 mx-auto animate-spin" />
            <h2 className="text-2xl font-bold">Giriş yapılıyor...</h2>
            <p className="text-gray-400">Discord hesabınız doğrulanıyor</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default function CallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <Loader2 className="w-16 h-16 text-blue-500 mx-auto animate-spin" />
          <h2 className="text-2xl font-bold">Yükleniyor...</h2>
        </div>
      </div>
    }>
      <CallbackContent />
    </Suspense>
  );
}
