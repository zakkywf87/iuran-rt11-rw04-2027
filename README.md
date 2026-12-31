# Pendataan Iuran Sosial RT 11 / RW 04 — Tahun 2027

Aplikasi web *Client-Side Dynamic* (100% gratis di GitHub Pages) untuk mendata ulang wajib iuran sosial warga dan toko kontrak sesuai urutan jalur penarik lapangan, lalu mengekspornya menjadi buku iuran 2027 untuk Pak RT.

## Fitur Utama
- **Pengelompokan 1 Rumah Multi-KK** tanpa nomor rumah dan tanpa nominal.
- **Kategori Terpisah:** Warga (`#81C8BE`) dan Toko Kontrak (`#EF9F76`) dengan tema gelap lembut **Catppuccin Frappé**.
- **Custom Urutan Jalur Penarik:** *Drag & Drop* berbasis Pointer Events + tombol panah `↑ ↓`.
- **Interaksi Halus (Anime.js v5):** Mikro-interaksi tombol, *count-up* metrik, *stagger* daftar rute & tabel, serta animasi modal dan notifikasi.
- **Siap Pembukuan 2027:** Export Excel (`.xls`), Cetak/PDF hitam-putih hemat tinta, Salin Teks WhatsApp, Impor Teks massal, serta Backup/Restore `.json`.

## Menjalankan Secara Lokal
Jalankan melalui ekstensi **Live Server** di VS Code (karena memakai ES Modules `type="module"`), atau langsung aktifkan **GitHub Pages** pada branch `main`.