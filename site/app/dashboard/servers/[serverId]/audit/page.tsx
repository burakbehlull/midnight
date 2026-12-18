'use client';

import { motion } from 'framer-motion';
import { ScrollText, Construction } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function AuditPage() {
  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ScrollText className="w-5 h-5" />
              Audit Logları
            </CardTitle>
          </CardHeader>
          <CardContent className="py-12 text-center">
            <Construction className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-xl font-semibold mb-2">Çok Yakında!</h3>
            <p className="text-gray-400">
              Audit log sistemi geliştiriliyor.
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
