// Data lama: lokasi contoh Jember yang belum diubah admin otomatis pindah ke data contoh Gresik Kota,
// sedangkan lokasi yang sudah diubah admin tetap seperti aslinya.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, TMP_DIR, serverEnv } from '../support/test-env.mjs';

const bcrypt = createRequire(import.meta.url)('bcryptjs');

const PORT = 3105;
const env = serverEnv('lokasi-gresik', PORT);
let server;

const oldData = {
  admin: { id: 1, username: 'admin', password: bcrypt.hashSync('password-tes-123', 4), nama_lengkap: 'Pengelola', token_version: 0 },
  locations: [
    { id: 1, nama_lokasi: 'Kost Saya', alamat: 'Jl. Contoh No. 1, Gresik', nomor_whatsapp: '6281111111111',
      peta_embed: 'https://www.google.com/maps?q=Jember&output=embed', info_lingkungan: '5 menit ke kampus, dekat Indomaret, warung makan, dan halte umum.', peraturan: [] },
    { id: 2, nama_lokasi: 'Kos Primadona 2', alamat: 'Jl. Kalimantan No. 42, Jember', nomor_whatsapp: '6289876543210',
      peta_embed: 'https://www.google.com/maps?q=Universitas+Jember&output=embed', info_lingkungan: 'Info buatan admin.', peraturan: [] },
  ],
  rooms: [], status_history: [], payments: [],
};

before(async () => {
  mkdirSync(TMP_DIR, { recursive: true });
  writeFileSync(env.DATA_FILE, JSON.stringify(oldData));
  server = spawn(process.execPath, [path.join(ROOT, 'backend/index.js')], { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'inherit'] });
  for (let i = 0; i < 80; i++) {
    try { await fetch(`http://localhost:${PORT}/api/lokasi`); return; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error('Server tes tidak berhasil dijalankan');
});
after(() => { server?.kill(); rmSync(env.DATA_FILE, { force: true }); });

test('lokasi contoh Jember pindah ke Gresik Kota, lokasi buatan admin tidak disentuh', async () => {
  const [custom, sample] = await (await fetch(`http://localhost:${PORT}/api/lokasi`)).json();

  // Alamat sudah diubah admin → seluruh lokasi dibiarkan apa adanya.
  assert.equal(custom.alamat, 'Jl. Contoh No. 1, Gresik');
  assert.equal(custom.peta_embed, oldData.locations[0].peta_embed);
  assert.equal(custom.info_lingkungan, oldData.locations[0].info_lingkungan);

  // Masih alamat contoh Jember → alamat & peta pindah ke Gresik Kota; info yang sudah diubah admin tetap.
  assert.equal(sample.alamat, 'Kecamatan Gresik, Gresik Kota');
  assert.match(sample.peta_embed, /^https:\/\/www\.google\.com\/maps\?q=Kecamatan\+Gresik/);
  assert.equal(sample.info_lingkungan, 'Info buatan admin.');

  // Perubahan ikut tersimpan ke file data.
  const saved = JSON.parse(readFileSync(env.DATA_FILE, 'utf8'));
  assert.equal(saved.locations[1].alamat, 'Kecamatan Gresik, Gresik Kota');
  assert.ok(!JSON.stringify(saved.locations[1]).includes('Jember'));
});

test('data contoh baru langsung berada di Gresik Kota', async () => {
  const src = readFileSync(path.join(ROOT, 'backend/index.js'), 'utf8');
  const seedBlock = src.slice(src.indexOf('const seed = {'), src.indexOf('rooms: [', src.indexOf('const seed = {')));
  assert.ok(!seedBlock.includes('Jember'), 'data contoh lokasi masih menyebut Jember');
  assert.equal((seedBlock.match(/Gresik Kota/g) || []).length, 4);
});
