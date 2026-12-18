# Modul 10 — Autentikasi dan Otorisasi

## Identitas

- Nama/NIM: Andhika Abdu Raafi Wicaksono / 105224023
- Repositori: https://github.com/dhikaabdu/secretnote
- Branch pengumpulan: `praktikum/modul-10`
- Versi `better-auth` terpasang: **1.7.30**

## 1. Rancangan Autentikasi

- Metode masuk: email dan kata sandi melalui Better Auth email/password.
- Sesi disimpan pada basis data dengan masa berlaku sesi 7 hari.
- Cookie sesi adalah `better-auth.session_token`, dengan atribut `HttpOnly`; pada
  lingkungan produksi juga menggunakan atribut keamanan sesuai konfigurasi
  Better Auth/Next.js.
- Kata sandi diverifikasi dan disimpan menggunakan mekanisme scrypt Better Auth.
  Batas konfigurasi aplikasi adalah 8–128 karakter.
- Akun ADMIN dibuat melalui `npx tsx prisma/jadikan-admin.ts <email>` dan bukan
  melalui formulir pendaftaran.
- Kolom `role` pada konfigurasi Better Auth memiliki `input: false`, sehingga
  klien tidak dapat menetapkan role saat pendaftaran.

## 2. Matriks Akses

| Resource:Aksi | Tamu | PENGGUNA | ADMIN |
|---|---|---|---|
| `item:buat` | Tidak | Ya | Ya |
| `item:kelola-semua` | Tidak | Tidak | Ya |
| `pengguna:lihat` | Tidak | Tidak | Ya |
| `pengguna:ubah-peran` | Tidak | Tidak | Ya |

Aturan kepemilikan menggunakan `Item.pemilikId`. Pengguna biasa menerima
cakupan `{ pemilikId: idPengguna }`; ADMIN yang memiliki izin
`item:kelola-semua` menerima cakupan `{}`.

- `401 Unauthorized`: identitas/sesi tidak tersedia.
- `403 Forbidden`: sesi tersedia tetapi izin role ditolak.
- `404 Not Found`: objek tidak ada dalam cakupan kepemilikan, dipakai untuk
  menyamarkan objek milik pengguna lain.

## 3. Penegakan di Server

| Pintu masuk | Pemeriksaan lapisan |
|---|---|
| `app/dasbor/page.tsx` | `sesiWajib()`; daftar item dengan `daftarItemMilik(pengguna)` dan cakupan kepemilikan |
| `app/dasbor/actions.ts` `buatItem` | sesi; izin `item:buat`; validasi Zod; `pemilikId` diisi dari layanan/session |
| `app/dasbor/actions.ts` `hapusItem` | sesi; ID positif; `hapusItemMilik(pengguna, id)` berbasis cakupan |
| `app/api/v1/items/[id]/route.ts` `GET/PATCH/DELETE` | sesi pada awal handler; validasi ID; cakupan kepemilikan/layanan item |
| `app/api/v1/pengguna/route.ts` `GET` | sesi; izin `pengguna:lihat`; DTO minimal user |
| `proxy.ts` | optimistik: cookie sesi untuk `/dasbor/:path*` dan `/admin/:path*`; bukan otorisasi otoritatif |

`proxy.ts` hanya memeriksa keberadaan cookie pada matcher yang ditentukan.
Keputusan autentikasi dan otorisasi sebenarnya tetap dilakukan DAL/handler.
Uji cookie palsu diarahkan ke `/masuk`; cookie palsu tidak dianggap sebagai bukti
sesi sah pada pemeriksaan server-side.

## 4. Bukti Uji Akses Tidak Sah

| Skenario | Hasil |
|---|---|
| DELETE item tanpa sesi | 401 |
| DELETE item milik A oleh B | 404 |
| DELETE item milik A oleh pemilik A | 204 |
| DELETE item milik A oleh ADMIN | 204 |
| GET pengguna tanpa sesi | 401 |
| GET pengguna sebagai PENGGUNA | 403 |
| GET pengguna sebagai ADMIN | 200 |
| Server Action hapus tanpa sesi/B/A | sesuai deny/deny/allow |

### Keluaran Vitest 10 kasus Checkpoint 5

```text
(!) Peringatan konfigurasi Vite dapat muncul pada .ts/CommonJS, tetapi uji tetap dijalankan.
Test Files  2 passed (2)
Tests       10 passed (10)
```

Seluruh suite regresi: 6 berkas dan 26 pengujian lulus.

### Keluaran regresi IDOR saat cakupan dilepas sementara

```text
FAIL tests/api/aksesitem.test.ts > ... DELETE item: pengguna lain B
AssertionError: expected 204 to be 404

FAIL tests/aksi/hapus-item.test.ts > ... pengguna lain B
AssertionError: expected +0 to be 1

Test Files  2 failed | 4 passed (6)
Tests       2 failed | 24 passed (26)
```

`cakupanItem` kemudian dikembalikan ke implementasi semula.

### cURL endpoint pengguna

Tanpa cookie:

```text
HTTP/1.1 401 Unauthorized
{"title":"Unauthorized","status":401,"detail":"Sesi diperlukan.","instance":"/api/v1/pengguna"}
```

Cookie PENGGUNA:

```text
HTTP/1.1 403 Forbidden
{"title":"Forbidden","status":403,"detail":"Akses ditolak.","instance":"/api/v1/pengguna"}
```

Cookie ADMIN:

```text
HTTP/1.1 200 OK
```

Respons aplikasi boleh berisi data uji; dokumentasi tidak menyertakan cookie,
token, atau secret aktual.

### Uji injeksi role

Payload uji berisi `"role":"ADMIN"` pada sign-up menghasilkan respons user
`"role":"PENGGUNA"` atau penolakan endpoint, tergantung urutan validasi
Better Auth. Pengujian mengonfirmasi bahwa klien tidak dapat menaikkan role
saat pendaftaran karena `input: false`.

## 5. Keputusan Teknis

- Better Auth 1.x dipilih karena terintegrasi dengan Next.js App Router,
  mendukung adapter Prisma, endpoint server/client, plugin Next.js, dan skema
  additional field yang dapat digunakan untuk `role`.
- Auth.js v5 dipertimbangkan, tetapi membutuhkan lapisan integrasi/adaptor yang
  lebih banyak untuk pola proyek ini dan tidak menawarkan jalur yang sama
  langsung dengan konfigurasi Better Auth dan generator skemanya.
- Status `404` dipilih untuk objek milik pengguna lain agar menghindari
  kebocoran keberadaan objek (anti-enumeration). `403` dipakai untuk otorisasi
  role pada resource yang memang dapat diketahui pengguna, misalnya daftar user.

## 6. Kendala dan Penyelesaian

- Server Next.js 16.4.3 melaporkan vulnerability advisory; worktree keamanan
  terpisah memverifikasi 16.4.6 dan “No security update is needed”.
- Generate Better Auth sempat meminta konfirmasi overwrite dan berhasil dengan
  `--yes`.
- Migrasi dan generator Prisma 7 dijalankan secara terpisah; migration utama
  dan database uji diverifikasi.
- Vitest config sempat perlu pindah dari `.mts` ke `.ts`; peringatan loader Vite
  tetap dapat muncul pada kombinasi ESM/CommonJS tetapi uji berjalan.
- Route/jenis stale `.next/types` dapat mengganggu `tsc`; `next typegen` dipakai
  sebelum pemeriksaan akhir.

## 7. Catatan Pemanfaatan AI beserta Cara Verifikasinya

AI digunakan sebagai asisten pengembangan melalui Copilot SDK di VS Code untuk
inspeksi repository, penyusunan implementasi, dokumentasi, dan perintah
verifikasi. Cara verifikasi:

1. Tinjau diff Git dan file yang ditulis.
2. Jalankan `npx tsc --noEmit`.
3. Jalankan `npm run lint`.
4. Jalankan `npx vitest run`.
5. Jalankan uji targeted 10 kasus dan uji regresi IDOR.
6. Periksa hasil curl/database serta pastikan `.env` tidak berada pada staged
   changes.
7. Jangan mempercayai hasil AI tanpa pemeriksaan repository, output perintah,
   dan review manual.
