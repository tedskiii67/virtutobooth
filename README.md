# virtutobooth

Bahasa Indonesia · [English](README.en.md)

Photobooth dan photostrip online dengan nuansa Y2K / CRT. Ambil 4 foto satu per satu, pilih dari 15 filter, tambahkan stiker, lalu simpan sebagai photostrip.

Semua proses berjalan di komputer kamu sendiri. Kamera, filter, dan foto tidak dikirim ke server mana pun.

## Kebutuhan

- Node.js versi 20.9 atau lebih baru
- Browser modern (Chrome, Edge, Safari, atau Firefox)
- Kamera (opsional, foto juga bisa di-upload)

## Instalasi

### 1. Install Node.js

Download versi LTS dari [nodejs.org](https://nodejs.org), jalankan installer-nya dengan pengaturan default, lalu restart komputer.

### 2. Siapkan folder project

Download project ini dari GitHub lewat tombol Code, lalu Download ZIP. Extract file ZIP-nya ke tempat yang mudah ditemukan, misalnya Desktop.

Pastikan di dalam folder tersebut ada file `package.json`.

### 3. Buka terminal di folder project

Windows: buka folder project di File Explorer, klik kolom alamat di bagian atas, ketik `cmd`, lalu tekan Enter.

Mac: klik kanan folder project di Finder, pilih Services, lalu New Terminal at Folder. Kalau pilihan itu tidak ada, buka aplikasi Terminal, ketik `cd ` (dengan spasi), seret folder project ke jendela Terminal, lalu tekan Enter.

Cek apakah Node.js sudah terpasang:

```bash
node -v
```

Kalau muncul nomor versi, Node.js sudah siap.

### 4. Install dependencies

```bash
npm install
```

Cukup dijalankan sekali. Prosesnya sekitar 1 sampai 5 menit tergantung koneksi internet. Pesan `warn` berwarna kuning bisa diabaikan.

### 5. Jalankan

```bash
npm run dev
```

Tunggu sampai muncul tulisan `Ready`, lalu buka alamat berikut di browser:

```text
http://localhost:3000
```

Klik "try it for yourself" untuk masuk ke photobooth, lalu izinkan akses kamera saat browser memintanya.

Biarkan jendela terminal tetap terbuka selama website dipakai. Untuk mematikan, klik jendela terminal lalu tekan Ctrl + C.

## Menjalankan lagi

Tidak perlu install ulang. Buka terminal di folder project, jalankan `npm run dev`, lalu buka `http://localhost:3000`.

## Cara pakai

1. Pilih filter di panel kanan. Bisa satu filter untuk semua foto (whole strip) atau berbeda untuk tiap foto (#1 sampai #4).
2. Tekan tombol SHOOT atau Spasi. Setelah hitung mundur dan foto diambil, pilih keep atau retake. Ulangi sampai 4 foto.
3. Tambahkan stiker, atur effects, dan ganti layout atau warna frame.
4. Klik "view strip", lalu "save photostrip" untuk menyimpan.

Tanpa kamera, gunakan tombol upload untuk memakai foto dari komputer.

## Troubleshooting

`node` atau `npm` tidak dikenali
Node.js belum terpasang atau komputer belum di-restart. Ulangi langkah 1, restart, lalu buka terminal baru.

Windows: error "running scripts is disabled"
Gunakan Command Prompt (`cmd`), bukan PowerShell.

`npm install` gagal
Cek koneksi internet lalu jalankan ulang. Kalau masih gagal, hapus folder `node_modules` lalu jalankan `npm install` lagi.

"Port 3000 is in use"
Masih ada terminal lain yang menjalankan website ini. Matikan dengan Ctrl + C, atau buka alamat lain yang ditampilkan di terminal (misalnya `http://localhost:3001`).

Kamera tidak muncul
- Pastikan akses kamera diizinkan. Kalau sempat ditolak, klik ikon gembok di kolom alamat browser, izinkan kamera, lalu refresh.
- Tutup aplikasi lain yang sedang memakai kamera, seperti Zoom, Google Meet, atau OBS.
- Di Mac, buka System Settings, Privacy & Security, Camera, lalu pastikan browser kamu dicentang.
- Pastikan alamat yang dibuka adalah `http://localhost:3000`.

Membuka dari HP di WiFi yang sama
`npm run dev` hanya bisa diakses dari komputer itu sendiri. Untuk diakses dari HP, matikan server lalu jalankan:

```bash
npm run build
npm run start
```

Buka alamat Network yang muncul di terminal (contoh: `http://192.168.1.5:3000`) dari HP. Lewat alamat seperti ini browser HP tidak mengizinkan kamera, karena kamera hanya bisa dipakai di `localhost` atau situs `https`. Tombol upload tetap bisa dipakai.

Terasa berat
Jalankan versi production yang lebih ringan:

```bash
npm run build
npm run start
```

Lalu buka `http://localhost:3000`. `npm run build` cukup dijalankan sekali, dan perlu diulang hanya kalau kodenya berubah.

## Privasi

- Kamera, filter, stiker, dan foto diproses langsung di browser.
- Tidak ada server, akun, atau database. Foto tidak dikirim ke mana pun.
- Foto hanya tersimpan saat kamu menekan save, dan langsung masuk ke folder Downloads.
