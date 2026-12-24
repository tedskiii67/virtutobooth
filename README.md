# ✦ virtutobooth ✦

Photobooth & photostrip online dengan vibe dreamy Y2K / CRT. Foto 4 pose satu per satu, kasih 15 filter, stiker die-cut, terus simpan jadi photostrip.

Semuanya jalan **di komputer kamu sendiri**: kamera, filter, dan foto nggak dikirim ke server mana pun.

---

## Panduan install (buat yang belum pernah ngoding)

Tenang, nggak perlu ngerti coding. Ikuti langkahnya pelan-pelan dari atas ke bawah. Ini cuma perlu dilakukan **sekali**. Setelah itu, buat buka lagi cukup lihat bagian [Buka lagi lain kali](#buka-lagi-lain-kali).

Total waktunya sekitar 10–15 menit, kebanyakan nunggu download.

### Langkah 1: Install Node.js

Node.js itu program yang dibutuhkan buat menjalankan website ini di komputer kamu.

1. Buka **https://nodejs.org**
2. Klik tombol download yang ada tulisan **LTS** (versi yang paling stabil).
3. Buka file yang ke-download, lalu klik **Next / Continue** terus sampai selesai. Semua pilihan biarkan default.
4. Kalau sudah selesai, **restart komputer** (biar aman).

> Versi minimal yang dibutuhkan: Node.js **20.9** atau lebih baru. Versi LTS dari website pasti udah lebih baru dari ini.

### Langkah 2: Siapkan folder virtutobooth

Kamu butuh folder project ini di komputer.

- **Kalau kamu dapat file ZIP:** klik kanan → **Extract All** (Windows) atau klik dua kali (Mac). Taruh folder hasilnya di tempat yang gampang dicari, misalnya di **Desktop**.
- **Kalau dari GitHub:** klik tombol hijau **Code** → **Download ZIP**, lalu extract seperti di atas.

Pastikan di dalam folder itu ada file bernama `package.json`. Kalau nggak ketemu, kemungkinan ada folder di dalam folder: buka satu tingkat lagi.

### Langkah 3: Buka Terminal di folder itu

Terminal itu jendela tempat kita ngetik perintah. Jangan takut, kita cuma butuh 2–3 perintah.

**Windows**
1. Buka folder virtutobooth di File Explorer (yang ada `package.json`-nya).
2. Klik kolom alamat di atas (yang ada tulisan lokasi foldernya), hapus isinya, ketik `cmd`, lalu tekan **Enter**.
3. Akan muncul jendela hitam. Itu terminalnya, dan dia udah otomatis ada di folder yang benar.

**Mac**
1. Buka **Finder**, cari folder virtutobooth.
2. Klik kanan foldernya → **Services** → **New Terminal at Folder**.
   (Kalau pilihan itu nggak ada: buka aplikasi **Terminal**, ketik `cd ` (pakai spasi setelah `cd`), lalu **seret folder virtutobooth ke jendela Terminal**, dan tekan **Enter**.)

**Cek Node.js udah ke-install:** ketik perintah ini di terminal lalu tekan Enter:

```bash
node -v
```

Kalau muncul angka versi (contohnya `v24.11.0`), aman. Kalau muncul error "not recognized" atau "command not found", balik ke Langkah 1 dan pastikan sudah restart komputer.

### Langkah 4: Download bahan-bahannya (sekali aja)

Ketik ini lalu tekan **Enter**:

```bash
npm install
```

Ini akan download semua yang dibutuhkan website. Tunggu sampai selesai dan tulisan berhenti bergerak (bisa 1–5 menit tergantung internet). Kalau ada tulisan kuning `warn`, itu normal dan bisa diabaikan.

### Langkah 5: Jalankan websitenya

Ketik ini lalu tekan **Enter**:

```bash
npm run dev
```

Tunggu sampai muncul tulisan kurang lebih seperti ini:

```text
▲ Next.js
- Local:   http://localhost:3000
✓ Ready
```

### Langkah 6: Buka di browser

Buka **Chrome**, **Edge**, **Safari**, atau **Firefox**, lalu ketik di kolom alamat:

```text
http://localhost:3000
```

Selesai! 🎉 Halaman pertama itu landing page. Scroll ke bawah atau klik **try it for yourself** buat masuk ke photobooth. Waktu browser minta izin kamera, klik **Allow / Izinkan**.

> ⚠️ **Jangan tutup jendela terminal** selama kamu masih pakai websitenya. Terminal itu "mesin"-nya. Kalau ditutup, websitenya ikut mati.

### Langkah 7: Matikan kalau sudah selesai

Klik jendela terminal, lalu tekan **Ctrl + C** (Windows maupun Mac). Setelah itu boleh ditutup.

---

## Buka lagi lain kali

Nggak perlu install ulang. Cukup:

1. Buka terminal di folder virtutobooth (seperti **Langkah 3**).
2. Ketik `npm run dev` lalu Enter.
3. Buka `http://localhost:3000` di browser.

---

## Cara pakai singkat

1. Di halaman booth, pilih **filter** di panel kanan. Bisa satu filter buat semua foto (**whole strip**) atau beda tiap foto (**#1–#4**).
2. Tekan tombol pink **SHOOT** (atau **Spasi**). Hitung mundur, jepret, lalu pilih **✓ keep** atau **↻ retake**. Ulangi sampai 4 foto.
3. Tambah **stiker**, atur **effects**, ganti **layout** (strip, grid, polaroid), dan warna **frame**.
4. Klik **view strip →**, lalu **⤓ save photostrip** buat menyimpan ke komputer.

Nggak punya kamera? Klik **⇪ upload** buat pakai foto dari komputer.

---

## Kalau ada masalah

**`node` / `npm` "is not recognized" atau "command not found"**
Node.js belum ke-install atau komputer belum di-restart. Ulangi Langkah 1, restart, lalu buka terminal baru.

**Windows: muncul error merah soal "running scripts is disabled"**
Pakai **Command Prompt** (`cmd`) seperti di Langkah 3, jangan PowerShell.

**`npm install` gagal / error jaringan**
Cek internet, lalu coba lagi `npm install`. Kalau masih gagal, hapus folder `node_modules` di dalam folder virtutobooth, lalu ulangi `npm install`.

**Tulisan "Port 3000 is in use"**
Biasanya masih ada terminal lain yang menjalankan website ini. Tutup terminal itu (Ctrl + C), atau buka saja alamat lain yang ditunjukkan terminal (misalnya `http://localhost:3001`).

**Kamera nggak muncul / "NO SIGNAL"**
- Pastikan kamu klik **Allow** waktu diminta izin kamera. Kalau terlanjur klik Block, klik ikon gembok/kamera di kolom alamat browser → izinkan kamera → refresh halaman.
- Tutup aplikasi lain yang lagi pakai kamera (Zoom, Google Meet, FaceTime, OBS, dll).
- **Mac:** buka **System Settings → Privacy & Security → Camera**, pastikan browser kamu dicentang.
- Pastikan alamatnya `http://localhost:3000`, bukan alamat lain.

**Mau buka dari HP lewat WiFi yang sama?**
`npm run dev` cuma bisa dibuka dari komputer itu sendiri. Buat dibuka dari HP, matikan dulu (Ctrl + C), lalu jalankan versi "jadi":

```bash
npm run build
npm run start
```

Di HP (yang tersambung ke WiFi yang sama), buka alamat **Network** yang muncul di terminal, contohnya `http://192.168.1.5:3000`.
Catatan: lewat alamat seperti itu, browser HP **nggak mengizinkan kamera**, karena kamera cuma boleh di `localhost` atau situs `https`. Di HP tetap bisa pakai tombol **⇪ upload** buat foto dari galeri.

**Kerasa berat / patah-patah**
Coba versi yang lebih ringan (versi "jadi", bukan versi buat ngoding):

```bash
npm run build
npm run start
```

Lalu buka `http://localhost:3000` seperti biasa. `npm run build` cukup dijalankan sekali (ulangi hanya kalau kodenya diubah).

---

## Privasi

- Kamera, filter, stiker, dan hasil foto semuanya diproses **di browser kamu sendiri**.
- Nggak ada server, akun, atau database. Foto **nggak dikirim ke mana pun**.
- Foto cuma tersimpan kalau kamu sendiri klik **save**, dan langsung masuk ke folder Downloads kamu.

---

## Buat yang ngerti coding

- Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, TypeScript.
- Filter: satu pass WebGL shader (`src/lib/renderer.ts`, preset di `src/lib/presets.ts`).
- Stiker die-cut digambar dengan Canvas 2D (`src/lib/stickers.ts`, `src/lib/overlays.ts`).
- Susun photostrip: `src/lib/strip.ts`.
- Halaman: landing scrollytelling (`src/components/Scrolly.tsx`), booth (`src/components/Booth.tsx`), background ruangan CRT (`src/components/CRTBackdrop.tsx`).

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | server development (auto-refresh waktu kode diubah) |
| `npm run build` | build versi production |
| `npm run start` | jalankan hasil build |
| `npm run lint` | cek kode dengan ESLint |
