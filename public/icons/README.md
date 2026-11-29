# Ikon PWA: placeholder

Ikon di folder ini adalah **placeholder** sampai owner menyetujui logo TensiKami (antislop R-23, rencana bagian 5.3 dan 9).

- `icon-192.png`, `icon-512.png`: monogram "TK" putih di atas teal `#0B5D59` (DESIGN.md `primary`), huruf Plus Jakarta Sans Bold dari `public/fonts/`.
- `icon-maskable-512.png`: monogram yang sama, lebih kecil, supaya tetap di dalam zona aman 80% saat dipotong lingkaran atau squircle.

Dibuat dengan Playwright (render HTML lalu screenshot), tanpa aset luar. Saat logo disetujui, ganti ketiga file dengan ukuran dan nama yang sama; `app/manifest.ts` tidak perlu diubah.
