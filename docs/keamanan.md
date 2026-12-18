# Dokumentasi Keamanan — SecretNote v0.3

**Tanggal dokumentasi:** 18 Desember 2026
**Cakupan:** Milestone 3 — API, autentikasi, otorisasi, dan pengujian keamanan.

## 1. Tujuan dan Ruang Lingkup

Dokumen ini menjelaskan penerapan kontrol keamanan pada SecretNote v0.3, meliputi autentikasi, pengelolaan sesi, otorisasi berbasis peran, perlindungan kepemilikan catatan, validasi masukan, API, integrasi layanan eksternal, dan pengujian.

Dokumentasi ini menggunakan implementasi aplikasi, pengujian otomatis, `threat-model.md`, dan `risk-register.md` sebagai dasar. Status kontrol dibedakan menjadi:
- **Diterapkan:** kontrol tersedia pada kode yang diperiksa.
- **Diterapkan sebagian:** sebagian mekanisme tersedia, tetapi cakupan atau pengujiannya belum lengkap.
- **Belum diterapkan / belum diverifikasi:** belum ditemukan bukti implementasi atau pengujian yang memadai.

## 2. Arsitektur Keamanan

SecretNote menggunakan Next.js App Router, React, TypeScript, PostgreSQL, Prisma ORM, Zod, dan Node.js Crypto.

Kontrol keamanan utama:
1. Autentikasi menggunakan sesi yang disimpan pada database.
2. Password disimpan dalam bentuk hash Argon2id.
3. Token sesi dibuat secara acak dan hash token disimpan pada database.
4. Cookie sesi menggunakan HttpOnly, SameSite Lax, dan Secure pada lingkungan production.
5. Otorisasi halaman dan API menggunakan role ADMIN dan USER.
6. Operasi catatan memeriksa kepemilikan berdasarkan userId dari sesi server.
7. Validasi data dilakukan di sisi server menggunakan Zod.
8. API menggunakan respons kesalahan RFC 9457 Problem Details.
9. Integrasi pencarian referensi menggunakan Indonesian Wikipedia REST API dengan timeout dan penanganan kegagalan.

## 3. Autentikasi dan Pengelolaan Sesi

### 3.1 Password

Password pengguna diproses menggunakan Argon2id sebelum disimpan. Konfigurasi yang diperiksa:
- Memory cost: 19.456 KiB.
- Time cost: 2.
- Parallelism: 1.

Hash password tidak dikembalikan pada endpoint daftar pengguna. Password tidak disimpan sebagai teks biasa.

### 3.2 Session Management

Token sesi dibuat menggunakan `randomBytes(32)` dan direpresentasikan dalam Base64URL. Database menyimpan SHA-256 hash token, bukan token sesi mentah.

Mekanisme sesi mencakup:
- Pemeriksaan token sesi dari cookie.
- Pencarian sesi berdasarkan hash token.
- Pemeriksaan masa berlaku sesi.
- Penghapusan sesi yang kedaluwarsa.
- Pencabutan sesi melalui hash token.

Konfigurasi cookie:
| Atribut | Konfigurasi |
|---|---|
| HttpOnly | true |
| Secure | true pada production |
| SameSite | Lax |
| Path | / |
| Max-Age | Mengikuti masa berlaku sesi |

SameSite Lax merupakan salah satu lapisan mitigasi risiko CSRF, tetapi tidak boleh dianggap sebagai bukti bahwa seluruh kebutuhan perlindungan CSRF telah terpenuhi.

**Status:** Diterapkan. Pengujian lanjutan untuk seluruh skenario sesi dan CSRF masih diperlukan.

## 4. Role dan Authorization

SecretNote menerapkan dua role:

| Fitur | USER | ADMIN |
|---|---|---|
| Mengakses catatan milik sendiri | Diizinkan | Mengikuti aturan akses catatan |
| Membuat catatan | Diizinkan | Mengikuti aturan akses catatan |
| Mengubah catatan milik sendiri | Diizinkan | Mengikuti aturan akses catatan |
| Menghapus catatan milik sendiri | Diizinkan | Mengikuti aturan akses catatan |
| Melihat daftar seluruh pengguna | Ditolak | Diizinkan |
| Mengelola pengguna dan role | Ditolak | Diizinkan |

Pemeriksaan role dilakukan di server, bukan hanya dengan menyembunyikan menu pada antarmuka.

Halaman administrasi menggunakan pemeriksaan `requireRole(["ADMIN"])`. API daftar pengguna menggunakan `authenticateApiRequest()` dan `authorizeApiRole()` untuk membatasi akses ADMIN.

API `GET /api/v1/admin/users` hanya mengembalikan id, username, email, role, dan createdAt. Password hash tidak disertakan.

**Status:** Diterapkan pada halaman administrasi dan endpoint admin yang diperiksa.

## 5. Perlindungan Kepemilikan Catatan (Object Ownership)

Setiap operasi terhadap catatan menggunakan identitas pengguna dari sesi server.

Penerapan pada API:
- GET daftar catatan menggunakan filter `userId` dari sesi.
- GET detail menggunakan kombinasi `id` dan `userId`.
- PATCH menggunakan `updateMany` dengan filter `id` dan `userId`.
- DELETE menggunakan `deleteMany` dengan filter `id` dan `userId`.

Server tidak mempercayai `userId` yang dikirim oleh client untuk menentukan pemilik catatan.

Jika catatan tidak ditemukan atau bukan milik pengguna yang sedang login, API mengembalikan 404. Pendekatan ini menghindari pemberian informasi yang membedakan catatan tidak ada dan catatan milik pengguna lain.

Server Actions untuk pembaruan dan penghapusan catatan juga menggunakan pemeriksaan sesi dan kepemilikan.

**Status:** Diterapkan. Pengujian integrasi lintas pengguna dengan database nyata masih perlu diperluas.

## 6. Validasi Masukan dan Penanganan Kesalahan

Validasi server menggunakan Zod.

Aturan skema catatan:
| Field | Aturan |
|---|---|
| title | String, trim, minimal 1 dan maksimal 100 karakter |
| category | Personal, Akademik, Produktivitas, atau Lainnya |
| content | String, trim, minimal 1 dan maksimal 20.000 karakter |

Aturan tersebut membatasi ukuran masukan catatan pada jalur yang menggunakan skema tersebut.

API menangani beberapa kondisi:
- JSON tidak valid: 400 Bad Request.
- Data tidak memenuhi skema: 422 Unprocessable Content.
- Tidak ada sesi atau sesi tidak valid: 401 Unauthorized.
- Role tidak memiliki izin: 403 Forbidden.
- Catatan tidak ditemukan atau bukan milik pengguna: 404 Not Found.
- Kegagalan layanan eksternal: 503 Service Unavailable.
- Kesalahan internal: 500 Internal Server Error.

Respons kesalahan API menggunakan `Content-Type: application/problem+json` sesuai RFC 9457. Pesan kesalahan yang dikembalikan tidak dimaksudkan untuk mengungkap detail internal database atau kredensial.

## 7. REST API dan Integrasi Layanan Eksternal

### 7.1 Daftar Endpoint

| Method | Endpoint | Fungsi | Kontrol utama |
|---|---|---|---|
| GET | `/api/v1/notes` | Mendapatkan daftar catatan | Autentikasi dan filter kepemilikan |
| POST | `/api/v1/notes` | Membuat catatan | Autentikasi dan validasi Zod |
| GET | `/api/v1/notes/{id}` | Mendapatkan detail catatan | Autentikasi dan ownership |
| PATCH | `/api/v1/notes/{id}` | Mengubah catatan | Autentikasi, validasi, dan ownership |
| DELETE | `/api/v1/notes/{id}` | Menghapus catatan | Autentikasi dan ownership |
| GET | `/api/v1/references` | Mencari referensi pengetahuan | Autentikasi dan validasi query |
| GET | `/api/v1/admin/users` | Mendapatkan daftar pengguna | Autentikasi dan role ADMIN |

Dokumentasi kontrak API tersedia pada `docs/api/openapi.yaml`.

### 7.2 Integrasi Indonesian Wikipedia

SecretNote mengintegrasikan Indonesian Wikipedia REST API untuk membantu pengguna mencari referensi pengetahuan saat menyusun catatan.

Alur integrasi:
1. Pengguna memasukkan kata kunci pencarian.
2. Aplikasi mengirim permintaan ke endpoint referensi.
3. Server memvalidasi query.
4. Server menghubungi layanan Wikipedia.
5. Hasil pencarian dipetakan menjadi judul, deskripsi, excerpt, URL, dan sumber.
6. Pengguna dapat menambahkan referensi ke catatan.

Kontrol yang tersedia:
- Query dibatasi 2–100 karakter.
- Permintaan eksternal memiliki timeout 10 detik.
- Cache dinonaktifkan pada respons yang relevan.
- Kegagalan layanan ditangani dengan respons 503.
- Antarmuka menyediakan status loading, error, hasil kosong, dan hasil pencarian.

Integrasi ini bergantung pada ketersediaan layanan Wikipedia. Aplikasi harus tetap menangani kondisi ketika layanan eksternal tidak dapat diakses.

**Status:** Diterapkan dan telah diuji melalui permintaan pencarian.

## 8. Pemetaan OWASP Top 10:2025

Pemetaan berikut menghubungkan kategori OWASP Top 10:2025 dengan risiko, kontrol, bukti, dan keterbatasan SecretNote.

| Kategori | Ancaman yang relevan | Kontrol dan bukti | Status |
|---|---|---|---|
| A01 Broken Access Control | Pengguna membaca atau mengubah catatan pengguna lain; USER mengakses fungsi ADMIN | Pemeriksaan role di server, filter userId pada operasi catatan, respons 403 dan 404; API admin diuji | Diterapkan |
| A02 Security Misconfiguration | Konfigurasi cookie atau layanan tidak sesuai kebutuhan keamanan | HttpOnly, SameSite Lax, Secure pada production, no-store pada respons API yang relevan | Diterapkan sebagian; konfigurasi deployment belum diverifikasi |
| A03 Software Supply Chain Failures | Kerentanan pada dependensi pihak ketiga | Pemeriksaan `npm audit`; hasil terakhir 0 vulnerabilities setelah pembaruan dependensi dan override Effect | Diterapkan sebagian; override perlu dipantau |
| A04 Cryptographic Failures | Isi catatan dan kunci berpotensi terekspos | Password menggunakan Argon2id; token sesi disimpan dalam bentuk hash; AES-256-GCM tersedia sebagai modul terpisah | Diterapkan sebagian; enkripsi catatan belum terintegrasi ke PostgreSQL |
| A05 Injection | Masukan tidak valid atau berbahaya diproses oleh aplikasi | Validasi Zod pada server dan penggunaan Prisma ORM | Diterapkan sebagian; pengujian keamanan injeksi khusus belum lengkap |
| A06 Insecure Design | Kontrol keamanan tidak diterapkan konsisten pada seluruh alur data | Pemeriksaan autentikasi, role, ownership, dan validasi; threat model STRIDE serta risk register tersedia | Diterapkan sebagian |
| A07 Authentication Failures | Penyalahgunaan password atau sesi | Argon2id, token sesi acak, hash token pada database, expiry, revocation, cookie HttpOnly | Diterapkan |
| A08 Software or Data Integrity Failures | Data atau dependensi berubah tanpa verifikasi yang memadai | AES-GCM menyediakan autentikasi ciphertext pada modul kriptografi; pengujian integritas tersedia | Diterapkan sebagian; belum menjadi bagian dari CRUD persisten |
| A09 Security Logging and Alerting Failures | Aktivitas penting tidak dapat ditelusuri | Belum ditemukan bukti audit log dan alerting keamanan yang terstruktur pada implementasi yang diperiksa | Belum diverifikasi |
| A10 Mishandling of Exceptional Conditions | Kesalahan internal atau layanan eksternal ditangani secara tidak konsisten | RFC 9457 Problem Details, status HTTP yang sesuai, timeout dan respons 503 untuk layanan eksternal | Diterapkan sebagian; pengujian seluruh kondisi exceptional masih perlu diperluas |

Pemetaan ini merupakan analisis relevansi kategori terhadap produk, bukan pernyataan bahwa seluruh kategori telah diuji secara menyeluruh.

## 9. Pengujian Keamanan dan Hasil Pengujian

Pengujian otomatis menggunakan Node.js Test Runner, Vitest, dan pengujian Prisma sesuai jenis modul.

### 9.1 Ringkasan hasil pengujian

| Suite | Hasil PASS |
|---|---:|
| Crypto | 10 |
| Notes | 9 |
| Auth | 11 |
| Key Manager | 4 |
| Key Integration | 1 |
| CRUD | 11 |
| Password | 5 |
| API (Vitest) | 17 |
| **Total** | **68** |

**Hasil terakhir yang tercatat: 68 PASS dan 0 FAIL.**

### 9.2 Skenario keamanan

| Skenario | Hasil yang diharapkan | Bukti implementasi/pengujian |
|---|---|---|
| API diakses tanpa sesi | 401 Unauthorized | Pengujian autentikasi API |
| USER mengakses API admin | 403 Forbidden | Pengujian role pada endpoint admin |
| ADMIN mengakses API daftar pengguna | 200 OK | Pengujian endpoint admin |
| Catatan milik pengguna lain diminta | 404 Not Found | Filter kepemilikan pada query API |
| Catatan diubah pengguna yang bukan pemilik | Operasi ditolak | Filter id dan userId pada updateMany |
| Catatan dihapus pengguna yang bukan pemilik | Operasi ditolak | Filter id dan userId pada deleteMany |
| Query referensi tidak valid | 422 Unprocessable Content | Validasi query pada endpoint referensi |
| Layanan referensi tidak tersedia | 503 Service Unavailable | Penanganan kegagalan layanan eksternal |

**Batasan metode pengujian:** sebagian pengujian API menggunakan mock untuk autentikasi dan Prisma. Karena itu, hasil 17 pengujian API tidak boleh diartikan sebagai pengujian integrasi penuh terhadap database, cookie browser, dan seluruh konfigurasi deployment. Pengujian lintas pengguna dengan database nyata tetap disarankan.

## 10. Pemeriksaan Dependensi

Pemeriksaan dependensi terakhir menggunakan `npm audit` pada 18 Desember 2026 menghasilkan:

**0 vulnerabilities.**

Pembaruan yang dilakukan mencakup Next.js, Vitest, dan tipe Node.js. Pada dependency Prisma terdapat override `effect` ke versi 3.22.1 karena dependency chain Prisma yang digunakan masih merujuk versi sebelumnya.

Override tersebut merupakan mitigasi pada konfigurasi proyek, bukan rilis perbaikan resmi dari Prisma. Kompatibilitas perlu terus diuji dan override ditinjau kembali ketika tersedia perbaikan resmi.

Catatan lain:
- Beberapa install script dependensi belum disetujui untuk dijalankan. Persetujuan script harus dilakukan secara selektif setelah pemeriksaan kebutuhan dan sumbernya.
- Terdapat warning nonfatal terkait konfigurasi module Node.js dan loader Vitest. Warning tersebut belum menjadi bukti kegagalan pengujian.

Hasil audit ini adalah kondisi pada saat pemeriksaan, bukan jaminan bahwa dependensi akan selalu bebas kerentanan baru.

## 11. Threat Model dan Risk Register

Dokumen analisis terkait:
- `docs/threat-model.md`: 12 skenario ancaman menggunakan STRIDE.
- `docs/risk-register.md`: lima risiko prioritas dengan skala kemungkinan dan dampak 1–5.

### 11.1 Status risiko prioritas

| ID | Risiko | Kondisi pada v0.3 | Tindak lanjut |
|---|---|---|---|
| R-01 | Paparan data formulir/catatan | Autentikasi dan ownership sudah diterapkan, tetapi isi catatan PostgreSQL belum dienkripsi oleh alur CRUD | Integrasikan enkripsi pada proses simpan dan baca |
| R-02 | Pengelolaan kunci belum terintegrasi | Modul key manager tersedia, tetapi belum menjadi bagian dari penyimpanan catatan | Rancang pengelolaan, akses, backup, dan rotasi kunci |
| R-03 | Perubahan data terenkripsi | AES-GCM memiliki verifikasi authentication tag dan pengujian integritas terpisah | Pertahankan pengujian integritas dan integrasikan ke alur data |
| R-04 | Penggunaan sumber daya berlebihan | Skema catatan membatasi judul dan isi; pengujian beban belum menjadi bukti mitigasi | Tambahkan pengujian input besar dan beban |
| R-05 | Otorisasi komponen kriptografi | Kontrol autentikasi dan ownership tersedia pada aplikasi; otorisasi modul kriptografi belum terintegrasi | Terapkan pemeriksaan otorisasi sebelum integrasi modul kriptografi |

Nilai risiko awal pada `risk-register.md` tetap menjadi estimasi awal. Implementasi v0.3 tidak otomatis mengubah skor risiko tanpa penilaian ulang berdasarkan bukti dan konteks terbaru.

## 12. Risiko Residual dan Rencana Perbaikan

| Prioritas | Risiko residual | Rencana perbaikan |
|---|---|---|
| Tinggi | Isi catatan tersimpan melalui Prisma belum dienkripsi oleh aplikasi | Integrasikan AES-256-GCM ke operasi create, read, update, dan delete sesuai desain penyimpanan |
| Tinggi | Pengelolaan kunci belum terintegrasi dengan penyimpanan persisten | Tetapkan strategi penyimpanan, akses, pemulihan, dan rotasi kunci |
| Tinggi | Perlindungan CSRF belum diverifikasi secara menyeluruh | Evaluasi seluruh Server Actions dan endpoint yang mengubah data serta lakukan pengujian CSRF |
| Sedang | Audit log dan alerting keamanan belum dibuktikan | Tentukan event keamanan yang perlu dicatat dan mekanisme pemantauannya |
| Sedang | Pengujian API masih menggunakan mock pada sebagian skenario | Tambahkan pengujian integrasi dengan database dan sesi nyata pada lingkungan pengujian |
| Sedang | Konfigurasi deployment production belum diverifikasi | Tinjau HTTPS, secret management, header keamanan, dan konfigurasi server |
| Sedang | Ketergantungan pada Wikipedia API | Pertahankan timeout, penanganan kegagalan, dan evaluasi batas permintaan |

## 13. Kesimpulan

SecretNote v0.3 telah menerapkan kontrol dasar autentikasi, session management, role-based authorization, object ownership, validasi input, penanganan kesalahan API, dan integrasi layanan eksternal.

Pengujian otomatis terakhir menunjukkan 68 PASS dan 0 FAIL. Spesifikasi OpenAPI juga telah divalidasi.

Namun, keberhasilan pengujian modul kriptografi secara terpisah tidak berarti isi catatan yang tersimpan di PostgreSQL telah terenkripsi. Integrasi AES-256-GCM ke alur CRUD, pengelolaan kunci, verifikasi CSRF, audit logging, dan pengujian integrasi keamanan yang lebih menyeluruh tetap menjadi pekerjaan lanjutan.

Dokumen ini menggambarkan kondisi kode dan hasil pemeriksaan pada tanggal dokumentasi. Perubahan implementasi harus diikuti pembaruan bukti, status kontrol, dan penilaian risiko.
