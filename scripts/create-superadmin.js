#!/usr/bin/env node

import 'dotenv/config';
import mongoose from 'mongoose';
import readline from 'readline';
import Admin from '../models/Admin.js';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function createSuperAdmin() {
  console.log('╔═══════════════════════════════════════════╗');
  console.log('║   MIDNIGHT BOT - SUPERADMIN OLUŞTURMA    ║');
  console.log('╚═══════════════════════════════════════════╝\n');

  try {
    // MongoDB bağlantısı
    console.log('📡 MongoDB\'ye bağlanılıyor...');
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/midnight');
    console.log('✅ MongoDB bağlantısı başarılı!\n');

    // Mevcut superadmin kontrolü
    const existingSuperAdmin = await Admin.findOne({ role: 'superadmin' });
    
    if (existingSuperAdmin) {
      console.log('⚠️  UYARI: Zaten bir superadmin hesabı mevcut!');
      console.log(`   Kullanıcı: ${existingSuperAdmin.username}`);
      console.log(`   Oluşturulma: ${existingSuperAdmin.createdAt.toLocaleString('tr-TR')}\n`);
      
      const continueAnswer = await question('Yine de yeni bir superadmin oluşturmak istiyor musunuz? (evet/hayır): ');
      
      if (continueAnswer.toLowerCase() !== 'evet') {
        console.log('\n❌ İşlem iptal edildi.');
        process.exit(0);
      }
      console.log('');
    }

    // Kullanıcı bilgilerini al
    console.log('📝 Superadmin bilgilerini girin:\n');
    
    const username = await question('Kullanıcı adı (3-30 karakter): ');
    
    if (!username || username.length < 3 || username.length > 30) {
      throw new Error('Kullanıcı adı 3-30 karakter arasında olmalı!');
    }

    // Kullanıcı adı kontrolü
    const existingUser = await Admin.findOne({ 
      username: username.toLowerCase().trim() 
    });

    if (existingUser) {
      throw new Error('Bu kullanıcı adı zaten kullanılıyor!');
    }

    const password = await question('Şifre (en az 6 karakter): ');
    
    if (!password || password.length < 6) {
      throw new Error('Şifre en az 6 karakter olmalı!');
    }

    const passwordConfirm = await question('Şifre (tekrar): ');
    
    if (password !== passwordConfirm) {
      throw new Error('Şifreler eşleşmiyor!');
    }

    console.log('\n⏳ Superadmin oluşturuluyor...');

    // Superadmin oluştur
    const superAdmin = new Admin({
      username: username.toLowerCase().trim(),
      password: password,
      role: 'superadmin',
      isActive: true
    });

    await superAdmin.save();

    console.log('\n╔═══════════════════════════════════════════╗');
    console.log('║        ✅ BAŞARIYLA OLUŞTURULDU!         ║');
    console.log('╚═══════════════════════════════════════════╝\n');
    console.log('📌 Superadmin Bilgileri:');
    console.log(`   ID: ${superAdmin._id}`);
    console.log(`   Kullanıcı Adı: ${superAdmin.username}`);
    console.log(`   Rol: ${superAdmin.role}`);
    console.log(`   Durum: ${superAdmin.isActive ? 'Aktif' : 'Pasif'}`);
    console.log(`   Oluşturulma: ${superAdmin.createdAt.toLocaleString('tr-TR')}\n`);
    
    console.log('🔐 Giriş Bilgileri:');
    console.log(`   Dashboard: http://130.61.140.34:8000`);
    console.log(`   Kullanıcı Adı: ${superAdmin.username}`);
    console.log(`   Şifre: ${password}\n`);
    
    console.log('⚠️  ÖNEMLİ: Şifrenizi güvenli bir yerde saklayın!\n');

  } catch (error) {
    console.error('\n❌ HATA:', error.message);
    process.exit(1);
  } finally {
    rl.close();
    await mongoose.disconnect();
    console.log('👋 MongoDB bağlantısı kapatıldı.');
    process.exit(0);
  }
}

// Script'i çalıştır
createSuperAdmin();
