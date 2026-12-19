#!/bin/bash
echo '🧹 Clearing Vite cache...'
rm -rf .vite dist node_modules/.vite
echo '✅ Cache cleared! Now run: pm2 restart midnight-dashboard'