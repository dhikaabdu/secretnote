# KEPUTUSAN KEAMANAN KRIPTOGRAFI SECRETNOTE

## 1. Tujuan

Dokumen ini menjelaskan keputusan desain dan implementasi kriptografi pada aplikasi SecretNote dalam rangka integrasi kriptografi kunci publik dan manajemen kunci.

Implementasi menggabungkan dua mekanisme utama:

1. **AES-256-GCM** untuk melindungi private key melalui enkripsi simetris.
2. **Ed25519 Digital Signature** untuk memberikan verifikasi integritas dan autentisitas catatan.

Dokumen ini juga menjelaskan alternatif algoritma, alasan pemilihan, pengelolaan kunci, serta batasan implementasi.

## 2. Persyaratan Keamanan

Persyaratan keamanan yang diterapkan meliputi:

1. Integritas catatan: perubahan isi catatan dapat dideteksi melalui verifikasi tanda tangan digital.
2. Autentisitas: tanda tangan dapat diverifikasi menggunakan public key yang sesuai.
3. Kerahasiaan private key: private key tidak disimpan dalam bentuk plaintext di database.
4. Pemisahan kunci: master key disimpan di luar repository aplikasi.
5. Manajemen kunci: mendukung pembuatan, rotasi, dan revokasi signing key.
6. Verifikasi historis: public key lama tetap disimpan untuk memverifikasi tanda tangan sebelumnya.
7. Fail closed: proses verifikasi atau dekripsi ditolak apabila validasi gagal.
8. Konsistensi data: proses penandatanganan dan penyimpanan catatan dilakukan dalam satu transaksi database.

## 3. Alternatif Mekanisme Kriptografi

Beberapa alternatif dipertimbangkan untuk memenuhi kebutuhan digital signature.

### 3.1 Alternatif 1: Ed25519

Ed25519 merupakan algoritma tanda tangan digital berbasis elliptic-curve cryptography.

Karakteristik:

- Menghasilkan pasangan public key dan private key.
- Mendukung proses signing dan verification.
- Ukuran public key dan signature relatif ringkas.
- Mendukung verifikasi integritas dan autentisitas data.
- Menggunakan API kriptografi bawaan Node.js.

Kelebihan:
- Ukuran kunci dan signature relatif kecil.
- Performa signing dan verification yang baik.
- Tidak memerlukan konfigurasi parameter kurva secara manual.
- Cocok untuk kebutuhan digital signature aplikasi.

Keterbatasan:
- Membutuhkan perlindungan private key yang memadai.
- Verifikasi signature memerlukan public key yang sesuai.
- Status kepercayaan kunci tetap perlu dikelola oleh aplikasi.

### 3.2 Alternatif 2: RSA-PSS

RSA-PSS merupakan mekanisme tanda tangan digital berbasis RSA dengan probabilistic signature padding.

Karakteristik:

- Menggunakan pasangan public key dan private key RSA.
- Mendukung signing dan verification.
- Memerlukan ukuran kunci dan parameter hash/padding yang sesuai.

Kelebihan:
- Banyak digunakan dalam sistem dan infrastruktur keamanan.
- Memiliki dukungan luas pada berbagai platform.
- Cocok untuk kebutuhan kompatibilitas dengan sistem berbasis RSA.

Keterbatasan:
- Ukuran kunci dan signature lebih besar dibandingkan Ed25519 pada konfigurasi umum.
- Membutuhkan perhatian terhadap ukuran kunci dan parameter padding.
- Pengelolaan parameter lebih kompleks.

### 3.3 Perbandingan Alternatif

| Kriteria | Ed25519 | RSA-PSS |
|---|---|---|
| Jenis mekanisme | Digital Signature | Digital Signature |
| Dasar kriptografi | Elliptic Curve | Integer Factorization |
| Ukuran kunci | Relatif kecil | Relatif besar |
| Ukuran signature | 64 byte | Bergantung ukuran modulus |
| Performa | Efisien | Bergantung ukuran kunci |
| Konfigurasi | Relatif sederhana | Memerlukan parameter RSA dan padding |
| Penggunaan | Signing dan verification | Signing dan verification |

### 3.4 Keputusan Pemilihan

SecretNote memilih **Ed25519** sebagai algoritma digital signature.

Pertimbangannya adalah ukuran kunci dan signature yang ringkas, performa yang baik, konfigurasi yang relatif sederhana, serta dukungan pada modul `node:crypto`.

RSA-PSS tetap menjadi alternatif yang layak, khususnya apabila diperlukan kompatibilitas dengan sistem eksternal yang menggunakan RSA.

## 4. Mekanisme Kriptografi yang Diimplementasikan

Implementasi menggunakan dua mekanisme kriptografi dengan fungsi berbeda.

### 4.1 Ed25519 Digital Signature

Ed25519 digunakan untuk menandatangani payload catatan yang terdiri dari:

- noteId
- userId
- title
- category
- content

Payload dikonstruksi menggunakan format canonical yang telah ditentukan agar data yang ditandatangani dan diverifikasi memiliki representasi konsisten.

Proses signing menggunakan private key, sedangkan proses verification menggunakan public key.

Jika isi catatan mengalami perubahan setelah ditandatangani, verifikasi signature akan gagal.

### 4.2 AES-256-GCM untuk Perlindungan Private Key

AES-256-GCM digunakan untuk mengenkripsi private key Ed25519 sebelum disimpan ke database.

Parameter kriptografi:

| Parameter | Nilai |
|---|---|
| Algoritma | AES-256-GCM |
| Panjang kunci | 256 bit |
| Nonce / IV | 96 bit |
| Authentication tag | 128 bit |
| AAD | SecretNote:v1:aes-256-gcm |
| Key generation | crypto.randomBytes() |
| Encoding | Base64 |

AES-256-GCM memberikan kerahasiaan dan autentikasi ciphertext melalui authentication tag.

Dengan demikian, private key tidak disimpan sebagai plaintext pada kolom database.

## 5. Arsitektur dan Alur Data

Alur implementasi kriptografi SecretNote adalah sebagai berikut:

1. Pengguna membuat catatan melalui aplikasi.
2. Server mengambil signing key dengan status ACTIVE.
3. Jika belum tersedia, sistem membuat pasangan kunci Ed25519 baru.
4. Private key dienkripsi menggunakan AES-256-GCM dengan master key.
5. Private key terenkripsi dan public key disimpan pada tabel UserKey.
6. Server mendekripsi private key ketika dibutuhkan untuk signing.
7. Payload catatan ditandatangani menggunakan Ed25519.
8. Catatan, signature, algoritma signature, dan signingKeyId disimpan dalam transaksi database.
9. Public key digunakan untuk memverifikasi signature catatan.

### Alur Pembaruan Catatan

Ketika pengguna memperbarui catatan, aplikasi menjalankan proses berikut:

1. Server memverifikasi session dan kepemilikan catatan.
2. Server memvalidasi data yang diperbarui.
3. Sistem mengambil signing key berstatus ACTIVE atau membuat key baru jika belum tersedia.
4. Private key didekripsi menggunakan master key eksternal.
5. Payload baru dibentuk menggunakan noteId, userId, title, category, dan content.
6. Sistem membuat signature baru menggunakan Ed25519.
7. Data catatan dan signature baru diperbarui dalam satu transaksi database.
8. Halaman detail memverifikasi signature terhadap payload terbaru.

Signature lama tidak lagi valid untuk payload yang telah berubah.

### Peran Kunci

| Komponen | Fungsi |
|---|---|
| Master Key | Melindungi private key Ed25519 |
| Private Key Ed25519 | Menandatangani payload catatan |
| Public Key Ed25519 | Memverifikasi signature |
| Signature | Bukti kriptografis yang diverifikasi terhadap payload |
| Signing Key ID | Menghubungkan catatan dengan signing key yang digunakan |

## 6. Manajemen Kunci

Manajemen signing key menggunakan tiga status utama.

| Status | Fungsi |
|---|---|
| ACTIVE | Kunci yang digunakan untuk signing catatan baru |
| RETIRED | Kunci lama yang tidak digunakan untuk signing baru, tetapi public key tetap tersedia |
| REVOKED | Kunci yang dicabut dan tidak boleh digunakan untuk signing baru |

### 6.1 Key Generation

Pasangan kunci dibuat menggunakan:

`generateSigningKeyPair()`

Private key dienkripsi menggunakan AES-256-GCM sebelum disimpan ke database.

Setiap pengguna memiliki versi signing key yang dicatat melalui kolom `version`.

### 6.2 Key Storage

Private key terenkripsi disimpan pada kolom `encryptedPrivateKey` dalam tabel UserKey.

Public key disimpan pada kolom `publicKey`.

Master key disimpan di luar repository aplikasi pada lokasi:

`D:\SECRETNOTE-SECRETS\secret-note.key`

Master key tidak boleh diunggah ke repository GitHub.

### 6.3 Key Rotation

Rotasi dilakukan melalui fungsi:

`rotateSigningKey()`

Proses rotasi:

1. Mengunci proses perubahan kunci untuk pengguna terkait.
2. Mengubah seluruh Ed25519 key berstatus ACTIVE menjadi RETIRED.
3. Menentukan versi berikutnya berdasarkan versi tertinggi.
4. Membuat pasangan kunci Ed25519 baru.
5. Menyimpan kunci baru dengan status ACTIVE.

Public key lama tetap dipertahankan untuk verifikasi historis.

### 6.4 Key Revocation

Revokasi dilakukan melalui fungsi:

`revokeSigningKey()`

Proses ini memeriksa kepemilikan kunci dan status sebelumnya, kemudian mengubah status menjadi REVOKED serta mencatat waktu pencabutan.

Kunci yang telah dicabut tidak dapat dipilih untuk signing baru melalui alur aplikasi.

Signature lama masih dapat diverifikasi secara matematis menggunakan public key terkait. Namun, hasil verifikasi kriptografis tidak otomatis berarti kunci tersebut masih dipercaya. Status revokasi harus diperiksa sebagai bagian dari kebijakan kepercayaan aplikasi.

### 6.5 Transaction Locking

Proses pembuatan, signing, rotasi, dan revokasi menggunakan PostgreSQL advisory transaction lock berdasarkan userId.

Tujuannya untuk mencegah perubahan signing key yang berjalan bersamaan dan menjaga konsistensi proses signing dengan status kunci.

## 7. Pengujian Keamanan

Pengujian dilakukan menggunakan beberapa pendekatan sesuai jenis komponen:

- Node.js Test Runner untuk pengujian unit dan integrasi modul kriptografi, autentikasi, manajemen kunci, dan validasi.
- Vitest untuk pengujian REST API dan handler terkait.
- Pengujian mock untuk memverifikasi perilaku fungsi yang bergantung pada Prisma dan autentikasi.

Kelompok pengujian yang telah dijalankan:

| Kelompok | Pengujian Lulus |
|---|---:|
| AES-256-GCM | 10 |
| Digital Signature Ed25519 | 9 |
| Digital Signature Integration | 1 |
| Key Manager | 4 |
| Key Integration | 1 |
| Note Validation | 9 |
| Authentication | 11 |
| Password / Argon2id | 5 |
| CRUD dan Relasi PostgreSQL | 11 |
| REST API (Vitest) | 45 |
| **Total** | **106** |

Pengujian REST API terbaru mencatat 45 test berhasil dari 8 test files, tanpa kegagalan. Di dalamnya termasuk tiga test updateSignedNote.

Pengujian updateSignedNote mencakup:
1. Memastikan pembaruan catatan menghasilkan signature baru yang valid.
2. Menolak pembaruan jika catatan tidak ditemukan atau bukan milik pengguna.
3. Menolak penyimpanan jika operasi update database tidak menemukan catatan.

Pengujian kualitas kode yang telah dilakukan:

| Pemeriksaan | Hasil |
|---|---|
| ESLint (`npm run lint`) | PASS |
| Production Build (`npm run build`) | PASS |

Pengujian lifecycle key secara langsung terhadap database, termasuk rotasi dan revokasi melalui transaksi Prisma pada database pengujian terisolasi, belum dilakukan.
## 8. Batasan Implementasi

Beberapa batasan implementasi yang perlu diperhatikan:

1. AES-256-GCM telah digunakan untuk melindungi private key, tetapi tidak berarti seluruh isi catatan yang disimpan di database telah dienkripsi.
2. Digital signature memberikan verifikasi integritas dan autentisitas berdasarkan public key, bukan kerahasiaan isi catatan.
3. Status RETIRED dan REVOKED merupakan kebijakan kepercayaan aplikasi yang harus diperiksa secara terpisah dari hasil verifikasi matematis signature.
4. Master key eksternal harus tersedia pada lingkungan deployment agar private key dapat didekripsi.
5. Pengujian lifecycle key yang melibatkan database belum dinyatakan selesai sebelum dilakukan terhadap database pengujian terisolasi.
6. Implementasi ini tidak mengklaim menyediakan trusted timestamp atau non-repudiation yang dijamin oleh pihak ketiga.

## 9. Kesimpulan

SecretNote mengintegrasikan Ed25519 Digital Signature untuk memberikan verifikasi integritas dan autentisitas catatan, serta AES-256-GCM untuk melindungi private key yang disimpan dalam database.

Manajemen kunci mencakup pembuatan, penyimpanan, rotasi, dan revokasi signing key. Public key lama dipertahankan agar signature historis tetap dapat diperiksa.

Berdasarkan pengujian yang telah dijalankan, 50 pengujian otomatis berhasil, pemeriksaan TypeScript dan ESLint berhasil, serta production build berhasil diselesaikan.

Pengujian lifecycle key melalui database terisolasi tetap menjadi tahapan verifikasi lanjutan sebelum implementasi dinyatakan sepenuhnya tervalidasi.
